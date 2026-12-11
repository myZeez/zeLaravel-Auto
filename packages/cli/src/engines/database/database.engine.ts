import fs from "node:fs";
import path from "node:path";
import { ZeLaravelError } from "../../core/errors.js";
import { toPascalCase, toSnakeCase } from "../../utils/strings.js";
import {
  COLUMN_TYPES,
  type ColumnDefinition,
  type DatabaseTableDefinition,
  type ModelDefinition,
  type RelationshipDefinition,
} from "../../validators/manifest.validator.js";

export interface InspectedTable {
  name: string;
  migrationFile: string;
  columns: Array<{ name: string; type: string }>;
  foreignKeys: string[];
}

export interface InspectedModel {
  name: string;
  file: string;
  fillable: string[];
  relationships: Array<{ name: string; type: string; target?: string }>;
}

export interface DatabaseInspectionResult {
  tables: InspectedTable[];
  models: InspectedModel[];
}

export interface AlterTableOperation {
  kind: "add_column" | "drop_column" | "modify_column" | "add_index" | "add_foreign_key";
  column?: ColumnDefinition;
  columnName?: string;
  indexColumns?: string[];
  indexUnique?: boolean;
  foreignKey?: {
    column: string;
    referencesTable: string;
    referencesColumn: string;
    onDelete?: string;
  };
}

const DESTRUCTIVE_ALTER_KINDS = new Set(["drop_column", "modify_column"]);

export class DatabaseEngine {
  private readonly validColumnTypes = new Set<string>(COLUMN_TYPES);

