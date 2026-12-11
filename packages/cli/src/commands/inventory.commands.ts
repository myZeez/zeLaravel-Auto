import { Command } from "commander";
import { confirm, select } from "@inquirer/prompts";
import { type ApplicationContext } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import { InstallationEngine } from "../engines/installation/installation.engine.js";
import type { ConflictResolutionAction } from "../managers/file.manager.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";
import { INVENTORY_TYPES, type InventoryType } from "../validators/manifest.validator.js";

function normalizeInventoryType(raw?: string): InventoryType | undefined {
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if ((INVENTORY_TYPES as readonly string[]).includes(lower)) {
    return lower as InventoryType;
  }
  throw new ZeLaravelError({
    code: "ZL011",
    message: `Unsupported inventory type "${raw}".`,
    resolution: `Valid types: ${INVENTORY_TYPES.join(", ")}`,
  });
}

export function registerInventoryCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  program
    .command("list")
    .description("List available or installed inventory items")
    .option("--type <type>", "Filter by type (component, section, layout, module, template, theme)")
    .option("--installed", "Show only installed inventory")
    .option("--available", "Show only not-yet-installed inventory")
    .action(async (opts) => {
      const ctx = getContext();
      const type = normalizeInventoryType(opts.type);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const projectManager = new ProjectManager();
      const projectRoot = projectManager.findProjectRoot(ctx.cwd);
      const installedReg = projectRoot
        ? projectManager.readInstalledRegistry(projectRoot)
        : { inventory: {} };

      let items = inventoryManager.list({ type }).map((entry) => ({
        id: entry.manifest.id,
        name: entry.manifest.name,
        type: entry.manifest.type,
        version: entry.manifest.version,
        description: entry.manifest.description,
        installed: Boolean(installedReg.inventory[entry.manifest.id]),
      }));

      if (opts.installed) items = items.filter((i) => i.installed);
      if (opts.available) items = items.filter((i) => !i.installed);

      if (ctx.options.json) {
        ctx.output.emitJson("list", { inventory: items });
        return;
      }

      ctx.output.heading("Available Inventory");
      const groups = new Map<string, typeof items>();
      for (const item of items) {
        const list = groups.get(item.type) ?? [];
        list.push(item);
        groups.set(item.type, list);
      }

      for (const [groupType, list] of groups.entries()) {
        ctx.output.line(ctx.output.color.bold(groupType.toUpperCase() + "S"));
        for (const item of list) {
          const badge = item.installed
            ? ctx.output.color.green(" [installed]")
            : "";
          ctx.output.line(
            `  ${ctx.output.color.cyan(item.id.padEnd(28))} ${ctx.output.color.gray(`v${item.version}`)} ${item.name}${badge}`
          );
        }
        ctx.output.line("");
      }
      ctx.output.line(ctx.output.color.gray(`Total: ${items.length} items.`));
    });

  program
    .command("search <keyword>")
    .description("Search inventory by name, ID, category, or tags")
    .option("--type <type>", "Filter by inventory type")
    .action(async (keyword: string, opts) => {
      const ctx = getContext();
      const type = normalizeInventoryType(opts.type);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const matches = inventoryManager.search(keyword, { type });

      if (ctx.options.json) {
        ctx.output.emitJson("search", {
          keyword,
          results: matches.map((m) => ({
            id: m.manifest.id,
            name: m.manifest.name,
            type: m.manifest.type,
            version: m.manifest.version,
            description: m.manifest.description,
          })),
        });
        return;
      }

      ctx.output.heading(`Search Results: ${keyword}`);
      if (matches.length === 0) {
        ctx.output.warn(`No inventory matched "${keyword}".`);
        return;
      }

      matches.forEach((entry, idx) => {
        ctx.output.line(
          `${idx + 1}. ${ctx.output.color.cyan(entry.manifest.id)} ${ctx.output.color.gray(`(${entry.manifest.type} v${entry.manifest.version})`)}`
        );
        ctx.output.line(`   ${ctx.output.color.gray(entry.manifest.description)}`);
      });
      ctx.output.line("");
      ctx.output.line(ctx.output.color.gray(`Found ${matches.length} result(s).`));
    });

  program
    .command("show <inventory-id>")
    .description("Display detailed manifest information for an inventory item")
    .action(async (inventoryId: string) => {
      const ctx = getContext();
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const projectManager = new ProjectManager();
      const entry = inventoryManager.require(inventoryId);
      const m = entry.manifest;

      const projectRoot = projectManager.findProjectRoot(ctx.cwd);
      const installedReg = projectRoot
        ? projectManager.readInstalledRegistry(projectRoot)
        : { inventory: {} };
      const isInstalled = Boolean(installedReg.inventory[m.id]);

      if (ctx.options.json) {
        ctx.output.emitJson("show", {
          installed: isInstalled,
          manifest: m,
        });
        return;
      }

      ctx.output.heading(`${m.name} (${m.id})`);
      ctx.output.table([
        ["ID", m.id],
        ["Type", m.type],
        ["Version", m.version],
        ["Description", m.description],
        ["Installed", isInstalled ? "Yes" : "No"],
        ["Laravel Compat", m.compatibility.laravel],
        ["PHP Compat", m.compatibility.php],
        [
          "Dependencies",
          m.dependencies.inventory.map((d) => `${d.id}@${d.version}`).join(", ") || "None",
        ],
        [
          "Capabilities Req",
          m.dependencies.capabilities.join(", ") || "None",
        ],
        ["Files", String(m.files.length)],
        ["Tables", String(m.database?.tables.length ?? 0)],
        ["Models", String(m.models.length)],
        ["Routes", m.routes ? m.routes.file : "None"],
      ]);
      ctx.output.line("");
    });

  program
    .command("add <inventory-id> [extra-ids...]")
    .description("Install one or more inventory items (with automatic dependency resolution)")
    .option("--no-dependencies", "Do not install dependencies automatically; fail if missing")
    .action(async (inventoryId: string, extraIds: string[], opts) => {
      const ctx = getContext();
      const projectManager = new ProjectManager();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const engine = new InstallationEngine(inventoryManager);

      // Support convenience shorthand like `ze add component hero` or direct `ze add ui.button`
      let targetIds = [inventoryId, ...extraIds];
      if (
        extraIds.length === 1 &&
        ["component", "module", "layout", "section", "template", "theme"].includes(inventoryId)
      ) {
        const kind = inventoryId;
        const rawName = extraIds[0];
        const prefix = kind === "component" ? "ui" : kind;
        const directId = `${prefix}.${rawName}`;
        if (inventoryManager.get(directId)) {
          targetIds = [directId];
        } else {
          const candidates = inventoryManager.search(rawName);
          if (candidates.length === 1) {
            targetIds = [candidates[0].manifest.id];
          } else if (candidates.length > 1 && !ctx.options.noInteraction) {
            const chosen = await select({
              message: `Select ${kind} variant for "${rawName}":`,
              choices: candidates.map((c) => ({
                name: `${c.manifest.id} — ${c.manifest.description}`,
                value: c.manifest.id,
              })),
            });
            targetIds = [chosen];
          } else {
            targetIds = [directId];
          }
        }
      }

      const plan = engine.plan(detected.root, targetIds, {
        noDependencies: opts.dependencies === false,
      });

      if (!ctx.options.json) {
        ctx.output.heading(ctx.options.dryRun ? "Installation Preview (Dry Run)" : "Installation Plan");
        ctx.output.line(`Selected: ${targetIds.join(", ")}`);
        ctx.output.line(
          `Resolved order: ${plan.resolved.orderedEntries.map((e) => e.manifest.id).join(" -> ")}`
        );
        ctx.output.line(`Files to write: ${plan.fileWrites.length}`);
        ctx.output.line(
          `Migrations to generate: ${plan.migrations.filter((m) => !m.skippedExisting).length}`
        );
        ctx.output.line(`Routes to register: ${plan.routesToRegister.length}`);
        if (plan.conflicts.length > 0) {
          ctx.output.warn(`File conflicts detected: ${plan.conflicts.length}`);
          for (const c of plan.conflicts) {
            ctx.output.line(`  - ${c.destination} (${c.conflict.state})`);
          }
        }
      }

      if (!ctx.options.dryRun && !ctx.options.noInteraction) {
        const proceed = await confirm({ message: "Continue installation?", default: true });
        if (!proceed) {
          ctx.output.warn("Installation cancelled.");
          return;
        }
      }

      const resolveConflict = !ctx.options.noInteraction
        ? async (write: (typeof plan.fileWrites)[number]): Promise<ConflictResolutionAction> => {
            return select<ConflictResolutionAction>({
              message: `Conflict on "${write.destination}" (${write.conflict.state}). Choose action:`,
              choices: [
                { name: "Cancel Installation (safe default)", value: "cancel" },
                { name: "Skip this file", value: "skip" },
                { name: "Backup and Replace", value: "backup_replace" },
                { name: "Merge", value: "merge" },
              ],
            });
          }
        : undefined;

      const result = await engine.install(detected.root, targetIds, {
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
        noDependencies: opts.dependencies === false,
        resolveConflict,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("add", {
          dryRun: result.dryRun,
          transactionId: result.transactionId,
          installed: result.installedIds,
          writtenFiles: result.writtenFiles,
          skippedFiles: result.skippedFiles,
          migrations: result.generatedMigrations,
          routes: result.registeredRoutes,
        });
        return;
      }

      if (result.dryRun) {
        ctx.output.info("Dry run complete. No changes have been made.");
        return;
      }

      ctx.output.success(
        `Installed ${result.installedIds.join(", ")} (${result.writtenFiles.length} file(s) written).`
      );
      if (result.generatedMigrations.length > 0) {
        ctx.output.line("");
        ctx.output.info("Run database migrations manually when ready:");
        ctx.output.line("  php artisan migrate");
      }
    });

  program
    .command("remove <inventory-id>")
    .description("Safely remove an installed inventory item")
    .option("--keep-files", "Keep managed files on disk and only unregister metadata")
    .action(async (inventoryId: string, opts) => {
      const ctx = getContext();
      const projectManager = new ProjectManager();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const engine = new InstallationEngine(inventoryManager);

      const inspection = engine.inspectRemoval(detected.root, inventoryId);
      let keepAllFiles = Boolean(opts.keepFiles);
      let removeModified = Boolean(ctx.options.force);

      if (
        !ctx.options.dryRun &&
        !ctx.options.noInteraction &&
        inspection.installed &&
        inspection.dependents.length === 0
      ) {
        ctx.output.heading(`Remove Inventory: ${inventoryId}`);
        ctx.output.table([
          ["Managed files", String(inspection.managedFiles.length)],
          ["Modified files", String(inspection.modifiedFiles.length)],
          ["Protected migrations", String(inspection.protectedMigrations.length)],
          ["Dependent inventories", String(inspection.dependents.length)],
        ]);
        ctx.output.line("");

        if (inspection.modifiedFiles.length > 0) {
          const action = await select({
            message: "Some files were modified outside zeLaravel. How would you like to proceed?",
            choices: [
              { name: "Remove unchanged files only (recommended)", value: "unchanged" },
              { name: "Keep all files", value: "keep" },
              { name: "Cancel", value: "cancel" },
            ],
          });
          if (action === "cancel") {
            ctx.output.warn("Removal cancelled.");
            return;
          }
          keepAllFiles = action === "keep";
        } else {
          const ok = await confirm({
            message: `Remove "${inventoryId}"?`,
            default: true,
          });
          if (!ok) {
            ctx.output.warn("Removal cancelled.");
            return;
          }
        }
      }

      const result = await engine.remove(detected.root, inventoryId, {
        dryRun: ctx.options.dryRun,
        keepAllFiles,
        removeModified,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("remove", result);
        return;
      }

      if (result.dryRun) {
        ctx.output.info(
          `[dry-run] Would remove ${result.removedFiles.length} file(s) and preserve ${result.preservedFiles.length} file(s).`
        );
        return;
      }

      ctx.output.success(
        `Removed "${inventoryId}" (${result.removedFiles.length} file(s) removed, ${result.preservedFiles.length} preserved).`
      );
    });
}
