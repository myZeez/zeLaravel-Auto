import { z } from "zod";
import { ZeLaravelError } from "../core/errors.js";
import { assertSafeRelativePath } from "../utils/path-security.js";

export const INVENTORY_TYPES = [
  "component",
  "section",
  "layout",
  "module",
  "template",
  "theme",
] as const;

export type InventoryType = (typeof INVENTORY_TYPES)[number];

export const FILE_OPERATIONS = [
  "copy",
  "render",
  "create",
  "append",
  "merge",
  "remove",
] as const;

export type FileOperationType = (typeof FILE_OPERATIONS)[number];

export const COLUMN_TYPES = [
  "id",
  "uuid",
  "ulid",
  "string",
  "text",
  "longText",
  "integer",
  "bigInteger",
  "unsignedInteger",
  "boolean",
  "decimal",
  "float",
  "double",
  "date",
  "dateTime",
  "timestamp",
  "json",
  "enum",
  "foreignId",
  "timestamps",
  "softDeletes",
] as const;

export type ColumnType = (typeof COLUMN_TYPES)[number];

export const RELATIONSHIP_TYPES = [
  "hasOne",
  "belongsTo",
  "hasMany",
  "belongsToMany",
  "morphOne",
  "morphMany",
  "morphTo",
  "morphToMany",
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const ALLOWED_INTERNAL_HOOK_ACTIONS = new Set([
  "register_inventory",
  "register_routes",
  "register_theme",
  "sync_design_tokens",
  "notify_migration",
]);

export const ALLOWED_DATA_PROVIDERS = new Set([
  "ArticleDataProvider",
  "UserDataProvider",
  "DashboardDataProvider",
  "CategoryDataProvider",
  "ProductDataProvider",
  "PageDataProvider",
  "StatDataProvider",
  "LatestNewsProvider",
]);

const FORBIDDEN_CODE_KEYS = new Set([
  "shell",
  "command",
  "exec",
  "script",
  "php",
  "eval",
  "sql",
  "rawSql",
]);

export const InventoryDependencySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Invalid inventory ID format"),
  version: z.string().min(1),
});

export const PackageDependencySchema = z.object({
  manager: z.enum(["composer", "npm"]),
  name: z.string().min(1),
  version: z.string().min(1),
  dev: z.boolean().optional().default(false),
  required: z.boolean().optional().default(true),
});

export const DependenciesSchema = z
  .object({
    inventory: z.array(InventoryDependencySchema).optional().default([]),
    packages: z.array(PackageDependencySchema).optional().default([]),
    capabilities: z.array(z.string().min(1)).optional().default([]),
  })
  .optional()
  .default({ inventory: [], packages: [], capabilities: [] });

export const FileDeclarationSchema = z.object({
  source: z.string().min(1),
  destination: z.string().min(1),
  operation: z.enum(FILE_OPERATIONS).default("copy"),
  group: z.string().optional(),
  required: z.boolean().optional().default(true),
});

export const ColumnSchema = z
  .object({
    name: z.string().regex(/^[a-z_][a-z0-9_]*$/, "Column name must be snake_case"),
    type: z.enum(COLUMN_TYPES),
    length: z.number().int().positive().optional(),
    precision: z.number().int().positive().optional(),
    scale: z.number().int().min(0).optional(),
    nullable: z.boolean().optional().default(false),
    unique: z.boolean().optional().default(false),
    index: z.boolean().optional().default(false),
    default: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    values: z.array(z.string().min(1)).optional(),
    comment: z.string().optional(),
    references: z.string().optional(),
  })
  .superRefine((col, ctx) => {
    if (col.type === "enum" && (!col.values || col.values.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Enum column "${col.name}" must specify non-empty "values".`,
      });
    }
    if (col.length !== undefined && col.type !== "string") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Column "${col.name}" of type "${col.type}" does not accept "length".`,
      });
    }
  });

export const IndexSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["index", "unique", "fullText", "spatial"]).default("index"),
  columns: z.array(z.string().min(1)).min(1),
});

