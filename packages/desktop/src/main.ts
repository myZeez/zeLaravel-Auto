import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from "electron";
import {
  ADMIN_WIDGET_TYPES,
  BlueprintEngine,
  BUILTIN_THEMES,
  COLUMN_TYPES,
  ConfigManager,
  CrudGenerator,
  DatabaseEngine,
  defaultLandingBlocks,
  EnvironmentManager,
  InstallationEngine,
  InventoryManager,
  isZeLaravelError,
  LANDING_BLOCK_TYPES,
  LaravelAdapterRegistry,
  PageEngine,
  parseFieldsSpec,
  ProjectGenerator,
  ProjectManager,
  RELATIONSHIP_TYPES,
  resolveInventoryRoot,
  ThemeEngine,
  ZELERAVEL_VERSION,
  type ProjectBlueprint,
} from "zeleravel";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getDesktopInventoryRoot(): string {
  if (app.isPackaged) {
    const packagedInv = path.join(process.resourcesPath, "inventory");
    if (fs.existsSync(packagedInv)) return packagedInv;
  }
  return resolveInventoryRoot();
}

function createEngines() {
  const inventoryRoot = getDesktopInventoryRoot();
  const inventoryManager = new InventoryManager(inventoryRoot);
  const projectManager = new ProjectManager();
  const envManager = new EnvironmentManager();
  const installationEngine = new InstallationEngine(inventoryManager);
  const blueprintEngine = new BlueprintEngine(inventoryManager);
  const projectGenerator = new ProjectGenerator(inventoryManager);
  const crudGenerator = new CrudGenerator();
  const databaseEngine = new DatabaseEngine();
  const pageEngine = new PageEngine(inventoryManager);
  const themeEngine = new ThemeEngine(inventoryManager, projectManager);
  const configManager = new ConfigManager(projectManager);
  const adapterRegistry = new LaravelAdapterRegistry();

  return {
    inventoryRoot,
    inventoryManager,
    projectManager,
    envManager,
    installationEngine,
    blueprintEngine,
    projectGenerator,
    crudGenerator,
    databaseEngine,
    pageEngine,
    themeEngine,
    configManager,
    adapterRegistry,
  };
}

let mainWindow: BrowserWindow | null = null;
let artisanServerProcess: ChildProcess | null = null;
let artisanServerProject: string | null = null;
let artisanServerPort = 8000;

function stopArtisanServer(): void {
  if (artisanServerProcess && !artisanServerProcess.killed) {
    try {
      artisanServerProcess.kill();
    } catch {
      // Ignore already exited
    }
  }
  artisanServerProcess = null;
  artisanServerProject = null;
}

