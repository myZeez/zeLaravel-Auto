import fs from "node:fs";
import path from "node:path";
import semver from "semver";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { EventBus } from "../../core/events.js";
import {
  FileManager,
  type ConflictResolutionAction,
  type PlannedFileWrite,
} from "../../managers/file.manager.js";
import { InventoryManager } from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { computeSha256, normalizePosixPath, resolveSafePath } from "../../utils/path-security.js";
import { DependencyEngine } from "../dependency/dependency.engine.js";
import { ThemeEngine } from "../theme/theme.engine.js";
import { InstallationPlanner, type InstallationPlan } from "./installation.planner.js";
import { TransactionManager } from "./transaction.manager.js";

export type ConflictResolverCallback = (
  write: PlannedFileWrite
) => Promise<ConflictResolutionAction> | ConflictResolutionAction;

export interface InstallOptions {
  dryRun?: boolean;
  force?: boolean;
  noDependencies?: boolean;
  variables?: Record<string, unknown>;
  resolveConflict?: ConflictResolverCallback;
}

export interface InstallResult {
  dryRun: boolean;
  transactionId?: string;
  plan: InstallationPlan;
  installedIds: string[];
  writtenFiles: string[];
  skippedFiles: string[];
  generatedMigrations: string[];
  registeredRoutes: string[];
}

export interface RemoveOptions {
  dryRun?: boolean;
  removeModified?: boolean;
  keepAllFiles?: boolean;
}

export interface RemoveResult {
  dryRun: boolean;
  inventoryId: string;
  removedFiles: string[];
  preservedFiles: Array<{ path: string; reason: string }>;
  transactionId?: string;
}

export interface UpdateResult {
  inventoryId: string;
  previousVersion: string;
  newVersion: string;
  updated: boolean;
  reason?: string;
  installResult?: InstallResult;
}

export class InstallationEngine {
  private readonly dependencyEngine: DependencyEngine;
  private readonly planner: InstallationPlanner;
  private readonly fileManager: FileManager;
  private readonly txManager: TransactionManager;
  private readonly projectManager: ProjectManager;
  private readonly adapterRegistry: LaravelAdapterRegistry;
  private readonly themeEngine: ThemeEngine;
  private readonly events: EventBus;

  constructor(
    private readonly inventoryManager: InventoryManager,
    events?: EventBus
  ) {
    this.projectManager = new ProjectManager();
    this.fileManager = new FileManager(this.projectManager);
    this.dependencyEngine = new DependencyEngine(inventoryManager);
    this.planner = new InstallationPlanner(inventoryManager, this.dependencyEngine);
    this.txManager = new TransactionManager();
    this.adapterRegistry = new LaravelAdapterRegistry();
    this.themeEngine = new ThemeEngine(
      inventoryManager,
      this.projectManager,
      this.adapterRegistry
    );
    this.events = events ?? new EventBus();
  }

  public plan(
    projectRoot: string,
    targetIds: string[],
    options: Pick<InstallOptions, "noDependencies" | "variables"> = {}
  ): InstallationPlan {
    return this.planner.buildPlan(projectRoot, targetIds, options);
  }