export const ForeignKeySchema = z.object({
  column: z.string().min(1),
  references: z.object({
    table: z.string().min(1),
    column: z.string().min(1),
  }),
  on_delete: z
    .enum(["cascade", "set null", "restrict", "no action"])
    .optional()
    .default("cascade"),
  on_update: z
    .enum(["cascade", "set null", "restrict", "no action"])
    .optional()
    .default("cascade"),
});

export const TableSchema = z.object({
  name: z.string().regex(/^[a-z_][a-z0-9_]*$/, "Table name must be snake_case"),
  options: z
    .object({
      timestamps: z.boolean().optional().default(true),
      soft_deletes: z.boolean().optional().default(false),
    })
    .optional(),
  columns: z.array(ColumnSchema).min(1),
  indexes: z.array(IndexSchema).optional().default([]),
  foreign_keys: z.array(ForeignKeySchema).optional().default([]),
});

export const DatabaseSchema = z.object({
  tables: z.array(TableSchema).optional().default([]),
  required: z.array(z.string()).optional().default([]),
});

export const RelationshipSchema = z.object({
  name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  type: z.enum(RELATIONSHIP_TYPES),
  model: z.string().min(1),
  foreign_key: z.string().optional(),
  pivot_table: z.string().optional(),
  morph_name: z.string().optional(),
});

export const ModelSchema = z.object({
  name: z.string().regex(/^[A-Z][a-zA-Z0-9]*$/),
  table: z.string().optional(),
  namespace: z.string().optional().default("App\\Models"),
  fillable: z.array(z.string()).optional().default([]),
  casts: z.record(z.string(), z.string()).optional().default({}),
  soft_deletes: z.boolean().optional().default(false),
  relationships: z.array(RelationshipSchema).optional().default([]),
});

export const RouteItemSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "ANY", "RESOURCE"]),
  uri: z.string().min(1),
  action: z.string().min(1),
  name: z.string().min(1),
  middleware: z.array(z.string()).optional(),
});

export const RouteDeclarationSchema = z.object({
  file: z.string().min(1),
  group: z
    .object({
      prefix: z.string().optional(),
      middleware: z.array(z.string()).optional().default(["web"]),
      name: z.string().optional(),
    })
    .optional(),
  items: z.array(RouteItemSchema).min(1),
});

export const ComponentPropSchema = z.object({
  type: z.enum(["string", "number", "boolean", "array", "object", "collection"]),
  default: z.unknown().optional(),
  required: z.boolean().optional().default(false),
  description: z.string().optional(),
});

export const ComponentContractSchema = z.object({
  framework: z.enum(["blade"]).default("blade"),
  tag: z.string().regex(/^x-[a-z0-9.-]+$/, "Blade tag must start with x-"),
  variants: z.array(z.string()).optional().default([]),
  sizes: z.array(z.string()).optional().default([]),
  props: z.record(z.string(), ComponentPropSchema).optional().default({}),
});

export const DataBindingSchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  method: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  target: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  model: z.string().optional(),
  parameters: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const AssetDeclarationSchema = z.object({
  files: z
    .array(
      z.object({
        source: z.string().min(1),
        destination: z.string().min(1),
      })
    )
    .optional()
    .default([]),
});

export const HookActionSchema = z.object({
  action: z.string().min(1),
  params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const HooksSchema = z.object({
  before_validate: z.array(HookActionSchema).optional(),
  after_validate: z.array(HookActionSchema).optional(),
  before_install: z.array(HookActionSchema).optional(),
  after_install: z.array(HookActionSchema).optional(),
  before_remove: z.array(HookActionSchema).optional(),
  after_remove: z.array(HookActionSchema).optional(),
});

export const ThemeTokensSchema = z.object({
  colors: z.record(z.string(), z.string()),
  radius: z.record(z.string(), z.string()).optional().default({}),
  spacing: z.record(z.string(), z.string()).optional().default({}),
  typography: z.record(z.string(), z.string()).optional().default({}),
  shadows: z.record(z.string(), z.string()).optional().default({}),
});

export const ThemeDeclarationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  dark_mode: z.boolean().optional().default(true),
  tokens: ThemeTokensSchema,
});

