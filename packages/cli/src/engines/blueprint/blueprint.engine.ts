import fs from "node:fs";
import path from "node:path";
import { execa } from "execa";
import { z } from "zod";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { EnvironmentManager } from "../../managers/environment.manager.js";
import { InventoryManager } from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import {
  isValidProjectName,
  pluralize,
  singularize,
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
  toTitleCase,
} from "../../utils/strings.js";
import { CrudGenerator, type FieldInput } from "../generator/crud.generator.js";
import { DatabaseEngine } from "../database/database.engine.js";
import { ThemeEngine } from "../theme/theme.engine.js";

export const LANDING_BLOCK_TYPES = [
  "hero-full-image",
  "hero-split",
  "hero-minimal",
  "picture-cards",
  "feature-cards",
  "stats-strip",
  "gallery",
  "latest-news",
  "cta-banner",
] as const;

export type LandingBlockType = (typeof LANDING_BLOCK_TYPES)[number];

export const ADMIN_WIDGET_TYPES = [
  "kpi-stats",
  "quick-actions",
  "recent-users",
  "landing-summary",
  "crud-overview",
] as const;

export type AdminWidgetType = (typeof ADMIN_WIDGET_TYPES)[number];

export const LandingCardItemSchema = z.object({
  title: z.string().default("Card Title"),
  description: z.string().default("Short description text."),
  imageUrl: z.string().optional().default(""),
  tag: z.string().optional().default(""),
  value: z.string().optional().default(""),
  linkText: z.string().optional().default(""),
  linkUrl: z.string().optional().default("#"),
});

export const LandingBlockSchema = z.object({
  id: z.string().min(1),
  type: z.enum(LANDING_BLOCK_TYPES),
  visible: z.boolean().default(true),
  title: z.string().default(""),
  subtitle: z.string().default(""),
  imageUrl: z.string().optional().default(""),
  overlayOpacity: z.number().min(0).max(90).optional().default(55),
  align: z.enum(["left", "center"]).optional().default("center"),
  columns: z.number().int().min(1).max(4).optional().default(3),
  ctaText: z.string().optional().default(""),
  ctaHref: z.string().optional().default("#"),
  secondaryCtaText: z.string().optional().default(""),
  secondaryCtaHref: z.string().optional().default("#"),
  items: z.array(LandingCardItemSchema).optional().default([]),
});

export const BlueprintCrudFieldSchema = z.object({
  name: z.string().min(1),
  type: z.string().default("string"),
  required: z.boolean().default(true),
});

export const BlueprintCrudSchema = z.object({
  name: z.string().min(1),
  fields: z.array(BlueprintCrudFieldSchema).min(1),
  showInAdmin: z.boolean().default(true),
  api: z.boolean().default(false),
});

export const BlueprintTableColumnSchema = z.object({
  name: z.string().min(1),
  type: z.string().default("string"),
  nullable: z.boolean().default(false),
});

export const BlueprintTableSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  label: z.string().optional(),
  system: z.boolean().default(false),
  softDeletes: z.boolean().default(false),
  columns: z.array(BlueprintTableColumnSchema).default([]),
});

export const BlueprintRelationSchema = z.object({
  id: z.string().min(1),
  fromTable: z.string().min(1),
  toTable: z.string().min(1),
  type: z.enum(["hasMany", "hasOne", "belongsToMany"]).default("hasMany"),
  foreignKey: z.string().optional(),
  onDelete: z.enum(["cascade", "set null", "restrict"]).default("cascade"),
});

export const BlueprintWireSchema = z.object({
  id: z.string().min(1),
  sourceZone: z.enum(["landing", "database", "admin"]),
  sourceId: z.string().min(1),
  targetZone: z.enum(["landing", "database", "admin"]),
  targetId: z.string().min(1),
  kind: z.enum(["relation", "data-binding", "admin-manage"]).default("data-binding"),
  relationType: z.enum(["hasMany", "hasOne", "belongsToMany"]).optional(),
  label: z.string().optional(),
});

export const ProjectBlueprintSchema = z.object({
  projectName: z.string().min(1),
  parentDir: z.string().min(1),
  siteTitle: z.string().optional(),
  laravelVersion: z.string().default("12"),
  theme: z.string().default("blue"),
  noInstall: z.boolean().default(false),
  entryPoint: z.enum(["landing", "login"]).default("landing"),
  database: z.object({
    driver: z.enum(["mysql", "sqlite", "pgsql"]).default("mysql"),
    host: z.string().default("127.0.0.1"),
    port: z.string().default("3306"),
    database: z.string().min(1),
    username: z.string().default("root"),
    password: z.string().default(""),
    createDatabaseIfMissing: z.boolean().default(true),
    runMigrations: z.boolean().default(true),
  }),
  auth: z.object({
    enabled: z.boolean().default(true),
    allowRegistration: z.boolean().default(true),
    seedAdmin: z.boolean().default(true),
    adminName: z.string().default("Administrator"),
    adminEmail: z.string().email().default("admin@example.com"),
    adminPassword: z.string().min(4).default("password"),
  }),
  landing: z.object({
    enabled: z.boolean().default(true),
    blocks: z.array(LandingBlockSchema).default([]),
  }),
  admin: z.object({
    enabled: z.boolean().default(true),
    manageUsers: z.boolean().default(true),
    manageLandingContent: z.boolean().default(true),
    manageArticles: z.boolean().default(false),
    widgets: z.array(z.enum(ADMIN_WIDGET_TYPES)).default([
      "kpi-stats",
      "quick-actions",
      "recent-users",
      "landing-summary",
    ]),
  }),
  cruds: z.array(BlueprintCrudSchema).default([]),
  tables: z.array(BlueprintTableSchema).default([]),
  relations: z.array(BlueprintRelationSchema).default([]),
  wires: z.array(BlueprintWireSchema).default([]),
  updateExisting: z.boolean().optional().default(false),
});

export type LandingBlock = z.infer<typeof LandingBlockSchema>;
export type BlueprintTable = z.infer<typeof BlueprintTableSchema>;
export type BlueprintRelation = z.infer<typeof BlueprintRelationSchema>;
export type BlueprintWire = z.infer<typeof BlueprintWireSchema>;
export type ProjectBlueprint = z.infer<typeof ProjectBlueprintSchema>;

export interface BlueprintBuildResult {
  mode: "created" | "updated";
  projectName: string;
  projectPath: string;
  entryPoint: "landing" | "login";
  databaseName: string;
  databaseDriver: string;
  migrationsRan: boolean;
  migrationOutput?: string;
  migrationWarning?: string;
  adminCredentials?: { email: string; password: string };
  generatedFiles: string[];
  crudsGenerated: string[];
  skippedExistingMigrations: string[];
}

export class BlueprintEngine {
  private readonly envManager = new EnvironmentManager();
  private readonly projectManager = new ProjectManager();
  private readonly adapterRegistry = new LaravelAdapterRegistry();
  private readonly crudGenerator = new CrudGenerator();
  private readonly databaseEngine = new DatabaseEngine();

  constructor(private readonly inventoryManager: InventoryManager) {}

  public loadBlueprint(projectRoot: string): ProjectBlueprint | null {
    const bpPath = path.join(projectRoot, ".zeleravel", "blueprint.json");
    if (!fs.existsSync(bpPath)) return null;
    try {
      const raw = JSON.parse(fs.readFileSync(bpPath, "utf8"));
      const parsed = ProjectBlueprintSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  public checkTarget(parentDir: string, projectName: string): {
    targetPath: string;
    exists: boolean;
    isEmpty: boolean;
    isLaravelProject: boolean;
    hasBlueprint: boolean;
  } {
    const targetPath = path.resolve(parentDir, projectName);
    const exists = fs.existsSync(targetPath);
    const isEmpty = !exists || fs.readdirSync(targetPath).length === 0;
    const isLaravelProject = exists && this.projectManager.isLaravelProject(targetPath);
    const hasBlueprint =
      exists && fs.existsSync(path.join(targetPath, ".zeleravel", "blueprint.json"));
    return { targetPath, exists, isEmpty, isLaravelProject, hasBlueprint };
  }

  public async build(
    rawInput: ProjectBlueprint,
    onStep?: (step: string) => void
  ): Promise<BlueprintBuildResult> {
    const parsed = ProjectBlueprintSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid project blueprint: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
      });
    }

