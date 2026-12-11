import fs from "node:fs";
import path from "node:path";
import { execa } from "execa";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { EnvironmentManager } from "../../managers/environment.manager.js";
import { InventoryManager } from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { isValidProjectName } from "../../utils/strings.js";
import { InstallationEngine } from "../installation/installation.engine.js";
import { ThemeEngine } from "../theme/theme.engine.js";

export interface CreateProjectOptions {
  projectName: string;
  targetParentDir: string;
  laravelVersion?: string;
  phpVersion?: string;
  database?: string;
  frontend?: string;
  template?: string;
  theme?: string;
  installAuth?: boolean;
  noInstall?: boolean;
  force?: boolean;
  dryRun?: boolean;
  onStep?: (step: string) => void;
}

export interface CreateProjectResult {
  dryRun: boolean;
  projectName: string;
  projectPath: string;
  laravelVersion: string;
  database: string;
  template?: string;
  installedInventories: string[];
}

export class ProjectGenerator {
  private readonly envManager = new EnvironmentManager();
  private readonly projectManager = new ProjectManager();
  private readonly adapterRegistry = new LaravelAdapterRegistry();

  constructor(private readonly inventoryManager: InventoryManager) {}

  public async create(options: CreateProjectOptions): Promise<CreateProjectResult> {
    if (!isValidProjectName(options.projectName)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid project name "${options.projectName}".`,
        resolution: "Use letters, numbers, hyphens, dots, or underscores (no spaces or slashes).",
      });
    }

    const laravelVersion = options.laravelVersion ?? "12";
    // Validate framework adapter supports requested Laravel version
    const adapter = this.adapterRegistry.resolve(laravelVersion);

    const targetDir = path.resolve(options.targetParentDir, options.projectName);
    const dirExistedBefore = fs.existsSync(targetDir);

    if (dirExistedBefore) {
      const entries = fs.readdirSync(targetDir);
      if (entries.length > 0 && !options.force) {
        throw new ZeLaravelError({
          code: "ZL006",
          message: `Target directory "${targetDir}" already exists and is not empty.`,
          resolution: "Choose another project name or pass --force.",
        });
      }
    }

    const database = options.database ?? "mysql";
    const templateId = options.template
      ? options.template.startsWith("template.")
        ? options.template
        : `template.${options.template}`
      : undefined;

    if (templateId) {
      this.inventoryManager.require(templateId);
    }

    const inventoriesToInstall: string[] = [];
    if (options.installAuth) {
      if (this.inventoryManager.get("module.authentication")) {
        inventoriesToInstall.push("module.authentication");
      }
    }
    if (templateId) {
      inventoriesToInstall.push(templateId);
    }

    if (options.dryRun) {
      return {
        dryRun: true,
        projectName: options.projectName,
        projectPath: targetDir,
        laravelVersion,
        database,
        template: templateId,
        installedInventories: inventoriesToInstall,
      };
    }

    // 1. Environment Check
    options.onStep?.("Checking environment");
    const env = await this.envManager.detect();
    if (!env.php.available) {
      throw new ZeLaravelError({
        code: "ZL013",
        message: "PHP is required to create a Laravel project, but PHP was not found in PATH.",
        resolution: "Install PHP >= 8.2 and ensure it is available in your system PATH.",
      });
    }
    if (!env.composer.available && !options.noInstall) {
      throw new ZeLaravelError({
        code: "ZL013",
        message: "Composer is required to create a Laravel project, but Composer was not found in PATH.",
        resolution: "Install Composer or pass --no-install to scaffold a local project structure.",
      });
    }

    const createdFreshDir = !dirExistedBefore;

    try {
      // 2. Create Laravel project via Composer (or minimal scaffold if --no-install)
      options.onStep?.("Creating Laravel project");
      if (options.noInstall) {
        this.scaffoldMinimalLaravel(targetDir, options.projectName, laravelVersion, database);
      } else {
        const constraint = `^${laravelVersion}.0`;
        await execa(
          "composer",
          ["create-project", "laravel/laravel", targetDir, constraint, "--no-interaction"],
          { stdio: "pipe" }
        );
      }

      // 3. Configure DB connection in .env if present
      this.updateEnvDatabase(targetDir, database, options.projectName);

      // 4. Configure Tailwind CSS 4 + Alpine.js + Design System Theme
      options.onStep?.("Configuring Tailwind CSS & Alpine.js");
      adapter.configureTailwind(targetDir);
      adapter.configureAlpine(targetDir);

      // 5. Initialize .zeleravel/
      options.onStep?.("Initializing zeLaravel metadata");
      this.projectManager.initializeProject(targetDir, {
        project_name: options.projectName,
        framework: { name: "laravel", version: `${laravelVersion}.0.0` },
        database: { driver: database },
        frontend: { css: "tailwindcss", version: "4", javascript: "alpinejs" },
        theme: options.theme ?? "blue",
      });

      const themeEngine = new ThemeEngine(
        this.inventoryManager,
        this.projectManager,
        this.adapterRegistry
      );
      themeEngine.applyTheme(targetDir, options.theme ?? "blue");

      // 6. Install optional modules / starter template
      const installedIds: string[] = [];
      if (inventoriesToInstall.length > 0) {
        options.onStep?.("Installing starter template & modules");
        const installEngine = new InstallationEngine(this.inventoryManager);
        const res = await installEngine.install(targetDir, inventoriesToInstall, {
          force: true,
        });
        installedIds.push(...res.installedIds);
      }

      return {
        dryRun: false,
        projectName: options.projectName,
        projectPath: targetDir,
        laravelVersion,
        database,
        template: templateId,
        installedInventories: installedIds,
      };
    } catch (error) {
      // Cleanup freshly created directory on mid-process failure (PRD 5.3)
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

  private scaffoldMinimalLaravel(
    targetDir: string,
    projectName: string,
    laravelVersion: string,
    database: string
  ): void {
    const dirs = [
      "app/Http/Controllers",
      "app/Http/Requests",
      "app/Models",
      "app/DataProviders",
      "bootstrap",
      "config",
      "database/migrations",
      "database/seeders",
      "public",
      "resources/css",
      "resources/js",
      "resources/views/components",
      "resources/views/layouts",
      "resources/views/pages",
      "routes/zeleravel",
    ];
    for (const d of dirs) {
      fs.mkdirSync(path.join(targetDir, d), { recursive: true });
    }

    fs.writeFileSync(
      path.join(targetDir, "artisan"),
      "#!/usr/bin/env php\n<?php\n// Laravel Artisan CLI stub\n",
      "utf8"
    );

    fs.writeFileSync(
      path.join(targetDir, "composer.json"),
      JSON.stringify(
        {
          name: `zeleravel/${projectName}`,
          type: "project",
          require: {
            php: "^8.2",
            "laravel/framework": `^${laravelVersion}.0`,
          },
          autoload: {
            "psr-4": {
              "App\\": "app/",
            },
          },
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
          scripts: {
            dev: "vite",
            build: "vite build",
          },
          dependencies: {
            alpinejs: "^3.14.0",
          },
          devDependencies: {
            "@tailwindcss/vite": "^4.0.0",
            tailwindcss: "^4.0.0",
            vite: "^6.0.0",
          },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );

    fs.writeFileSync(
      path.join(targetDir, ".env"),
      `APP_NAME="${projectName}"\nAPP_ENV=local\nAPP_DEBUG=true\nDB_CONNECTION=${database}\nDB_DATABASE=${projectName.replace(/[^a-zA-Z0-9_]/g, "_")}\n`,
      "utf8"
    );

    fs.writeFileSync(
      path.join(targetDir, "routes/web.php"),
      `<?php\n\nuse Illuminate\\Support\\Facades\\Route;\n\nRoute::get('/', function () {\n    return view('welcome');\n});\n`,
      "utf8"
    );
  }

  private updateEnvDatabase(
    projectRoot: string,
    driver: string,
    projectName: string
  ): void {
    const envPath = path.join(projectRoot, ".env");
    if (!fs.existsSync(envPath)) return;
    let content = fs.readFileSync(envPath, "utf8");
    if (/^DB_CONNECTION=/m.test(content)) {
      content = content.replace(/^DB_CONNECTION=.*/m, `DB_CONNECTION=${driver}`);
    } else {
      content += `\nDB_CONNECTION=${driver}\n`;
    }
    const dbName = projectName.toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (/^#?\s*DB_DATABASE=/m.test(content) && driver !== "sqlite") {
      content = content.replace(/^#?\s*DB_DATABASE=.*/m, `DB_DATABASE=${dbName}`);
    }
    fs.writeFileSync(envPath, content, "utf8");
  }
}
