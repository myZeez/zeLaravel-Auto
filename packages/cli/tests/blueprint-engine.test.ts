import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execa } from "execa";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveInventoryRoot } from "../src/core/context.js";
import {
  BlueprintEngine,
  defaultLandingBlocks,
} from "../src/engines/blueprint/blueprint.engine.js";
import { InventoryManager } from "../src/managers/inventory.manager.js";

describe("BlueprintEngine — Full-Stack Setup, Landing CMS, Admin & PHP Lint", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ze-blueprint-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("generates full Landing + Admin CMS + Auth + CRUD project with valid PHP syntax and replaces default welcome route", async () => {
    const inv = new InventoryManager(resolveInventoryRoot());
    const engine = new BlueprintEngine(inv);

    const res = await engine.build({
      projectName: "portal-app",
      parentDir: tmpDir,
      siteTitle: "Portal App",
      laravelVersion: "12",
      theme: "emerald",
      noInstall: true,
      entryPoint: "landing",
      database: {
        driver: "mysql",
        host: "127.0.0.1",
        port: "3306",
        database: "portal_cms_db",
        username: "devuser",
        password: "secret",
        createDatabaseIfMissing: false,
        runMigrations: false,
      },
      auth: {
        enabled: true,
        allowRegistration: true,
        seedAdmin: true,
        adminName: "Super Admin",
        adminEmail: "admin@portal.test",
        adminPassword: "password123",
      },
      landing: {
        enabled: true,
        blocks: defaultLandingBlocks("Portal App"),
      },
      admin: {
        enabled: true,
        manageUsers: true,
        manageLandingContent: true,
        manageArticles: true,
        widgets: ["kpi-stats", "quick-actions", "recent-users"],
      },
      cruds: [
        {
          name: "Product",
          showInAdmin: true,
          api: false,
          fields: [
            { name: "name", type: "string", required: true },
            { name: "price", type: "decimal", required: true },
          ],
        },
      ],
    });

    const root = res.projectPath;

    // 1. .env database configuration
    const envText = fs.readFileSync(path.join(root, ".env"), "utf8");
    expect(envText).toContain("DB_CONNECTION=mysql");
    expect(envText).toContain("DB_DATABASE=portal_cms_db");
    expect(envText).toContain("DB_USERNAME=devuser");

    // 2. Entry route "/" replaces Laravel default welcome screen
    const webPhp = fs.readFileSync(path.join(root, "routes/web.php"), "utf8");
    expect(webPhp).toContain("LandingPageController::class");
    expect(webPhp).not.toContain("view('welcome')");

    // 3. Auth route defines canonical ->name('login')
    const authPhp = fs.readFileSync(path.join(root, "routes/zeleravel/auth.php"), "utf8");
    expect(authPhp).toContain("->name('login')");

    // 4. Landing CMS + Admin + CRUD files exist
    expect(fs.existsSync(path.join(root, "database/migrations/2026_01_01_000100_create_landing_sections_table.php"))).toBe(true);
    expect(fs.existsSync(path.join(root, "app/Models/LandingSection.php"))).toBe(true);
    expect(fs.existsSync(path.join(root, "database/seeders/LandingSectionSeeder.php"))).toBe(true);
    expect(fs.existsSync(path.join(root, "app/Http/Controllers/Admin/LandingManagerController.php"))).toBe(true);
    expect(fs.existsSync(path.join(root, "resources/views/landing.blade.php"))).toBe(true);
    expect(fs.existsSync(path.join(root, "app/Models/Product.php"))).toBe(true);
    expect(res.crudsGenerated).toContain("Product");

    // 5. Real PHP syntax check (`php -l`) on every generated .php file (excluding .blade.php)
    const phpFiles = res.generatedFiles.filter(
      (f) => f.endsWith(".php") && !f.endsWith(".blade.php")
    );
    expect(phpFiles.length).toBeGreaterThan(10);

    for (const rel of phpFiles) {
      const check = await execa("php", ["-l", path.join(root, rel)], { reject: false });
      expect(check.exitCode, `PHP syntax error in ${rel}: ${check.stderr || check.stdout}`).toBe(0);
    }
  });

  it("wires root route (/) straight to login when entryPoint is 'login'", async () => {
    const inv = new InventoryManager(resolveInventoryRoot());
    const engine = new BlueprintEngine(inv);

    const res = await engine.build({
      projectName: "internal-admin",
      parentDir: tmpDir,
      laravelVersion: "12",
      theme: "slate",
      noInstall: true,
      entryPoint: "login",
      database: {
        driver: "sqlite",
        host: "127.0.0.1",
        port: "3306",
        database: "internal_admin",
        username: "root",
        password: "",
        createDatabaseIfMissing: false,
        runMigrations: false,
      },
      auth: {
        enabled: true,
        allowRegistration: false,
        seedAdmin: true,
        adminName: "Admin",
        adminEmail: "admin@internal.test",
        adminPassword: "password",
      },
      landing: { enabled: false, blocks: [] },
      admin: {
        enabled: true,
        manageUsers: true,
        manageLandingContent: false,
        manageArticles: false,
        widgets: ["kpi-stats", "recent-users"],
      },
      cruds: [],
    });

    const webPhp = fs.readFileSync(path.join(res.projectPath, "routes/web.php"), "utf8");
    expect(webPhp).toContain("redirect()->route('login')");
    expect(webPhp).not.toContain("view('welcome')");
  });
});
