import fs from "node:fs";
import path from "node:path";
import { ZeLaravelError } from "../../core/errors.js";
import { assertSafeRelativePath, normalizePosixPath } from "../../utils/path-security.js";
import type { RouteDeclaration } from "../../validators/manifest.validator.js";

export class RouteIntegrator {
  public validate(projectRoot: string, decl: RouteDeclaration): void {
    assertSafeRelativePath(decl.file, "routes.file");
    const targetFileNorm = normalizePosixPath(decl.file);

    // Check duplicate route names within declaration
    const localNames = new Set<string>();
    const prefixName = decl.group?.name ?? "";

    for (const item of decl.items) {
      if (item.uri.includes("..")) {
        throw new ZeLaravelError({
          code: "ZL009",
          message: `Invalid route URI "${item.uri}": contains path traversal.`,
        });
      }
      const fullName = `${prefixName}${item.name}`;
      if (localNames.has(fullName)) {
        throw new ZeLaravelError({
          code: "ZL009",
          message: `Duplicate route name "${fullName}" declared in ${decl.file}.`,
          resolution: "Ensure every route item has a unique name.",
        });
      }
      localNames.add(fullName);
    }

    // Check conflicts against other route files in routes/zeleravel/
    const zeRoutesDir = path.join(projectRoot, "routes", "zeleravel");
    if (fs.existsSync(zeRoutesDir)) {
      const files = fs.readdirSync(zeRoutesDir).filter((f) => f.endsWith(".php"));
      for (const file of files) {
        const rel = normalizePosixPath(`routes/zeleravel/${file}`);
        if (rel === targetFileNorm) continue;

        const content = fs.readFileSync(path.join(zeRoutesDir, file), "utf8");
        const groupNameMatch = content.match(/->name\(\s*['"]([^'"]+)['"]\s*\)/);
        const existingGroupPrefix = groupNameMatch?.[1] ?? "";

        for (const m of content.matchAll(/->name\(\s*['"]([^'"]+)['"]\s*\)/g)) {
          const candidate = m[1];
          const fullExisting =
            candidate === existingGroupPrefix
              ? candidate
              : `${existingGroupPrefix}${candidate}`;
          if (localNames.has(fullExisting)) {
            throw new ZeLaravelError({
              code: "ZL009",
              message: `Route name conflict: "${fullExisting}" is already defined in ${rel}.`,
              details: { existingFile: rel, conflictingFile: targetFileNorm },
              resolution: "Choose a different route group name prefix or route name.",
            });
          }
        }
      }
    }
  }

  public generateRouteFilePhp(decl: RouteDeclaration): string {
    const controllerImports = new Set<string>();
    const routeLines: string[] = [];

    for (const item of decl.items) {
      if (item.method === "RESOURCE") {
        const ctrlShort = item.action.split("\\").pop() ?? item.action;
        const fqcn = item.action.includes("\\")
          ? item.action
          : `App\\Http\\Controllers\\${item.action}`;
        controllerImports.add(fqcn);
        routeLines.push(
          `    Route::resource('${item.uri}', ${ctrlShort}::class);`
        );
        continue;
      }

      const [ctrlRaw, methodRaw] = item.action.split("@");
      const ctrlShort = ctrlRaw.split("\\").pop() ?? ctrlRaw;
      const fqcn = ctrlRaw.includes("\\")
        ? ctrlRaw
        : `App\\Http\\Controllers\\${ctrlRaw}`;
      controllerImports.add(fqcn);

      const httpMethod = item.method.toLowerCase();
      const actionExpr = methodRaw
        ? `[${ctrlShort}::class, '${methodRaw}']`
        : `${ctrlShort}::class`;

      let line = `    Route::${httpMethod}('${item.uri}', ${actionExpr})->name('${item.name}')`;
      if (item.middleware && item.middleware.length > 0) {
        const mw = item.middleware.map((m) => `'${m}'`).join(", ");
        line += `->middleware([${mw}])`;
      }
      routeLines.push(`${line};`);
    }

    const importsPhp = [
      "use Illuminate\\Support\\Facades\\Route;",
      ...Array.from(controllerImports)
        .sort()
        .map((c) => `use ${c};`),
    ].join("\n");

    const groupChain: string[] = [];
    if (decl.group?.middleware && decl.group.middleware.length > 0) {
      const mw = decl.group.middleware.map((m) => `'${m}'`).join(", ");
      groupChain.push(`middleware([${mw}])`);
    }
    if (decl.group?.prefix) {
      groupChain.push(`prefix('${decl.group.prefix}')`);
    }
    if (decl.group?.name) {
      groupChain.push(`name('${decl.group.name}')`);
    }

    if (groupChain.length === 0) {
      return `<?php\n\n${importsPhp}\n\n${routeLines.map((l) => l.trim()).join("\n")}\n`;
    }

    const chainStr = `Route::${groupChain.join("\n    ->")}\n    ->group(function () {`;

    return `<?php

${importsPhp}

${chainStr}
${routeLines.join("\n")}
});
`;
  }
}
