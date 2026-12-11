import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(scriptDir, "..");

const rendererSrc = path.join(desktopRoot, "src", "renderer");
const rendererDest = path.join(desktopRoot, "dist", "renderer");
fs.rmSync(rendererDest, { recursive: true, force: true });
fs.cpSync(rendererSrc, rendererDest, { recursive: true });

const preloadSrc = path.join(desktopRoot, "src", "preload.cjs");
const preloadDest = path.join(desktopRoot, "dist", "preload.cjs");
fs.copyFileSync(preloadSrc, preloadDest);

console.log("[desktop] Copied renderer assets and preload.cjs -> dist/");
