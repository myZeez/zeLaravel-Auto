import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "../src/core/application.js";
import { resolveInventoryRoot } from "../src/core/context.js";
import { ExitCode, ZeLaravelError } from "../src/core/errors.js";
import { InstallationEngine } from "../src/engines/installation/installation.engine.js";
import { InventoryManager } from "../src/managers/inventory.manager.js";
import { ProjectManager } from "../src/managers/project.manager.js";

describe("zeLaravel CLI End-to-End Workflows", () => {
  let tmpWorkspace: string;
  let projectDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tmpWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), "ze-e2e-"));
    projectDir = path.join(tmpWorkspace, "demo-app");
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    errSpy.mockRestore();
    fs.rmSync(tmpWorkspace, { recursive: true, force: true });
  });

  async function execZe(args: string[], cwd = projectDir): Promise<{ code: number; stdout: string; stderr: string }> {
    logSpy.mockClear();
    errSpy.mockClear();
    const code = await runCli(["node", "ze", ...args], {
      cwd,
      noInteraction: true,
      noBanner: true,
      noColor: true,
      inventoryPath: resolveInventoryRoot(),
    });
    const stdout = logSpy.mock.calls.map((c) => c.join(" ")).join("\n");
    const stderr = errSpy.mock.calls.map((c) => c.join(" ")).join("\n");
    return { code, stdout, stderr };
  }

  it("executes full lifecycle: create -> list/search/show -> add (dry-run & real) -> conflict -> remove protection -> crud -> db -> page -> theme -> doctor", async () => {
    // 1. Create project (--no-install scaffolds Laravel 12 structure cleanly without network)
    const createRes = await execZe(
      ["create", "demo-app", "--no-install", "--database", "mysql", "--json"],
      tmpWorkspace
    );
    expect(createRes.code).toBe(ExitCode.SUCCESS);
    const createJson = JSON.parse(createRes.stdout);
    expect(createJson.success).toBe(true);
    expect(fs.existsSync(path.join(projectDir, ".zeleravel/project.json"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "resources/css/zeleravel-theme.css"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "resources/js/app.js"))).toBe(true);

    // 2. Inventory list, search, show in --json mode
    const listRes = await execZe(["list", "--json"]);
    expect(listRes.code).toBe(ExitCode.SUCCESS);
    const listJson = JSON.parse(listRes.stdout);
    expect(listJson.data.inventory.length).toBeGreaterThanOrEqual(25);

    const searchRes = await execZe(["search", "dashboard", "--json"]);
    expect(searchRes.code).toBe(ExitCode.SUCCESS);
    const searchJson = JSON.parse(searchRes.stdout);
    expect(searchJson.data.results.some((r: { id: string }) => r.id === "template.admin")).toBe(true);

    const showRes = await execZe(["show", "module.article", "--json"]);
    expect(showRes.code).toBe(ExitCode.SUCCESS);
    expect(JSON.parse(showRes.stdout).data.manifest.id).toBe("module.article");

    // 3. Dry-run add module.article -> ZERO changes written!
    const dryRes = await execZe(["add", "module.article", "--dry-run", "--json"]);
    expect(dryRes.code).toBe(ExitCode.SUCCESS);
    expect(JSON.parse(dryRes.stdout).data.dryRun).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Models/Article.php"))).toBe(false);

    // 4. Real install of module.article (ui.button & ui.input already installed by create's auth module — should NOT be reinstalled!)
    const addRes = await execZe(["add", "module.article", "--json"]);
    expect(addRes.code).toBe(ExitCode.SUCCESS);
    const addJson = JSON.parse(addRes.stdout);
    expect(addJson.data.installed).toContain("module.article");
    expect(addJson.data.installed).toContain("layout.admin");
    expect(addJson.data.installed).toContain("ui.table");
    expect(addJson.data.installed).not.toContain("ui.button");
    expect(fs.existsSync(path.join(projectDir, "resources/views/components/ui/button.blade.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Models/Article.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Models/Category.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/DataProviders/ArticleDataProvider.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "routes/zeleravel/articles.php"))).toBe(true);
    expect(fs.readFileSync(path.join(projectDir, "routes/web.php"), "utf8")).toContain(
      "[zeleravel:routes:start]"
    );

    // 5. File conflict protection & transaction rollback on modified managed file
    const btnPath = path.join(projectDir, "resources/views/components/ui/button.blade.php");
    const userEditMarker = "<!-- USER CUSTOMIZATION -->";
    fs.appendFileSync(btnPath, `\n${userEditMarker}\n`, "utf8");

    const conflictRes = await execZe(["add", "ui.button", "--json"]);
    expect(conflictRes.code).toBe(ExitCode.FILE_CONFLICT);
    expect(JSON.parse(conflictRes.stderr).error.code).toBe("ZL006");
    // Verify user edit remained intact after rollback
    expect(fs.readFileSync(btnPath, "utf8")).toContain(userEditMarker);

    // 6. Dependency protection when removing shared dependency
    const blockedRemove = await execZe(["remove", "ui.button", "--json"]);
    expect(blockedRemove.code).toBe(ExitCode.DEPENDENCY_ERROR);
    expect(JSON.parse(blockedRemove.stderr).error.code).toBe("ZL004");

    // 7. CRUD generator
    const crudRes = await execZe([
      "make:crud",
      "Product",
      "--fields",
      "name:string,price:decimal,description:text:nullable",
      "--json",
    ]);
    expect(crudRes.code).toBe(ExitCode.SUCCESS);
    expect(fs.existsSync(path.join(projectDir, "app/Models/Product.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Http/Controllers/ProductController.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Http/Requests/ProductRequest.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "resources/views/products/index.blade.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "routes/zeleravel/products.php"))).toBe(true);

    // 8. Database commands: create, relation, inspect
    const dbCreateRes = await execZe([
      "db",
      "create",
      "invoices",
      "--columns",
      "code:string,amount:decimal",
      "--json",
    ]);
    expect(dbCreateRes.code).toBe(ExitCode.SUCCESS);

    // Create User model stub so db relation can inject hasMany
    fs.writeFileSync(
      path.join(projectDir, "app/Models/User.php"),
      `<?php\n\nnamespace App\\Models;\n\nuse Illuminate\\Foundation\\Auth\\User as Authenticatable;\n\nclass User extends Authenticatable\n{\n}\n`,
      "utf8"
    );
    const relRes = await execZe(["db", "relation", "User", "hasMany", "Product", "--json"]);
    expect(relRes.code).toBe(ExitCode.SUCCESS);
    expect(fs.readFileSync(path.join(projectDir, "app/Models/User.php"), "utf8")).toContain(
      "public function products()"
    );

    const inspectRes = await execZe(["db", "inspect", "--json"]);
    expect(inspectRes.code).toBe(ExitCode.SUCCESS);
    const inspectJson = JSON.parse(inspectRes.stdout);
    expect(inspectJson.data.tables.some((t: { name: string }) => t.name === "articles")).toBe(true);
    expect(inspectJson.data.tables.some((t: { name: string }) => t.name === "products")).toBe(true);
    expect(inspectJson.data.tables.some((t: { name: string }) => t.name === "invoices")).toBe(true);

    // 9. Page Builder: create -> add sections -> preview -> build (with Data Provider binding!)
    expect((await execZe(["page", "create", "landing", "--layout", "layout.public", "--json"])).code).toBe(ExitCode.SUCCESS);
    expect((await execZe(["page", "add", "landing", "section.hero.minimal", "--json"])).code).toBe(ExitCode.SUCCESS);
    expect((await execZe(["page", "add", "landing", "section.latest-news", "--json"])).code).toBe(ExitCode.SUCCESS);

    const previewRes = await execZe(["page", "preview", "landing", "--json"]);
    expect(previewRes.code).toBe(ExitCode.SUCCESS);
    expect(JSON.parse(previewRes.stdout).data.totalSections).toBe(2);

    const buildRes = await execZe(["page", "build", "landing", "--json"]);
    expect(buildRes.code).toBe(ExitCode.SUCCESS);
    expect(fs.existsSync(path.join(projectDir, "resources/views/pages/landing.blade.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/Http/Controllers/Pages/LandingPageController.php"))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, "app/DataProviders/LatestNewsProvider.php"))).toBe(true);
    expect(fs.readFileSync(path.join(projectDir, "resources/views/pages/landing.blade.php"), "utf8")).toContain(
      ":items=\"$latestArticles\""
    );

    // 10. Theme engine: list, apply, create custom
    expect((await execZe(["theme", "apply", "emerald", "--json"])).code).toBe(ExitCode.SUCCESS);
    expect(fs.readFileSync(path.join(projectDir, "resources/css/zeleravel-theme.css"), "utf8")).toContain(
      "#059669"
    );
    expect((await execZe(["theme", "create", "corporate", "--primary", "#0F766E", "--json"])).code).toBe(ExitCode.SUCCESS);
    expect((await execZe(["theme", "apply", "corporate", "--json"])).code).toBe(ExitCode.SUCCESS);
    expect(fs.readFileSync(path.join(projectDir, "resources/css/zeleravel-theme.css"), "utf8")).toContain(
      "#0F766E"
    );

    // 11. Config & Doctor & Info
    expect((await execZe(["config", "set", "theme", "violet", "--json"])).code).toBe(ExitCode.SUCCESS);
    const getCfg = await execZe(["config", "get", "theme", "--json"]);
    expect(JSON.parse(getCfg.stdout).data.value).toBe("violet");

    const infoRes = await execZe(["info", "--json"]);
    expect(infoRes.code).toBe(ExitCode.SUCCESS);
    expect(JSON.parse(infoRes.stdout).data.installed.total).toBeGreaterThan(5);

    const doctorRes = await execZe(["doctor", "--json"]);
    expect(doctorRes.code).toBe(ExitCode.SUCCESS);
    expect(JSON.parse(doctorRes.stdout).data.checks.length).toBeGreaterThan(5);
  });

  it("protects migrations and user-modified files when removing a module", async () => {
    const createRes = await execZe(["create", "demo-app", "--no-install", "--no-auth"], tmpWorkspace);
    expect(createRes.code).toBe(ExitCode.SUCCESS);

    const inv = new InventoryManager(resolveInventoryRoot());
    const engine = new InstallationEngine(inv);
    const installRes = await engine.install(projectDir, ["module.article"]);
    expect(installRes.generatedMigrations.length).toBe(2);

    // Modify one controller manually
    const ctrlPath = path.join(projectDir, "app/Http/Controllers/ArticleController.php");
    fs.appendFileSync(ctrlPath, "\n// user tweak\n", "utf8");

    const removeRes = await engine.remove(projectDir, "module.article");
    // Unchanged views removed, modified controller & migrations preserved!
    expect(removeRes.removedFiles).toContain("resources/views/articles/index.blade.php");
    expect(removeRes.preservedFiles.some((p) => p.path === "app/Http/Controllers/ArticleController.php" && p.reason === "modified_by_user")).toBe(true);
    expect(removeRes.preservedFiles.some((p) => p.reason === "migration_protected")).toBe(true);
    expect(fs.existsSync(ctrlPath)).toBe(true);

    // Uninstalled from installed.json
    const pm = new ProjectManager();
    expect(pm.readInstalledRegistry(projectDir).inventory["module.article"]).toBeUndefined();
  });

  it("rejects commands outside a Laravel project with ZL010", async () => {
    const res = await execZe(["info", "--json"], tmpWorkspace);
    expect(res.code).toBe(ExitCode.ENVIRONMENT_ERROR);
    expect(JSON.parse(res.stderr).error.code).toBe("ZL010");
  });

  it("rejects unknown inventory with ZL002", async () => {
    const inv = new InventoryManager(resolveInventoryRoot());
    try {
      inv.require("module.does-not-exist");
      expect.unreachable("Should throw ZL002");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL002");
    }
  });
});
