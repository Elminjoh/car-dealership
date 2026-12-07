// Runs before `next build`. Clears the previous build output ourselves, because
// inside a OneDrive folder Next's own clean-up fails with EPERM on folders that
// OneDrive has turned into cloud placeholders. Node's rmSync retries and copes.
// Keeps .next/cache (faster rebuilds) and .next/dev (a running `npm run dev`).

import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(".next");
if (!existsSync(dir)) process.exit(0);

const failed = [];
for (const name of readdirSync(dir)) {
  if (name === "cache" || name === "dev") continue;
  try {
    rmSync(path.join(dir, name), { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch (error) {
    failed.push(`${name} (${error.code})`);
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
