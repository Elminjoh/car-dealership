// Runs before `next build`. Inside a OneDrive folder, Next's own clean-up of the
// previous build fails with EPERM, and even a careful delete can take minutes
// because OneDrive processes each removed file. So: move the old output aside
// (one quick rename) and delete it in the background while the new build runs.
// Keeps .next/cache (faster rebuilds) and .next/dev (a running `npm run dev`).

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(".next");
const trash = path.resolve(".next-old");
const KEEP = new Set(["cache", "dev"]);

const failed = [];
if (existsSync(dir)) {
  for (const name of readdirSync(dir)) {
    if (KEEP.has(name)) continue;
    const target = path.join(dir, name);
    try {
      mkdirSync(trash, { recursive: true });
      renameSync(target, path.join(trash, `${name}-${Date.now()}`));
    } catch {
      try {
        rmSync(target, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
      } catch (error) {
        failed.push(`${name} (${error.code})`);
      }
    }
  }
}

if (failed.length) {
  console.error(
    `\nCouldn't clear the old build in .next: ${failed.join(", ")}.\n` +
      "Something is holding those files open, usually OneDrive syncing or a running `next start`.\n" +
      "Stop any running servers, pause OneDrive syncing for a moment and try again.\n" +
      "Moving the project out of OneDrive (e.g. to C:\\Users\\<you>\\Projects) fixes this for good.\n",
  );
  process.exit(1);
}

// Empty the trash without making the build wait. If it doesn't finish, the next build tries again.
if (existsSync(trash)) {
  const script = `require("fs").rmSync(${JSON.stringify(trash)}, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 })`;
  spawn(process.execPath, ["-e", script], { detached: true, stdio: "ignore", windowsHide: true }).unref();
}
