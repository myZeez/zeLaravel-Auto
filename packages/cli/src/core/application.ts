import { Command } from "commander";
import {
  createApplicationContext,
  ZELERAVEL_VERSION,
  type ApplicationContext,
  type GlobalOptions,
} from "./context.js";
import { ExitCode, isZeLaravelError } from "./errors.js";
import { registerDbCommands } from "../commands/db.commands.js";
import { registerInventoryCommands } from "../commands/inventory.commands.js";
import { registerMaintenanceCommands } from "../commands/maintenance.commands.js";
import { registerMakeCommands } from "../commands/make.commands.js";
import { registerPageCommands } from "../commands/page.commands.js";
import { registerProjectCommands } from "../commands/project.commands.js";
import { registerThemeCommands } from "../commands/theme.commands.js";

export function createCliProgram(overrides: Partial<GlobalOptions> = {}): Command {
  const program = new Command();

  program
    .name("ze")
    .description("zeLaravel CLI — Build Once, Reuse Everywhere")
    .version(ZELERAVEL_VERSION, "-v, --version", "Display CLI version")
    .option("--dry-run", "Preview changes without modifying the project")
    .option("--json", "Output machine-readable JSON")
    .option("--no-interaction", "Disable interactive prompts")
    .option("--no-banner", "Hide terminal banner")
    .option("--verbose", "Display detailed diagnostic output")
    .option("--quiet", "Minimize terminal output")
    .option("--no-color", "Disable terminal colors")
    .option("--force", "Allow overwriting conflicting files with backup")
    .option("--cwd <dir>", "Working directory override");

  const getContext = (): ApplicationContext => {
    const rawOpts = program.opts();
    return createApplicationContext({
      dryRun: Boolean(rawOpts.dryRun ?? overrides.dryRun),
      json: Boolean(rawOpts.json ?? overrides.json),
      noInteraction:
        rawOpts.interaction === false || Boolean(overrides.noInteraction),
      noBanner: rawOpts.banner === false || Boolean(overrides.noBanner),
      verbose: Boolean(rawOpts.verbose ?? overrides.verbose),
      quiet: Boolean(rawOpts.quiet ?? overrides.quiet),
      noColor: rawOpts.color === false || Boolean(overrides.noColor),
      force: Boolean(rawOpts.force ?? overrides.force),
      cwd: rawOpts.cwd ?? overrides.cwd,
      inventoryPath: overrides.inventoryPath,
    });
  };

  registerProjectCommands(program, getContext);
  registerInventoryCommands(program, getContext);
  registerMakeCommands(program, getContext);
  registerDbCommands(program, getContext);
  registerPageCommands(program, getContext);
  registerThemeCommands(program, getContext);
  registerMaintenanceCommands(program, getContext);

  // Default action when running `ze` with no subcommand
  program.action(() => {
    const ctx = getContext();
    if (ctx.options.json) {
      ctx.output.emitJson("ze", {
        name: "zeLaravel CLI",
        version: ZELERAVEL_VERSION,
        tagline: "Build Once, Reuse Everywhere",
      });
      return;
    }
    ctx.output.banner(ZELERAVEL_VERSION);
    ctx.output.line("Quick Start:");
    ctx.output.line("");
    ctx.output.line("  ze create <project-name>");
    ctx.output.line("  ze init");
    ctx.output.line("  ze add <inventory>");
    ctx.output.line("  ze list");
    ctx.output.line("  ze make:crud <Resource>");
    ctx.output.line("  ze doctor");
    ctx.output.line("");
    ctx.output.line(ctx.output.color.gray("Run 'ze --help' for all available commands."));
    ctx.output.line("");
  });

  return program;
}

export async function runCli(
  argv: string[] = process.argv,
  overrides: Partial<GlobalOptions> = {}
): Promise<number> {
  const program = createCliProgram(overrides);
  program.exitOverride();

  try {
    await program.parseAsync(argv);
    return ExitCode.SUCCESS;
  } catch (error: unknown) {
    // Commander emits structured error with exitCode 0 for --help / --version
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "commander.helpDisplayed"
    ) {
      return ExitCode.SUCCESS;
    }
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "commander.version"
    ) {
      return ExitCode.SUCCESS;
    }

    const rawOpts = program.opts();
    const ctx = createApplicationContext({
      json: Boolean(rawOpts.json ?? overrides.json),
      verbose: Boolean(rawOpts.verbose ?? overrides.verbose),
      noColor: rawOpts.color === false || Boolean(overrides.noColor),
    });

    const cmdName = argv[2] && !argv[2].startsWith("-") ? argv[2] : "ze";

    if (isZeLaravelError(error)) {
      ctx.output.emitError(cmdName, error);
      return error.exitCode;
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      String((error as { code?: string }).code).startsWith("commander.")
    ) {
      ctx.output.emitError(cmdName, error);
      return ExitCode.INVALID_ARGUMENTS;
    }

    ctx.output.emitError(cmdName, error);
    return ExitCode.GENERAL_ERROR;
  }
}
