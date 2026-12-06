// Share a private preview of the site from this computer:
//   npm run share                 build, start and print a public link + access code
//   npm run share -- --reset      start again from the demo data
//   npm run share -- --no-build   skip the build (only if nothing changed since the last one)
//   npm run share -- --code xyz   choose the access code
//
// Uses its own database (prisma/preview.db) and uploads folder, so your dev data
// is untouched. The public link comes from a free Cloudflare quick tunnel (no
// account needed); it works while this window stays open.

import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { chmodSync, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const option = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const PORT = Number(option("--port") ?? 3100);
const isWindows = process.platform === "win32";

// ---------------------------------------------------------------- access code
// Kept between runs so the client only ever needs one code (the link changes each run).
const WORDS = [
  "bonnet", "clutch", "gearbox", "piston", "wheel", "engine", "boot", "mirror", "diesel", "turbo", "brake", "axle",
  "forecourt", "showroom", "keyfob", "sunroof", "spanner", "tyre", "garage", "torque", "cabrio", "estate", "hatch", "saloon",
];
const codeFile = path.join(root, "storage", "preview-code.txt");
let code = option("--code") ?? process.env.PREVIEW_PASSWORD ?? (existsSync(codeFile) ? readFileSync(codeFile, "utf8") : "");
code = code.trim().toLowerCase();
if (!code) code = `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(100, 1000)}`;
mkdirSync(path.dirname(codeFile), { recursive: true });
writeFileSync(codeFile, `${code}\n`);

if (!process.env.AUTH_SECRET) fail("AUTH_SECRET isn't set. Copy .env.example to .env first.");

const env = {
  ...process.env,
  DATABASE_URL: "file:./preview.db",
  UPLOAD_DIR: "storage/preview-uploads",
  PREVIEW_PASSWORD: code,
};

// ---------------------------------------------------------------- helpers
const children = new Set();

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  stopAll();
  process.exit(1);
}

function run(command, commandArgs, label) {
  console.log(`\n▸ ${label}`);
  const result = spawnSync(command, commandArgs, { stdio: "inherit", env, shell: isWindows });
  if (result.status !== 0) fail(`${label} failed (see the output above).`);
}

function stopAll() {
  for (const child of children) {
    if (child.exitCode !== null) continue;
    // On Windows, kill the whole tree (npx/next spawn their own children).
    if (isWindows) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
}

process.on("SIGINT", () => {
  console.log("\nStopping the preview...");
  stopAll();
  process.exit(0);
});

async function waitFor(url, seconds, ok = (r) => r.status < 500) {
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (ok(response)) return true;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

async function cloudflaredPath() {
  const onPath = spawnSync(isWindows ? "where" : "which", ["cloudflared"], { encoding: "utf8" });
  if (onPath.status === 0 && onPath.stdout.trim()) return onPath.stdout.split(/\r?\n/)[0].trim();

  // Kept outside the project (and outside OneDrive) so it isn't synced or committed.
  const local = path.join(homedir(), ".cache", "cloudflared", isWindows ? "cloudflared.exe" : "cloudflared");
  if (existsSync(local)) return local;

  const asset = {
    "win32-x64": "cloudflared-windows-amd64.exe",
    "win32-arm64": "cloudflared-windows-amd64.exe",
    "linux-x64": "cloudflared-linux-amd64",
    "linux-arm64": "cloudflared-linux-arm64",
  }[`${process.platform}-${process.arch}`];
  if (!asset) fail("Install Cloudflare's tunnel tool first (on a Mac: brew install cloudflared), then run this again.");

  console.log("\n▸ Downloading Cloudflare's tunnel tool from github.com/cloudflare/cloudflared (one-off)...");
  const response = await fetch(`https://github.com/cloudflare/cloudflared/releases/latest/download/${asset}`);
  if (!response.ok || !response.body) fail(`Couldn't download cloudflared (HTTP ${response.status}).`);
  mkdirSync(path.dirname(local), { recursive: true });
  await pipeline(Readable.fromWeb(response.body), createWriteStream(`${local}.part`));
  renameSync(`${local}.part`, local);
  if (!isWindows) chmodSync(local, 0o755);
  return local;
}

// ---------------------------------------------------------------- go
if (await waitFor(`http://127.0.0.1:${PORT}/`, 1)) {
  fail(`Something is already running on port ${PORT}. Stop it, or pick another port with --port 3200.`);
}

run("node", ["scripts/prepare-preview.mjs", ...(has("--reset") ? ["--reset"] : [])], "Preparing the preview database");
if (!has("--no-build") || !existsSync(path.join(root, ".next", "BUILD_ID"))) {
  run("npm", ["run", "build"], "Building the site (a minute or two)");
}

console.log(`\n▸ Starting the site on http://localhost:${PORT}`);
const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env, shell: isWindows, stdio: ["ignore", "inherit", "inherit"] });
children.add(server);
server.on("exit", (status) => fail(`The site stopped unexpectedly (exit code ${status}).`));
if (!(await waitFor(`http://127.0.0.1:${PORT}/preview-access`, 60))) fail("The site didn't start within a minute.");

const binary = await cloudflaredPath();
console.log("\n▸ Opening a public link...");
const tunnel = spawn(binary, ["tunnel", "--no-autoupdate", "--url", `http://127.0.0.1:${PORT}`], {
  stdio: ["ignore", "pipe", "pipe"],
});
children.add(tunnel);
tunnel.on("exit", (status) => fail(`The tunnel closed (exit code ${status}). Check your internet connection and run this again.`));

const publicUrl = await new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), 45_000);
  const scan = (chunk) => {
    const match = String(chunk).match(/https:\/\/[-a-z0-9]+\.trycloudflare\.com/);
    if (match) {
      clearTimeout(timer);
      resolve(match[0]);
    }
  };
  tunnel.stdout.on("data", scan);
  tunnel.stderr.on("data", scan);
});
if (!publicUrl) fail("Cloudflare didn't hand out a link within 45 seconds. Try again in a minute.");

// A brand-new link can take a few seconds before it resolves everywhere.
await waitFor(`${publicUrl}/preview-access`, 30, (r) => r.status === 200);

const line = "─".repeat(64);
console.log(`
${line}
  Your preview is live

  Link:         ${publicUrl}
  Access code:  ${code}

  Message for your client:

    Here's a private preview of your new website: ${publicUrl}
    Access code: ${code}
    It works on your phone too, and the first page explains what to try.

  Keep this window open while they look. Press Ctrl+C to stop.
  The link changes each time you run this; the code stays the same.
${line}
`);
