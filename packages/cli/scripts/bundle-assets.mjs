import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const cliRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(cliRoot, "../..");

const dirsToBundle = ["inventory", "schemas"];

for (const dirName of dirsToBundle) {
  const src = path.join(repoRoot, dirName);
  const dest = path.join(cliRoot, dirName);

  if (!fs.existsSync(src)) {
    continue;
  }

  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
  console.log(`[bundle-assets] Synced ${dirName}/ -> packages/cli/${dirName}/`);
}
