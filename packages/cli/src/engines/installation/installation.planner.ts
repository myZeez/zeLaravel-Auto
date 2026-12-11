import fs from "node:fs";
import path from "node:path";
import { FileManager, type PlannedFileWrite } from "../../managers/file.manager.js";
import {
  InventoryManager,
  type InventoryEntry,
} from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { resolveSafePath } from "../../utils/path-security.js";
import { DatabaseEngine } from "../database/database.engine.js";
import {
  DependencyEngine,
  type ResolvedDependencyResult,
} from "../dependency/dependency.engine.js";
import { DataBindingEngine } from "../integration/data-binding.engine.js";
import { RouteIntegrator } from "../integration/route.integrator.js";
import { TemplateEngine } from "../template/template.engine.js";

export interface PlannedMigration {
  table: string;
  destination: string;
  content: string;
  skippedExisting: boolean;
  owner: string;
  version: string;
}

export interface InstallationPlan {
  targetIds: string[];
  resolved: ResolvedDependencyResult;
  fileWrites: PlannedFileWrite[];
  migrations: PlannedMigration[];
  routesToRegister: string[];
  dataProviders: Array<{ destination: string; content: string; owner: string; version: string }>;
  themesToApply: string[];
  conflicts: PlannedFileWrite[];
}

export interface PlanOptions {
  noDependencies?: boolean;
  variables?: Record<string, unknown>;
}

export class InstallationPlanner {
  constructor(
    private readonly inventoryManager: InventoryManager,
    private readonly dependencyEngine = new DependencyEngine(inventoryManager),
    private readonly templateEngine = new TemplateEngine(),
    private readonly fileManager = new FileManager(),
    private readonly databaseEngine = new DatabaseEngine(),
    private readonly routeIntegrator = new RouteIntegrator(),
    private readonly dataBindingEngine = new DataBindingEngine(),
    private readonly projectManager = new ProjectManager()
  ) {}

  public buildPlan(
    projectRoot: string,
    targetIds: string[],
    options: PlanOptions = {}
  ): InstallationPlan {
    const detected = this.projectManager.detectLaravelProject(projectRoot);
    const installed = this.projectManager.readInstalledRegistry(projectRoot);
    const ownership = this.projectManager.readOwnershipRegistry(projectRoot);

    const resolved = this.dependencyEngine.resolve(targetIds, installed, {
      noDependencies: options.noDependencies,
      compatibility: {
        laravelVersion: detected.laravelVersion,
        phpVersion: detected.phpVersion,
      },
    });

    const fileWrites: PlannedFileWrite[] = [];
    const migrations: PlannedMigration[] = [];
    const routesToRegister: string[] = [];
    const dataProviders: Array<{
      destination: string;
      content: string;
      owner: string;
      version: string;
    }> = [];
    const themesToApply: string[] = [];

    const knownTables = new Set<string>();
    const dbInspect = this.databaseEngine.inspectProjectDatabase(projectRoot);
    for (const t of dbInspect.tables) knownTables.add(t.name);
    for (const entry of resolved.orderedEntries) {
      for (const t of entry.manifest.database?.tables ?? []) {
        knownTables.add(t.name);
      }
    }

    const templateVars: Record<string, unknown> = {
      projectName: detected.name,
      laravelVersion: detected.laravelVersion,
      ...(options.variables ?? {}),
    };

    let migrationOffset = 0;

    for (const entry of resolved.orderedEntries) {
      const m = entry.manifest;

      // 1. Declared manifest files
      for (const fileDecl of m.files) {
        if (fileDecl.operation === "remove") continue;

        const srcAbs = resolveSafePath(entry.directory, fileDecl.source, "source");
        const rawContent = fs.readFileSync(srcAbs, "utf8");
        const content =
          fileDecl.operation === "render"
            ? this.templateEngine.render(rawContent, templateVars, {
                bladeSafe: fileDecl.destination.endsWith(".blade.php"),
                sourceLabel: `${m.id}:${fileDecl.source}`,
              })
            : rawContent;

        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          fileDecl.destination,
          m.id,
          m.version,
          ownership
        );

        fileWrites.push({
          destination: fileDecl.destination,
          operation: fileDecl.operation,
          content,
          owner: m.id,
          version: m.version,
          conflict,
        });
      }

      // 2. Declared assets
      for (const asset of m.assets?.files ?? []) {
        const srcAbs = resolveSafePath(entry.directory, asset.source, "asset.source");
        const content = fs.readFileSync(srcAbs, "utf8");
        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          asset.destination,
          m.id,
          m.version,
          ownership
        );
        fileWrites.push({
          destination: asset.destination,
          operation: "copy",
          content,
          owner: m.id,
          version: m.version,
          conflict,
        });
      }

