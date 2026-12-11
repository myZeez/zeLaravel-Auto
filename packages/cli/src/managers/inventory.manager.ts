import fs from "node:fs";
import path from "node:path";
import fg from "fast-glob";
import semver from "semver";
import { ZELERAVEL_VERSION } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import { resolveSafePath } from "../utils/path-security.js";
import {
  type InventoryManifest,
  type InventoryType,
  validateManifest,
} from "../validators/manifest.validator.js";

export interface InventoryEntry {
  manifest: InventoryManifest;
  directory: string;
  manifestPath: string;
}

export interface CompatibilityContext {
  zeleravelVersion?: string;
  laravelVersion: string;
  phpVersion: string;
}

export class InventoryManager {
  private entries = new Map<string, InventoryEntry>();
  private loaded = false;

  constructor(private readonly inventoryRoot: string) {}

  public getRoot(): string {
    return this.inventoryRoot;
  }

  public load(forceReload = false): Map<string, InventoryEntry> {
    if (this.loaded && !forceReload) {
      return this.entries;
    }

    this.entries.clear();
    if (!fs.existsSync(this.inventoryRoot)) {
      this.loaded = true;
      return this.entries;
    }

    const pattern = "**/manifest.json";
    const manifestFiles = fg.sync(pattern, {
      cwd: this.inventoryRoot,
      absolute: true,
      onlyFiles: true,
    });

    for (const manifestPath of manifestFiles) {
      const directory = path.dirname(manifestPath);
      let raw: unknown;
      try {
        raw = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      } catch (cause) {
        throw new ZeLaravelError({
          code: "ZL001",
          message: `Invalid JSON in manifest file: ${manifestPath}`,
          cause,
          resolution: "Fix the JSON syntax error in the manifest file.",
        });
      }

      const manifest = validateManifest(raw, manifestPath);

      if (this.entries.has(manifest.id)) {
        throw new ZeLaravelError({
          code: "ZL002",
          inventoryId: manifest.id,
          message: `Duplicate inventory ID "${manifest.id}" found at ${manifestPath}.`,
          details: {
            existing: this.entries.get(manifest.id)?.manifestPath,
            duplicate: manifestPath,
          },
          resolution: "Each inventory item must have a globally unique ID.",
        });
      }

      // Verify all declared source files exist within the inventory item directory
      for (const fileDecl of manifest.files) {
        if (fileDecl.operation === "remove") continue;
        const resolvedSrc = resolveSafePath(directory, fileDecl.source, "source");
        if (!fs.existsSync(resolvedSrc)) {
          throw new ZeLaravelError({
            code: "ZL001",
            inventoryId: manifest.id,
            message: `Missing source file "${fileDecl.source}" declared in ${manifest.id}.`,
            details: { expectedPath: resolvedSrc },
            resolution: `Create the file "${fileDecl.source}" inside ${directory} or update manifest.json.`,
          });
        }
      }

      this.entries.set(manifest.id, {
        manifest,
        directory,
        manifestPath,
      });
    }

    this.loaded = true;
    return this.entries;
  }

  public list(filter?: { type?: InventoryType }): InventoryEntry[] {
    this.load();
    const all = Array.from(this.entries.values());
    const filtered = filter?.type
      ? all.filter((e) => e.manifest.type === filter.type)
      : all;
    return filtered.sort((a, b) => a.manifest.id.localeCompare(b.manifest.id));
  }

  public get(id: string): InventoryEntry | undefined {
    this.load();
    return this.entries.get(id);
  }

  public require(id: string): InventoryEntry {
    const found = this.get(id);
    if (!found) {
      // Also try fuzzy suggestion
      const suggestions = this.search(id.split(".").pop() ?? id)
        .slice(0, 3)
        .map((e) => e.manifest.id);

      throw new ZeLaravelError({
        code: "ZL002",
        inventoryId: id,
        message: `Inventory "${id}" was not found in registry.`,
        details: suggestions.length > 0 ? { didYouMean: suggestions } : undefined,
        resolution: `Run "ze list" or "ze search <keyword>" to inspect available inventories.`,
      });
    }
    return found;
  }

  public search(keyword: string, filter?: { type?: InventoryType }): InventoryEntry[] {
    const q = keyword.trim().toLowerCase();
    return this.list(filter).filter((entry) => {
      const m = entry.manifest;
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        (m.category?.toLowerCase().includes(q) ?? false) ||
        m.tags.some((t) => t.toLowerCase().includes(q)) ||
        m.capabilities.some((c) => c.toLowerCase().includes(q))
      );
    });
  }

  public findCapabilityProviders(capability: string): InventoryEntry[] {
    this.load();
    return Array.from(this.entries.values()).filter((e) =>
      e.manifest.capabilities.includes(capability)
    );
  }

  public checkCompatibility(
    manifest: InventoryManifest,
    ctx: CompatibilityContext
  ): void {
    const zeVer = semver.coerce(ctx.zeleravelVersion ?? ZELERAVEL_VERSION);
    const laravelVer = semver.coerce(ctx.laravelVersion);
    const phpVer = semver.coerce(ctx.phpVersion);

    if (zeVer && !semver.satisfies(zeVer, manifest.compatibility.zeleravel)) {
      throw new ZeLaravelError({
        code: "ZL003",
        inventoryId: manifest.id,
        message: `Inventory "${manifest.id}" requires zeLaravel ${manifest.compatibility.zeleravel}, current is ${zeVer.version}.`,
        resolution: "Upgrade zeLaravel CLI or choose a compatible inventory version.",
      });
    }

    if (laravelVer && !semver.satisfies(laravelVer, manifest.compatibility.laravel)) {
      throw new ZeLaravelError({
        code: "ZL003",
        inventoryId: manifest.id,
        message: `Inventory "${manifest.id}" requires Laravel ${manifest.compatibility.laravel}, detected project uses Laravel ${laravelVer.version}.`,
        details: {
          required: manifest.compatibility.laravel,
          detected: laravelVer.version,
        },
        resolution: "Use a Laravel version supported by this inventory or select a compatible inventory version.",
      });
    }

    if (phpVer && !semver.satisfies(phpVer, manifest.compatibility.php)) {
      throw new ZeLaravelError({
        code: "ZL003",
        inventoryId: manifest.id,
        message: `Inventory "${manifest.id}" requires PHP ${manifest.compatibility.php}, detected PHP ${phpVer.version}.`,
        details: {
          required: manifest.compatibility.php,
          detected: phpVer.version,
        },
        resolution: "Upgrade PHP to satisfy the inventory compatibility requirement.",
      });
    }
  }
}
