import chalk, { Chalk } from "chalk";
import ora, { type Ora } from "ora";
import { isZeLaravelError, ZeLaravelError } from "../core/errors.js";

export interface OutputOptions {
  json?: boolean;
  quiet?: boolean;
  verbose?: boolean;
  noBanner?: boolean;
  noColor?: boolean;
}

export class OutputManager {
  public readonly json: boolean;
  public readonly quiet: boolean;
  public readonly verbose: boolean;
  public readonly noBanner: boolean;
  public readonly color: InstanceType<typeof Chalk>;

  constructor(options: OutputOptions = {}) {
    this.json = Boolean(options.json);
    this.quiet = Boolean(options.quiet);
    this.verbose = Boolean(options.verbose);
    this.noBanner = Boolean(options.noBanner);

    const disableColor =
      Boolean(options.noColor) ||
      Boolean(process.env.NO_COLOR) ||
      this.json;

    this.color = new Chalk({ level: disableColor ? 0 : chalk.level });
  }

  public banner(version = "1.0.0"): void {
    if (this.json || this.quiet || this.noBanner) return;
    const c = this.color;
    console.log("");
    console.log(c.blue("  ┌──────────────────────────────────────┐"));
    console.log(c.blue("  │                                      │"));
    console.log(
      c.blue("  │") +
        c.bold.white("           zeLaravel CLI              ") +
        c.blue("│")
    );
    console.log(
      c.blue("  │") +
        c.gray("      Build Once, Reuse Everywhere    ") +
        c.blue("│")
    );
    console.log(c.blue("  │                                      │"));
    console.log(c.blue("  └──────────────────────────────────────┘"));
    console.log("");
    console.log(c.gray(`  Version: ${version}`));
    console.log("");
  }

  public heading(title: string): void {
    if (this.json || this.quiet) return;
    console.log("");
    console.log(`  ${this.color.bold.blue(title)}`);
    console.log("");
  }

  public line(text = ""): void {
    if (this.json || this.quiet) return;
    console.log(text ? `  ${text}` : "");
  }

  public info(message: string): void {
    if (this.json || this.quiet) return;
    console.log(`  ${this.color.blue("ℹ")} ${message}`);
  }

  public success(message: string): void {
    if (this.json || this.quiet) return;
    console.log(`  ${this.color.green("✓")} ${message}`);
  }

  public warn(message: string): void {
    if (this.json || this.quiet) return;
    console.log(`  ${this.color.yellow("⚠")} ${message}`);
  }

  public debug(message: string): void {
    if (this.json || this.quiet || !this.verbose) return;
    console.log(`  ${this.color.gray("[debug]")} ${this.color.gray(message)}`);
  }

  public spinner(text: string): Ora | { start: () => void; succeed: (m?: string) => void; fail: (m?: string) => void; stop: () => void; text: string } {
    if (this.json || this.quiet || !process.stdout.isTTY) {
      let current = text;
      return {
        get text() {
          return current;
        },
        set text(val: string) {
          current = val;
        },
        start: () => {
          if (!this.json && !this.quiet) {
            console.log(`  ${this.color.gray("...")} ${current}`);
          }
        },
        succeed: (m?: string) => {
          this.success(m ?? current);
        },
        fail: (m?: string) => {
          if (!this.json) {
            console.error(`  ${this.color.red("✗")} ${m ?? current}`);
          }
        },
        stop: () => {},
      };
    }
    return ora({ text, indent: 2 });
  }

  public emitJson(command: string, data: unknown, success = true): void {
    const payload = {
      success,
      command,
      data,
    };
    console.log(JSON.stringify(payload, null, 2));
  }

  public emitError(command: string, error: unknown): void {
    if (this.json) {
      const errObj = isZeLaravelError(error)
        ? error.toJSON()
        : {
            code: "ZL015",
            title: "Unexpected error",
            message: error instanceof Error ? error.message : String(error),
          };
      console.error(
        JSON.stringify(
          {
            success: false,
            command,
            error: errObj,
          },
          null,
          2
        )
      );
      return;
    }

    const c = this.color;
    console.error("");
    if (isZeLaravelError(error)) {
      console.error(`  ${c.bold.red(`ERROR [${error.code}]`)} ${c.red(error.title)}`);
      console.error("");
      console.error(`  ${error.message}`);
      if (error.inventoryId) {
        console.error("");
        console.error(`  ${c.gray("Inventory:")} ${error.inventoryId}`);
      }
      if (error.details && Object.keys(error.details).length > 0) {
        console.error("");
        for (const [k, v] of Object.entries(error.details)) {
          const val = typeof v === "string" ? v : JSON.stringify(v);
          console.error(`  ${c.gray(`${k}:`)} ${val}`);
        }
      }
      if (error.resolution) {
        console.error("");
        console.error(`  ${c.bold.yellow("Resolution:")}`);
        console.error(`  ${error.resolution}`);
      }
      console.error("");
      return;
    }

    const msg = error instanceof Error ? error.message : String(error);
    console.error(`  ${c.bold.red("ERROR")} ${msg}`);
    if (this.verbose && error instanceof Error && error.stack) {
      console.error(c.gray(error.stack));
    }
    console.error("");
  }

  public table(rows: Array<[string, string]>): void {
    if (this.json || this.quiet) return;
    const maxKey = rows.reduce((max, [k]) => Math.max(max, k.length), 0);
    for (const [k, v] of rows) {
      const padded = k.padEnd(maxKey + 2, " ");
      console.log(`  ${this.color.gray(padded)}${v}`);
    }
  }
}

export function formatErrorCode(err: ZeLaravelError): string {
  return `[${err.code}] ${err.message}`;
}