      // 3. Declared database tables -> migrations (never auto-executed)
      for (const table of m.database?.tables ?? []) {
        this.databaseEngine.validateTable(table, knownTables);
        const existingMig = this.databaseEngine.hasExistingCreateMigration(
          projectRoot,
          table.name
        );

        if (existingMig) {
          migrations.push({
            table: table.name,
            destination: existingMig,
            content: "",
            skippedExisting: true,
            owner: m.id,
            version: m.version,
          });
        } else {
          const filename = this.databaseEngine.buildMigrationFilename(
            `create_${table.name}_table`,
            migrationOffset++
          );
          const dest = `database/migrations/${filename}`;
          const php = this.databaseEngine.generateMigrationPhp(table);
          migrations.push({
            table: table.name,
            destination: dest,
            content: php,
            skippedExisting: false,
            owner: m.id,
            version: m.version,
          });
        }
      }

      // 4. Declared Eloquent Models
      for (const model of m.models ?? []) {
        const dest = `app/Models/${model.name}.php`;
        const absDest = resolveSafePath(projectRoot, dest);
        let content: string;
        let operation: "create" | "merge" = "create";

        if (fs.existsSync(absDest) && model.relationships.length > 0) {
          // Safely inject relationships into existing model without overwriting user code
          let existingPhp = fs.readFileSync(absDest, "utf8");
          for (const rel of model.relationships) {
            const res = this.databaseEngine.injectRelationshipIntoModelPhp(
              existingPhp,
              rel
            );
            existingPhp = res.updated;
          }
          content = existingPhp;
          operation = "merge";
        } else {
          content = this.databaseEngine.generateModelPhp(model);
        }

        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          dest,
          m.id,
          m.version,
          ownership
        );

        fileWrites.push({
          destination: dest,
          operation,
          content,
          owner: m.id,
          version: m.version,
          conflict,
        });
      }

      // 5. Declared modular routes
      if (m.routes) {
        this.routeIntegrator.validate(projectRoot, m.routes);
        const routePhp = this.routeIntegrator.generateRouteFilePhp(m.routes);
        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          m.routes.file,
          m.id,
          m.version,
          ownership
        );
        fileWrites.push({
          destination: m.routes.file,
          operation: "create",
          content: routePhp,
          owner: m.id,
          version: m.version,
          conflict,
        });
        routesToRegister.push(m.routes.file);
      }

      // 6. Declared Data Bindings -> Data Provider classes
      for (const binding of m.bindings ?? []) {
        const generated = this.dataBindingEngine.generateProviderFile(binding);
        dataProviders.push({
          destination: generated.destination,
          content: generated.content,
          owner: m.id,
          version: m.version,
        });
        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          generated.destination,
          m.id,
          m.version,
          ownership
        );
        fileWrites.push({
          destination: generated.destination,
          operation: "create",
          content: generated.content,
          owner: m.id,
          version: m.version,
          conflict,
        });
      }

      // 7. Theme inventories
      if (m.type === "theme" && m.theme) {
        themesToApply.push(m.id);
      }
    }

    const conflicts = fileWrites.filter(
      (fw) =>
        fw.conflict.state !== "none" &&
        fw.conflict.state !== "managed_unchanged"
    );

    return {
      targetIds,
      resolved,
      fileWrites,
      migrations,
      routesToRegister,
      dataProviders,
      themesToApply,
      conflicts,
    };
  }
}