export const PageSectionDeclarationSchema = z.object({
  id: z.string().optional(),
  component: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/),
  variant: z.string().optional(),
  order: z.number().int().optional(),
  props: z.record(z.string(), z.unknown()).optional().default({}),
  bindings: z.array(DataBindingSchema).optional().default([]),
});

export const PageConfigSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  layout: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/),
  route: z.string().optional(),
  sections: z.array(PageSectionDeclarationSchema).default([]),
});

export const BaseManifestSchema = z
  .object({
    $schema: z.string().optional(),
    id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Inventory ID must follow {type}.{name} lowercase format"),
    name: z.string().min(1),
    type: z.enum(INVENTORY_TYPES),
    category: z.string().optional(),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, "Version must be MAJOR.MINOR.PATCH"),
    description: z.string().min(1),
    author: z.string().optional().default("zeLaravel"),
    tags: z.array(z.string()).optional().default([]),
    compatibility: z.object({
      zeleravel: z.string().min(1),
      laravel: z.string().min(1),
      php: z.string().min(1),
      tailwind: z.string().optional(),
    }),
    dependencies: DependenciesSchema,
    files: z.array(FileDeclarationSchema),
    database: DatabaseSchema.optional(),
    models: z.array(ModelSchema).optional().default([]),
    routes: RouteDeclarationSchema.optional(),
    component: ComponentContractSchema.optional(),
    bindings: z.array(DataBindingSchema).optional().default([]),
    assets: AssetDeclarationSchema.optional(),
    packages: z.array(PackageDependencySchema).optional().default([]),
    configuration: z.record(z.string(), z.unknown()).optional().default({}),
    theme: ThemeDeclarationSchema.optional(),
    pages: z.array(PageConfigSchema).optional().default([]),
    capabilities: z.array(z.string()).optional().default([]),
    hooks: HooksSchema.optional(),
  })
  .strict();

export type InventoryManifest = z.infer<typeof BaseManifestSchema>;
export type DatabaseTableDefinition = z.infer<typeof TableSchema>;
export type ColumnDefinition = z.infer<typeof ColumnSchema>;
export type ModelDefinition = z.infer<typeof ModelSchema>;
export type RelationshipDefinition = z.infer<typeof RelationshipSchema>;
export type RouteDeclaration = z.infer<typeof RouteDeclarationSchema>;
export type DataBindingDefinition = z.infer<typeof DataBindingSchema>;
export type PageConfiguration = z.infer<typeof PageConfigSchema>;
export type ThemeDeclaration = z.infer<typeof ThemeDeclarationSchema>;

function scanForForbiddenKeys(obj: unknown, pathTrace = ""): string | null {
  if (!obj || typeof obj !== "object") return null;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      const found = scanForForbiddenKeys(obj[i], `${pathTrace}[${i}]`);
      if (found) return found;
    }
    return null;
  }
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const loc = pathTrace ? `${pathTrace}.${key}` : key;
    // Allow "php" inside compatibility
    if (key === "php" && pathTrace === "compatibility") continue;
    if (FORBIDDEN_CODE_KEYS.has(key)) {
      return loc;
    }
    const nested = scanForForbiddenKeys(val, loc);
    if (nested) return nested;
  }
  return null;
}