function createWindow(): void {
  const iconPath = path.resolve(__dirname, "../assets/icon.png");

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1020,
    minHeight: 680,
    title: "zeLaravel Studio",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: "#0f172a",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function wrapIpc<TArgs extends unknown[], TResult>(
  channel: string,
  handler: (...args: TArgs) => Promise<TResult> | TResult
): void {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      const data = await handler(...(args as TArgs));
      return { ok: true, data };
    } catch (error: unknown) {
      if (isZeLaravelError(error)) {
        return {
          ok: false,
          error: error.toJSON(),
        };
      }
      return {
        ok: false,
        error: {
          code: "ZL015",
          title: "Operation failed",
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  });
}

function registerIpcHandlers(): void {
  const engines = createEngines();

  wrapIpc("app:meta", () => ({
    version: ZELERAVEL_VERSION,
    platform: process.platform,
    inventoryRoot: engines.inventoryRoot,
    columnTypes: [...COLUMN_TYPES],
    relationshipTypes: [...RELATIONSHIP_TYPES],
    builtinThemes: Object.values(BUILTIN_THEMES),
    landingBlockTypes: [...LANDING_BLOCK_TYPES],
    adminWidgetTypes: [...ADMIN_WIDGET_TYPES],
    defaultLandingBlocks: defaultLandingBlocks("My Application"),
  }));

  wrapIpc("blueprint:load", (projectRoot: string) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return engines.blueprintEngine.loadBlueprint(detected.root);
  });

  wrapIpc("blueprint:checkTarget", (parentDir: string, projectName: string) => {
    return engines.blueprintEngine.checkTarget(parentDir, projectName);
  });

  wrapIpc("blueprint:build", async (blueprint: ProjectBlueprint) => {
    return engines.blueprintEngine.build(blueprint, (step) => {
      mainWindow?.webContents.send("blueprint:progress", step);
    });
  });

  wrapIpc("project:runMigrate", async (projectRoot: string) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return new Promise((resolve, reject) => {
      const child = spawn("php", ["artisan", "migrate", "--force", "--seed"], {
        cwd: detected.root,
      });
      let out = "";
      let err = "";
      child.stdout.on("data", (d) => (out += String(d)));
      child.stderr.on("data", (d) => (err += String(d)));
      child.on("error", (e) => reject(e));
      child.on("close", (code) => {
        if (code === 0) {
          resolve({ output: out.trim() || "Migrations and seeders completed." });
        } else {
          reject(new Error((err || out || `php artisan migrate exited with code ${code}`).trim()));
        }
      });
    });
  });

  wrapIpc("server:status", () => ({
    running: Boolean(artisanServerProcess && !artisanServerProcess.killed),
    projectRoot: artisanServerProject,
    url: `http://127.0.0.1:${artisanServerPort}`,
  }));

  wrapIpc("server:start", async (projectRoot: string, port: number = 8000) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    stopArtisanServer();
    artisanServerPort = port;
    artisanServerProject = detected.root;

    artisanServerProcess = spawn(
      "php",
      ["artisan", "serve", "--host=127.0.0.1", `--port=${port}`],
      { cwd: detected.root, stdio: "pipe" }
    );

    artisanServerProcess.on("exit", () => {
      artisanServerProcess = null;
      artisanServerProject = null;
    });

    await new Promise((r) => setTimeout(r, 1200));
    const url = `http://127.0.0.1:${port}`;
    await shell.openExternal(url);
    return { running: true, url, projectRoot: detected.root };
  });

  wrapIpc("server:stop", () => {
    stopArtisanServer();
    return { running: false };
  });

  wrapIpc("dialog:pickFolder", async (title?: string) => {
    const res = await dialog.showOpenDialog({
      title: title ?? "Select Folder",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
  });

  wrapIpc("shell:openFolder", async (targetPath: string) => {
    if (!targetPath || !fs.existsSync(targetPath)) {
      throw new Error(`Folder does not exist: ${targetPath}`);
    }
    await shell.openPath(targetPath);
    return true;
  });

  wrapIpc("shell:openExternal", async (url: string) => {
    if (!/^https?:\/\//i.test(url)) {
      throw new Error("Only http(s) URLs can be opened.");
    }
    await shell.openExternal(url);
    return true;
  });

  // Project inspection & initialization
  wrapIpc("project:inspect", (dirPath: string) => {
    const detected = engines.projectManager.requireLaravelProject(dirPath);
    const meta = detected.isInitialized
      ? engines.projectManager.readProjectMetadata(detected.root)
      : null;
    const installed = detected.isInitialized
      ? engines.projectManager.readInstalledRegistry(detected.root)
      : { inventory: {} };
    const audit = detected.isInitialized
      ? engines.projectManager.auditOwnership(detected.root)
      : { total: 0, intact: [], modified: [], missing: [] };

    return {
      detected,
      metadata: meta,
      installed: installed.inventory,
      audit: {
        total: audit.total,
        intactCount: audit.intact.length,
        modifiedCount: audit.modified.length,
        missingCount: audit.missing.length,
        modified: audit.modified,
        missing: audit.missing,
      },
    };
  });

  wrapIpc("project:init", (dirPath: string) => {
    const detected = engines.projectManager.requireLaravelProject(dirPath);
    return engines.projectManager.initializeProject(detected.root);
  });

  wrapIpc(
    "project:create",
    async (payload: {
      projectName: string;
      parentDir: string;
      database: string;
      template?: string;
      theme?: string;
      installAuth: boolean;
      noInstall: boolean;
      dryRun?: boolean;
    }) => {
      return engines.projectGenerator.create({
        projectName: payload.projectName,
        targetParentDir: payload.parentDir,
        laravelVersion: "12",
        database: payload.database,
        template: payload.template || undefined,
        theme: payload.theme || "blue",
        installAuth: payload.installAuth,
        noInstall: payload.noInstall,
        dryRun: Boolean(payload.dryRun),
      });
    }
  );

  // Inventory Store
  wrapIpc("inventory:list", (projectRoot?: string | null) => {
    const all = engines.inventoryManager.list();
    const installedReg =
      projectRoot && engines.projectManager.isLaravelProject(projectRoot)
        ? engines.projectManager.readInstalledRegistry(projectRoot)
        : { inventory: {} };

    return all.map((entry) => ({
      manifest: entry.manifest,
      installed: Boolean(installedReg.inventory[entry.manifest.id]),
      installedInfo: installedReg.inventory[entry.manifest.id] ?? null,
    }));
  });

  wrapIpc(
    "inventory:plan",
    (projectRoot: string, inventoryId: string) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      const plan = engines.installationEngine.plan(detected.root, [inventoryId]);
      return {
        targetIds: plan.targetIds,
        orderedIds: plan.resolved.orderedEntries.map((e) => ({
          id: e.manifest.id,
          name: e.manifest.name,
          type: e.manifest.type,
          version: e.manifest.version,
        })),
        alreadyInstalled: plan.resolved.alreadyInstalled,
        files: plan.fileWrites.map((f) => ({
          destination: f.destination,
          operation: f.operation,
          owner: f.owner,
          conflictState: f.conflict.state,
        })),
        migrations: plan.migrations.map((m) => ({
          table: m.table,
          destination: m.destination,
          skippedExisting: m.skippedExisting,
        })),
        routes: plan.routesToRegister,
        dataProviders: plan.dataProviders.map((d) => d.destination),
        conflictsCount: plan.conflicts.length,
      };
    }
  );

  wrapIpc(
    "inventory:install",
    async (projectRoot: string, inventoryId: string, opts?: { force?: boolean; dryRun?: boolean }) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      const res = await engines.installationEngine.install(detected.root, [inventoryId], {
        force: Boolean(opts?.force),
        dryRun: Boolean(opts?.dryRun),
      });
      return {
        dryRun: res.dryRun,
        transactionId: res.transactionId,
        installedIds: res.installedIds,
        writtenFiles: res.writtenFiles,
        skippedFiles: res.skippedFiles,
        generatedMigrations: res.generatedMigrations,
        registeredRoutes: res.registeredRoutes,
      };
    }
  );

  wrapIpc(
    "inventory:remove",
    async (projectRoot: string, inventoryId: string, opts?: { keepAllFiles?: boolean }) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      return engines.installationEngine.remove(detected.root, inventoryId, {
        keepAllFiles: Boolean(opts?.keepAllFiles),
      });
    }
  );

  // CRUD & Code Generators
  wrapIpc(
    "generator:crud",
    async (
      projectRoot: string,
      payload: {
        resourceName: string;
        fieldsSpec: string;
        api: boolean;
        generateModel: boolean;
        generateController: boolean;
        generateViews: boolean;
        generateRoutes: boolean;
        generateMigration: boolean;
        dryRun?: boolean;
        force?: boolean;
      }
    ) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      const fields = parseFieldsSpec(payload.fieldsSpec);
      return engines.crudGenerator.generateCrud(detected.root, {
        resourceName: payload.resourceName,
        fields,
        api: payload.api,
        generateModel: payload.generateModel,
        generateController: payload.generateController,
        generateViews: payload.generateViews,
        generateRoutes: payload.generateRoutes,
        generateMigration: payload.generateMigration,
        dryRun: payload.dryRun,
        force: payload.force,
      });
    }
  );

  wrapIpc(
    "generator:component",
    async (projectRoot: string, name: string, variantsCsv: string, force: boolean = false) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      const variants = variantsCsv
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      return engines.crudGenerator.generateComponent(detected.root, name, {
        variants: variants.length > 0 ? variants : ["default"],
        force,
      });
    }
  );

  // Database Engine
  wrapIpc("db:inspect", (projectRoot: string) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return engines.databaseEngine.inspectProjectDatabase(detected.root);
  });

  wrapIpc(
    "db:createTable",
    (projectRoot: string, tableName: string, columnsSpec: string, softDeletes: boolean) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      engines.projectManager.ensureInitialized(detected.root);
      const parsed = parseFieldsSpec(columnsSpec);
      const tableDef = {
        name: tableName.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"),
        options: { timestamps: true, soft_deletes: softDeletes },
        columns: [
          { name: "id", type: "id" as const, nullable: false, unique: false, index: false },
          ...parsed.map((f) => ({
            name: f.name,
            type: f.type,
            nullable: !f.required,
            unique: false,
            index: false,
          })),
        ],
        indexes: [],
        foreign_keys: [],
      };
      engines.databaseEngine.validateTable(tableDef);
      const php = engines.databaseEngine.generateMigrationPhp(tableDef);
      const filename = engines.databaseEngine.buildMigrationFilename(`create_${tableDef.name}_table`);
      const relPath = `database/migrations/${filename}`;
      const absPath = path.join(detected.root, relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, php, "utf8");
      return { table: tableDef.name, migration: relPath };
    }
  );

  wrapIpc(
    "db:addRelation",
    (
      projectRoot: string,
      payload: { modelA: string; type: string; modelB: string; foreignKey?: string }
    ) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      const modelFile = path.join(detected.root, "app/Models", `${payload.modelA}.php`);
      if (!fs.existsSync(modelFile)) {
        throw new Error(`Model file app/Models/${payload.modelA}.php not found.`);
      }
      const existing = fs.readFileSync(modelFile, "utf8");
      const methodName = payload.type.includes("Many")
        ? `${payload.modelB.charAt(0).toLowerCase()}${payload.modelB.slice(1)}s`
        : `${payload.modelB.charAt(0).toLowerCase()}${payload.modelB.slice(1)}`;
      const res = engines.databaseEngine.injectRelationshipIntoModelPhp(existing, {
        name: methodName,
        type: payload.type as (typeof RELATIONSHIP_TYPES)[number],
        model: `App\\Models\\${payload.modelB}`,
        foreign_key: payload.foreignKey || undefined,
      });
      if (res.added) {
        fs.writeFileSync(modelFile, res.updated, "utf8");
      }
      return { added: res.added, methodName, file: `app/Models/${payload.modelA}.php` };
    }
  );

  // Page Builder
  wrapIpc("page:list", (projectRoot: string) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return engines.pageEngine.listPages(detected.root);
  });

  wrapIpc(
    "page:create",
    (projectRoot: string, name: string, layout: string, route?: string) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      return engines.pageEngine.createPage(detected.root, name, { layout, route });
    }
  );

  wrapIpc(
    "page:addSection",
    (projectRoot: string, pageId: string, componentId: string) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      return engines.pageEngine.addSection(detected.root, pageId, componentId);
    }
  );

  wrapIpc(
    "page:removeSection",
    (projectRoot: string, pageId: string, componentId: string) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      return engines.pageEngine.removeSection(detected.root, pageId, componentId);
    }
  );

  wrapIpc("page:build", async (projectRoot: string, pageId: string, force: boolean = true) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return engines.pageEngine.buildPage(detected.root, pageId, { force });
  });

  // Theme Engine
  wrapIpc("theme:list", (projectRoot?: string | null) => {
    const root =
      projectRoot && engines.projectManager.isLaravelProject(projectRoot)
        ? projectRoot
        : undefined;
    return engines.themeEngine.listThemes(root);
  });

  wrapIpc("theme:apply", (projectRoot: string, themeId: string) => {
    const detected = engines.projectManager.requireLaravelProject(projectRoot);
    return engines.themeEngine.applyTheme(detected.root, themeId);
  });

  wrapIpc(
    "theme:create",
    (projectRoot: string, name: string, primary: string, secondary?: string) => {
      const detected = engines.projectManager.requireLaravelProject(projectRoot);
      engines.projectManager.ensureInitialized(detected.root);
      return engines.themeEngine.createCustomTheme(detected.root, name, {
        primary,
        secondary,
      });
    }
  );

  // Doctor diagnostics
  wrapIpc("doctor:run", async (projectRoot?: string | null) => {
    const env = await engines.envManager.detect();
    const checks: Array<{ name: string; status: "ok" | "warn" | "fail"; message: string }> = [
      {
        name: "Node.js Runtime",
        status: env.node.available ? "ok" : "fail",
        message: env.node.available ? `Node.js ${env.node.version}` : "Not detected",
      },
      {
        name: "PHP",
        status: env.php.available ? "ok" : "fail",
        message: env.php.available ? `PHP ${env.php.version}` : "PHP not found in PATH",
      },
      {
        name: "Composer",
        status: env.composer.available ? "ok" : "warn",
        message: env.composer.available ? `Composer ${env.composer.version}` : "Composer not found in PATH",
      },
      {
        name: "Git",
        status: env.git.available ? "ok" : "warn",
        message: env.git.available ? `Git ${env.git.version}` : "Optional (not found)",
      },
      {
        name: "Inventory Registry",
        status: "ok",
        message: `${engines.inventoryManager.list().length} validated manifests loaded`,
      },
    ];

    if (projectRoot && engines.projectManager.isLaravelProject(projectRoot)) {
      const detected = engines.projectManager.detectLaravelProject(projectRoot);
      checks.push({
        name: "Laravel Project",
        status: "ok",
        message: `${detected.name} (Laravel ${detected.laravelVersion})`,
      });
      try {
        engines.adapterRegistry.resolve(detected.laravelVersion);
        checks.push({
          name: "Framework Adapter",
          status: "ok",
          message: `Laravel ${detected.laravelVersion} supported`,
        });
      } catch (err) {
        checks.push({
          name: "Framework Adapter",
          status: "fail",
          message: err instanceof Error ? err.message : String(err),
        });
      }
      if (detected.isInitialized) {
        const audit = engines.projectManager.auditOwnership(detected.root);
        checks.push({
          name: "File Ownership",
          status: audit.modified.length === 0 && audit.missing.length === 0 ? "ok" : "warn",
          message: `${audit.total} managed (${audit.modified.length} modified, ${audit.missing.length} missing)`,
        });
      } else {
        checks.push({
          name: "Metadata (.zeleravel/)",
          status: "warn",
          message: "Not initialized yet — click Initialize in Workspace",
        });
      }
    }

    return { env, checks };
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  stopArtisanServer();
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  stopArtisanServer();
});
