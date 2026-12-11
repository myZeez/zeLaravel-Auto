import Handlebars from "handlebars";
import { ZeLaravelError } from "../../core/errors.js";
import {
  pluralize,
  singularize,
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
  toTitleCase,
} from "../../utils/strings.js";

export interface TemplateRenderOptions {
  bladeSafe?: boolean;
  sourceLabel?: string;
}

export class TemplateEngine {
  private readonly hbs: typeof Handlebars;

  constructor() {
    this.hbs = Handlebars.create();
    this.registerHelpers();
  }

  private registerHelpers(): void {
    this.hbs.registerHelper("pascalCase", (v: unknown) => toPascalCase(String(v ?? "")));
    this.hbs.registerHelper("camelCase", (v: unknown) => toCamelCase(String(v ?? "")));
    this.hbs.registerHelper("snakeCase", (v: unknown) => toSnakeCase(String(v ?? "")));
    this.hbs.registerHelper("kebabCase", (v: unknown) => toKebabCase(String(v ?? "")));
    this.hbs.registerHelper("titleCase", (v: unknown) => toTitleCase(String(v ?? "")));
    this.hbs.registerHelper("plural", (v: unknown) => pluralize(String(v ?? "")));
    this.hbs.registerHelper("singular", (v: unknown) => singularize(String(v ?? "")));
    this.hbs.registerHelper("upper", (v: unknown) => String(v ?? "").toUpperCase());
    this.hbs.registerHelper("lower", (v: unknown) => String(v ?? "").toLowerCase());
    this.hbs.registerHelper("eq", (a: unknown, b: unknown) => a === b);
    this.hbs.registerHelper("ne", (a: unknown, b: unknown) => a !== b);
    this.hbs.registerHelper("json", (v: unknown) => JSON.stringify(v, null, 2));
  }

  /**
   * Renders a template string with Handlebars while preserving Laravel Blade
   * expressions (like `{{ $article->title }}`, `{{ route('...') }}`, `{!! $html !!}`).
   * Also supports `[[ key ]]` syntax inside Blade files for unambiguous substitution.
   */
  public render(
    template: string,
    variables: Record<string, unknown> = {},
    options: TemplateRenderOptions = {}
  ): string {
    const bladeSafe = options.bladeSafe ?? false;
    const placeholders = new Map<string, string>();
    let prepared = template;

    // 1. Always support explicit [[ key ]] interpolation (safe inside Blade & PHP)
    prepared = prepared.replace(/\[\[\s*([a-zA-Z0-9_.-]+)\s*\]\]/g, (_m, key: string) => {
      const val = resolveDotPath(variables, key);
      return val !== undefined ? String(val) : "";
    });

    // 2. If bladeSafe, shield Laravel Blade `{{ ... }}` expressions that contain PHP syntax
    //    or variable names not present in template variables.
    if (bladeSafe) {
      let counter = 0;
      prepared = prepared.replace(/\{\{([^}]+)\}\}/g, (fullMatch, inner: string) => {
        const trimmed = inner.trim();
        // If it looks like a Handlebars block helper or simple variable present in variables, let Handlebars process it
        const isSimpleVar = /^[a-zA-Z_][a-zA-Z0-9_.]*$/.test(trimmed);
        if (isSimpleVar && resolveDotPath(variables, trimmed) !== undefined) {
          return fullMatch;
        }
        // Otherwise shield it so Laravel Blade syntax remains 100% intact
        const token = `__ZE_BLADE_SHIELD_${counter++}__`;
        placeholders.set(token, fullMatch);
        return token;
      });
    }

    try {
      const compiled = this.hbs.compile(prepared, { noEscape: true });
      let output = compiled(variables);

      for (const [token, original] of placeholders.entries()) {
        output = output.split(token).join(original);
      }

      return output;
    } catch (cause) {
      throw new ZeLaravelError({
        code: "ZL015",
        message: `Template rendering failed${options.sourceLabel ? ` for ${options.sourceLabel}` : ""}.`,
        cause,
        resolution: "Check template syntax and ensure all required template variables are provided.",
      });
    }
  }
}

function resolveDotPath(obj: Record<string, unknown>, dotPath: string): unknown {
  const parts = dotPath.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}