export function validateManifest(raw: unknown, sourceLabel = "manifest.json"): InventoryManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ZeLaravelError({
      code: "ZL001",
      message: `Invalid manifest format in ${sourceLabel}: expected a JSON object.`,
      resolution: "Check that manifest.json is a valid JSON object matching manifest-v1.json.",
    });
  }

  // Security check: reject arbitrary code execution keys
  const forbidden = scanForForbiddenKeys(raw);
  if (forbidden) {
    throw new ZeLaravelError({
      code: "ZL014",
      message: `Security policy violation in ${sourceLabel}: arbitrary code/command key "${forbidden}" is forbidden.`,
      resolution: "Remove executable command/code declarations from manifest.json. Only declarative schemas and whitelisted internal hooks are permitted.",
    });
  }

  const parsed = BaseManifestSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".") || "<root>"}: ${i.message}`)
      .join("; ");
    throw new ZeLaravelError({
      code: "ZL001",
      message: `Manifest validation failed for ${sourceLabel}: ${issues}`,
      details: { source: sourceLabel, issues: parsed.error.issues },
      resolution: "Fix the schema errors in manifest.json according to Manifest & Schema Specification v1.0.",
    });
  }

  const manifest = parsed.data;

  // Validate all file source and destination paths against path traversal
  for (const file of manifest.files) {
    assertSafeRelativePath(file.source, `manifest(${manifest.id}).files.source`);
    assertSafeRelativePath(file.destination, `manifest(${manifest.id}).files.destination`);
  }

  // Validate asset paths
  if (manifest.assets?.files) {
    for (const asset of manifest.assets.files) {
      assertSafeRelativePath(asset.source, `manifest(${manifest.id}).assets.source`);
      assertSafeRelativePath(asset.destination, `manifest(${manifest.id}).assets.destination`);
    }
  }

  // Validate route destination file
  if (manifest.routes?.file) {
    assertSafeRelativePath(manifest.routes.file, `manifest(${manifest.id}).routes.file`);
    for (const item of manifest.routes.items) {
      if (item.uri.includes("..")) {
        throw new ZeLaravelError({
          code: "ZL009",
          inventoryId: manifest.id,
          message: `Invalid route URI "${item.uri}" in ${manifest.id}: path traversal is forbidden.`,
        });
      }
    }
  }

  // Validate whitelisted hooks only
  if (manifest.hooks) {
    for (const [stage, actions] of Object.entries(manifest.hooks)) {
      if (!actions) continue;
      for (const hook of actions) {
        if (!ALLOWED_INTERNAL_HOOK_ACTIONS.has(hook.action)) {
          throw new ZeLaravelError({
            code: "ZL014",
            inventoryId: manifest.id,
            message: `Unsupported hook action "${hook.action}" in stage "${stage}" of ${manifest.id}.`,
            details: { allowedActions: Array.from(ALLOWED_INTERNAL_HOOK_ACTIONS) },
            resolution: `Use only whitelisted internal hook actions: ${Array.from(ALLOWED_INTERNAL_HOOK_ACTIONS).join(", ")}`,
          });
        }
      }
    }
  }

  // Validate whitelisted Data Providers
  for (const binding of manifest.bindings) {
    if (!ALLOWED_DATA_PROVIDERS.has(binding.provider)) {
      throw new ZeLaravelError({
        code: "ZL014",
        inventoryId: manifest.id,
        message: `Unregistered data provider "${binding.provider}" in ${manifest.id}.`,
        details: { allowedProviders: Array.from(ALLOWED_DATA_PROVIDERS) },
        resolution: `Register the provider in the Provider Registry or use an allowed provider.`,
      });
    }
  }

  // Validate database table uniqueness & column uniqueness inside manifest
  if (manifest.database?.tables) {
    const tableNames = new Set<string>();
    for (const table of manifest.database.tables) {
      if (tableNames.has(table.name)) {
        throw new ZeLaravelError({
          code: "ZL008",
          inventoryId: manifest.id,
          message: `Duplicate table declaration "${table.name}" in manifest ${manifest.id}.`,
        });
      }
      tableNames.add(table.name);

      const colNames = new Set<string>();
      for (const col of table.columns) {
        if (colNames.has(col.name)) {
          throw new ZeLaravelError({
            code: "ZL008",
            inventoryId: manifest.id,
            message: `Duplicate column "${col.name}" in table "${table.name}" of manifest ${manifest.id}.`,
          });
        }
        colNames.add(col.name);
      }

      for (const fk of table.foreign_keys) {
        if (!colNames.has(fk.column)) {
          throw new ZeLaravelError({
            code: "ZL008",
            inventoryId: manifest.id,
            message: `Foreign key references unknown column "${fk.column}" in table "${table.name}".`,
          });
        }
      }
    }
  }

  return manifest;
}