    const bp = parsed.data;
    if (!isValidProjectName(bp.projectName)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid project name "${bp.projectName}".`,
        resolution: "Use letters, numbers, hyphens, dots, or underscores without spaces.",
      });
    }

    const siteTitle = bp.siteTitle?.trim() || toTitleCase(bp.projectName);
    const targetDir = path.resolve(bp.parentDir, bp.projectName);
    const adapter = this.adapterRegistry.resolve(bp.laravelVersion);

    const targetExistsNonEmpty =
      fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0;
    const isUpdateMode = Boolean(bp.updateExisting && targetExistsNonEmpty);

    if (targetExistsNonEmpty && !bp.updateExisting) {
      throw new ZeLaravelError({
        code: "ZL006",
        message: `Target folder "${targetDir}" already exists and is not empty.`,
        resolution: "Confirm Update Mode to apply your new sections, tables, and relations into this existing project, or choose a different project name.",
      });
    }

    if (isUpdateMode && !this.projectManager.isLaravelProject(targetDir)) {
      throw new ZeLaravelError({
        code: "ZL010",
        message: `Cannot update "${targetDir}" because it is not a Laravel project.`,
        resolution: "Select an existing Laravel project folder or use a new folder name.",
      });
    }

    onStep?.("Checking PHP & Composer environment...");
    const env = await this.envManager.detect();
    if (!isUpdateMode && !bp.noInstall && (!env.php.available || !env.composer.available)) {
      throw new ZeLaravelError({
        code: "ZL013",
        message: "PHP and Composer are required to install Laravel.",
        resolution: "Install PHP >= 8.2 & Composer (e.g., Herd/Laragon), or enable Instant Local Scaffold.",
      });
    }

    const createdFreshDir = !fs.existsSync(targetDir);
    const generatedFiles: string[] = [];
    const skippedExistingMigrations: string[] = [];
    const writeProjectFile = (relPath: string, content: string): void => {
      const abs = path.join(targetDir, relPath);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content, "utf8");
      generatedFiles.push(relPath);
    };

    try {
      // 1. Create base Laravel project (SKIP if updating existing Laravel project!)
      if (isUpdateMode) {
        onStep?.(`Updating existing Laravel project at ${targetDir} (preserving existing data & APP_KEY)...`);
      } else if (bp.noInstall) {
        onStep?.("Scaffolding local Laravel 12 project structure...");
        this.scaffoldMinimalLaravel(targetDir, bp);
      } else {
        onStep?.("Installing Laravel 12 via Composer (this may take a moment)...");
        await execa(
          "composer",
          ["create-project", "laravel/laravel", targetDir, `^${bp.laravelVersion}.0`, "--no-interaction"],
          { stdio: "pipe" }
        );
      }

      // 2. Configure .env with exact database details & APP_NAME
      onStep?.(`Configuring .env (${bp.database.driver}: ${bp.database.database})...`);
      this.configureEnvFile(targetDir, siteTitle, bp);

      // 3. Configure Tailwind CSS 4 + Alpine.js + Theme
      onStep?.("Configuring design system theme, Tailwind CSS 4, and Alpine.js...");
      adapter.configureTailwind(targetDir);
      adapter.configureAlpine(targetDir);

      this.projectManager.initializeProject(targetDir, {
        project_name: bp.projectName,
        framework: { name: "laravel", version: `${bp.laravelVersion}.0.0` },
        database: { driver: bp.database.driver },
        frontend: { css: "tailwindcss", version: "4", javascript: "alpinejs" },
        theme: bp.theme,
      });

      const themeEngine = new ThemeEngine(
        this.inventoryManager,
        this.projectManager,
        this.adapterRegistry
      );
      themeEngine.applyTheme(targetDir, bp.theme);

      // Save blueprint into .zeleravel/blueprint.json for reproducibility
      writeProjectFile(
        ".zeleravel/blueprint.json",
        JSON.stringify(bp, null, 2) + "\n"
      );

      // 4. Generate Smart Resilient Layouts (auto-uses Vite when built, Tailwind CDN fallback if served immediately!)
      onStep?.("Generating application layouts...");
      writeProjectFile("resources/views/layouts/app.blade.php", this.renderPublicLayoutBlade(siteTitle, bp));
      writeProjectFile("resources/views/layouts/admin.blade.php", this.renderAdminLayoutBlade(siteTitle, bp));
      writeProjectFile("resources/views/layouts/auth.blade.php", this.renderAuthLayoutBlade(siteTitle));

      // 5. Generate Authentication (always properly named route('login') so middleware('auth') works!)
      if (bp.auth.enabled || bp.entryPoint === "login" || bp.admin.enabled) {
        onStep?.("Generating Authentication system (Login, Register, Logout)...");
        writeProjectFile(
          "app/Http/Controllers/Auth/AuthController.php",
          this.renderAuthControllerPhp(bp)
        );
        writeProjectFile("resources/views/auth/login.blade.php", this.renderLoginBlade(siteTitle, bp));
        writeProjectFile("resources/views/auth/register.blade.php", this.renderRegisterBlade(siteTitle));
        writeProjectFile("routes/zeleravel/auth.php", this.renderAuthRoutesPhp(bp));
      }

      // 6. Generate Landing Page + Dynamic CMS (landing_sections table + model + seeder)
      if (bp.landing.enabled || bp.entryPoint === "landing") {
        onStep?.("Generating Landing Page & CMS database schema...");
        const blocks = bp.landing.blocks.length > 0 ? bp.landing.blocks : defaultLandingBlocks(siteTitle);

        if (!this.hasMigrationEndingWith(targetDir, "_create_landing_sections_table.php")) {
          writeProjectFile(
            "database/migrations/2026_01_01_000100_create_landing_sections_table.php",
            this.renderLandingSectionsMigrationPhp()
          );
        } else {
          skippedExistingMigrations.push("landing_sections");
        }
        writeProjectFile("app/Models/LandingSection.php", this.renderLandingSectionModelPhp());
        writeProjectFile(
          "database/seeders/LandingSectionSeeder.php",
          this.renderLandingSectionSeederPhp(blocks)
        );
        writeProjectFile(
          "app/Http/Controllers/LandingPageController.php",
          this.renderLandingPageControllerPhp(bp)
        );
        writeProjectFile(
          "resources/views/landing.blade.php",
          this.renderLandingPageBlade(siteTitle, bp)
        );
      }

      // 7. Generate Admin Dashboard (Overview + User Management + Landing CMS Manager)
      if (bp.admin.enabled) {
        onStep?.("Generating Admin Dashboard & CMS modules...");
        writeProjectFile(
          "app/Http/Controllers/Admin/DashboardController.php",
          this.renderAdminDashboardControllerPhp(bp)
        );
        writeProjectFile(
          "resources/views/admin/dashboard.blade.php",
          this.renderAdminDashboardBlade(siteTitle, bp)
        );

        if (bp.admin.manageUsers) {
          writeProjectFile(
            "app/Http/Controllers/Admin/UserController.php",
            this.renderAdminUserControllerPhp()
          );
          writeProjectFile(
            "resources/views/admin/users/index.blade.php",
            this.renderAdminUsersBlade()
          );
        }

        if (bp.admin.manageLandingContent && (bp.landing.enabled || bp.entryPoint === "landing")) {
          writeProjectFile(
            "app/Http/Controllers/Admin/LandingManagerController.php",
            this.renderAdminLandingControllerPhp()
          );
          writeProjectFile(
            "resources/views/admin/landing/index.blade.php",
            this.renderAdminLandingIndexBlade()
          );
          writeProjectFile(
            "resources/views/admin/landing/edit.blade.php",
            this.renderAdminLandingEditBlade()
          );
        }

        if (bp.admin.manageArticles) {
          if (!this.hasMigrationEndingWith(targetDir, "_create_articles_table.php")) {
            writeProjectFile(
              "database/migrations/2026_01_01_000110_create_articles_table.php",
              this.renderArticlesMigrationPhp()
            );
          } else {
            skippedExistingMigrations.push("articles");
          }
          writeProjectFile("app/Models/Article.php", this.renderArticleModelPhp());
          writeProjectFile(
            "app/Http/Controllers/Admin/ArticleController.php",
            this.renderAdminArticleControllerPhp()
          );
          writeProjectFile(
            "resources/views/admin/articles/index.blade.php",
            this.renderAdminArticlesBlade()
          );
        }

        writeProjectFile("routes/zeleravel/admin.php", this.renderAdminRoutesPhp(bp));
      }

      // 8. Generate Custom CRUD Resources (from both explicit bp.cruds & custom visual bp.tables)
      const crudsGenerated: string[] = [];
      const systemTables = new Set(["users", "landing_sections", "articles"]);
      const existingCrudTables = new Set(
        bp.cruds.map((c) => toSnakeCase(pluralize(singularize(c.name))))
      );

      // Promote visual custom tables into full CRUD resources (Model, Migration, Controller, Views, Routes)
      const mergedCruds = [...bp.cruds];
      for (const tbl of bp.tables) {
        const cleanTable = toSnakeCase(tbl.name);
        if (systemTables.has(cleanTable) || existingCrudTables.has(cleanTable) || tbl.system) {
          continue;
        }
        existingCrudTables.add(cleanTable);
        const fields =
          tbl.columns.length > 0
            ? tbl.columns
                .filter((c) => !["id", "created_at", "updated_at", "deleted_at"].includes(c.name))
                .map((c) => ({
                  name: toSnakeCase(c.name),
                  type: c.type || "string",
                  required: !c.nullable,
                }))
            : [
                { name: "name", type: "string", required: true },
                { name: "description", type: "text", required: false },
              ];
        mergedCruds.push({
          name: toPascalCase(singularize(cleanTable)),
          fields: fields.length > 0 ? fields : [{ name: "name", type: "string", required: true }],
          showInAdmin: true,
          api: false,
        });
      }

      for (const crud of mergedCruds) {
        onStep?.(`Generating CRUD & table: ${crud.name}...`);
        const fields: FieldInput[] = crud.fields.map((f) => ({
          name: toSnakeCase(f.name),
          type: f.type as FieldInput["type"],
          required: f.required,
        }));
        const res = await this.crudGenerator.generateCrud(targetDir, {
          resourceName: crud.name,
          fields,
          api: crud.api,
          force: true,
        });
        generatedFiles.push(...res.createdFiles);
        crudsGenerated.push(toPascalCase(singularize(crud.name)));
      }

      // 8.5. Generate Wired Database Relations (Foreign Keys, Pivot Tables & Bidirectional Eloquent Methods)
      if (bp.relations.length > 0) {
        onStep?.(`Generating ${bp.relations.length} database relationship(s) & foreign keys...`);
        let relIdx = 1;
        for (const rel of bp.relations) {
          const fromTable = toSnakeCase(rel.fromTable);
          const toTable = toSnakeCase(rel.toTable);
          if (!fromTable || !toTable || fromTable === toTable) continue;

          const fromModel = toPascalCase(singularize(fromTable));
          const toModel = toPascalCase(singularize(toTable));

          if (rel.type === "belongsToMany") {
            const sorted = [singularize(fromTable), singularize(toTable)].sort();
            const pivotTable = `${sorted[0]}_${sorted[1]}`;
            const fkA = `${singularize(fromTable)}_id`;
            const fkB = `${singularize(toTable)}_id`;
            const seq = String(600 + relIdx++).padStart(6, "0");

            if (!this.hasMigrationEndingWith(targetDir, `_create_${pivotTable}_table.php`)) {
              writeProjectFile(
                `database/migrations/2026_01_01_${seq}_create_${pivotTable}_table.php`,
                this.renderPivotMigrationPhp(pivotTable, fromTable, fkA, toTable, fkB)
              );
            } else {
              skippedExistingMigrations.push(pivotTable);
            }

            this.injectModelRelationSafe(targetDir, fromModel, {
              name: toCamelCase(pluralize(toModel)),
              type: "belongsToMany",
              model: `App\\Models\\${toModel}`,
              pivot_table: pivotTable,
            });
            this.injectModelRelationSafe(targetDir, toModel, {
              name: toCamelCase(pluralize(fromModel)),
              type: "belongsToMany",
              model: `App\\Models\\${fromModel}`,
              pivot_table: pivotTable,
            });
          } else {
            const fk = rel.foreignKey
              ? toSnakeCase(rel.foreignKey)
              : `${singularize(fromTable)}_id`;
            const seq = String(500 + relIdx++).padStart(6, "0");

            if (!this.hasMigrationEndingWith(targetDir, `_add_${fk}_to_${toTable}_table.php`)) {
              writeProjectFile(
                `database/migrations/2026_01_01_${seq}_add_${fk}_to_${toTable}_table.php`,
                this.renderAddForeignKeyMigrationPhp(toTable, fk, fromTable, rel.onDelete)
              );
            } else {
              skippedExistingMigrations.push(`${toTable}.${fk}`);
            }

            const parentMethod =
              rel.type === "hasOne"
                ? toCamelCase(toModel)
                : toCamelCase(pluralize(toModel));

            this.injectModelRelationSafe(targetDir, fromModel, {
              name: parentMethod,
              type: rel.type,
              model: `App\\Models\\${toModel}`,
              foreign_key: fk,
            });
            this.injectModelRelationSafe(targetDir, toModel, {
              name: toCamelCase(fromModel),
              type: "belongsTo",
              model: `App\\Models\\${fromModel}`,
              foreign_key: fk,
            });
          }
        }
      }

      // 9. Generate DatabaseSeeder (Admin user + Landing sections)
      onStep?.("Generating DatabaseSeeder & default Admin account...");
      writeProjectFile("database/seeders/DatabaseSeeder.php", this.renderDatabaseSeederPhp(bp));

      // 10. Replace routes/web.php cleanly so "/" NEVER shows Laravel's default welcome page!
      onStep?.(`Wiring entry route (/) -> ${bp.entryPoint === "landing" ? "Landing Page" : "Login Page"}...`);
      writeProjectFile("routes/web.php", this.renderRootWebRoutesPhp(bp));

      // 11. Run Database creation + Migrations + Seeding automatically if requested
      let migrationsRan = false;
      let migrationOutput: string | undefined;
      let migrationWarning: string | undefined;

      if (bp.database.runMigrations && (!bp.noInstall || isUpdateMode) && env.php.available) {
        try {
          if (bp.database.driver === "sqlite") {
            const sqliteFile = path.join(targetDir, "database", "database.sqlite");
            fs.mkdirSync(path.dirname(sqliteFile), { recursive: true });
            if (!fs.existsSync(sqliteFile)) fs.writeFileSync(sqliteFile, "", "utf8");
          } else if (bp.database.driver === "mysql" && bp.database.createDatabaseIfMissing) {
            onStep?.(`Ensuring MySQL database "${bp.database.database}" exists...`);
            await this.ensureMysqlDatabase(bp.database);
          }

          onStep?.("Running php artisan migrate --force --seed...");
          const migRes = await execa(
            "php",
            ["artisan", "migrate", "--force", "--seed"],
            { cwd: targetDir, reject: false }
          );
          if (migRes.exitCode === 0) {
            migrationsRan = true;
            migrationOutput = migRes.stdout.trim();
          } else {
            migrationWarning =
              (migRes.stderr || migRes.stdout || "Migration failed").trim();
          }
        } catch (err) {
          migrationWarning = err instanceof Error ? err.message : String(err);
        }
      }

      return {
        mode: isUpdateMode ? "updated" : "created",
        projectName: bp.projectName,
        projectPath: targetDir,
        entryPoint: bp.entryPoint,
        databaseName: bp.database.database,
        databaseDriver: bp.database.driver,
        migrationsRan,
        migrationOutput,
        migrationWarning,
        adminCredentials: bp.auth.seedAdmin
          ? { email: bp.auth.adminEmail, password: bp.auth.adminPassword }
          : undefined,
        generatedFiles,
        crudsGenerated,
        skippedExistingMigrations,
      };
    } catch (error) {
      if (createdFreshDir && fs.existsSync(targetDir)) {
        try {
          fs.rmSync(targetDir, { recursive: true, force: true });
        } catch {
          // Best-effort cleanup
        }
      }
      throw error;
    }
  }

  private async ensureMysqlDatabase(db: ProjectBlueprint["database"]): Promise<void> {
    const safeDbName = db.database.replace(/[^a-zA-Z0-9_]/g, "");
    if (!safeDbName) return;
    const phpCode = `
      $pdo = new PDO(
        'mysql:host=' . getenv('ZE_DB_HOST') . ';port=' . getenv('ZE_DB_PORT'),
        getenv('ZE_DB_USER'),
        getenv('ZE_DB_PASS'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
      );
      $pdo->exec("CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    `;
    await execa("php", ["-r", phpCode], {
      reject: false,
      env: {
        ...process.env,
        ZE_DB_HOST: db.host,
        ZE_DB_PORT: db.port,
        ZE_DB_USER: db.username,
        ZE_DB_PASS: db.password,
      },
    });
  }

  private configureEnvFile(
    projectRoot: string,
    siteTitle: string,
    bp: ProjectBlueprint
  ): void {
    const envPath = path.join(projectRoot, ".env");
    const envExample = path.join(projectRoot, ".env.example");
    let content = fs.existsSync(envPath)
      ? fs.readFileSync(envPath, "utf8")
      : fs.existsSync(envExample)
        ? fs.readFileSync(envExample, "utf8")
        : `APP_NAME="${siteTitle}"\nAPP_ENV=local\nAPP_KEY=\nAPP_DEBUG=true\nAPP_URL=http://127.0.0.1:8000\n`;

    const setKey = (key: string, val: string) => {
      const regex = new RegExp(`^#?\\s*${key}=.*$`, "m");
      if (regex.test(content)) {
        content = content.replace(regex, `${key}=${val}`);
      } else {
        content = `${content.trimEnd()}\n${key}=${val}\n`;
      }
    };

    setKey("APP_NAME", `"${siteTitle.replace(/"/g, "")}"`);
    setKey("DB_CONNECTION", bp.database.driver);
    if (bp.database.driver === "sqlite") {
      setKey("DB_DATABASE", path.join(projectRoot, "database", "database.sqlite").replace(/\\/g, "/"));
    } else {
      setKey("DB_HOST", bp.database.host);
      setKey("DB_PORT", bp.database.port);
      setKey("DB_DATABASE", bp.database.database);
      setKey("DB_USERNAME", bp.database.username);
      setKey("DB_PASSWORD", bp.database.password);
    }

    fs.writeFileSync(envPath, content, "utf8");
  }

  private scaffoldMinimalLaravel(targetDir: string, bp: ProjectBlueprint): void {
    const dirs = [
      "app/Http/Controllers/Auth",
      "app/Http/Controllers/Admin",
      "app/Http/Requests",
      "app/Models",
      "bootstrap",
      "config",
      "database/migrations",
      "database/seeders",
      "public/uploads",
      "resources/css",
      "resources/js",
      "resources/views/layouts",
      "resources/views/auth",
      "resources/views/admin",
      "routes/zeleravel",
    ];
    for (const d of dirs) {
      fs.mkdirSync(path.join(targetDir, d), { recursive: true });
    }
    fs.writeFileSync(path.join(targetDir, "artisan"), "#!/usr/bin/env php\n<?php\n", "utf8");
    fs.writeFileSync(
      path.join(targetDir, "composer.json"),
      JSON.stringify(
        {
          name: `zeleravel/${bp.projectName}`,
          type: "project",
          require: { php: "^8.2", "laravel/framework": `^${bp.laravelVersion}.0` },
          autoload: { "psr-4": { "App\\": "app/", "Database\\Seeders\\": "database/seeders/" } },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(targetDir, "package.json"),
      JSON.stringify(
        {
          private: true,
          type: "module",
          scripts: { dev: "vite", build: "vite build" },
          dependencies: { alpinejs: "^3.14.0" },
          devDependencies: { "@tailwindcss/vite": "^4.0.0", tailwindcss: "^4.0.0", vite: "^6.0.0" },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    // Minimal User model for offline scaffold
    fs.writeFileSync(
      path.join(targetDir, "app/Models/User.php"),
      `<?php\n\nnamespace App\\Models;\n\nuse Illuminate\\Foundation\\Auth\\User as Authenticatable;\n\nclass User extends Authenticatable\n{\n    protected $fillable = ['name', 'email', 'password'];\n    protected $hidden = ['password', 'remember_token'];\n}\n`,
      "utf8"
    );
    fs.writeFileSync(
      path.join(targetDir, "routes/web.php"),
      `<?php\n\nuse Illuminate\\Support\\Facades\\Route;\n`,
      "utf8"
    );
  }

  private renderRootWebRoutesPhp(bp: ProjectBlueprint): string {
    const homeRoute =
      bp.entryPoint === "login"
        ? `Route::get('/', function () {\n    return auth()->check() ? redirect('/admin') : redirect()->route('login');\n})->name('home');`
        : `Route::get('/', [\\App\\Http\\Controllers\\LandingPageController::class, 'index'])->name('home');`;

    return `<?php

use Illuminate\\Support\\Facades\\Route;

// Entry point configured by zeLaravel Studio (replaces default Laravel welcome screen)
${homeRoute}

// [zeleravel:routes:start]
if (is_dir(__DIR__ . '/zeleravel')) {
    foreach (glob(__DIR__ . '/zeleravel/*.php') as $zeRouteFile) {
        require $zeRouteFile;
    }
}
// [zeleravel:routes:end]
`;
  }

  private renderPublicLayoutBlade(siteTitle: string, bp: ProjectBlueprint): string {
    const safeTitle = escapePhpBlade(siteTitle);
    const adminBtn = bp.admin.enabled
      ? `<a href="{{ url('/admin') }}" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Dashboard</a>`
      : "";
    const loginBtn = bp.auth.enabled
      ? `<a href="{{ route('login') }}" class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Sign in</a>`
      : "";

    return `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', '${safeTitle}')</title>
    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        <script src="https://cdn.tailwindcss.com"></script>
        <script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
    @endif
</head>
<body class="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <a href="{{ url('/') }}" class="text-base font-bold tracking-tight text-slate-900">
                {{ config('app.name', '${safeTitle}') }}
            </a>
            <nav class="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
                <a href="{{ url('/') }}" class="hover:text-slate-900">Home</a>
                <a href="#cards" class="hover:text-slate-900">Highlights</a>
                <a href="#contact" class="hover:text-slate-900">Contact</a>
            </nav>
            <div class="flex items-center gap-3">
                @auth
                    ${adminBtn}
                @else
                    ${loginBtn}
                @endauth
            </div>
        </div>
    </header>

    <main class="flex-1">
        @yield('content')
    </main>

    <footer class="border-t border-slate-200 bg-slate-50">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
            <p>&copy; {{ date('Y') }} {{ config('app.name', '${safeTitle}') }}. All rights reserved.</p>
            <p>Powered by zeLaravel Studio</p>
        </div>
    </footer>
</body>
</html>
`;
  }

  private renderAdminLayoutBlade(siteTitle: string, bp: ProjectBlueprint): string {
    const safeTitle = escapePhpBlade(siteTitle);
    const navItems: string[] = [
      `<a href="{{ url('/admin') }}" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 {{ request()->is('admin') ? 'bg-blue-50 text-blue-700 font-semibold' : '' }}">Dashboard Overview</a>`,
    ];

    if (bp.admin.manageLandingContent && (bp.landing.enabled || bp.entryPoint === "landing")) {
      navItems.push(
        `<a href="{{ url('/admin/landing') }}" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 {{ request()->is('admin/landing*') ? 'bg-blue-50 text-blue-700 font-semibold' : '' }}">Landing Page CMS</a>`
      );
    }
    if (bp.admin.manageUsers) {
      navItems.push(
        `<a href="{{ url('/admin/users') }}" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 {{ request()->is('admin/users*') ? 'bg-blue-50 text-blue-700 font-semibold' : '' }}">User Management</a>`
      );
    }
    if (bp.admin.manageArticles) {
      navItems.push(
        `<a href="{{ url('/admin/articles') }}" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 {{ request()->is('admin/articles*') ? 'bg-blue-50 text-blue-700 font-semibold' : '' }}">Articles / News</a>`
      );
    }
    for (const crud of this.getAllAdminCruds(bp)) {
      if (!crud.showInAdmin || crud.api) continue;
      const slug = toKebabCase(pluralize(singularize(crud.name)));
      const label = toTitleCase(pluralize(singularize(crud.name)));
      navItems.push(
        `<a href="{{ url('/${slug}') }}" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 {{ request()->is('${slug}*') ? 'bg-blue-50 text-blue-700 font-semibold' : '' }}">${label}</a>`
      );
    }

    return `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Admin') — {{ config('app.name', '${safeTitle}') }}</title>
    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        <script src="https://cdn.tailwindcss.com"></script>
        <script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
    @endif
</head>
<body class="bg-slate-50 text-slate-900 antialiased" x-data="{ sidebarOpen: false }">
    <div class="flex min-h-screen">
        <aside :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'" class="fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white transition-transform lg:static">
            <div class="flex h-16 items-center justify-between border-b border-slate-100 px-6">
                <a href="{{ url('/admin') }}" class="text-base font-bold tracking-tight text-slate-900">{{ config('app.name', '${safeTitle}') }}</a>
                <button type="button" @click="sidebarOpen = false" class="text-slate-400 lg:hidden">&times;</button>
            </div>
            <nav class="space-y-1 p-4 text-sm font-medium">
                ${navItems.join("\n                ")}
                <div class="my-3 border-t border-slate-100"></div>
                <a href="{{ url('/') }}" target="_blank" class="block rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100">View Public Site &rarr;</a>
            </nav>
        </aside>

        <div class="flex flex-1 flex-col min-w-0">
            <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
                <div class="flex items-center gap-3">
                    <button type="button" @click="sidebarOpen = true" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm lg:hidden">Menu</button>
                    <h1 class="text-base font-semibold text-slate-900">@yield('title', 'Dashboard')</h1>
                </div>
                <div class="flex items-center gap-4 text-sm">
                    @auth
                        <span class="text-slate-600">{{ auth()->user()->name }}</span>
                        <form method="POST" action="{{ route('logout') }}">
                            @csrf
                            <button type="submit" class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Logout</button>
                        </form>
                    @endauth
                </div>
            </header>

            <main class="flex-1 p-6">
                @if (session('status'))
                    <div class="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {{ session('status') }}
                    </div>
                @endif
                @yield('content')
            </main>
        </div>
    </div>
</body>
</html>
`;
  }

  private renderAuthLayoutBlade(siteTitle: string): string {
    const safeTitle = escapePhpBlade(siteTitle);
    return `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Sign In') — {{ config('app.name', '${safeTitle}') }}</title>
    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        <script src="https://cdn.tailwindcss.com"></script>
    @endif
</head>
<body class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 antialiased">
    <div class="w-full max-w-md space-y-6">
        <div class="text-center">
            <a href="{{ url('/') }}" class="text-xl font-bold tracking-tight text-slate-900">{{ config('app.name', '${safeTitle}') }}</a>
            <p class="mt-1 text-sm text-slate-500">@yield('subtitle', 'Sign in to continue')</p>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
            @yield('content')
        </div>
    </div>
</body>
</html>
`;
  }

  private renderAuthControllerPhp(bp: ProjectBlueprint): string {
    const redirectAfterLogin = bp.admin.enabled ? "/admin" : "/";
    return `<?php

namespace App\\Http\\Controllers\\Auth;

use App\\Http\\Controllers\\Controller;
use App\\Models\\User;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;
use Illuminate\\Support\\Facades\\Hash;
use Illuminate\\View\\View;

class AuthController extends Controller
{
    public function showLogin(): View
    {
        return view('auth.login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (Auth::attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();
            return redirect()->intended('${redirectAfterLogin}');
        }

        return back()
            ->withErrors(['email' => 'Invalid email or password.'])
            ->onlyInput('email');
    }

    public function showRegister(): View
    {
        return view('auth.register');
    }

    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect('${redirectAfterLogin}');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect('/');
    }
}
`;
  }

  private renderAuthRoutesPhp(bp: ProjectBlueprint): string {
    const regRoutes = bp.auth.allowRegistration
      ? `    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');\n    Route::post('/register', [AuthController::class, 'register'])->name('register.submit');`
      : "";
    return `<?php

use App\\Http\\Controllers\\Auth\\AuthController;
use Illuminate\\Support\\Facades\\Route;

Route::middleware(['web'])->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.submit');
${regRoutes}
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');
});
`;
  }

  private renderLoginBlade(siteTitle: string, bp: ProjectBlueprint): string {
    const registerLink = bp.auth.allowRegistration
      ? `<a href="{{ route('register') }}" class="font-medium text-blue-600 hover:text-blue-700">Create account</a>`
      : "";
    return `@extends('layouts.auth')
@section('title', 'Sign In')
@section('subtitle', 'Sign in to ${escapePhpBlade(siteTitle)}')

@section('content')
<form method="POST" action="{{ route('login.submit') }}" class="space-y-4">
    @csrf
    <div>
        <label for="email" class="block text-sm font-medium text-slate-700">Email</label>
        <input id="email" name="email" type="email" value="{{ old('email') }}" required autofocus class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none">
        @error('email') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
    </div>
    <div>
        <label for="password" class="block text-sm font-medium text-slate-700">Password</label>
        <input id="password" name="password" type="password" required class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none">
    </div>
    <div class="flex items-center justify-between text-sm">
        <label class="inline-flex items-center gap-2 text-slate-600">
            <input type="checkbox" name="remember" class="rounded border-slate-300"> Remember me
        </label>
        ${registerLink}
    </div>
    <button type="submit" class="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">Sign in</button>
</form>
@endsection
`;
  }

  private renderRegisterBlade(siteTitle: string): string {
    return `@extends('layouts.auth')
@section('title', 'Create Account')
@section('subtitle', 'Create your ${escapePhpBlade(siteTitle)} account')

@section('content')
<form method="POST" action="{{ route('register.submit') }}" class="space-y-4">
    @csrf
    <div>
        <label for="name" class="block text-sm font-medium text-slate-700">Full Name</label>
        <input id="name" name="name" type="text" value="{{ old('name') }}" required class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm">
        @error('name') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
    </div>
    <div>
        <label for="email" class="block text-sm font-medium text-slate-700">Email</label>
        <input id="email" name="email" type="email" value="{{ old('email') }}" required class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm">
        @error('email') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
    </div>
    <div>
        <label for="password" class="block text-sm font-medium text-slate-700">Password</label>
        <input id="password" name="password" type="password" required class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm">
        @error('password') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
    </div>
    <div>
        <label for="password_confirmation" class="block text-sm font-medium text-slate-700">Confirm Password</label>
        <input id="password_confirmation" name="password_confirmation" type="password" required class="mt-1 block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm">
    </div>
    <button type="submit" class="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">Create Account</button>
    <p class="text-center text-sm text-slate-600">Already registered? <a href="{{ route('login') }}" class="font-medium text-blue-600">Sign in</a></p>
</form>
@endsection
`;
  }

  private renderLandingSectionsMigrationPhp(): string {
    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('landing_sections', function (Blueprint $table) {
            $table->id();
            $table->string('section_key')->unique();
            $table->string('type');
            $table->string('title')->nullable();
            $table->text('subtitle')->nullable();
            $table->string('image_url')->nullable();
            $table->json('config')->nullable();
            $table->json('items')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('landing_sections');
    }
};
`;
  }

  private renderLandingSectionModelPhp(): string {
    return `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class LandingSection extends Model
{
    protected $fillable = [
        'section_key',
        'type',
        'title',
        'subtitle',
        'image_url',
        'config',
        'items',
        'sort_order',
        'is_visible',
    ];

    protected function casts(): array
    {
        return [
            'config' => 'array',
            'items' => 'array',
            'is_visible' => 'boolean',
        ];
    }
}
`;
  }

  private renderLandingSectionSeederPhp(blocks: LandingBlock[]): string {
    const entries = blocks
      .map((b, idx) => {
        const cfg = JSON.stringify({
          overlayOpacity: b.overlayOpacity ?? 55,
          align: b.align ?? "center",
          columns: b.columns ?? 3,
          ctaText: b.ctaText ?? "",
          ctaHref: b.ctaHref ?? "#",
          secondaryCtaText: b.secondaryCtaText ?? "",
          secondaryCtaHref: b.secondaryCtaHref ?? "#",
        });
        const itemsJson = JSON.stringify(b.items ?? []);
        return `            [
                'section_key' => '${escapePhpString(b.id)}',
                'type' => '${escapePhpString(b.type)}',
                'title' => '${escapePhpString(b.title)}',
                'subtitle' => '${escapePhpString(b.subtitle)}',
                'image_url' => '${escapePhpString(b.imageUrl ?? "")}',
                'config' => json_decode('${escapePhpString(cfg)}', true),
                'items' => json_decode('${escapePhpString(itemsJson)}', true),
                'sort_order' => ${idx + 1},
                'is_visible' => ${b.visible ? "true" : "false"},
            ]`;
      })
      .join(",\n");

    return `<?php

namespace Database\\Seeders;

use App\\Models\\LandingSection;
use Illuminate\\Database\\Seeder;

class LandingSectionSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
${entries}
        ];

        foreach ($sections as $section) {
            LandingSection::updateOrCreate(
                ['section_key' => $section['section_key']],
                $section
            );
        }
    }
}
`;
  }

  private renderLandingPageControllerPhp(bp: ProjectBlueprint): string {
    const articlesQuery = bp.admin.manageArticles
      ? `$latestArticles = class_exists(\\App\\Models\\Article::class) ? \\App\\Models\\Article::latest()->limit(6)->get() : collect();`
      : `$latestArticles = collect();`;

    // Build dynamic wired data queries for any Landing block wired to a DB table
    const wiredLines: string[] = [];
    for (const wire of bp.wires) {
      let blockId: string | null = null;
      let tableId: string | null = null;
      if (wire.sourceZone === "landing" && wire.targetZone === "database") {
        blockId = wire.sourceId;
        tableId = wire.targetId;
      } else if (wire.sourceZone === "database" && wire.targetZone === "landing") {
        blockId = wire.targetId;
        tableId = wire.sourceId;
      }
      if (!blockId || !tableId || tableId === "landing_sections") continue;
      const cleanTable = toSnakeCase(tableId);
      const modelClass = `\\App\\Models\\${toPascalCase(singularize(cleanTable))}`;
      wiredLines.push(
        `        if (class_exists(${modelClass}::class) && Schema::hasTable('${cleanTable}')) {\n            $wiredData['${escapePhpString(blockId)}'] = ${modelClass}::query()->latest()->limit(12)->get();\n        }`
      );
    }

    return `<?php

namespace App\\Http\\Controllers;

use App\\Models\\LandingSection;
use Illuminate\\Support\\Facades\\Schema;
use Illuminate\\View\\View;

class LandingPageController extends Controller
{
    public function index(): View
    {
        $sections = Schema::hasTable('landing_sections')
            ? LandingSection::query()->where('is_visible', true)->orderBy('sort_order')->get()
            : collect();

        ${articlesQuery}

        $wiredData = [];
${wiredLines.join("\n")}

        return view('landing', compact('sections', 'latestArticles', 'wiredData'));
    }
}
`;
  }

  private renderLandingPageBlade(siteTitle: string, _bp: ProjectBlueprint): string {
    return `@extends('layouts.app')
@section('title', '${escapePhpBlade(siteTitle)}')

@section('content')
@forelse ($sections as $section)
    @php
        $cfg = $section->config ?? [];
        $items = $section->items ?? [];
        if (isset($wiredData[$section->section_key]) && count($wiredData[$section->section_key]) > 0) {
            $items = collect($wiredData[$section->section_key])->map(function ($row) {
                $arr = is_array($row) ? $row : $row->toArray();
                return [
                    'title' => $arr['title'] ?? $arr['name'] ?? ('Record #' . ($arr['id'] ?? '')),
                    'description' => $arr['description'] ?? $arr['content'] ?? ($arr['email'] ?? ''),
                    'imageUrl' => $arr['image_url'] ?? $arr['image'] ?? '',
                    'tag' => isset($arr['price']) ? ('$' . $arr['price']) : ($arr['status'] ?? ''),
                    'value' => (string) ($arr['value'] ?? $arr['price'] ?? ''),
                ];
            })->all();
        }
        $align = $cfg['align'] ?? 'center';
        $overlay = (int) ($cfg['overlayOpacity'] ?? 55);
        $cols = (int) ($cfg['columns'] ?? 3);
        $gridCols = match ($cols) {
            1 => 'grid-cols-1',
            2 => 'sm:grid-cols-2',
            4 => 'sm:grid-cols-2 lg:grid-cols-4',
            default => 'sm:grid-cols-2 lg:grid-cols-3',
        };
    @endphp

    @if ($section->type === 'hero-full-image')
        <section class="relative flex min-h-[72vh] items-center overflow-hidden bg-slate-900 text-white">
            @if ($section->image_url)
                <img src="{{ $section->image_url }}" alt="{{ $section->title }}" class="absolute inset-0 h-full w-full object-cover">
            @endif
            <div class="absolute inset-0" style="background: rgba(15, 23, 42, {{ $overlay / 100 }});"></div>
            <div class="relative z-10 mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 {{ $align === 'center' ? 'text-center' : 'text-left' }}">
                <h1 class="text-4xl font-bold tracking-tight sm:text-6xl {{ $align === 'center' ? 'mx-auto max-w-4xl' : 'max-w-2xl' }}">
                    {{ $section->title }}
                </h1>
                @if ($section->subtitle)
                    <p class="mt-6 text-lg leading-relaxed text-slate-200 {{ $align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-xl' }}">
                        {{ $section->subtitle }}
                    </p>
                @endif
                @if (!empty($cfg['ctaText']))
                    <div class="mt-8 flex flex-wrap gap-3 {{ $align === 'center' ? 'justify-center' : 'justify-start' }}">
                        <a href="{{ $cfg['ctaHref'] ?? '#' }}" class="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
                            {{ $cfg['ctaText'] }}
                        </a>
                        @if (!empty($cfg['secondaryCtaText']))
                            <a href="{{ $cfg['secondaryCtaHref'] ?? '#' }}" class="rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20">
                                {{ $cfg['secondaryCtaText'] }}
                            </a>
                        @endif
                    </div>
                @endif
            </div>
        </section>

    @elseif ($section->type === 'hero-split')
        <section class="bg-slate-50 py-16 sm:py-24">
            <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
                <div>
                    <h1 class="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{{ $section->title }}</h1>
                    <p class="mt-5 text-base leading-relaxed text-slate-600">{{ $section->subtitle }}</p>
                    @if (!empty($cfg['ctaText']))
                        <div class="mt-8">
                            <a href="{{ $cfg['ctaHref'] ?? '#' }}" class="inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{{ $cfg['ctaText'] }}</a>
                        </div>
                    @endif
                </div>
                <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    @if ($section->image_url)
                        <img src="{{ $section->image_url }}" alt="{{ $section->title }}" class="aspect-video w-full object-cover">
                    @else
                        <div class="flex aspect-video items-center justify-center bg-slate-100 text-sm text-slate-400">Hero Image</div>
                    @endif
                </div>
            </div>
        </section>

    @elseif ($section->type === 'hero-minimal')
        <section class="bg-white py-20 sm:py-28">
            <div class="mx-auto max-w-4xl px-4 {{ $align === 'center' ? 'text-center' : 'text-left' }} sm:px-6">
                <h1 class="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{{ $section->title }}</h1>
                <p class="mt-6 text-lg text-slate-600 {{ $align === 'center' ? 'mx-auto max-w-2xl' : '' }}">{{ $section->subtitle }}</p>
                @if (!empty($cfg['ctaText']))
                    <div class="mt-8">
                        <a href="{{ $cfg['ctaHref'] ?? '#' }}" class="inline-flex rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">{{ $cfg['ctaText'] }}</a>
                    </div>
                @endif
            </div>
        </section>

    @elseif ($section->type === 'picture-cards')
        <section id="cards" class="border-t border-slate-100 bg-white py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                <div class="{{ $align === 'center' ? 'text-center' : '' }}">
                    <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{{ $section->title }}</h2>
                    @if ($section->subtitle)
                        <p class="mt-2 text-sm text-slate-600">{{ $section->subtitle }}</p>
                    @endif
                </div>
                <div class="mt-10 grid gap-6 {{ $gridCols }}">
                    @foreach ($items as $card)
                        <article class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
                            @if (!empty($card['imageUrl']))
                                <img src="{{ $card['imageUrl'] }}" alt="{{ $card['title'] ?? '' }}" class="aspect-[16/10] w-full object-cover">
                            @else
                                <div class="flex aspect-[16/10] items-center justify-center bg-slate-100 text-xs text-slate-400">Image</div>
                            @endif
                            <div class="p-5">
                                @if (!empty($card['tag']))
                                    <span class="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">{{ $card['tag'] }}</span>
                                @endif
                                <h3 class="mt-2 text-base font-semibold text-slate-900">{{ $card['title'] ?? '' }}</h3>
                                <p class="mt-1.5 text-sm leading-relaxed text-slate-600">{{ $card['description'] ?? '' }}</p>
                            </div>
                        </article>
                    @endforeach
                </div>
            </div>
        </section>

    @elseif ($section->type === 'feature-cards')
        <section class="border-t border-slate-100 bg-slate-50 py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl {{ $align === 'center' ? 'text-center' : '' }}">{{ $section->title }}</h2>
                @if ($section->subtitle)
                    <p class="mt-2 text-sm text-slate-600 {{ $align === 'center' ? 'text-center' : '' }}">{{ $section->subtitle }}</p>
                @endif
                <div class="mt-10 grid gap-6 {{ $gridCols }}">
                    @foreach ($items as $card)
                        <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                            <h3 class="text-base font-semibold text-slate-900">{{ $card['title'] ?? '' }}</h3>
                            <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ $card['description'] ?? '' }}</p>
                        </div>
                    @endforeach
                </div>
            </div>
        </section>

    @elseif ($section->type === 'stats-strip')
        <section class="border-y border-slate-200 bg-slate-900 py-14 text-white">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                @if ($section->title)
                    <h2 class="mb-8 text-center text-xl font-semibold">{{ $section->title }}</h2>
                @endif
                <div class="grid gap-6 {{ $gridCols }} text-center">
                    @foreach ($items as $stat)
                        <div>
                            <div class="text-3xl font-bold tracking-tight">{{ $stat['value'] ?: $stat['title'] }}</div>
                            <div class="mt-1 text-sm text-slate-300">{{ $stat['description'] ?: $stat['title'] }}</div>
                        </div>
                    @endforeach
                </div>
            </div>
        </section>

    @elseif ($section->type === 'gallery')
        <section class="border-t border-slate-100 bg-white py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                <h2 class="text-2xl font-bold tracking-tight text-slate-900">{{ $section->title }}</h2>
                <div class="mt-8 grid gap-4 {{ $gridCols }}">
                    @foreach ($items as $img)
                        <figure class="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            @if (!empty($img['imageUrl']))
                                <img src="{{ $img['imageUrl'] }}" alt="{{ $img['title'] ?? '' }}" class="aspect-square w-full object-cover">
                            @endif
                            @if (!empty($img['title']))
                                <figcaption class="px-4 py-2.5 text-xs font-medium text-slate-700">{{ $img['title'] }}</figcaption>
                            @endif
                        </figure>
                    @endforeach
                </div>
            </div>
        </section>

    @elseif ($section->type === 'latest-news')
        <section id="news" class="border-t border-slate-100 bg-slate-50 py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                <h2 class="text-2xl font-bold tracking-tight text-slate-900">{{ $section->title ?: 'Latest News' }}</h2>
                <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    @forelse ($latestArticles as $article)
                        <article class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                            <p class="text-xs text-slate-400">{{ optional($article->created_at)->format('M d, Y') }}</p>
                            <h3 class="mt-2 text-base font-semibold text-slate-900">{{ $article->title }}</h3>
                            <p class="mt-2 text-sm text-slate-600">{{ \\Illuminate\\Support\\Str::limit(strip_tags($article->content ?? ''), 120) }}</p>
                        </article>
                    @empty
                        <div class="col-span-full rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                            No published articles yet. Add articles from Admin Dashboard.
                        </div>
                    @endforelse
                </div>
            </div>
        </section>

    @elseif ($section->type === 'cta-banner')
        <section id="contact" class="border-t border-slate-100 bg-white py-16 sm:py-20">
            <div class="mx-auto max-w-4xl px-4 text-center sm:px-6">
                <div class="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 sm:px-12">
                    <h2 class="text-2xl font-bold tracking-tight text-slate-900">{{ $section->title }}</h2>
                    <p class="mx-auto mt-3 max-w-xl text-sm text-slate-600">{{ $section->subtitle }}</p>
                    @if (!empty($cfg['ctaText']))
                        <div class="mt-6">
                            <a href="{{ $cfg['ctaHref'] ?? '#' }}" class="inline-flex rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">{{ $cfg['ctaText'] }}</a>
                        </div>
                    @endif
                </div>
            </div>
        </section>
    @endif
@empty
    <section class="py-24 text-center">
        <h1 class="text-3xl font-bold text-slate-900">{{ config('app.name') }}</h1>
        <p class="mt-3 text-slate-600">Run <code>php artisan migrate --seed</code> or manage sections from Admin Dashboard.</p>
    </section>
@endforelse
@endsection
`;
  }

  private renderAdminDashboardControllerPhp(bp: ProjectBlueprint): string {
    const crudStatsLines = this.getAllAdminCruds(bp)
      .map((c) => {
        const model = toPascalCase(singularize(c.name));
        const label = toTitleCase(pluralize(singularize(c.name)));
        return `        if (class_exists(\\App\\Models\\${model}::class) && Schema::hasTable('${toSnakeCase(pluralize(singularize(c.name)))}')) {\n            $crudCounts['${label}'] = \\App\\Models\\${model}::count();\n        }`;
      })
      .join("\n");

    return `<?php

namespace App\\Http\\Controllers\\Admin;

use App\\Http\\Controllers\\Controller;
use App\\Models\\LandingSection;
use App\\Models\\User;
use Illuminate\\Support\\Facades\\Schema;
use Illuminate\\View\\View;

class DashboardController extends Controller
{
    public function index(): View
    {
        $totalUsers = Schema::hasTable('users') ? User::count() : 0;
        $recentUsers = Schema::hasTable('users') ? User::latest()->limit(5)->get() : collect();
        $totalSections = Schema::hasTable('landing_sections') ? LandingSection::count() : 0;
        $visibleSections = Schema::hasTable('landing_sections') ? LandingSection::where('is_visible', true)->count() : 0;

        $crudCounts = [];
${crudStatsLines}

        return view('admin.dashboard', compact(
            'totalUsers',
            'recentUsers',
            'totalSections',
            'visibleSections',
            'crudCounts'
        ));
    }
}
`;
  }

  private renderAdminDashboardBlade(_siteTitle: string, bp: ProjectBlueprint): string {
    const sections: string[] = [];

    if (bp.admin.widgets.includes("kpi-stats")) {
      sections.push(`    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-medium text-slate-500">Total Users</p>
            <p class="mt-2 text-2xl font-bold text-slate-900">{{ $totalUsers }}</p>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-medium text-slate-500">Landing Sections</p>
            <p class="mt-2 text-2xl font-bold text-slate-900">{{ $visibleSections }} / {{ $totalSections }}</p>
        </div>
        @foreach ($crudCounts as $label => $count)
            <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p class="text-xs font-medium text-slate-500">{{ $label }}</p>
                <p class="mt-2 text-2xl font-bold text-slate-900">{{ $count }}</p>
            </div>
        @endforeach
    </div>`);
    }

    if (bp.admin.widgets.includes("quick-actions")) {
      const links: string[] = [];
      if (bp.admin.manageLandingContent) {
        links.push(`<a href="{{ url('/admin/landing') }}" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Edit Landing Page</a>`);
      }
      if (bp.admin.manageUsers) {
        links.push(`<a href="{{ url('/admin/users') }}" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Manage Users</a>`);
      }
      for (const c of this.getAllAdminCruds(bp)) {
        if (c.api) continue;
        const slug = toKebabCase(pluralize(singularize(c.name)));
        const label = toTitleCase(pluralize(singularize(c.name)));
        links.push(`<a href="{{ url('/${slug}') }}" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Manage ${label}</a>`);
      }
      sections.push(`    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 class="text-sm font-semibold text-slate-900">Quick Actions</h2>
        <div class="mt-4 flex flex-wrap gap-3">
            ${links.join("\n            ")}
        </div>
    </div>`);
    }

    if (bp.admin.widgets.includes("recent-users")) {
      sections.push(`    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-6 py-4">
            <h2 class="text-sm font-semibold text-slate-900">Recent Users</h2>
        </div>
        <table class="min-w-full divide-y divide-slate-200 text-sm">
            <thead class="bg-slate-50">
                <tr>
                    <th class="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-500">Name</th>
                    <th class="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-500">Email</th>
                    <th class="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-500">Joined</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse ($recentUsers as $u)
                    <tr>
                        <td class="px-6 py-3 font-medium text-slate-900">{{ $u->name }}</td>
                        <td class="px-6 py-3 text-slate-600">{{ $u->email }}</td>
                        <td class="px-6 py-3 text-slate-500">{{ optional($u->created_at)->format('M d, Y') }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-6 py-6 text-center text-slate-500">No users yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>`);
    }

    return `@extends('layouts.admin')
@section('title', 'Dashboard Overview')

@section('content')
<div class="space-y-6">
${sections.join("\n\n")}
</div>
@endsection
`;
  }

  private renderAdminUserControllerPhp(): string {
    return `<?php

namespace App\\Http\\Controllers\\Admin;

use App\\Http\\Controllers\\Controller;
use App\\Models\\User;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Hash;
use Illuminate\\View\\View;

class UserController extends Controller
{
    public function index(): View
    {
        $users = User::query()->latest()->paginate(15);
        return view('admin.users.index', compact('users'));
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('status', 'User created successfully.');
    }

    public function destroy(User $user): RedirectResponse
    {
        if ($user->id === auth()->id()) {
            return back()->with('status', 'You cannot delete your own account.');
        }
        $user->delete();
        return back()->with('status', 'User deleted.');
    }
}
`;
  }

  private renderAdminUsersBlade(): string {
    return `@extends('layouts.admin')
@section('title', 'User Management')

@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <div class="lg:col-span-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
            <thead class="bg-slate-50">
                <tr>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Name</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Email</th>
                    <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @foreach ($users as $user)
                    <tr>
                        <td class="px-4 py-3 font-medium text-slate-900">{{ $user->name }}</td>
                        <td class="px-4 py-3 text-slate-600">{{ $user->email }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.users.destroy', $user) }}" class="inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-xs font-medium text-rose-600 hover:text-rose-800">Delete</button>
                            </form>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 class="text-sm font-semibold text-slate-900">Add New User</h2>
        <form method="POST" action="{{ route('admin.users.store') }}" class="mt-4 space-y-3">
            @csrf
            <input name="name" placeholder="Full name" required class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <input name="email" type="email" placeholder="Email address" required class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <input name="password" type="password" placeholder="Password (min 6)" required class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <button type="submit" class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Create User</button>
        </form>
    </div>
</div>
@endsection
`;
  }

  private renderAdminLandingControllerPhp(): string {
    return `<?php

namespace App\\Http\\Controllers\\Admin;

use App\\Http\\Controllers\\Controller;
use App\\Models\\LandingSection;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\View\\View;

class LandingManagerController extends Controller
{
    public function index(): View
    {
        $sections = LandingSection::query()->orderBy('sort_order')->get();
        return view('admin.landing.index', compact('sections'));
    }

    public function edit(LandingSection $section): View
    {
        return view('admin.landing.edit', compact('section'));
    }

    public function update(Request $request, LandingSection $section): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['nullable', 'string', 'max:255'],
            'subtitle' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:1000'],
            'image_file' => ['nullable', 'image', 'max:4096'],
            'sort_order' => ['required', 'integer'],
            'cta_text' => ['nullable', 'string', 'max:120'],
            'cta_href' => ['nullable', 'string', 'max:255'],
            'overlay_opacity' => ['nullable', 'integer', 'min:0', 'max:90'],
            'items_json' => ['nullable', 'string'],
        ]);

        $imageUrl = $data['image_url'] ?? $section->image_url;
        if ($request->hasFile('image_file')) {
            $file = $request->file('image_file');
            $filename = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads'), $filename);
            $imageUrl = '/uploads/' . $filename;
        }

        $config = $section->config ?? [];
        $config['ctaText'] = $data['cta_text'] ?? ($config['ctaText'] ?? '');
        $config['ctaHref'] = $data['cta_href'] ?? ($config['ctaHref'] ?? '#');
        if (isset($data['overlay_opacity'])) {
            $config['overlayOpacity'] = (int) $data['overlay_opacity'];
        }

        $items = $section->items ?? [];
        if (!empty($data['items_json'])) {
            $decoded = json_decode($data['items_json'], true);
            if (is_array($decoded)) {
                $items = $decoded;
            }
        }

        $section->update([
            'title' => $data['title'],
            'subtitle' => $data['subtitle'],
            'image_url' => $imageUrl,
            'sort_order' => (int) $data['sort_order'],
            'is_visible' => $request->boolean('is_visible'),
            'config' => $config,
            'items' => $items,
        ]);

        return redirect()->route('admin.landing.index')
            ->with('status', 'Landing section updated and live on homepage.');
    }

    public function toggle(LandingSection $section): RedirectResponse
    {
        $section->update(['is_visible' => !$section->is_visible]);
        return back()->with('status', 'Section visibility updated.');
    }
}
`;
  }

  private renderAdminLandingIndexBlade(): string {
    return `@extends('layouts.admin')
@section('title', 'Landing Page CMS')

@section('content')
<div class="mb-5 flex items-center justify-between">
    <p class="text-sm text-slate-600">Control what appears on your public Landing Page — edit text, hero images, cards, order, or visibility.</p>
    <a href="{{ url('/') }}" target="_blank" class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">Preview Landing Page &rarr;</a>
</div>

<div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
    <table class="min-w-full divide-y divide-slate-200 text-sm">
        <thead class="bg-slate-50">
            <tr>
                <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Order</th>
                <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Type</th>
                <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Title</th>
                <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Status</th>
                <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Actions</th>
            </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @foreach ($sections as $section)
                <tr>
                    <td class="px-4 py-3 text-slate-500">#{{ $section->sort_order }}</td>
                    <td class="px-4 py-3"><code class="rounded bg-slate-100 px-2 py-0.5 text-xs">{{ $section->type }}</code></td>
                    <td class="px-4 py-3 font-medium text-slate-900">{{ $section->title ?: $section->section_key }}</td>
                    <td class="px-4 py-3">
                        <span class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium {{ $section->is_visible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500' }}">
                            {{ $section->is_visible ? 'Visible' : 'Hidden' }}
                        </span>
                    </td>
                    <td class="px-4 py-3 text-right space-x-2">
                        <form method="POST" action="{{ route('admin.landing.toggle', $section) }}" class="inline">
                            @csrf
                            <button type="submit" class="text-xs text-slate-600 hover:text-slate-900">{{ $section->is_visible ? 'Hide' : 'Show' }}</button>
                        </form>
                        <a href="{{ route('admin.landing.edit', $section) }}" class="text-xs font-semibold text-blue-600 hover:text-blue-800">Edit Content</a>
                    </td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
@endsection
`;
  }

  private renderAdminLandingEditBlade(): string {
    return `@extends('layouts.admin')
@section('title', 'Edit Landing Section')

@section('content')
<div class="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
    <form method="POST" action="{{ route('admin.landing.update', $section) }}" enctype="multipart/form-data" class="space-y-4">
        @csrf
        @method('PUT')

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label class="block text-xs font-semibold text-slate-600">Section Title</label>
                <input name="title" value="{{ old('title', $section->title) }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-600">Sort Order</label>
                <input name="sort_order" type="number" value="{{ old('sort_order', $section->sort_order) }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
        </div>

        <div>
            <label class="block text-xs font-semibold text-slate-600">Subtitle / Description</label>
            <textarea name="subtitle" rows="3" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">{{ old('subtitle', $section->subtitle) }}</textarea>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label class="block text-xs font-semibold text-slate-600">Image URL</label>
                <input name="image_url" value="{{ old('image_url', $section->image_url) }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-600">Or Upload Image</label>
                <input name="image_file" type="file" accept="image/*" class="mt-1 w-full text-sm">
            </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
            <div>
                <label class="block text-xs font-semibold text-slate-600">CTA Button Text</label>
                <input name="cta_text" value="{{ old('cta_text', $section->config['ctaText'] ?? '') }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-600">CTA Link</label>
                <input name="cta_href" value="{{ old('cta_href', $section->config['ctaHref'] ?? '#') }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-600">Overlay Opacity (0-90)</label>
                <input name="overlay_opacity" type="number" min="0" max="90" value="{{ old('overlay_opacity', $section->config['overlayOpacity'] ?? 55) }}" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            </div>
        </div>

        <div>
            <label class="block text-xs font-semibold text-slate-600">Cards / Items (JSON)</label>
            <textarea name="items_json" rows="6" class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs">{{ json_encode($section->items ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) }}</textarea>
        </div>

        <label class="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="is_visible" value="1" {{ $section->is_visible ? 'checked' : '' }}> Visible on public Landing Page
        </label>

        <div class="flex justify-end gap-3 pt-2">
            <a href="{{ route('admin.landing.index') }}" class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</a>
            <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Save Changes</button>
        </div>
    </form>
</div>
@endsection
`;
  }

  private renderArticlesMigrationPhp(): string {
    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->longText('content')->nullable();
            $table->string('status')->default('published');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
`;
  }

  private renderArticleModelPhp(): string {
    return `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Article extends Model
{
    protected $fillable = ['user_id', 'title', 'slug', 'content', 'status'];
}
`;
  }

  private renderAdminArticleControllerPhp(): string {
    return `<?php

namespace App\\Http\\Controllers\\Admin;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Article;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Str;
use Illuminate\\View\\View;

class ArticleController extends Controller
{
    public function index(): View
    {
        $articles = Article::latest()->paginate(15);
        return view('admin.articles.index', compact('articles'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['nullable', 'string'],
        ]);
        Article::create([
            'user_id' => auth()->id(),
            'title' => $data['title'],
            'slug' => Str::slug($data['title']) . '-' . Str::lower(Str::random(4)),
            'content' => $data['content'] ?? '',
            'status' => 'published',
        ]);
        return back()->with('status', 'Article published.');
    }

    public function destroy(Article $article): RedirectResponse
    {
        $article->delete();
        return back()->with('status', 'Article deleted.');
    }
}
`;
  }

  private renderAdminArticlesBlade(): string {
    return `@extends('layouts.admin')
@section('title', 'Articles / News')

@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <div class="lg:col-span-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
            <thead class="bg-slate-50">
                <tr>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Title</th>
                    <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse ($articles as $article)
                    <tr>
                        <td class="px-4 py-3 font-medium text-slate-900">{{ $article->title }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.articles.destroy', $article) }}" class="inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-xs text-rose-600">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="2" class="px-4 py-6 text-center text-slate-500">No articles yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 class="text-sm font-semibold text-slate-900">Publish New Article</h2>
        <form method="POST" action="{{ route('admin.articles.store') }}" class="mt-4 space-y-3">
            @csrf
            <input name="title" placeholder="Article title" required class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <textarea name="content" rows="4" placeholder="Write content..." class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"></textarea>
            <button type="submit" class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Publish</button>
        </form>
    </div>
</div>
@endsection
`;
  }

  private renderAdminRoutesPhp(bp: ProjectBlueprint): string {
    const lines: string[] = [
      `    Route::get('/', [\\App\\Http\\Controllers\\Admin\\DashboardController::class, 'index'])->name('dashboard');`,
    ];
    if (bp.admin.manageUsers) {
      lines.push(
        `    Route::get('/users', [\\App\\Http\\Controllers\\Admin\\UserController::class, 'index'])->name('users.index');`,
        `    Route::post('/users', [\\App\\Http\\Controllers\\Admin\\UserController::class, 'store'])->name('users.store');`,
        `    Route::delete('/users/{user}', [\\App\\Http\\Controllers\\Admin\\UserController::class, 'destroy'])->name('users.destroy');`
      );
    }
    if (bp.admin.manageLandingContent && (bp.landing.enabled || bp.entryPoint === "landing")) {
      lines.push(
        `    Route::get('/landing', [\\App\\Http\\Controllers\\Admin\\LandingManagerController::class, 'index'])->name('landing.index');`,
        `    Route::get('/landing/{section}/edit', [\\App\\Http\\Controllers\\Admin\\LandingManagerController::class, 'edit'])->name('landing.edit');`,
        `    Route::put('/landing/{section}', [\\App\\Http\\Controllers\\Admin\\LandingManagerController::class, 'update'])->name('landing.update');`,
        `    Route::post('/landing/{section}/toggle', [\\App\\Http\\Controllers\\Admin\\LandingManagerController::class, 'toggle'])->name('landing.toggle');`
      );
    }
    if (bp.admin.manageArticles) {
      lines.push(
        `    Route::get('/articles', [\\App\\Http\\Controllers\\Admin\\ArticleController::class, 'index'])->name('articles.index');`,
        `    Route::post('/articles', [\\App\\Http\\Controllers\\Admin\\ArticleController::class, 'store'])->name('articles.store');`,
        `    Route::delete('/articles/{article}', [\\App\\Http\\Controllers\\Admin\\ArticleController::class, 'destroy'])->name('articles.destroy');`
      );
    }

    return `<?php

use Illuminate\\Support\\Facades\\Route;

Route::middleware(['web', 'auth'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
${lines.join("\n")}
    });
`;
  }

  private renderDatabaseSeederPhp(bp: ProjectBlueprint): string {
    const adminSeed = bp.auth.seedAdmin
      ? `        User::updateOrCreate(
            ['email' => '${escapePhpString(bp.auth.adminEmail)}'],
            [
                'name' => '${escapePhpString(bp.auth.adminName)}',
                'password' => Hash::make('${escapePhpString(bp.auth.adminPassword)}'),
            ]
        );`
      : "";
    const landingSeed =
      bp.landing.enabled || bp.entryPoint === "landing"
        ? `        $this->call(LandingSectionSeeder::class);`
        : "";

    return `<?php

namespace Database\\Seeders;

use App\\Models\\User;
use Illuminate\\Database\\Seeder;
use Illuminate\\Support\\Facades\\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
${adminSeed}
${landingSeed}
    }
}
`;
  }

  private hasMigrationEndingWith(projectRoot: string, suffix: string): boolean {
    const dir = path.join(projectRoot, "database", "migrations");
    if (!fs.existsSync(dir)) return false;
    return fs.readdirSync(dir).some((f) => f.endsWith(suffix));
  }

  private getAllAdminCruds(bp: ProjectBlueprint): Array<{ name: string; showInAdmin: boolean; api: boolean }> {
    const systemTables = new Set(["users", "landing_sections", "articles"]);
    const seen = new Set<string>();
    const list: Array<{ name: string; showInAdmin: boolean; api: boolean }> = [];

    for (const c of bp.cruds) {
      const tbl = toSnakeCase(pluralize(singularize(c.name)));
      if (seen.has(tbl)) continue;
      seen.add(tbl);
      list.push(c);
    }
    for (const t of bp.tables) {
      const tbl = toSnakeCase(t.name);
      if (systemTables.has(tbl) || t.system || seen.has(tbl)) continue;
      seen.add(tbl);
      list.push({
        name: toPascalCase(singularize(tbl)),
        showInAdmin: true,
        api: false,
      });
    }
    return list;
  }

  private renderAddForeignKeyMigrationPhp(
    targetTable: string,
    fkColumn: string,
    referencedTable: string,
    onDelete: "cascade" | "set null" | "restrict"
  ): string {
    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('${targetTable}') && !Schema::hasColumn('${targetTable}', '${fkColumn}')) {
            Schema::table('${targetTable}', function (Blueprint $table) {
                $table->foreignId('${fkColumn}')
                    ->nullable()
                    ->constrained('${referencedTable}')
                    ->onDelete('${onDelete}');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('${targetTable}') && Schema::hasColumn('${targetTable}', '${fkColumn}')) {
            Schema::table('${targetTable}', function (Blueprint $table) {
                $table->dropConstrainedForeignId('${fkColumn}');
            });
        }
    }
};
`;
  }

  private renderPivotMigrationPhp(
    pivotTable: string,
    tableA: string,
    fkA: string,
    tableB: string,
    fkB: string
  ): string {
    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('${pivotTable}')) {
            Schema::create('${pivotTable}', function (Blueprint $table) {
                $table->id();
                $table->foreignId('${fkA}')->constrained('${tableA}')->cascadeOnDelete();
                $table->foreignId('${fkB}')->constrained('${tableB}')->cascadeOnDelete();
                $table->unique(['${fkA}', '${fkB}']);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('${pivotTable}');
    }
};
`;
  }

  private injectModelRelationSafe(
    projectRoot: string,
    modelName: string,
    rel: {
      name: string;
      type: "hasMany" | "hasOne" | "belongsTo" | "belongsToMany";
      model: string;
      foreign_key?: string;
      pivot_table?: string;
    }
  ): void {
    const modelPath = path.join(projectRoot, "app", "Models", `${modelName}.php`);
    if (!fs.existsSync(modelPath)) return;
    let php = fs.readFileSync(modelPath, "utf8");
    const res = this.databaseEngine.injectRelationshipIntoModelPhp(php, rel);
    php = res.updated;

    // If belongsTo with foreign_key, also add fk to $fillable if not already present
    if (rel.type === "belongsTo" && rel.foreign_key && !php.includes(`'${rel.foreign_key}'`)) {
      php = php.replace(
        /protected \$fillable\s*=\s*\[/,
        `protected $fillable = [\n        '${rel.foreign_key}',`
      );
    }
    fs.writeFileSync(modelPath, php, "utf8");
  }
}

export function defaultLandingBlocks(siteTitle: string): LandingBlock[] {
  return [
    {
      id: "hero-main",
      type: "hero-full-image",
      visible: true,
      title: `Welcome to ${siteTitle}`,
      subtitle: "Modern web platform built with Laravel 12, dynamic CMS controls, and clean minimalist design.",
      imageUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80",
      overlayOpacity: 55,
      align: "center",
      columns: 3,
      ctaText: "Explore Highlights",
      ctaHref: "#cards",
      secondaryCtaText: "Admin Login",
      secondaryCtaHref: "/login",
      items: [],
    },
    {
      id: "showcase-cards",
      type: "picture-cards",
      visible: true,
      title: "Featured Showcase",
      subtitle: "Manage every card title, image, and description right from your Admin Dashboard.",
      imageUrl: "",
      overlayOpacity: 55,
      align: "left",
      columns: 3,
      ctaText: "",
      ctaHref: "#",
      secondaryCtaText: "",
      secondaryCtaHref: "#",
      items: [
        {
          title: "Fast Deployment",
          description: "Ready-to-use Laravel architecture with migrations, auth, and modular routes.",
          imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80",
          tag: "Platform",
          value: "",
          linkText: "",
          linkUrl: "#",
        },
        {
          title: "Visual Content Control",
          description: "Update hero banners, gallery pictures, and cards without touching source code.",
          imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
          tag: "CMS",
          value: "",
          linkText: "",
          linkUrl: "#",
        },
        {
          title: "Built-In Security",
          description: "Session authentication, CSRF protection, and Eloquent validation included.",
          imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
          tag: "Security",
          value: "",
          linkText: "",
          linkUrl: "#",
        },
      ],
    },
    {
      id: "cta-bottom",
      type: "cta-banner",
      visible: true,
      title: "Ready to Customize Your Platform?",
      subtitle: "Sign in to the Admin Dashboard to edit sections, manage users, and oversee your data.",
      imageUrl: "",
      overlayOpacity: 55,
      align: "center",
      columns: 3,
      ctaText: "Open Admin Dashboard",
      ctaHref: "/admin",
      secondaryCtaText: "",
      secondaryCtaHref: "#",
      items: [],
    },
  ];
}

function escapePhpString(str: string): string {
  return String(str ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function escapePhpBlade(str: string): string {
  return String(str ?? "").replace(/'/g, "\\'");
}
