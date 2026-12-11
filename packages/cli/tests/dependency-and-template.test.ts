import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveInventoryRoot } from "../src/core/context.js";
import { ZeLaravelError } from "../src/core/errors.js";
import { DependencyEngine } from "../src/engines/dependency/dependency.engine.js";
import { TemplateEngine } from "../src/engines/template/template.engine.js";
import { InventoryManager } from "../src/managers/inventory.manager.js";

describe("DependencyEngine & TemplateEngine", () => {
  it("resolves dependencies topologically including capabilities", () => {
    const inv = new InventoryManager(resolveInventoryRoot());
    const depEngine = new DependencyEngine(inv);

    const res = depEngine.resolve(["module.article"], { inventory: {} }, {
      compatibility: { laravelVersion: "12.0.0", phpVersion: "8.3.0" },
    });

    const ids = res.orderedEntries.map((e) => e.manifest.id);
    // Dependencies must come BEFORE module.article
    expect(ids.indexOf("layout.admin")).toBeLessThan(ids.indexOf("module.article"));
    expect(ids.indexOf("ui.button")).toBeLessThan(ids.indexOf("module.article"));
    expect(ids.indexOf("module.authentication")).toBeLessThan(ids.indexOf("module.article"));
    expect(ids.indexOf("layout.auth")).toBeLessThan(ids.indexOf("module.authentication"));
    expect(ids[ids.length - 1]).toBe("module.article");
  });

  it("detects circular dependencies with ZL005", () => {
    const tmpInv = fs.mkdtempSync(path.join(os.tmpdir(), "ze-cycle-"));
    try {
      const makeManifest = (id: string, depId: string) => ({
        id,
        name: id,
        type: "module",
        version: "1.0.0",
        description: "Cycle test",
        compatibility: { zeleravel: "^1.0.0", laravel: "^12.0", php: "^8.2" },
        dependencies: {
          inventory: [{ id: depId, version: "^1.0.0" }],
          packages: [],
          capabilities: [],
        },
        files: [],
      });

      fs.mkdirSync(path.join(tmpInv, "a"), { recursive: true });
      fs.mkdirSync(path.join(tmpInv, "b"), { recursive: true });
      fs.writeFileSync(
        path.join(tmpInv, "a", "manifest.json"),
        JSON.stringify(makeManifest("module.alpha", "module.beta"))
      );
      fs.writeFileSync(
        path.join(tmpInv, "b", "manifest.json"),
        JSON.stringify(makeManifest("module.beta", "module.alpha"))
      );

      const inv = new InventoryManager(tmpInv);
      const depEngine = new DependencyEngine(inv);
      try {
        depEngine.resolve(["module.alpha"], { inventory: {} });
        expect.unreachable("Should detect cycle");
      } catch (err) {
        expect((err as ZeLaravelError).code).toBe("ZL005");
        expect((err as ZeLaravelError).message).toContain("module.alpha");
        expect((err as ZeLaravelError).message).toContain("module.beta");
      }
    } finally {
      fs.rmSync(tmpInv, { recursive: true, force: true });
    }
  });

  it("rejects missing dependency when --no-dependencies is set (ZL004)", () => {
    const inv = new InventoryManager(resolveInventoryRoot());
    const depEngine = new DependencyEngine(inv);
    try {
      depEngine.resolve(["module.article"], { inventory: {} }, { noDependencies: true });
      expect.unreachable("Should fail with ZL004");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL004");
    }
  });

  it("renders template variables while shielding Laravel Blade expressions", () => {
    const engine = new TemplateEngine();
    const tpl = `
<h1>{{ title }}</h1>
<p>[[ subtitle ]]</p>
@foreach ($articles as $article)
  <a href="{{ route('admin.articles.index') }}">{{ $article->title }}</a>
@endforeach
`;
    const rendered = engine.render(
      tpl,
      { title: "News", subtitle: "Latest updates" },
      { bladeSafe: true }
    );

    expect(rendered).toContain("<h1>News</h1>");
    expect(rendered).toContain("<p>Latest updates</p>");
    expect(rendered).toContain("{{ route('admin.articles.index') }}");
    expect(rendered).toContain("{{ $article->title }}");
  });
});
