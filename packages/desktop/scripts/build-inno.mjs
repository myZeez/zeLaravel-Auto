import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(desktopRoot, "../..");
const issPath = path.join(repoRoot, "installer", "zeLaravel-Studio.iss");
const unpackedDir = path.join(desktopRoot, "release", "win-unpacked");

if (!fs.existsSync(unpackedDir)) {
  console.error(
    `[inno] Missing unpacked Electron app at ${unpackedDir}. Run "npm run desktop:win" or "electron-builder --win --dir" first.`
  );
  process.exit(1);
}

const candidateIsccPaths = [
  process.env.ISCC_PATH,
  "C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe",
  "C:\\Program Files\\Inno Setup 6\\ISCC.exe",
  path.join(process.env.LOCALAPPDATA || "", "Programs", "Inno Setup 6", "ISCC.exe"),
].filter(Boolean);

let isccBin = candidateIsccPaths.find((p) => fs.existsSync(p));
if (!isccBin) {
  const probe = spawnSync("where", ["ISCC.exe"], { encoding: "utf8" });
  if (probe.status === 0 && probe.stdout.trim()) {
    isccBin = probe.stdout.trim().split(/\r?\n/)[0];
  }
}

if (!isccBin) {
  console.error(
    "[inno] Inno Setup 6 (ISCC.exe) was not found. Install it with: winget install --id JRSoftware.InnoSetup -e"
  );
  process.exit(1);
}

console.log(`[inno] Compiling Windows Installer using ${isccBin}...`);
const res = spawnSync(isccBin, [issPath], { stdio: "inherit" });
if (res.status !== 0) {
  process.exit(res.status ?? 1);
}

const outExe = path.join(desktopRoot, "release", "zeLaravel-Studio-1.0.0-Setup.exe");
if (fs.existsSync(outExe)) {
  const sizeMb = (fs.statSync(outExe).size / (1024 * 1024)).toFixed(2);
  console.log(`[inno] Success! Built ${outExe} (${sizeMb} MB)`);
}