  public async install(
    projectRoot: string,
    targetIds: string[],
    options: InstallOptions = {}
  ): Promise<InstallResult> {
    this.projectManager.ensureInitialized(projectRoot);
    const meta = this.projectManager.readProjectMetadata(projectRoot);
    const adapter = this.adapterRegistry.resolve(meta.framework.version);

    await this.events.emit("before_validate", targetIds[0]);
    const plan = this.planner.buildPlan(projectRoot, targetIds, {
      noDependencies: options.noDependencies,
      variables: options.variables,
    });
    await this.events.emit("after_validate", targetIds[0]);

    if (options.dryRun) {
      return {
        dryRun: true,
        plan,
        installedIds: plan.resolved.orderedEntries.map((e) => e.manifest.id),
        writtenFiles: plan.fileWrites.map((f) => f.destination),
        skippedFiles: [],
        generatedMigrations: plan.migrations
          .filter((m) => !m.skippedExisting)
          .map((m) => m.destination),
        registeredRoutes: plan.routesToRegister,
      };
    }

    await this.events.emit("before_install", targetIds[0]);
    const tx = this.txManager.begin(projectRoot, `install:${targetIds.join(",")}`);
    const writtenFiles: string[] = [];
    const skippedFiles: string[] = [];
    const generatedMigrations: string[] = [];

    try {
      const ownership = this.projectManager.readOwnershipRegistry(projectRoot);
      const installed = this.projectManager.readInstalledRegistry(projectRoot);

      // 1. Apply all planned file writes with conflict checking
      for (const write of plan.fileWrites) {
        let resolution: ConflictResolutionAction = "backup_replace";
        const cState = write.conflict.state;

        if (cState === "managed_unchanged" || cState === "none") {
          resolution = "backup_replace";
        } else if (options.force) {
          resolution = "backup_replace";
        } else if (write.operation === "merge") {
          resolution = "merge";
        } else if (options.resolveConflict) {
          resolution = await options.resolveConflict(write);
        } else {
          // Default per Manifest Spec 7.4: cancel installation on user-modified/unmanaged conflict
          resolution = "cancel";
        }

        const res = this.fileManager.applyWrite(
          projectRoot,
          write,
          resolution,
          tx,
          ownership
        );
        if (res.written) writtenFiles.push(write.destination);
        if (res.skipped) skippedFiles.push(write.destination);
      }

      // 2. Write new migrations (never execute `php artisan migrate` automatically)
      for (const mig of plan.migrations) {
        if (mig.skippedExisting) continue;
        const absMig = resolveSafePath(projectRoot, mig.destination);
        tx.trackCreated(mig.destination);
        fs.mkdirSync(path.dirname(absMig), { recursive: true });
        fs.writeFileSync(absMig, mig.content, "utf8");
        generatedMigrations.push(mig.destination);

        ownership.files.push({
          path: normalizePosixPath(mig.destination),
          inventory: mig.owner,
          version: mig.version,
          hash: computeSha256(mig.content),
          status: "managed",
          created_at: new Date().toISOString(),
        });
      }

      // 3. Register modular routes loader if any routes were installed
      if (plan.routesToRegister.length > 0) {
        adapter.registerModularRouteLoader(projectRoot, tx);
      }

      // 4. Apply any theme inventory
      for (const themeId of plan.themesToApply) {
        this.themeEngine.applyTheme(projectRoot, themeId, { tx });
      }

      // 5. Update installed.json and ownership.json
      const today = new Date().toISOString().slice(0, 10);
      for (const entry of plan.resolved.orderedEntries) {
        const m = entry.manifest;
        installed.inventory[m.id] = {
          version: m.version,
          installed_at: today,
          type: m.type,
          dependencies: m.dependencies.inventory.map((d) => d.id),
          capabilities: m.capabilities,
        };
      }

      this.projectManager.writeInstalledRegistry(projectRoot, installed);
      this.projectManager.writeOwnershipRegistry(projectRoot, ownership);

      tx.commit();
      await this.events.emit("after_install", targetIds[0]);
      await this.events.emit("transaction_committed", targetIds[0], { txId: tx.id });

      return {
        dryRun: false,
        transactionId: tx.id,
        plan,
        installedIds: plan.resolved.orderedEntries.map((e) => e.manifest.id),
        writtenFiles,
        skippedFiles,
        generatedMigrations,
        registeredRoutes: plan.routesToRegister,
      };
    } catch (error) {
      tx.rollback(error instanceof Error ? error.message : String(error));
      await this.events.emit("transaction_rolled_back", targetIds[0], { txId: tx.id });
      throw error;
    }
  }

  public inspectRemoval(projectRoot: string, inventoryId: string): {
    installed: boolean;
    dependents: string[];
    managedFiles: string[];
    modifiedFiles: string[];
    protectedMigrations: string[];
  } {
    const installedReg = this.projectManager.readInstalledRegistry(projectRoot);
    if (!installedReg.inventory[inventoryId]) {
      return {
        installed: false,
        dependents: [],
        managedFiles: [],
        modifiedFiles: [],
        protectedMigrations: [],
      };
    }

    const dependents = this.dependencyEngine.findDependents(
      inventoryId,
      installedReg
    );

    const ownership = this.projectManager.readOwnershipRegistry(projectRoot);
    const owned = ownership.files.filter((f) => f.inventory === inventoryId);
    const audit = this.projectManager.auditOwnership(projectRoot);
    const modifiedSet = new Set(audit.modified.map((m) => normalizePosixPath(m.path)));

    const managedFiles: string[] = [];
    const modifiedFiles: string[] = [];
    const protectedMigrations: string[] = [];

    for (const entry of owned) {
      const p = normalizePosixPath(entry.path);
      if (p.startsWith("database/migrations/")) {
        protectedMigrations.push(p);
      } else if (modifiedSet.has(p)) {
        modifiedFiles.push(p);
      } else {
        managedFiles.push(p);
      }
    }

    return {
      installed: true,
      dependents,
      managedFiles,
      modifiedFiles,
      protectedMigrations,
    };
  }