  public validateTable(
    table: DatabaseTableDefinition,
    knownTables: Set<string> = new Set()
  ): void {
    if (!/^[a-z_][a-z0-9_]*$/.test(table.name)) {
      throw new ZeLaravelError({
        code: "ZL008",
        message: `Invalid table name "${table.name}". Must be lowercase snake_case.`,
      });
    }

    const colSet = new Set<string>();
    for (const col of table.columns) {
      if (!this.validColumnTypes.has(col.type)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Unsupported column type "${col.type}" on column "${col.name}" in table "${table.name}".`,
        });
      }
      if (colSet.has(col.name)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Duplicate column "${col.name}" in table "${table.name}".`,
        });
      }
      colSet.add(col.name);
    }

    for (const fk of table.foreign_keys ?? []) {
      if (!colSet.has(fk.column)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Foreign key column "${fk.column}" does not exist in table "${table.name}".`,
        });
      }
      if (
        knownTables.size > 0 &&
        !knownTables.has(fk.references.table) &&
        fk.references.table !== table.name
      ) {
        // Core Laravel default tables are always valid targets
        const defaultLaravelTables = new Set(["users", "jobs", "cache", "sessions"]);
        if (!defaultLaravelTables.has(fk.references.table)) {
          throw new ZeLaravelError({
            code: "ZL008",
            message: `Foreign key "${fk.column}" references unknown table "${fk.references.table}".`,
            resolution: `Create table "${fk.references.table}" first or include it in the manifest.`,
          });
        }
      }
    }
  }

  public hasExistingCreateMigration(projectRoot: string, tableName: string): string | null {
    const migrationsDir = path.join(projectRoot, "database", "migrations");
    if (!fs.existsSync(migrationsDir)) return null;
    const files = fs.readdirSync(migrationsDir);
    const suffix = `_create_${tableName}_table.php`;
    const match = files.find((f) => f.endsWith(suffix));
    return match ? `database/migrations/${match}` : null;
  }

  public buildMigrationFilename(action: string, sequenceOffset = 0): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    const ss = String((now.getSeconds() + sequenceOffset) % 60).padStart(2, "0");
    return `${yyyy}_${mm}_${dd}_${hh}${mi}${ss}_${toSnakeCase(action)}.php`;
  }

  public generateMigrationPhp(table: DatabaseTableDefinition): string {
    const lines: string[] = [];
    let hasExplicitTimestamps = false;
    let hasExplicitSoftDeletes = false;

    for (const col of table.columns) {
      if (col.type === "timestamps") {
        hasExplicitTimestamps = true;
        lines.push(`            $table->timestamps();`);
        continue;
      }
      if (col.type === "softDeletes") {
        hasExplicitSoftDeletes = true;
        lines.push(`            $table->softDeletes();`);
        continue;
      }
      lines.push(`            ${this.renderColumnPhp(col)};`);
    }

    if (table.options?.timestamps && !hasExplicitTimestamps) {
      lines.push(`            $table->timestamps();`);
    }
    if (table.options?.soft_deletes && !hasExplicitSoftDeletes) {
      lines.push(`            $table->softDeletes();`);
    }

    for (const idx of table.indexes ?? []) {
      const colsPhp = `[${idx.columns.map((c) => `'${c}'`).join(", ")}]`;
      lines.push(`            $table->${idx.type}(${colsPhp}, '${idx.name}');`);
    }

    for (const fk of table.foreign_keys ?? []) {
      let fkLine = `$table->foreign('${fk.column}')->references('${fk.references.column}')->on('${fk.references.table}')`;
      if (fk.on_delete) {
        fkLine += `->onDelete('${fk.on_delete}')`;
      }
      if (fk.on_update) {
        fkLine += `->onUpdate('${fk.on_update}')`;
      }
      lines.push(`            ${fkLine};`);
    }

    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('${table.name}', function (Blueprint $table) {
${lines.join("\n")}
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${table.name}');
    }
};
`;
  }

  public isDestructiveOperation(op: AlterTableOperation): boolean {
    return DESTRUCTIVE_ALTER_KINDS.has(op.kind);
  }

  public generateAlterMigrationPhp(
    tableName: string,
    op: AlterTableOperation
  ): string {
    let upLine = "";
    let downLine = "";

    switch (op.kind) {
      case "add_column": {
        if (!op.column) {
          throw new ZeLaravelError({ code: "ZL008", message: "Missing column definition for add_column." });
        }
        upLine = `            ${this.renderColumnPhp(op.column)};`;
        downLine = `            $table->dropColumn('${op.column.name}');`;
        break;
      }
      case "drop_column": {
        if (!op.columnName) {
          throw new ZeLaravelError({ code: "ZL008", message: "Missing columnName for drop_column." });
        }
        upLine = `            $table->dropColumn('${op.columnName}');`;
        downLine = `            // Restore dropped column '${op.columnName}' manually if needed.`;
        break;
      }
      case "modify_column": {
        if (!op.column) {
          throw new ZeLaravelError({ code: "ZL008", message: "Missing column definition for modify_column." });
        }
        upLine = `            ${this.renderColumnPhp(op.column)}->change();`;
        downLine = `            // Revert column '${op.column.name}' modification manually if needed.`;
        break;
      }
      case "add_index": {
        const cols = op.indexColumns ?? [];
        const colsPhp = `[${cols.map((c) => `'${c}'`).join(", ")}]`;
        const method = op.indexUnique ? "unique" : "index";
        upLine = `            $table->${method}(${colsPhp});`;
        downLine = `            $table->drop${op.indexUnique ? "Unique" : "Index"}(${colsPhp});`;
        break;
      }
      case "add_foreign_key": {
        if (!op.foreignKey) {
          throw new ZeLaravelError({ code: "ZL008", message: "Missing foreignKey config." });
        }
        const fk = op.foreignKey;
        upLine = `            $table->foreign('${fk.column}')->references('${fk.referencesColumn}')->on('${fk.referencesTable}')->onDelete('${fk.onDelete ?? "cascade"}');`;
        downLine = `            $table->dropForeign(['${fk.column}']);`;
        break;
      }
    }

    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('${tableName}', function (Blueprint $table) {
${upLine}
        });
    }

    public function down(): void
    {
        Schema::table('${tableName}', function (Blueprint $table) {
${downLine}
        });
    }
};
`;
  }

  public generateModelPhp(model: ModelDefinition): string {
    const namespace = model.namespace ?? "App\\Models";
    const uses = ["use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;", "use Illuminate\\Database\\Eloquent\\Model;"];
    const traits = ["HasFactory"];

    if (model.soft_deletes) {
      uses.push("use Illuminate\\Database\\Eloquent\\SoftDeletes;");
      traits.push("SoftDeletes");
    }

    const bodyParts: string[] = [];
    bodyParts.push(`    use ${traits.join(", ")};`);

    if (model.table) {
      bodyParts.push(`    protected $table = '${model.table}';`);
    }

    if (model.fillable && model.fillable.length > 0) {
      const items = model.fillable.map((f) => `        '${f}',`).join("\n");
      bodyParts.push(`    protected $fillable = [\n${items}\n    ];`);
    }

    if (model.casts && Object.keys(model.casts).length > 0) {
      const castItems = Object.entries(model.casts)
        .map(([k, v]) => `            '${k}' => '${v}',`)
        .join("\n");
      bodyParts.push(
        `    protected function casts(): array\n    {\n        return [\n${castItems}\n        ];\n    }`
      );
    }

    for (const rel of model.relationships ?? []) {
      bodyParts.push(this.renderRelationshipMethodPhp(rel));
    }

    return `<?php

