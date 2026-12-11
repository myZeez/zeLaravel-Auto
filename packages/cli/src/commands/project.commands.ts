import path from "node:path";
import { Command } from "commander";
import { confirm, input, select } from "@inquirer/prompts";
import { type ApplicationContext } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import { ProjectGenerator } from "../engines/generator/project.generator.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";

export function registerProjectCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  program
    .command("create [project-name]")
    .description("Create a new Laravel project with zeLaravel stack")
    .option("--laravel <version>", "Laravel version", "12")
    .option("--php <version>", "Target PHP version", "8.2")
    .option("--database <driver>", "Database driver (mysql, pgsql, sqlite)")
    .option("--frontend <stack>", "Frontend stack", "blade")
    .option("--template <template>", "Starter template (admin, government, company-profile, news-portal, portfolio, inventory)")
    .option("--theme <theme>", "Default theme (blue, emerald, violet, slate, rose, amber)", "blue")
    .option("--no-auth", "Skip installing authentication module")
    .option("--no-install", "Scaffold without running Composer create-project")
    .action(async (projectNameArg: string | undefined, opts) => {
      const ctx = getContext();
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const generator = new ProjectGenerator(inventoryManager);

      let projectName = projectNameArg;
      let laravelVersion: string = opts.laravel ?? "12";
      let database: string = opts.database ?? "mysql";
      let template: string | undefined = opts.template;
      let installAuth: boolean = opts.auth !== false;

      if (!projectName) {
        if (ctx.options.noInteraction) {
          throw new ZeLaravelError({
            code: "ZL011",
            message: "Missing required argument <project-name> in non-interactive mode.",
            resolution: "Pass the project name: ze create my-app --no-interaction",
          });
        }
        ctx.output.heading("Create New Laravel Project");
        projectName = await input({ message: "Project name:", default: "my-laravel-app" });
        laravelVersion = await select({
          message: "Laravel version:",
          choices: [{ name: "Laravel 12", value: "12" }],
          default: laravelVersion,
        });
        database = await select({
          message: "Database:",
          choices: [
            { name: "MySQL", value: "mysql" },
            { name: "PostgreSQL", value: "pgsql" },
            { name: "SQLite", value: "sqlite" },
          ],
          default: database,
        });
        const chosenTemplate = await select({
          message: "Starter template:",
          choices: [
            { name: "None (Clean Laravel + Tailwind + Alpine)", value: "" },
            { name: "Admin Dashboard", value: "admin" },
            { name: "Government Profile", value: "government" },
            { name: "Company Profile", value: "company-profile" },
            { name: "News Portal", value: "news-portal" },
            { name: "Personal Portfolio", value: "portfolio" },
            { name: "Inventory System", value: "inventory" },
          ],
        });
        template = chosenTemplate || undefined;
        installAuth = await confirm({
          message: "Install authentication module?",
          default: true,
        });

        const proceed = await confirm({ message: "Confirm project creation?", default: true });
        if (!proceed) {
          ctx.output.warn("Project creation cancelled.");
          return;
        }
      }

      const spinner = ctx.output.spinner(`Creating Laravel project "${projectName}"...`);
      spinner.start();

      const result = await generator.create({
        projectName,
        targetParentDir: ctx.cwd,
        laravelVersion,
        phpVersion: opts.php,
        database,
        frontend: opts.frontend,
        template,
        theme: opts.theme,
        installAuth,
        noInstall: opts.install === false,
        force: ctx.options.force,
        dryRun: ctx.options.dryRun,
        onStep: (step) => {
          spinner.text = step;
        },
      });

      spinner.succeed(
        result.dryRun
          ? `Dry run complete for "${result.projectName}" (no files created)`
          : `Project "${result.projectName}" created successfully!`
      );

      if (ctx.options.json) {
        ctx.output.emitJson("create", result);
        return;
      }

      if (!result.dryRun) {
        ctx.output.line("");
        ctx.output.line("Next steps:");
        ctx.output.line("");
        ctx.output.line(`  cd ${result.projectName}`);
        ctx.output.line("  php artisan migrate");
        ctx.output.line("  composer run dev");
        ctx.output.line("");
      }
    });

  program
    .command("init [path]")
    .description("Initialize zeLaravel metadata in an existing Laravel project")
    .action(async (targetPathArg: string | undefined) => {
      const ctx = getContext();
      const targetDir = targetPathArg ? path.resolve(ctx.cwd, targetPathArg) : ctx.cwd;
      const projectManager = new ProjectManager();

      const detected = projectManager.requireLaravelProject(targetDir);

      if (detected.isInitialized) {
        const meta = projectManager.readProjectMetadata(detected.root);
        if (ctx.options.json) {
          ctx.output.emitJson("init", { alreadyInitialized: true, project: meta });
          return;
        }
        ctx.output.info(`zeLaravel is already initialized in ${detected.root}.`);
        return;
      }

      if (!ctx.options.noInteraction && !ctx.options.dryRun) {
        ctx.output.heading("Initializing zeLaravel");
        ctx.output.table([
          ["Project", detected.name],
          ["Laravel Version", detected.laravelVersion],
          ["PHP Version", detected.phpVersion],
          ["Frontend", `${detected.frontendCss} ${detected.frontendCssVersion}`],
          ["Database", detected.databaseDriver],
        ]);
        ctx.output.line("");
        const proceed = await confirm({
          message: "Create .zeleravel/ metadata directory?",
          default: true,
        });
        if (!proceed) {
          ctx.output.warn("Initialization cancelled.");
          return;
        }
      }

      if (ctx.options.dryRun) {
        if (ctx.options.json) {
          ctx.output.emitJson("init", { dryRun: true, detected });
          return;
        }
        ctx.output.info(`[dry-run] Would initialize .zeleravel/ in ${detected.root}`);
        return;
      }

      const meta = projectManager.initializeProject(detected.root);
      if (ctx.options.json) {
        ctx.output.emitJson("init", { alreadyInitialized: false, project: meta });
        return;
      }

      ctx.output.success(`zeLaravel initialized in ${detected.root}/.zeleravel/`);
    });

  program
    .command("info")
    .description("Show current Laravel project and zeLaravel status")
    .action(async () => {
      const ctx = getContext();
      const projectManager = new ProjectManager();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const initialized = detected.isInitialized;
      const meta = initialized ? projectManager.readProjectMetadata(detected.root) : null;
      const installed = initialized ? projectManager.readInstalledRegistry(detected.root) : { inventory: {} };
      const audit = initialized ? projectManager.auditOwnership(detected.root) : null;

      const entries = Object.values(installed.inventory);
      const counts = {
        total: entries.length,
        components: entries.filter((e) => e.type === "component").length,
        modules: entries.filter((e) => e.type === "module").length,
        layouts: entries.filter((e) => e.type === "layout").length,
        sections: entries.filter((e) => e.type === "section").length,
        templates: entries.filter((e) => e.type === "template").length,
      };

      const status =
        !initialized
          ? "Not Initialized"
          : audit && (audit.modified.length > 0 || audit.missing.length > 0)
            ? "Healthy with warnings"
            : "Healthy";

      const payload = {
        name: meta?.project_name ?? detected.name,
        root: detected.root,
        laravel: meta?.framework.version ?? detected.laravelVersion,
        php: meta?.php ?? detected.phpVersion,
        database: meta?.database.driver ?? detected.databaseDriver,
        frontend: `${detected.frontendCss} ${detected.frontendCssVersion} + ${detected.frontendJs}`,
        theme: meta?.theme ?? "blue",
        zeleravel: meta?.zeleravel_version ?? "not initialized",
        installed: counts,
        status,
      };

      if (ctx.options.json) {
        ctx.output.emitJson("info", payload);
        return;
      }

      ctx.output.heading("Project Information");
      ctx.output.table([
        ["Name", payload.name],
        ["Laravel", payload.laravel],
        ["PHP", payload.php],
        ["Database", payload.database],
        ["Frontend", payload.frontend],
        ["Theme", payload.theme],
        ["zeLaravel", payload.zeleravel],
        ["Installed Inventory", String(counts.total)],
        ["  Components", String(counts.components)],
        ["  Modules", String(counts.modules)],
        ["  Templates", String(counts.templates)],
        ["Project Status", payload.status],
      ]);
      ctx.output.line("");
    });
}