  public async remove(
    projectRoot: string,
    inventoryId: string,
    options: RemoveOptions = {}
  ): Promise<RemoveResult> {
    const installedReg = this.projectManager.readInstalledRegistry(projectRoot);
    if (!installedReg.inventory[inventoryId]) {
      throw new ZeLaravelError({
        code: "ZL002",
        inventoryId,
        message: `Inventory "${inventoryId}" is not installed in this project.`,
        resolution: `Run "ze list --installed" to inspect installed inventories.`,
      });
    }

    const dependents = this.dependencyEngine.findDependents(
      inventoryId,
      installedReg
    );
    if (dependents.length > 0) {
      throw new ZeLaravelError({
        code: "ZL004",
        inventoryId,
        message: `Cannot remove "${inventoryId}" because other installed inventories depend on it: ${dependents.join(", ")}.`,
        details: { dependents },
        resolution: `Remove dependent inventories first (${dependents.join(", ")}).`,
      });
    }

    const inspection = this.inspectRemoval(projectRoot, inventoryId);
    if (options.dryRun) {
      return {
        dryRun: true,
        inventoryId,
        removedFiles: options.keepAllFiles ? [] : inspection.managedFiles,
        preservedFiles: [
          ...inspection.modifiedFiles.map((p) => ({ path: p, reason: "modified_by_user" })),
          ...inspection.protectedMigrations.map((p) => ({
            path: p,
            reason: "migration_protected",
          })),
        ],
      };
    }

    await this.events.emit("before_remove", inventoryId);
    const tx = this.txManager.begin(projectRoot, `remove:${inventoryId}`);

    try {
      const ownership = this.projectManager.readOwnershipRegistry(projectRoot);
      const owned = ownership.files.filter((f) => f.inventory === inventoryId);

      const removedFiles: string[] = [];
      const preservedFiles: Array<{ path: string; reason: string }> = [];

      if (!options.keepAllFiles) {
        for (const entry of owned) {
          const res = this.fileManager.removeManagedFile(
            projectRoot,
            entry.path,
            inventoryId,
            tx,
            ownership,
            { allowModified: Boolean(options.removeModified) }
          );
          if (res.removed) {
            removedFiles.push(entry.path);
          } else {
            preservedFiles.push({
              path: entry.path,
              reason: res.reason ?? "preserved",
            });
          }
        }
      } else {
        for (const entry of owned) {
          preservedFiles.push({ path: entry.path, reason: "kept_by_user" });
        }
      }

      delete installedReg.inventory[inventoryId];
      this.projectManager.writeInstalledRegistry(projectRoot, installedReg);
      this.projectManager.writeOwnershipRegistry(projectRoot, ownership);

      tx.commit();
      await this.events.emit("after_remove", inventoryId);

      return {
        dryRun: false,
        inventoryId,
        removedFiles,
        preservedFiles,
        transactionId: tx.id,
      };
    } catch (error) {
      tx.rollback(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  public async update(
    projectRoot: string,
    inventoryId: string,
    options: InstallOptions = {}
  ): Promise<UpdateResult> {
    const installedReg = this.projectManager.readInstalledRegistry(projectRoot);
    const current = installedReg.inventory[inventoryId];
    if (!current) {
      throw new ZeLaravelError({
        code: "ZL002",
        inventoryId,
        message: `Inventory "${inventoryId}" is not installed in this project.`,
        resolution: `Install it first with "ze add ${inventoryId}".`,
      });
    }

    const latestEntry = this.inventoryManager.require(inventoryId);
    const prevVer = current.version;
    const nextVer = latestEntry.manifest.version;

    if (!semver.gt(nextVer, prevVer) && !options.force) {
      return {
        inventoryId,
        previousVersion: prevVer,
        newVersion: nextVer,
        updated: false,
        reason: `Already at latest version (${prevVer}).`,
      };
    }

    const installResult = await this.install(projectRoot, [inventoryId], options);
    return {
      inventoryId,
      previousVersion: prevVer,
      newVersion: nextVer,
      updated: !options.dryRun,
      installResult,
    };
  }
}