namespace ${namespace};

${uses.join("\n")}

class ${model.name} extends Model
{
${bodyParts.join("\n\n")}
}
`;
  }

  public renderRelationshipMethodPhp(rel: RelationshipDefinition): string {
    const modelClass = rel.model.startsWith("\\")
      ? `${rel.model}::class`
      : `\\${rel.model}::class`;

    if (rel.type === "morphTo") {
      return `    public function ${rel.name}()\n    {\n        return $this->morphTo();\n    }`;
    }

    if (rel.type === "morphOne" || rel.type === "morphMany" || rel.type === "morphToMany") {
      const morphName = rel.morph_name ?? `${toSnakeCase(rel.name)}able`;
      return `    public function ${rel.name}()\n    {\n        return $this->${rel.type}(${modelClass}, '${morphName}');\n    }`;
    }

    if (rel.type === "belongsToMany") {
      const pivotArg = rel.pivot_table ? `, '${rel.pivot_table}'` : "";
      return `    public function ${rel.name}()\n    {\n        return $this->belongsToMany(${modelClass}${pivotArg});\n    }`;
    }

    const fkArg = rel.foreign_key ? `, '${rel.foreign_key}'` : "";
    return `    public function ${rel.name}()\n    {\n        return $this->${rel.type}(${modelClass}${fkArg});\n    }`;
  }

  public injectRelationshipIntoModelPhp(
    existingPhp: string,
    rel: RelationshipDefinition
  ): { updated: string; added: boolean } {
    const methodRegex = new RegExp(`function\\s+${rel.name}\\s*\\(`);
    if (methodRegex.test(existingPhp)) {
      return { updated: existingPhp, added: false };
    }

    const lastBraceIdx = existingPhp.lastIndexOf("}");
    if (lastBraceIdx === -1) {
      throw new ZeLaravelError({
        code: "ZL008",
        message: "Cannot inject relationship: target model PHP file has no closing class brace.",
      });
    }

    const methodCode = this.renderRelationshipMethodPhp(rel);
    const updated =
      existingPhp.slice(0, lastBraceIdx).trimEnd() +
      `\n\n${methodCode}\n}\n`;
    return { updated, added: true };
  }

  public inspectProjectDatabase(
    projectRoot: string,
    tableFilter?: string
  ): DatabaseInspectionResult {
    const tables: InspectedTable[] = [];
    const models: InspectedModel[] = [];

    const migrationsDir = path.join(projectRoot, "database", "migrations");
    if (fs.existsSync(migrationsDir)) {
      const files = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith(".php"))
        .sort();

      for (const file of files) {
        const content = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        const createMatches = content.matchAll(
          /Schema::create\(\s*['"]([a-zA-Z0-9_]+)['"]/g
        );
        for (const match of createMatches) {
          const tableName = match[1];
          if (tableFilter && tableName !== tableFilter) continue;

          const columns: Array<{ name: string; type: string }> = [];
          const colMatches = content.matchAll(
            /\$table->([a-zA-Z]+)\(\s*(?:['"]([a-zA-Z0-9_]+)['"])?/g
          );
          for (const cm of colMatches) {
            const type = cm[1];
            const name = cm[2] ?? type;
            if (["foreign", "index", "unique", "primary", "dropColumn"].includes(type)) {
              continue;
            }
            columns.push({ name, type });
          }

          const foreignKeys: string[] = [];
          const fkMatches = content.matchAll(
            /\$table->foreign\(\s*['"]([a-zA-Z0-9_]+)['"]\s*\)\s*->references\(\s*['"]([a-zA-Z0-9_]+)['"]\s*\)\s*->on\(\s*['"]([a-zA-Z0-9_]+)['"]\s*\)/g
          );
          for (const fm of fkMatches) {
            foreignKeys.push(`${fm[1]} -> ${fm[3]}.${fm[2]}`);
          }

          tables.push({
            name: tableName,
            migrationFile: `database/migrations/${file}`,
            columns,
            foreignKeys,
          });
        }
      }
    }

    const modelsDir = path.join(projectRoot, "app", "Models");
    if (fs.existsSync(modelsDir)) {
      const files = fs
        .readdirSync(modelsDir)
        .filter((f) => f.endsWith(".php"))
        .sort();

      for (const file of files) {
        const content = fs.readFileSync(path.join(modelsDir, file), "utf8");
        const classMatch = content.match(/class\s+([A-Z][a-zA-Z0-9_]*)\s+extends/);
        const modelName = classMatch?.[1] ?? file.replace(/\.php$/, "");

        if (tableFilter) {
          const expectedModel = toPascalCase(tableFilter);
          if (
            modelName.toLowerCase() !== tableFilter.toLowerCase() &&
            !expectedModel.toLowerCase().startsWith(modelName.toLowerCase())
          ) {
            continue;
          }
        }

        const fillable: string[] = [];
        const fillableBlock = content.match(/\$fillable\s*=\s*\[([\s\S]*?)\];/);
        if (fillableBlock?.[1]) {
          for (const m of fillableBlock[1].matchAll(/['"]([a-zA-Z0-9_]+)['"]/g)) {
            fillable.push(m[1]);
          }
        }

        const relationships: Array<{ name: string; type: string; target?: string }> = [];
        const relMatches = content.matchAll(
          /function\s+([a-zA-Z0-9_]+)\s*\([^)]*\)[^{]*\{[\s\S]*?\$this->(hasOne|belongsTo|hasMany|belongsToMany|morphOne|morphMany|morphTo|morphToMany)\(([^)]*)\)/g
        );
        for (const rm of relMatches) {
          const targetArg = rm[3]?.split(",")[0]?.trim();
          relationships.push({
            name: rm[1],
            type: rm[2],
            target: targetArg || undefined,
          });
        }

        models.push({
          name: modelName,
          file: `app/Models/${file}`,
          fillable,
          relationships,
        });
      }
    }

    return { tables, models };
  }

  private renderColumnPhp(col: ColumnDefinition): string {
    let expr = "";
    switch (col.type) {
      case "id":
        expr = col.name === "id" ? `$table->id()` : `$table->id('${col.name}')`;
        break;
      case "string":
        expr = col.length
          ? `$table->string('${col.name}', ${col.length})`
          : `$table->string('${col.name}')`;
        break;
      case "decimal":
        expr = `$table->decimal('${col.name}', ${col.precision ?? 10}, ${col.scale ?? 2})`;
        break;
      case "enum": {
        const vals = (col.values ?? []).map((v) => `'${v}'`).join(", ");
        expr = `$table->enum('${col.name}', [${vals}])`;
        break;
      }
      case "foreignId":
        expr = `$table->foreignId('${col.name}')`;
        if (col.references) {
          const [refTable] = col.references.split(".");
          expr += `->constrained('${refTable}')`;
        }
        break;
      default:
        expr = `$table->${col.type}('${col.name}')`;
        break;
    }

    if (col.nullable) expr += "->nullable()";
    if (col.unique) expr += "->unique()";
    if (col.index) expr += "->index()";
    if (col.default !== undefined) {
      if (col.default === null) {
        expr += "->default(null)";
      } else if (typeof col.default === "boolean") {
        expr += `->default(${col.default ? "true" : "false"})`;
      } else if (typeof col.default === "number") {
        expr += `->default(${col.default})`;
      } else {
        expr += `->default('${String(col.default).replace(/'/g, "\\'")}')`;
      }
    }
    if (col.comment) {
      expr += `->comment('${col.comment.replace(/'/g, "\\'")}')`;
    }

    return expr;
  }
}
