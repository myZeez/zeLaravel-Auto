import semver from "semver";
import { ZeLaravelError } from "../../core/errors.js";
import {
  InventoryManager,
  type CompatibilityContext,
  type InventoryEntry,
} from "../../managers/inventory.manager.js";
import type { InstalledRegistry } from "../../managers/project.manager.js";

export interface ResolvedDependencyResult {
  /** Topologically ordered list of entries to install (dependencies first, target last). */
  orderedEntries: InventoryEntry[];
  /** Entries that are already installed and compatible. */
  alreadyInstalled: string[];
  /** Aggregated Composer/NPM packages required across all entries. */
  packages: Array<{
    manager: "composer" | "npm";
    name: string;
    version: string;
    dev: boolean;
    required: boolean;
    requestedBy: string;
  }>;
  /** Dependency tree edges for display. */
  graph: Record<string, string[]>;
}

const BUILTIN_PLATFORM_CAPABILITIES = new Set([
  "database",
  "blade",
  "tailwind",
  "alpine",
  "web",
]);

export interface DependencyResolveOptions {
  noDependencies?: boolean;
  compatibility?: CompatibilityContext;
}

export class DependencyEngine {
  constructor(private readonly inventoryManager: InventoryManager) {}

  public resolve(
    targetIds: string[],
    installed: InstalledRegistry,
    options: DependencyResolveOptions = {}
  ): ResolvedDependencyResult {
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const stack: string[] = [];
    const ordered: InventoryEntry[] = [];
    const alreadyInstalled = new Set<string>();
    const graph: Record<string, string[]> = {};
    const packageMap = new Map<
      string,
      {
        manager: "composer" | "npm";
        name: string;
        version: string;
        dev: boolean;
        required: boolean;
        requestedBy: string;
      }
    >();

    const installedCapabilities = new Set<string>(BUILTIN_PLATFORM_CAPABILITIES);
    for (const [id, rec] of Object.entries(installed.inventory)) {
      if (rec.capabilities) {
        for (const cap of rec.capabilities) installedCapabilities.add(cap);
      }
      const entry = this.inventoryManager.get(id);
      if (entry) {
        for (const cap of entry.manifest.capabilities) {
          installedCapabilities.add(cap);
        }
      }
    }

    const visit = (id: string, isRootTarget: boolean, requiredRange?: string): void => {
      if (visiting.has(id)) {
        const cycleStart = stack.indexOf(id);
        const cycle = [...stack.slice(cycleStart), id];
        throw new ZeLaravelError({
          code: "ZL005",
          inventoryId: id,
          message: `Circular dependency detected: ${cycle.join(" -> ")}`,
          details: { cycle },
          resolution: "Break the circular reference in the affected manifest.json files.",
        });
      }

      const entry = this.inventoryManager.get(id);
      if (!entry) {
        throw new ZeLaravelError({
          code: isRootTarget ? "ZL002" : "ZL004",
          inventoryId: id,
          message: isRootTarget
            ? `Inventory "${id}" was not found in registry.`
            : `Missing required dependency "${id}" (required by ${stack[stack.length - 1] ?? "target"}).`,
          resolution: isRootTarget
            ? `Run "ze list" to see available inventory items.`
            : `Ensure "${id}" exists in the inventory registry.`,
        });
      }

      // Check version constraint against entry version
      if (requiredRange && !semver.satisfies(entry.manifest.version, requiredRange)) {
        throw new ZeLaravelError({
          code: "ZL004",
          inventoryId: id,
          message: `Dependency version conflict for "${id}": requires ${requiredRange}, registry provides ${entry.manifest.version}.`,
          details: {
            expected: requiredRange,
            available: entry.manifest.version,
            requestedBy: stack[stack.length - 1],
          },
          resolution: "Update the manifest version range or install a compatible inventory version.",
        });
      }

      // Check if already installed in project
      const installedRec = installed.inventory[id];
      if (installedRec && !isRootTarget) {
        if (requiredRange && !semver.satisfies(installedRec.version, requiredRange)) {
          throw new ZeLaravelError({
            code: "ZL004",
            inventoryId: id,
            message: `Dependency conflict: "${id}" is installed at v${installedRec.version}, but ${stack[stack.length - 1]} requires ${requiredRange}.`,
            details: {
              expected: requiredRange,
              installed: installedRec.version,
            },
            resolution: `Update "${id}" with "ze update ${id}" or select a compatible version.`,
          });
        }
        alreadyInstalled.add(id);
        return;
      }

      if (visited.has(id)) {
        return;
      }

      // If --no-dependencies and this is a missing non-root dependency, fail cleanly
      if (!isRootTarget && options.noDependencies && !installedRec) {
        throw new ZeLaravelError({
          code: "ZL004",
          inventoryId: id,
          message: `Required dependency "${id}" is not installed and "--no-dependencies" was specified.`,
          resolution: `Install "${id}" first or run without "--no-dependencies".`,
        });
      }

      // Framework compatibility check
      if (options.compatibility) {
        this.inventoryManager.checkCompatibility(entry.manifest, options.compatibility);
      }

      visiting.add(id);
      stack.push(id);

      const childIds: string[] = [];

      // 1. Direct inventory dependencies
      for (const dep of entry.manifest.dependencies.inventory) {
        childIds.push(dep.id);
        visit(dep.id, false, dep.version);
      }

      // 2. Capability dependencies (resolve to provider if not yet satisfied)
      for (const cap of entry.manifest.dependencies.capabilities) {
        if (installedCapabilities.has(cap)) continue;

        // Check if already provided by something already scheduled in ordered
        const alreadyScheduled = ordered.some((o) =>
          o.manifest.capabilities.includes(cap)
        );
        if (alreadyScheduled) continue;

        const providers = this.inventoryManager.findCapabilityProviders(cap);
        if (providers.length === 0) {
          throw new ZeLaravelError({
            code: "ZL004",
            inventoryId: id,
            message: `Inventory "${id}" requires capability "${cap}", but no installed or available inventory provides it.`,
            resolution: `Install an inventory providing "${cap}".`,
          });
        }
        const chosen = providers[0];
        if (chosen.manifest.id !== id) {
          childIds.push(chosen.manifest.id);
          visit(chosen.manifest.id, false);
        }
      }

      // 3. Collect package dependencies from both manifest.dependencies.packages & manifest.packages
      const allPkgs = [
        ...entry.manifest.dependencies.packages,
        ...entry.manifest.packages,
      ];
      for (const pkg of allPkgs) {
        const key = `${pkg.manager}:${pkg.name}`;
        if (!packageMap.has(key)) {
          packageMap.set(key, {
            manager: pkg.manager,
            name: pkg.name,
            version: pkg.version,
            dev: Boolean(pkg.dev),
            required: pkg.required !== false,
            requestedBy: id,
          });
        }
      }

      stack.pop();
      visiting.delete(id);
      visited.add(id);
      graph[id] = childIds;
      ordered.push(entry);
    };

    for (const targetId of targetIds) {
      visit(targetId, true);
    }

    return {
      orderedEntries: ordered,
      alreadyInstalled: Array.from(alreadyInstalled),
      packages: Array.from(packageMap.values()),
      graph,
    };
  }

