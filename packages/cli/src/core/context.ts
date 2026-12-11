import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OutputManager } from "../utils/output.js";

export const ZELERAVEL_VERSION = "1.0.0";

export interface GlobalOptions {
  dryRun?: boolean;
  json?: boolean;
  noInteraction?: boolean;
  noBanner?: boolean;
  verbose?: boolean;
  quiet?: boolean;
  noColor?: boolean;
  force?: boolean;
  cwd?: string;
  inventoryPath?: string;
}

export interface ApplicationContext {
  cwd: string;
  inventoryRoot: string;
  schemasRoot: string;
  options: Required<
    Pick<
      GlobalOptions,
      "dryRun" | "json" | "noInteraction" | "noBanner" | "verbose" | "quiet" | "noColor" | "force"
    >
  >;
  output: OutputManager;
}

/**
 * Resolves the built-in inventory directory whether running via tsx (src/)
 * or compiled dist/ or overridden via ZELERAVEL_INVENTORY_PATH.
 */
export function resolveInventoryRoot(override?: string): string {
  if (override) return path.resolve(override);
  if (process.env.ZELERAVEL_INVENTORY_PATH) {
    return path.resolve(process.env.ZELERAVEL_INVENTORY_PATH);
  }

  const currentFile = fileURLToPath(import.meta.url);
  const currentDir = path.dirname(currentFile);

  const candidates = [
    // Monorepo: packages/cli/src/core -> ../../../../inventory
    path.resolve(currentDir, "../../../../inventory"),
    // Monorepo: packages/cli/dist/core -> ../../../../inventory
    path.resolve(currentDir, "../../../inventory"),
    // Bundled inside package
    path.resolve(currentDir, "../../inventory"),
    // Fallback to CWD
    path.resolve(process.cwd(), "inventory"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
  }

  return candidates[0];
}

export function resolveSchemasRoot(): string {
  const currentFile = fileURLToPath(import.meta.url);
  const currentDir = path.dirname(currentFile);

  const candidates = [
    path.resolve(currentDir, "../../../../schemas"),
    path.resolve(currentDir, "../../../schemas"),
    path.resolve(currentDir, "../../schemas"),
    path.resolve(process.cwd(), "schemas"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
  }

  return candidates[0];
}

export function createApplicationContext(opts: GlobalOptions = {}): ApplicationContext {
  const options = {
    dryRun: Boolean(opts.dryRun),
    json: Boolean(opts.json),
    noInteraction: Boolean(opts.noInteraction || opts.json || !process.stdin.isTTY),
    noBanner: Boolean(opts.noBanner),
    verbose: Boolean(opts.verbose),
    quiet: Boolean(opts.quiet),
    noColor: Boolean(opts.noColor || process.env.NO_COLOR),
    force: Boolean(opts.force),
  };

  const output = new OutputManager({
    json: options.json,
    quiet: options.quiet,
    verbose: options.verbose,
    noBanner: options.noBanner,
    noColor: options.noColor,
  });

  return {
    cwd: path.resolve(opts.cwd ?? process.cwd()),
    inventoryRoot: resolveInventoryRoot(opts.inventoryPath),
    schemasRoot: resolveSchemasRoot(),
    options,
    output,
  };
}
