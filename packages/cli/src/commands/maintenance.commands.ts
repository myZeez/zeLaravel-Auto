import fs from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { LaravelAdapterRegistry } from "../adapters/laravel/laravel.adapter.js";
import { type ApplicationContext } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import { InstallationEngine } from "../engines/installation/installation.engine.js";
import { ConfigManager } from "../managers/config.manager.js";
import { EnvironmentManager } from "../managers/environment.manager.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";

export function registerMaintenanceCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  const projectManager = new ProjectManager();
  const envManager = new EnvironmentManager();
  const configManager = new ConfigManager(projectManager);
  const adapterRegistry = new LaravelAdapterRegistry();

  program
    .command("update [inventory-id]")
    .description("Update an installed inventory item (or --all) safely with backup & conflict detection")
    .option("--all", "Check and update all installed inventory items")
    .action(async (inventoryId: string | undefined, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const engine = new InstallationEngine(inventoryManager);

      const installedReg = projectManager.readInstalledRegistry(detected.root);
      const targets = opts.all
        ? Object.keys(installedReg.inventory)
        : inventoryId
          ? [inventoryId]
          : [];

      if (targets.length === 0) {
        throw new ZeLaravelError({
          code: "ZL011",
          message: "Specify an <inventory-id> or pass --all.",
          resolution: "Example: ze update module.article or ze update --all",
        });
      }

      const results = [];
      for (const id of targets) {
        const res = await engine.update(detected.root, id, {
          dryRun: ctx.options.dryRun,
          force: ctx.options.force,
        });
        results.push(res);
      }

      if (ctx.options.json) {
        ctx.output.emitJson("update", { results });
        return;
      }

      for (const r of results) {
        if (r.updated) {
          ctx.output.success(`Updated ${r.inventoryId}: v${r.previousVersion} -> v${r.newVersion}`);
        } else {
          ctx.output.info(`${r.inventoryId}: ${r.reason ?? "No update needed."}`);
        }
      }
    });

  program
    .command("doctor")
    .description("Diagnose environment tools, Laravel compatibility, metadata, and file ownership")
    .action(async () => {
      const ctx = getContext();
      const env = await envManager.detect();
      const projectRoot = projectManager.findProjectRoot(ctx.cwd);

      const checks: Array<{ name: string; status: "ok" | "warn" | "fail"; message: string }> = [];

      checks.push({
        name: "Node.js",
        status: env.node.available ? "ok" : "fail",
        message: env.node.available ? `Node.js ${env.node.version}` : "Node.js not found",
      });
      checks.push({
        name: "NPM",
        status: env.npm.available ? "ok" : "warn",
        message: env.npm.available ? `NPM ${env.npm.version}` : "NPM not found",
      });
      checks.push({
        name: "PHP",
        status: env.php.available
          ? envManager.isVersionCompatible(env.php.version, ">=8.2.0")
            ? "ok"
            : "warn"
          : "fail",
        message: env.php.available ? `PHP ${env.php.version}` : "PHP not found in PATH",
      });
      checks.push({
        name: "Composer",
        status: env.composer.available ? "ok" : "warn",
        message: env.composer.available
          ? `Composer ${env.composer.version}`
          : "Composer not found in PATH",
      });

      // Validate local inventory registry integrity
      try {
        const inv = new InventoryManager(ctx.inventoryRoot);
        const all = inv.list();
        checks.push({
          name: "Inventory Registry",
          status: "ok",
          message: `${all.length} valid inventory items loaded`,
        });
      } catch (err) {
        checks.push({
          name: "Inventory Registry",
          status: "fail",
          message: err instanceof Error ? err.message : String(err),
        });
      }

      if (projectRoot) {
        const detected = projectManager.detectLaravelProject(projectRoot);
        checks.push({
          name: "Laravel Project",
          status: "ok",
          message: `Detected "${detected.name}" (Laravel ${detected.laravelVersion})`,
        });

        try {
          adapterRegistry.resolve(detected.laravelVersion);
          checks.push({
            name: "Framework Adapter",
            status: "ok",
            message: `Laravel ${detected.laravelVersion} supported`,
          });
        } catch (err) {
          checks.push({
            name: "Framework Adapter",
            status: "fail",
            message: err instanceof Error ? err.message : String(err),
          });
        }

        if (detected.isInitialized) {
          checks.push({
            name: "Metadata",
            status: "ok",
            message: ".zeleravel/ metadata valid",
          });

          const audit = projectManager.auditOwnership(projectRoot);
          if (audit.modified.length === 0 && audit.missing.length === 0) {
            checks.push({
              name: "Ownership",
              status: "ok",
              message: `${audit.total} managed file(s), no conflicts`,
            });
          } else {
            checks.push({
              name: "Ownership",
              status: "warn",
              message: `${audit.modified.length} modified, ${audit.missing.length} missing out of ${audit.total} managed files`,
            });
          }

          const webRoutes = path.join(projectRoot, "routes/web.php");
          const hasLoader =
            fs.existsSync(webRoutes) &&
            fs.readFileSync(webRoutes, "utf8").includes("[zeleravel:routes:start]");
          checks.push({
            name: "Routes",
            status: hasLoader ? "ok" : "warn",
            message: hasLoader
              ? "Modular zeleravel route loader registered"
              : "Modular route loader not yet registered (auto-registered on first module install)",
          });
        } else {
          checks.push({
            name: "Metadata",
            status: "warn",
            message: 'zeLaravel not initialized in this project (run "ze init")',
          });
        }
      } else {
        checks.push({
          name: "Laravel Project",
          status: "warn",
          message: "Not inside a Laravel project directory",
        });
      }

      const hasFail = checks.some((c) => c.status === "fail");
      const hasWarn = checks.some((c) => c.status === "warn");
      const summary = hasFail
        ? "Issues detected"
        : hasWarn
          ? "Healthy with warnings"
          : "Healthy";

      if (ctx.options.json) {
        ctx.output.emitJson("doctor", { summary, checks });
        return;
      }

      ctx.output.heading("zeLaravel Doctor");
      for (const c of checks) {
        if (c.status === "ok") ctx.output.success(`${c.name}: ${c.message}`);
        else if (c.status === "warn") ctx.output.warn(`${c.name}: ${c.message}`);
        else ctx.output.line(`${ctx.output.color.red("✗")} ${c.name}: ${c.message}`);
      }
      ctx.output.line("");
      ctx.output.line(`Result: ${summary}`);
      ctx.output.line("");
    });

  const cfg = program.command("config").description("Manage zeLaravel project configuration");

  cfg
    .command("list")
    .description("Display current project configuration")
    .action(async () => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const data = configManager.list(detected.root);
      if (ctx.options.json) {
        ctx.output.emitJson("config:list", data);
        return;
      }
      ctx.output.heading("Project Configuration");
      ctx.output.line(JSON.stringify(data, null, 2));
    });

  cfg
    .command("get <key>")
    .description("Get a configuration value by dot-key")
    .action(async (key: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const value = configManager.get(detected.root, key);
      if (ctx.options.json) {
        ctx.output.emitJson("config:get", { key, value });
        return;
      }
      ctx.output.line(value === undefined ? "(not set)" : String(value));
    });

  cfg
    .command("set <key> <value>")
    .description("Update a validated configuration value")
    .action(async (key: string, value: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const updated = configManager.set(detected.root, key, value);
      if (ctx.options.json) {
        ctx.output.emitJson("config:set", { key, value, config: updated });
        return;
      }
      ctx.output.success(`Set ${key} = ${value}`);
    });
}
