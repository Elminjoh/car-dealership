// Gets a preview database ready: creates or updates the tables, then loads the
// demo data the first time (or every time with --reset). Uses DATABASE_URL and
// UPLOAD_DIR from the environment, so it never touches your dev database unless
// you point it there.
//
//   node scripts/prepare-preview.mjs           # used by `npm run share` and the Dockerfile
//   node scripts/prepare-preview.mjs --reset   # wipe and reload the demo data

import "dotenv/config";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const reset = process.argv.includes("--reset");

function npx(args) {
  const result = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

npx(["prisma", "db", "push", "--skip-generate"]);

const db = new PrismaClient();
const staffCount = await db.staff.count();
await db.$disconnect();

if (reset || staffCount === 0) {
  console.log(reset ? "Resetting the preview to the demo data..." : "Loading the demo data...");
  npx(["prisma", "db", "seed"]);
} else {
  console.log("Preview data already loaded; keeping it. Run with --reset to start again from the demo data.");
}
