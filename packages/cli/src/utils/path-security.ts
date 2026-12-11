import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ZeLaravelError } from "../core/errors.js";

/**
 * Validates that a relative path does not attempt path traversal,
 * absolute path escape, null byte injection, or Windows drive prefixes.
 */
export function assertSafeRelativePath(relPath: string, label = "destination"): string {
  if (!relPath || typeof relPath !== "string") {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Invalid ${label}: path must be a non-empty string.`,
      resolution: `Provide a valid relative path inside the target directory.`,
    });
  }

  if (relPath.includes("\0")) {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Invalid ${label} "${relPath}": null bytes are not allowed.`,
    });
  }

  // Normalize slashes for uniform checks
  const normalizedSlashes = relPath.replace(/\\/g, "/").trim();

  // Reject absolute UNIX or Windows paths (e.g. /etc/passwd, C:/foo, //server/share)
  if (
    normalizedSlashes.startsWith("/") ||
    /^[a-zA-Z]:/.test(normalizedSlashes) ||
    path.isAbsolute(relPath)
  ) {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Invalid ${label} "${relPath}": absolute paths are forbidden.`,
      resolution: `Use a relative path from the project root (e.g., "app/Models/Article.php").`,
    });
  }

  const segments = normalizedSlashes.split("/").filter(Boolean);
  if (segments.some((seg) => seg === "..")) {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Path traversal detected in ${label}: "${relPath}".`,
      resolution: `Remove ".." segments; paths must stay within the allowed root directory.`,
    });
  }

  const clean = path.posix.normalize(normalizedSlashes);
  if (clean === ".." || clean.startsWith("../") || clean.startsWith("/")) {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Path traversal detected in ${label}: "${relPath}".`,
    });
  }

  return clean;
}

/**
 * Resolves a relative destination path against a root directory and guarantees
 * that the resulting path (and existing symlink ancestors) remain strictly inside rootDir.
 */
export function resolveSafePath(
  rootDir: string,
  relPath: string,
  label = "destination"
): string {
  const safeRel = assertSafeRelativePath(relPath, label);
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, safeRel);

  const relativeCheck = path.relative(resolvedRoot, resolvedTarget);
  if (
    relativeCheck.startsWith("..") ||
    path.isAbsolute(relativeCheck)
  ) {
    throw new ZeLaravelError({
      code: "ZL007",
      message: `Resolved ${label} "${relPath}" escapes root directory "${resolvedRoot}".`,
      resolution: `Ensure the target path remains inside the project root.`,
    });
  }

  // Check symlink escape on nearest existing ancestor
  if (fs.existsSync(resolvedRoot)) {
    const realRoot = fs.realpathSync(resolvedRoot);
    let probe = resolvedTarget;
    while (!fs.existsSync(probe)) {
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
    if (fs.existsSync(probe)) {
      const realProbe = fs.realpathSync(probe);
      const realRel = path.relative(realRoot, realProbe);
      if (realRel.startsWith("..") || path.isAbsolute(realRel)) {
        throw new ZeLaravelError({
          code: "ZL007",
          message: `Symlink escape detected for ${label}: "${relPath}".`,
          resolution: `Target directory cannot resolve via symlink outside the project root.`,
        });
      }
    }
  }

  return resolvedTarget;
}

export function normalizePosixPath(p: string): string {
  return p.replace(/\\/g, "/");
}

export function computeSha256(content: string | Buffer): string {
  const hash = crypto.createHash("sha256").update(content).digest("hex");
  return `sha256:${hash}`;
}

export function computeFileSha256(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  return computeSha256(buffer);
}
