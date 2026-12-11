import { Command } from "commander";
import { type ApplicationContext } from "../core/context.js";
import { PageEngine } from "../engines/page/page.engine.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";

export function registerPageCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  const page = program.command("page").description("Declarative Page Builder commands");
  const projectManager = new ProjectManager();

  page
    .command("create <name>")
    .description("Create a new page configuration in .zeleravel/pages/")
    .option("--layout <layout>", "Layout inventory ID", "layout.public")
    .option("--route <uri>", "Route URI")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const engine = new PageEngine(new InventoryManager(ctx.inventoryRoot));
      const config = engine.createPage(detected.root, name, {
        layout: opts.layout,
        route: opts.route,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("page:create", config);
        return;
      }
      ctx.output.success(`Page configuration created: .zeleravel/pages/${config.id}.json`);
    });

  page
    .command("add <page-name> <component-id>")
    .description("Add a section or component to a page configuration")
    .option("--props <json>", "JSON object of component props")
    .action(async (pageName: string, componentId: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const engine = new PageEngine(new InventoryManager(ctx.inventoryRoot));
      const props = opts.props ? (JSON.parse(opts.props) as Record<string, unknown>) : {};
      const config = engine.addSection(detected.root, pageName, componentId, props);

      if (ctx.options.json) {
        ctx.output.emitJson("page:add", config);
        return;
      }
      ctx.output.success(`Added "${componentId}" to page "${config.id}" (total sections: ${config.sections.length}).`);
    });

  page
    .command("remove <page-name> <component-id>")
    .description("Remove a section from a page configuration")
    .action(async (pageName: string, componentId: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const engine = new PageEngine(new InventoryManager(ctx.inventoryRoot));
      const config = engine.removeSection(detected.root, pageName, componentId);

      if (ctx.options.json) {
        ctx.output.emitJson("page:remove", config);
        return;
      }
      ctx.output.success(`Removed "${componentId}" from page "${config.id}".`);
    });

  page
    .command("preview <page-name>")
    .description("Preview page structure and dependency readiness")
    .action(async (pageName: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const engine = new PageEngine(new InventoryManager(ctx.inventoryRoot));
      const summary = engine.previewPage(detected.root, pageName);

      if (ctx.options.json) {
        ctx.output.emitJson("page:preview", summary);
        return;
      }

      ctx.output.heading(`Page: ${summary.page.name}`);
      ctx.output.line(`Layout: ${summary.layout}`);
      ctx.output.line("");
      ctx.output.line("Sections:");
      summary.sections.forEach((s, idx) => {
        ctx.output.line(`  ${idx + 1}. ${s.component}`);
      });
      ctx.output.line("");
      ctx.output.table([
        ["Total Sections", String(summary.totalSections)],
        ["Missing Dependencies", String(summary.missingDependencies.length)],
        ["Status", summary.status],
      ]);
      ctx.output.line("");
    });

  page
    .command("build <page-name>")
    .description("Build Blade view, Data Providers, Controller, and Route from page configuration")
    .action(async (pageName: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const engine = new PageEngine(new InventoryManager(ctx.inventoryRoot));
      const result = await engine.buildPage(detected.root, pageName, {
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("page:build", result);
        return;
      }

      if (result.dryRun) {
        ctx.output.info(`[dry-run] Would generate ${result.bladePath}`);
        return;
      }

      ctx.output.success(`Built Blade page: ${result.bladePath}`);
      if (result.controllerPath) ctx.output.success(`Controller: ${result.controllerPath}`);
      if (result.routePath) ctx.output.success(`Route: ${result.routePath}`);
    });
}