  /**
   * Returns installed inventory IDs that depend on `targetId`.
   * Used by `ze remove` to enforce dependency protection.
   */
  public findDependents(
    targetId: string,
    installed: InstalledRegistry
  ): string[] {
    const dependents: string[] = [];
    const targetEntry = this.inventoryManager.get(targetId);
    const targetCapabilities = new Set(targetEntry?.manifest.capabilities ?? []);

    for (const [installedId, rec] of Object.entries(installed.inventory)) {
      if (installedId === targetId) continue;

      if (rec.dependencies?.includes(targetId)) {
        dependents.push(installedId);
        continue;
      }

      const entry = this.inventoryManager.get(installedId);
      if (!entry) continue;

      const hasDirectDep = entry.manifest.dependencies.inventory.some(
        (d) => d.id === targetId
      );
      if (hasDirectDep) {
        dependents.push(installedId);
        continue;
      }

      // Check capability dependency if no other installed inventory provides it
      for (const reqCap of entry.manifest.dependencies.capabilities) {
        if (!targetCapabilities.has(reqCap)) continue;
        const otherProviderExists = Object.keys(installed.inventory).some(
          (otherId) => {
            if (otherId === targetId) return false;
            const other = this.inventoryManager.get(otherId);
            return other?.manifest.capabilities.includes(reqCap) ?? false;
          }
        );
        if (!otherProviderExists) {
          dependents.push(installedId);
          break;
        }
      }
    }

    return dependents;
  }
}
