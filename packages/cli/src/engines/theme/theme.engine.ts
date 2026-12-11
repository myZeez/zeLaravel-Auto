import fs from "node:fs";
import path from "node:path";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { InventoryManager } from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { resolveSafePath } from "../../utils/path-security.js";
import { toKebabCase, toTitleCase } from "../../utils/strings.js";
import type { ThemeDeclaration } from "../../validators/manifest.validator.js";
import type { TransactionSession } from "../installation/transaction.manager.js";

export interface BuiltinThemePreset {
  id: string;
  key: string;
  name: string;
  tokens: {
    colors: Record<string, string>;
    radius: Record<string, string>;
    spacing: Record<string, string>;
    typography: Record<string, string>;
  };
}

export const BUILTIN_THEMES: Record<string, BuiltinThemePreset> = {
  blue: {
    id: "theme.default",
    key: "blue",
    name: "Blue Default",
    tokens: {
      colors: {
        primary: "#2563EB",
        primary_hover: "#1D4ED8",
        secondary: "#475569",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
  emerald: {
    id: "theme.emerald",
    key: "emerald",
    name: "Emerald",
    tokens: {
      colors: {
        primary: "#059669",
        primary_hover: "#047857",
        secondary: "#475569",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
  violet: {
    id: "theme.violet",
    key: "violet",
    name: "Violet",
    tokens: {
      colors: {
        primary: "#7C3AED",
        primary_hover: "#6D28D9",
        secondary: "#475569",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
  slate: {
    id: "theme.slate",
    key: "slate",
    name: "Slate",
    tokens: {
      colors: {
        primary: "#334155",
        primary_hover: "#1E293B",
        secondary: "#64748B",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
  rose: {
    id: "theme.rose",
    key: "rose",
    name: "Rose",
    tokens: {
      colors: {
        primary: "#E11D48",
        primary_hover: "#BE123C",
        secondary: "#475569",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
  amber: {
    id: "theme.amber",
    key: "amber",
    name: "Amber",
    tokens: {
      colors: {
        primary: "#D97706",
        primary_hover: "#B45309",
        secondary: "#475569",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        text_muted: "#64748B",
        border: "#E2E8F0",
      },
      radius: { sm: "6px", md: "8px", lg: "12px" },
      spacing: { sm: "8px", md: "16px", lg: "24px" },
      typography: { font_family: "Inter, ui-sans-serif, system-ui, sans-serif" },
    },
  },
};

export class ThemeEngine {
  constructor(
    private readonly inventoryManager: InventoryManager,
    private readonly projectManager = new ProjectManager(),
    private readonly adapterRegistry = new LaravelAdapterRegistry()
  ) {}

  public listThemes(projectRoot?: string): Array<{ id: string; name: string; source: string }> {
    const results = new Map<string, { id: string; name: string; source: string }>();

    for (const preset of Object.values(BUILTIN_THEMES)) {
      results.set(preset.id, { id: preset.id, name: preset.name, source: "builtin" });
    }

    for (const entry of this.inventoryManager.list({ type: "theme" })) {
      results.set(entry.manifest.id, {
        id: entry.manifest.id,
        name: entry.manifest.name,
        source: "inventory",
      });
    }

    if (projectRoot) {
      const customDir = path.join(this.projectManager.getMetadataDir(projectRoot), "themes");
      if (fs.existsSync(customDir)) {
        for (const file of fs.readdirSync(customDir).filter((f) => f.endsWith(".json"))) {
          try {
            const parsed = JSON.parse(
              fs.readFileSync(path.join(customDir, file), "utf8")
            ) as ThemeDeclaration;
            results.set(parsed.id, {
              id: parsed.id,
              name: parsed.name,
              source: "custom",
            });
          } catch {
            // Skip malformed custom theme
          }
        }
      }
    }

    return Array.from(results.values());
  }

  public resolveTheme(themeRef: string, projectRoot?: string): ThemeDeclaration {
    const normalized = themeRef.trim().toLowerCase();

    // Direct preset key (e.g. "blue", "emerald")
    if (BUILTIN_THEMES[normalized]) {
      const p = BUILTIN_THEMES[normalized];
      return { id: p.id, name: p.name, dark_mode: true, tokens: { ...p.tokens, shadows: {} } };
    }

    // Check custom themes inside project
    if (projectRoot) {
      const customName = normalized.replace(/^theme\./, "");
      const customPath = path.join(
        this.projectManager.getMetadataDir(projectRoot),
        "themes",
        `${customName}.json`
      );
      if (fs.existsSync(customPath)) {
        return JSON.parse(fs.readFileSync(customPath, "utf8")) as ThemeDeclaration;
      }
    }

    // Check inventory themes
    const invId = normalized.startsWith("theme.") ? normalized : `theme.${normalized}`;
    const invEntry = this.inventoryManager.get(invId);
    if (invEntry?.manifest.theme) {
      return invEntry.manifest.theme;
    }

    // Check preset by full id
    const byId = Object.values(BUILTIN_THEMES).find((t) => t.id === invId);
    if (byId) {
      return { id: byId.id, name: byId.name, dark_mode: true, tokens: { ...byId.tokens, shadows: {} } };
    }

    throw new ZeLaravelError({
      code: "ZL002",
      message: `Theme "${themeRef}" was not found.`,
      details: { availableThemes: Object.keys(BUILTIN_THEMES) },
      resolution: `Run "ze theme list" to view available themes.`,
    });
  }

  public generateThemeCss(theme: ThemeDeclaration): string {
    const colorVars = Object.entries(theme.tokens.colors)
      .map(([k, v]) => `  --ze-color-${toKebabCase(k)}: ${v};`)
      .join("\n");

    const radiusVars = Object.entries(theme.tokens.radius ?? {})
      .map(([k, v]) => `  --ze-radius-${toKebabCase(k)}: ${v};`)
      .join("\n");

    const spacingVars = Object.entries(theme.tokens.spacing ?? {})
      .map(([k, v]) => `  --ze-spacing-${toKebabCase(k)}: ${v};`)
      .join("\n");

    const fontFamily =
      theme.tokens.typography?.font_family ??
      "Inter, ui-sans-serif, system-ui, sans-serif";

    const darkBlock =
      theme.dark_mode !== false
        ? `
.dark {
  --ze-color-background: #0F172A;
  --ze-color-surface: #1E293B;
  --ze-color-text: #F8FAFC;
  --ze-color-text-muted: #94A3B8;
  --ze-color-border: #334155;
}
`
        : "";

    return `/* Generated by zeLaravel CLI — Theme: ${theme.name} (${theme.id}) */
:root {
${colorVars}
${radiusVars}
${spacingVars}
  --ze-font-sans: ${fontFamily};
}
${darkBlock}
@theme inline {
  --color-ze-primary: var(--ze-color-primary);
  --color-ze-primary-hover: var(--ze-color-primary-hover, var(--ze-color-primary));
  --color-ze-secondary: var(--ze-color-secondary);
  --color-ze-background: var(--ze-color-background);
  --color-ze-surface: var(--ze-color-surface);
  --color-ze-text: var(--ze-color-text);
  --color-ze-border: var(--ze-color-border);
  --font-sans: var(--ze-font-sans);
}
`;
  }

  public applyTheme(
    projectRoot: string,
    themeRef: string,
    options: { dryRun?: boolean; tx?: TransactionSession } = {}
  ): { theme: ThemeDeclaration; cssPath: string; cssContent: string } {
    const theme = this.resolveTheme(themeRef, projectRoot);
    const cssContent = this.generateThemeCss(theme);
    const cssRel = "resources/css/zeleravel-theme.css";

    if (!options.dryRun) {
      const absPath = resolveSafePath(projectRoot, cssRel);
      if (fs.existsSync(absPath)) {
        options.tx?.backupIfExists(cssRel);
      } else {
        options.tx?.trackCreated(cssRel);
      }
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, cssContent, "utf8");

      const meta = this.projectManager.ensureInitialized(projectRoot);
      const adapter = this.adapterRegistry.resolve(meta.framework.version);
      adapter.configureTailwind(projectRoot, "./zeleravel-theme.css", options.tx);

      meta.theme = theme.id;
      this.projectManager.writeProjectMetadata(projectRoot, meta);
    }

    return { theme, cssPath: cssRel, cssContent };
  }

  public createCustomTheme(
    projectRoot: string,
    name: string,
    overrides: { primary?: string; secondary?: string; fontFamily?: string } = {}
  ): { theme: ThemeDeclaration; filePath: string } {
    const slug = toKebabCase(name);
    if (!slug) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid theme name "${name}".`,
      });
    }

    const base = BUILTIN_THEMES.blue;
    const theme: ThemeDeclaration = {
      id: `theme.${slug}`,
      name: toTitleCase(name),
      dark_mode: true,
      tokens: {
        colors: {
          ...base.tokens.colors,
          ...(overrides.primary ? { primary: overrides.primary } : {}),
          ...(overrides.secondary ? { secondary: overrides.secondary } : {}),
        },
        radius: { ...base.tokens.radius },
        spacing: { ...base.tokens.spacing },
        typography: {
          font_family: overrides.fontFamily ?? base.tokens.typography.font_family,
        },
        shadows: {},
      },
    };

    const customDir = path.join(this.projectManager.getMetadataDir(projectRoot), "themes");
    fs.mkdirSync(customDir, { recursive: true });
    const filePath = path.join(customDir, `${slug}.json`);
    fs.writeFileSync(filePath, JSON.stringify(theme, null, 2) + "\n", "utf8");

    return { theme, filePath };
  }
}
