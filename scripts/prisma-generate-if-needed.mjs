// Runs `prisma generate` only when prisma/schema.prisma has changed since the
// client was last generated. On Windows, generating while `npm run dev` is
// running fails (the dev server has Prisma's engine file loaded), and there's
// no need to regenerate an up-to-date client anyway. `npm install` always
// generates it, so a fresh checkout or Docker build is covered.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : null);
const schema = read("prisma/schema.prisma");
const generated = read("node_modules/.prisma/client/schema.prisma");

if (schema !== null && schema === generated) {
  console.log("Prisma client is up to date.");
  process.exit(0);
}

const result = spawnSync("npx", ["prisma", "generate"], { stdio: "inherit", shell: process.platform === "win32" });
if (result.status !== 0) {
  console.error("\n`prisma generate` failed. If `npm run dev` is running, stop it (it locks Prisma's engine file) and try again.\n");
}
process.exit(result.status ?? 1);
