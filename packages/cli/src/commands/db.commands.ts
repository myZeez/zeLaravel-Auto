import fs from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { confirm } from "@inquirer/prompts";
import { type ApplicationContext } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import {
  DatabaseEngine,
  type AlterTableOperation,
} from "../engines/database/database.engine.js";
import { parseFieldsSpec } from "../engines/generator/crud.generator.js";
import { TransactionManager } from "../engines/installation/transaction.manager.js";
import { ProjectManager } from "../managers/project.manager.js";
import { computeSha256, normalizePosixPath, resolveSafePath } from "../utils/path-security.js";
import { pluralize, toCamelCase, toPascalCase, toSnakeCase } from "../utils/strings.js";
import {
  RELATIONSHIP_TYPES,
  type ColumnDefinition,
  type DatabaseTableDefinition,
  type RelationshipType,
} from "../validators/manifest.validator.js";

export function registerDbCommands(
  program: Command,
  getContext: () => ApplicationContext
): void {
  const db = program.command("db").description("Database schema, migration, and relationship commands");
  const dbEngine = new DatabaseEngine();
  const projectManager = new ProjectManager();
  const txManager = new TransactionManager();

  db.command("create <table-name>")
    .description("Generate a new Laravel migration for a table")
    .option("--columns <columns>", "Columns spec (e.g., name:string,price:decimal,description:text:nullable)")
    .option("--soft-deletes", "Include softDeletes()")
    .action(async (tableNameRaw: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      projectManager.ensureInitialized(detected.root);

      const tableName = toSnakeCase(tableNameRaw);
      const existing = dbEngine.hasExistingCreateMigration(detected.root, tableName);
      if (existing && !ctx.options.force) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `A create migration for table "${tableName}" already exists: ${existing}.`,
          resolution: `Use "ze db table ${tableName}" to alter the table or pass --force.`,
        });
      }

      const fields = parseFieldsSpec(opts.columns);
      const columns: ColumnDefinition[] = [
        { name: "id", type: "id", nullable: false, unique: false, index: false },
        ...fields.map((f) => ({
          name: f.name,
          type: f.type,
          nullable: !f.required,
          unique: false,
          index: false,
        })),
      ];

      const tableDef: DatabaseTableDefinition = {
        name: tableName,
        options: { timestamps: true, soft_deletes: Boolean(opts.softDeletes) },
        columns,
        indexes: [],
        foreign_keys: [],
      };

      dbEngine.validateTable(tableDef);
      const php = dbEngine.generateMigrationPhp(tableDef);
      const filename = dbEngine.buildMigrationFilename(`create_${tableName}_table`);
      const relPath = `database/migrations/${filename}`;

      if (ctx.options.dryRun) {
        if (ctx.options.json) {
          ctx.output.emitJson("db:create", { dryRun: true, table: tableName, migration: relPath });
          return;
        }
        ctx.output.info(`[dry-run] Would generate ${relPath}`);
        return;
      }

      const absPath = resolveSafePath(detected.root, relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, php, "utf8");

      const ownership = projectManager.readOwnershipRegistry(detected.root);
      ownership.files.push({
        path: normalizePosixPath(relPath),
        inventory: `db.table.${tableName}`,
        version: "1.0.0",
        hash: computeSha256(php),
        status: "managed",
        created_at: new Date().toISOString(),
      });
      projectManager.writeOwnershipRegistry(detected.root, ownership);

      if (ctx.options.json) {
        ctx.output.emitJson("db:create", { table: tableName, migration: relPath });
        return;
      }
      ctx.output.success(`Migration generated: ${relPath}`);
      ctx.output.info("Run php artisan migrate manually after reviewing the migration.");
    });

  db.command("table <table-name>")
    .description("Generate an alter-table migration (add/drop column, index, foreign key)")
    .option("--add-column <spec>", "Add column (name:type[:nullable])")
    .option("--drop-column <name>", "Drop column (destructive)")
    .option("--add-index <columns>", "Add index on comma-separated column names")
    .option("--unique", "Make added index unique")
    .option("--add-fk <spec>", "Add foreign key (column:refTable.refCol)")
    .action(async (tableNameRaw: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      projectManager.ensureInitialized(detected.root);
      const tableName = toSnakeCase(tableNameRaw);

      let op: AlterTableOperation | null = null;
      let actionSlug = `alter_${tableName}_table`;

      if (opts.addColumn) {
        const parsed = parseFieldsSpec(opts.addColumn)[0];
        op = {
          kind: "add_column",
          column: {
            name: parsed.name,
            type: parsed.type,
            nullable: !parsed.required,
            unique: false,
            index: false,
          },
        };
        actionSlug = `add_${parsed.name}_to_${tableName}_table`;
      } else if (opts.dropColumn) {
        const colName = toSnakeCase(opts.dropColumn);
        op = { kind: "drop_column", columnName: colName };
        actionSlug = `drop_${colName}_from_${tableName}_table`;
      } else if (opts.addIndex) {
        const cols = String(opts.addIndex)
          .split(",")
          .map((c) => toSnakeCase(c))
          .filter(Boolean);
        op = { kind: "add_index", indexColumns: cols, indexUnique: Boolean(opts.unique) };
        actionSlug = `add_index_to_${tableName}_table`;
      } else if (opts.addFk) {
        const [col, target] = String(opts.addFk).split(":");
        const [refTable, refCol = "id"] = (target ?? "").split(".");
        if (!col || !refTable) {
          throw new ZeLaravelError({
            code: "ZL011",
            message: `Invalid --add-fk format "${opts.addFk}". Expected column:table.column`,
          });
        }
        op = {
          kind: "add_foreign_key",
          foreignKey: {
            column: toSnakeCase(col),
            referencesTable: toSnakeCase(refTable),
            referencesColumn: toSnakeCase(refCol),
          },
        };
        actionSlug = `add_${toSnakeCase(col)}_fk_to_${tableName}_table`;
      }

      if (!op) {
        const inspection = dbEngine.inspectProjectDatabase(detected.root, tableName);
        if (ctx.options.json) {
          ctx.output.emitJson("db:table", inspection);
          return;
        }
        ctx.output.heading(`Table Inspection: ${tableName}`);
        if (inspection.tables.length === 0) {
          ctx.output.warn(`No migration found for table "${tableName}".`);
          return;
        }
        for (const t of inspection.tables) {
          ctx.output.line(`Migration: ${t.migrationFile}`);
          for (const c of t.columns) {
            ctx.output.line(`  - ${c.name} [${c.type}]`);
          }
        }
        return;
      }

      if (dbEngine.isDestructiveOperation(op)) {
        ctx.output.warn(
          `Destructive database operation (${op.kind}) on table "${tableName}" may result in data loss.`
        );
        if (!ctx.options.force && !ctx.options.dryRun) {
          if (ctx.options.noInteraction) {
            throw new ZeLaravelError({
              code: "ZL008",
              message: `Destructive migration (${op.kind}) requires explicit confirmation or --force.`,
            });
          }
          const ok = await confirm({
            message: "Proceed generating destructive migration?",
            default: false,
          });
          if (!ok) {
            ctx.output.warn("Operation cancelled.");
            return;
          }
        }
      }

      const php = dbEngine.generateAlterMigrationPhp(tableName, op);
      const filename = dbEngine.buildMigrationFilename(actionSlug);
      const relPath = `database/migrations/${filename}`;

      if (ctx.options.dryRun) {
        if (ctx.options.json) {
          ctx.output.emitJson("db:table", { dryRun: true, migration: relPath });
          return;
        }
        ctx.output.info(`[dry-run] Would generate ${relPath}`);
        return;
      }

      const absPath = resolveSafePath(detected.root, relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, php, "utf8");

      if (ctx.options.json) {
        ctx.output.emitJson("db:table", { migration: relPath, operation: op.kind });
        return;
      }
      ctx.output.success(`Alter migration generated: ${relPath}`);
    });

  db.command("relation <modelA> <type> <modelB>")
    .description("Add an Eloquent relationship method to a model")
    .option("--foreign-key <key>", "Custom foreign key name")
    .option("--method <name>", "Custom relationship method name")
    .option("--pivot <table>", "Pivot table name for belongsToMany")
    .action(async (modelARaw: string, relTypeRaw: string, modelBRaw: string, opts) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      projectManager.ensureInitialized(detected.root);

      if (!(RELATIONSHIP_TYPES as readonly string[]).includes(relTypeRaw)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Unsupported relationship type "${relTypeRaw}".`,
          resolution: `Supported types: ${RELATIONSHIP_TYPES.join(", ")}`,
        });
      }

      const relType = relTypeRaw as RelationshipType;
      const modelA = toPascalCase(modelARaw);
      const modelB = toPascalCase(modelBRaw);
      const methodName =
        opts.method ??
        (["hasMany", "belongsToMany", "morphMany", "morphToMany"].includes(relType)
          ? toCamelCase(pluralize(modelB))
          : toCamelCase(modelB));
      const fk =
        opts.foreignKey ??
        (relType === "belongsTo"
          ? `${toSnakeCase(modelB)}_id`
          : `${toSnakeCase(modelA)}_id`);

      const relPath = `app/Models/${modelA}.php`;
      const absPath = resolveSafePath(detected.root, relPath);

      if (!fs.existsSync(absPath)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Model "${modelA}" not found at ${relPath}.`,
          resolution: `Create the model first using "ze make:model ${modelA}".`,
        });
      }

      const existingPhp = fs.readFileSync(absPath, "utf8");
      const { updated, added } = dbEngine.injectRelationshipIntoModelPhp(existingPhp, {
        name: methodName,
        type: relType,
        model: `App\\Models\\${modelB}`,
        foreign_key: fk,
        pivot_table: opts.pivot,
      });

      if (!added) {
        if (ctx.options.json) {
          ctx.output.emitJson("db:relation", { added: false, model: modelA, method: methodName });
          return;
        }
        ctx.output.info(`Relationship method "${methodName}()" already exists on ${modelA}.`);
        return;
      }

      if (ctx.options.dryRun) {
        if (ctx.options.json) {
          ctx.output.emitJson("db:relation", { dryRun: true, model: modelA, method: methodName, type: relType });
          return;
        }
        ctx.output.info(`[dry-run] Would add ${relType} "${methodName}()" -> ${modelB} in ${relPath}`);
        return;
      }

      const tx = txManager.begin(detected.root, `db:relation:${modelA}.${methodName}`);
      try {
        tx.backupIfExists(relPath);
        fs.writeFileSync(absPath, updated, "utf8");
        tx.commit();
      } catch (err) {
        tx.rollback(String(err));
        throw err;
      }

      if (ctx.options.json) {
        ctx.output.emitJson("db:relation", {
          added: true,
          file: relPath,
          method: methodName,
          type: relType,
          target: modelB,
        });
        return;
      }
      ctx.output.success(`Added ${relType} "${methodName}()" -> ${modelB} to ${relPath}`);
    });

  db.command("inspect [table]")
    .description("Inspect project migrations, tables, foreign keys, and Eloquent relationships")
    .action(async (tableFilter?: string) => {
      const ctx = getContext();
      const detected = projectManager.requireLaravelProject(ctx.cwd);
      const result = dbEngine.inspectProjectDatabase(detected.root, tableFilter);

      if (ctx.options.json) {
        ctx.output.emitJson("db:inspect", result);
        return;
      }

      ctx.output.heading(
        tableFilter ? `Database Inspection: ${tableFilter}` : "Database Inspection"
      );

      ctx.output.line(ctx.output.color.bold(`Tables (${result.tables.length})`));
      for (const t of result.tables) {
        ctx.output.line(`  ${ctx.output.color.cyan(t.name)} (${t.migrationFile})`);
        ctx.output.line(
          `    Columns: ${t.columns.map((c) => `${c.name}:${c.type}`).join(", ") || "none"}`
        );
        if (t.foreignKeys.length > 0) {
          ctx.output.line(`    FK: ${t.foreignKeys.join(", ")}`);
        }
      }

      ctx.output.line("");
      ctx.output.line(ctx.output.color.bold(`Models (${result.models.length})`));
      for (const m of result.models) {
        ctx.output.line(`  ${ctx.output.color.cyan(m.name)} (${m.file})`);
        if (m.relationships.length > 0) {
          ctx.output.line(
            `    Relations: ${m.relationships.map((r) => `${r.name}(): ${r.type}`).join(", ")}`
          );
        }
      }
      ctx.output.line("");
    });
}
