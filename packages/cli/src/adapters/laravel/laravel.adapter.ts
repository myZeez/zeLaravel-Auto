import fs from "node:fs";
import path from "node:path";
import semver from "semver";
import { ZeLaravelError } from "../../core/errors.js";
import type { TransactionSession } from "../../engines/installation/transaction.manager.js";

export interface LaravelAdapter {
  readonly name: string;
  readonly supportedRange: string;
  supports(laravelVersion: string): boolean;
  getRoutesDirectory(): string;
  registerModularRouteLoader(projectRoot: string, tx?: TransactionSession): boolean;
  configureTailwind(projectRoot: string, themeImportFile?: string, tx?: TransactionSession): void;
  configureAlpine(projectRoot: string, tx?: TransactionSession): void;
}

const ROUTE_LOADER_MARKER_START = "// [zeleravel:routes:start]";
const ROUTE_LOADER_MARKER_END = "// [zeleravel:routes:end]";

const ROUTE_LOADER_SNIPPET = `${ROUTE_LOADER_MARKER_START}
if (is_dir(__DIR__ . '/zeleravel')) {
    foreach (glob(__DIR__ . '/zeleravel/*.php') as $zeRouteFile) {
        require $zeRouteFile;
    }
}
${ROUTE_LOADER_MARKER_END}`;

export class Laravel12Adapter implements LaravelAdapter {
  public readonly name = "Laravel 12+ Adapter";
  public readonly supportedRange = ">=12.0.0 <14.0.0";

  public supports(laravelVersion: string): boolean {
    const coerced = semver.coerce(laravelVersion);
    if (!coerced) return false;
    return semver.satisfies(coerced, this.supportedRange);
  }

  public getRoutesDirectory(): string {
    return "routes/zeleravel";
  }

  public registerModularRouteLoader(
    projectRoot: string,
    tx?: TransactionSession
  ): boolean {
    const webRoutesRel = "routes/web.php";
    const webRoutesAbs = path.join(projectRoot, webRoutesRel);

    if (!fs.existsSync(webRoutesAbs)) {
      fs.mkdirSync(path.dirname(webRoutesAbs), { recursive: true });
      tx?.trackCreated(webRoutesRel);
      fs.writeFileSync(
        webRoutesAbs,
        `<?php\n\nuse Illuminate\\Support\\Facades\\Route;\n\n${ROUTE_LOADER_SNIPPET}\n`,
        "utf8"
      );
      return true;
    }

    const current = fs.readFileSync(webRoutesAbs, "utf8");
    if (current.includes(ROUTE_LOADER_MARKER_START)) {
      return false;
    }

    tx?.backupIfExists(webRoutesRel);
    const updated = `${current.trimEnd()}\n\n${ROUTE_LOADER_SNIPPET}\n`;
    fs.writeFileSync(webRoutesAbs, updated, "utf8");
    return true;
  }

  public configureTailwind(
    projectRoot: string,
    themeImportFile = "./zeleravel-theme.css",
    tx?: TransactionSession
  ): void {
    const appCssRel = "resources/css/app.css";
    const appCssAbs = path.join(projectRoot, appCssRel);
    const importLine = `@import "${themeImportFile}";`;

    if (!fs.existsSync(appCssAbs)) {
      fs.mkdirSync(path.dirname(appCssAbs), { recursive: true });
      tx?.trackCreated(appCssRel);
      fs.writeFileSync(
        appCssAbs,
        `@import "tailwindcss";\n${importLine}\n`,
        "utf8"
      );
      return;
    }

    let content = fs.readFileSync(appCssAbs, "utf8");
    let changed = false;

    if (!content.includes('@import "tailwindcss"') && !content.includes("@import 'tailwindcss'")) {
      content = `@import "tailwindcss";\n${content}`;
      changed = true;
    }

    if (!content.includes(importLine)) {
      content = `${content.trimEnd()}\n${importLine}\n`;
      changed = true;
    }

    if (changed) {
      tx?.backupIfExists(appCssRel);
      fs.writeFileSync(appCssAbs, content, "utf8");
    }
  }

  public configureAlpine(projectRoot: string, tx?: TransactionSession): void {
    const appJsRel = "resources/js/app.js";
    const appJsAbs = path.join(projectRoot, appJsRel);

    const alpineBlock = `// [zeleravel:alpine:start]
import Alpine from 'alpinejs';
window.Alpine = Alpine;
Alpine.start();
// [zeleravel:alpine:end]`;

    if (!fs.existsSync(appJsAbs)) {
      fs.mkdirSync(path.dirname(appJsAbs), { recursive: true });
      tx?.trackCreated(appJsRel);
      fs.writeFileSync(appJsAbs, `import './bootstrap';\n\n${alpineBlock}\n`, "utf8");
      return;
    }

    const current = fs.readFileSync(appJsAbs, "utf8");
    if (current.includes("alpinejs") || current.includes("[zeleravel:alpine:start]")) {
      return;
    }

    tx?.backupIfExists(appJsRel);
    fs.writeFileSync(appJsAbs, `${current.trimEnd()}\n\n${alpineBlock}\n`, "utf8");
  }
}

export class LaravelAdapterRegistry {
  private readonly adapters: LaravelAdapter[] = [new Laravel12Adapter()];

  public resolve(laravelVersion: string): LaravelAdapter {
    for (const adapter of this.adapters) {
      if (adapter.supports(laravelVersion)) {
        return adapter;
      }
    }
    throw new ZeLaravelError({
      code: "ZL003",
      message: `Laravel version "${laravelVersion}" is not currently supported by zeLaravel CLI.`,
      details: {
        detectedVersion: laravelVersion,
        supportedVersions: this.adapters.map((a) => `${a.name} (${a.supportedRange})`),
      },
      resolution: "Upgrade your project to Laravel 12.x or install a compatible Laravel adapter.",
    });
  }
}
