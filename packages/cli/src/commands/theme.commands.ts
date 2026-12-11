import { Command } from "commander";
import { type ApplicationContext } from "../core/context.js";
import { ThemeEngine } from "../engines/theme/theme.engine.js";
import { InventoryManager } from "../managers/inventory.manager.js";
import { ProjectManager } from "../managers/project.manager.js";

export function registerThemeCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  const theme = program.command("theme").description("Manage zeLaravel design system themes");
  const projectManager = new ProjectManager();

  theme
    .command("list")
    .description("List available themes")
    .action(async () => {
      const ctx = getContext();
      const projectRoot = projectManager.findProjectRoot(ctx.cwd) ?? undefined;
      const engine = new ThemeEngine(new InventoryManager(ctx.inventoryRoot));
      const themes = engine.listThemes(projectRoot);

      if (ctx.options.json) {
        ctx.output.emitJson("theme:list", { themes });
        return;
      }

      ctx.output.heading("Available Themes");
      for (const t of themes) {
        ctx.output.line(
          `  ${ctx.output.color.cyan(t.id.padEnd(20))} ${t.name} ${ctx.output.color.gray(`[${t.source}]`)}`
        );
      }
      ctx.output.line("");
    });

  const applyHandler = async (themeRef: string) => {
    const ctx = getContext();
    const detected = projectManager.requireLaravelProject(ctx.cwd);
    const engine = new ThemeEngine(new InventoryManager(ctx.inventoryRoot));
    const result = engine.applyTheme(detected.root, themeRef, {
      dryRun: ctx.options.dryRun,
    });

    if (ctx.options.json) {
      ctx.output.emitJson("theme:apply", {
        dryRun: ctx.options.dryRun,
        theme: result.theme.id,
        cssPath: result.cssPath,
      });
      return;
    }

    if (ctx.options.dryRun) {
      ctx.output.info(`[dry-run] Would apply theme "${result.theme.id}" to ${result.cssPath}`);
      return;
    }
    ctx.output.success(`Applied theme "${result.theme.name}" (${result.theme.id}) -> ${result.cssPath}`);
  };

  theme
    .command("apply <theme>")
    .description("Apply a theme using CSS variables and Tailwind v4 design tokens")
    .action(applyHandler);

  theme
    .command("set <theme>")
    .description("Alias for theme apply (e.g., ze theme set blue)")
    .action(applyHandler);

  theme
    .command("create <name>")
    .description("Create a custom project theme in .zeleravel/themes/")
    .option("--primary <hex>", "Primary brand hex color (e.g., #0F766E)")
    .option("--secondary <hex>", "Secondary hex color")
    .option("--font <family>", "Font family")
    .action(async (name: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      projectManager.ensureInitialized(detected.root);
      const engine = new ThemeEngine(new InventoryManager(ctx.inventoryRoot));
      const created = engine.createCustomTheme(detected.root, name, {
        primary: opts.primary,
        secondary: opts.secondary,
        fontFamily: opts.font,
      });

      if (ctx.options.json) {
        ctx.output.emitJson("theme:create", created);
        return;
      }
      ctx.output.success(`Custom theme "${created.theme.id}" created at ${created.filePath}`);
    });
}
