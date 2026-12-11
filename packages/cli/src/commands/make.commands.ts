import { Command } from "commander";
import { checkbox, confirm, input } from "@inquirer/prompts";
import { type ApplicationContext } from "../core/context.js";
import {
  CrudGenerator,
  parseFieldsSpec,
  type FieldInput,
} from "../engines/generator/crud.generator.js";
import { PageEngine } from "../engines/page/page.engine.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";

export function registerMakeCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  const crudGen = new CrudGenerator();
  const projectManager = new ProjectManager();

  program
    .command("make:crud <name>")
    .description("Generate complete Laravel CRUD (Model, Controller, Request, Migration, Views, Routes)")
    .option("--fields <fields>", "Comma-separated fields (e.g., name:string,price:decimal,description:text)")
    .option("--table <tableName>", "Custom database table name")
    .option("--no-model", "Skip model generation")
    .option("--no-controller", "Skip controller generation")
    .option("--no-views", "Skip Blade views generation")
    .option("--no-routes", "Skip modular routes generation")
    .option("--no-migration", "Skip migration generation")
    .option("--api", "Generate API JSON controller & routes")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      let fields: FieldInput[];

      if (opts.fields || ctx.options.noInteraction) {
        fields = parseFieldsSpec(opts.fields);
      } else {
        const raw = await input({
          message: "Configure fields (name:type,...):",
          default: "name:string,description:text:nullable",
        });
        fields = parseFieldsSpec(raw);
      }

      const result = await crudGen.generateCrud(detected.root, {
        resourceName: name,
        tableName: opts.table,
        fields,
        generateModel: opts.model !== false,
        generateController: opts.controller !== false,
        generateViews: opts.views !== false,
        generateRoutes: opts.routes !== false,
        generateMigration: opts.migration !== false,
        api: Boolean(opts.api),
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("make:crud", result);
        return;
      }

      ctx.output.heading(result.dryRun ? `CRUD Preview: ${name}` : `CRUD Generated: ${name}`);
      for (const f of result.createdFiles) {
        ctx.output.success(f);
      }
      if (result.migrationFile && !result.dryRun) {
        ctx.output.line("");
        ctx.output.info("Run php artisan migrate when ready.");
      }
    });

  program
    .command("make:model <name>")
    .description("Generate an Eloquent model and optional migration")
    .option("--fields <fields>", "Comma-separated fields")
    .option("--no-migration", "Skip migration")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const result = await crudGen.generateCrud(detected.root, {
        resourceName: name,
        fields: parseFieldsSpec(opts.fields),
        generateModel: true,
        generateController: false,
        generateViews: false,
        generateRoutes: false,
        generateRequest: false,
        generateMigration: opts.migration !== false,
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:model", result);
        return;
      }
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:controller <name>")
    .description("Generate a Laravel resource controller")
    .option("--api", "Generate API controller")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const cleanName = name.replace(/Controller$/i, "");
      const result = await crudGen.generateCrud(detected.root, {
        resourceName: cleanName,
        fields: parseFieldsSpec(),
        generateModel: false,
        generateController: true,
        generateViews: false,
        generateRoutes: false,
        generateRequest: false,
        generateMigration: false,
        api: Boolean(opts.api),
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:controller", result);
        return;
      }
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:migration <name>")
    .description("Generate a Laravel table migration")
    .option("--fields <fields>", "Comma-separated fields")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const result = await crudGen.generateCrud(detected.root, {
        resourceName: name,
        fields: parseFieldsSpec(opts.fields),
        generateModel: false,
        generateController: false,
        generateViews: false,
        generateRoutes: false,
        generateRequest: false,
        generateMigration: true,
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:migration", result);
        return;
      }
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:module <name>")
    .description("Generate a functional backend module with local manifest")
    .option("--fields <fields>", "Comma-separated fields")
    .option("--api", "Generate API-oriented module")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const result = await crudGen.generateModule(detected.root, name, {
        fields: opts.fields ? parseFieldsSpec(opts.fields) : undefined,
        api: Boolean(opts.api),
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:module", result);
        return;
      }
      ctx.output.heading(`Module Generated: ${name}`);
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:component <name>")
    .description("Generate a reusable Blade UI component")
    .option("--variants <variants>", "Comma-separated variants", "default")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const variants = String(opts.variants ?? "default")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      const result = await crudGen.generateComponent(detected.root, name, {
        variants,
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:component", result);
        return;
      }
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:resource <name>")
    .description("Generate complete Laravel resource (CRUD + validation + routes)")
    .option("--fields <fields>", "Comma-separated fields")
    .option("--api", "Generate API resource")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const result = await crudGen.generateCrud(detected.root, {
        resourceName: name,
        fields: parseFieldsSpec(opts.fields),
        api: Boolean(opts.api),
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });
      if (ctx.options.json) {
        ctx.output.emitJson("make:resource", result);
        return;
      }
      result.createdFiles.forEach((f) => ctx.output.success(f));
    });

  program
    .command("make:page <name>")
    .description("Compose and build a Blade page from inventory sections")
    .option("--layout <layout>", "Layout inventory ID", "layout.public")
    .option("--sections <sections>", "Comma-separated section inventory IDs")
    .option("--route <uri>", "Route URI for this page")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const inventoryManager = new InventoryManager(ctx.inventoryRoot);
      const pageEngine = new PageEngine(inventoryManager);

      let sectionIds: string[] = opts.sections
        ? String(opts.sections)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      if (sectionIds.length === 0 && !ctx.options.noInteraction) {
        const availableSections = inventoryManager.list({ type: "section" });
        sectionIds = await checkbox({
          message: "Select sections for this page:",
          choices: availableSections.map((s) => ({
            name: `${s.manifest.id} — ${s.manifest.description}`,
            value: s.manifest.id,
          })),
        });
        const ok = await confirm({ message: "Generate page?", default: true });
        if (!ok) {
          ctx.output.warn("Page generation cancelled.");
          return;
        }
      }

      pageEngine.createPage(detected.root, name, {
        layout: opts.layout,
        route: opts.route,
        sections: sectionIds,
      });

      const result = await pageEngine.buildPage(detected.root, name, {
        dryRun: ctx.options.dryRun,
        force: ctx.options.force,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("make:page", result);
        return;
      }

      ctx.output.success(`Page built: ${result.bladePath}`);
      if (result.controllerPath) ctx.output.success(`Controller: ${result.controllerPath}`);
      if (result.routePath) ctx.output.success(`Route: ${result.routePath}`);
    });
}
