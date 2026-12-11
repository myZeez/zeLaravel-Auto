import fs from "node:fs";
import path from "node:path";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { FileManager, type PlannedFileWrite } from "../../managers/file.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import {
  pluralize,
  singularize,
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
  toTitleCase,
} from "../../utils/strings.js";
import {
  COLUMN_TYPES,
  type ColumnDefinition,
  type ColumnType,
  type DatabaseTableDefinition,
  type ModelDefinition,
  type RouteDeclaration,
} from "../../validators/manifest.validator.js";
import { DatabaseEngine } from "../database/database.engine.js";
import { TransactionManager } from "../installation/transaction.manager.js";
import { RouteIntegrator } from "../integration/route.integrator.js";

export interface FieldInput {
  name: string;
  type: ColumnType;
  required: boolean;
}

export interface CrudOptions {
  resourceName: string;
  tableName?: string;
  fields: FieldInput[];
  generateModel?: boolean;
  generateController?: boolean;
  generateViews?: boolean;
  generateRoutes?: boolean;
  generateMigration?: boolean;
  generateRequest?: boolean;
  api?: boolean;
  dryRun?: boolean;
  force?: boolean;
}

export interface GeneratorResult {
  dryRun: boolean;
  transactionId?: string;
  createdFiles: string[];
  skippedFiles: string[];
  migrationFile?: string;
}

const VALID_COLUMN_TYPE_SET = new Set<string>(COLUMN_TYPES);

export function parseFieldsSpec(fieldsSpec?: string): FieldInput[] {
  if (!fieldsSpec || !fieldsSpec.trim()) {
    return [
      { name: "name", type: "string", required: true },
      { name: "description", type: "text", required: false },
    ];
  }

  return fieldsSpec
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const [rawName, rawType = "string", rawFlag] = entry.split(":").map((s) => s.trim());
      const name = toSnakeCase(rawName);
      if (!name) {
        throw new ZeLaravelError({
          code: "ZL011",
          message: `Invalid field specification "${entry}".`,
          resolution: "Use format name:type (e.g., --fields=name:string,price:decimal,description:text).",
        });
      }
      if (!VALID_COLUMN_TYPE_SET.has(rawType)) {
        throw new ZeLaravelError({
          code: "ZL008",
          message: `Unsupported field type "${rawType}" for field "${name}".`,
          details: { allowedTypes: [...COLUMN_TYPES] },
        });
      }
      return {
        name,
        type: rawType as ColumnType,
        required: rawFlag !== "nullable",
      };
    });
}

export class CrudGenerator {
  private readonly databaseEngine = new DatabaseEngine();
  private readonly routeIntegrator = new RouteIntegrator();
  private readonly fileManager = new FileManager();
  private readonly txManager = new TransactionManager();
  private readonly projectManager = new ProjectManager();
  private readonly adapterRegistry = new LaravelAdapterRegistry();

  public async generateCrud(
    projectRoot: string,
    opts: CrudOptions
  ): Promise<GeneratorResult> {
    this.projectManager.ensureInitialized(projectRoot);
    const meta = this.projectManager.readProjectMetadata(projectRoot);
    const adapter = this.adapterRegistry.resolve(meta.framework.version);

    const modelName = toPascalCase(singularize(opts.resourceName));
    const pluralSlug = toKebabCase(pluralize(modelName));
    const tableName = opts.tableName ?? toSnakeCase(pluralize(modelName));
    const varSingular = toCamelCase(modelName);
    const varPlural = toCamelCase(pluralize(modelName));
    const ownerTag = `generator.crud.${pluralSlug}`;

    const doModel = opts.generateModel !== false;
    const doController = opts.generateController !== false;
    const doViews = opts.generateViews !== false && !opts.api;
    const doRoutes = opts.generateRoutes !== false;
    const doMigration = opts.generateMigration !== false;
    const doRequest = opts.generateRequest !== false;

    const plannedWrites: PlannedFileWrite[] = [];
    const ownership = this.projectManager.readOwnershipRegistry(projectRoot);

    const addPlanned = (destination: string, content: string): void => {
      const conflict = this.fileManager.inspectConflict(
        projectRoot,
        destination,
        ownerTag,
        "1.0.0",
        ownership
      );
      plannedWrites.push({
        destination,
        operation: "create",
        content,
        owner: ownerTag,
        version: "1.0.0",
        conflict,
      });
    };

    // 1. Migration
    let migrationDest: string | undefined;
    if (doMigration) {
      const existing = this.databaseEngine.hasExistingCreateMigration(
        projectRoot,
        tableName
      );
      if (!existing) {
        const columns: ColumnDefinition[] = [
          { name: "id", type: "id", nullable: false, unique: false, index: false },
          ...opts.fields.map((f) => ({
            name: f.name,
            type: f.type,
            nullable: !f.required,
            unique: false,
            index: false,
          })),
        ];
        const tableDef: DatabaseTableDefinition = {
          name: tableName,
          options: { timestamps: true, soft_deletes: false },
          columns,
          indexes: [],
          foreign_keys: [],
        };
        this.databaseEngine.validateTable(tableDef);
        const filename = this.databaseEngine.buildMigrationFilename(
          `create_${tableName}_table`
        );
        migrationDest = `database/migrations/${filename}`;
        addPlanned(migrationDest, this.databaseEngine.generateMigrationPhp(tableDef));
      }
    }

    // 2. Model
    if (doModel) {
      const modelDef: ModelDefinition = {
        name: modelName,
        table: tableName,
        namespace: "App\\Models",
        fillable: opts.fields.map((f) => f.name),
        casts: this.inferCasts(opts.fields),
        soft_deletes: false,
        relationships: [],
      };
      addPlanned(`app/Models/${modelName}.php`, this.databaseEngine.generateModelPhp(modelDef));
    }

    // 3. Form Request
    if (doRequest) {
      addPlanned(
        `app/Http/Requests/${modelName}Request.php`,
        this.renderFormRequestPhp(modelName, opts.fields)
      );
    }

    // 4. Controller
    if (doController) {
      addPlanned(
        `app/Http/Controllers/${modelName}Controller.php`,
        this.renderControllerPhp(modelName, pluralSlug, varSingular, varPlural, Boolean(opts.api), doRequest)
      );
    }

    // 5. Blade Views
    if (doViews) {
      addPlanned(
        `resources/views/${pluralSlug}/index.blade.php`,
        this.renderIndexBlade(modelName, pluralSlug, varPlural, opts.fields)
      );
      addPlanned(
        `resources/views/${pluralSlug}/create.blade.php`,
        this.renderFormBlade(modelName, pluralSlug, varSingular, opts.fields, "create")
      );
      addPlanned(
        `resources/views/${pluralSlug}/edit.blade.php`,
        this.renderFormBlade(modelName, pluralSlug, varSingular, opts.fields, "edit")
      );
      addPlanned(
        `resources/views/${pluralSlug}/show.blade.php`,
        this.renderShowBlade(modelName, pluralSlug, varSingular, opts.fields)
      );
    }

    // 6. Modular Routes
    if (doRoutes) {
      const routeDecl: RouteDeclaration = {
        file: `routes/zeleravel/${pluralSlug}.php`,
        group: {
          prefix: opts.api ? `api/${pluralSlug}` : pluralSlug,
          middleware: opts.api ? ["api"] : ["web"],
          name: `${pluralSlug}.`,
        },
        items: [
          { method: "GET", uri: "/", action: `${modelName}Controller@index`, name: "index" },
          ...(opts.api
            ? []
            : [{ method: "GET" as const, uri: "/create", action: `${modelName}Controller@create`, name: "create" }]),
          { method: "POST", uri: "/", action: `${modelName}Controller@store`, name: "store" },
          { method: "GET", uri: `/{${varSingular}}`, action: `${modelName}Controller@show`, name: "show" },
          ...(opts.api
            ? []
            : [{ method: "GET" as const, uri: `/{${varSingular}}/edit`, action: `${modelName}Controller@edit`, name: "edit" }]),
          { method: "PUT", uri: `/{${varSingular}}`, action: `${modelName}Controller@update`, name: "update" },
          { method: "DELETE", uri: `/{${varSingular}}`, action: `${modelName}Controller@destroy`, name: "destroy" },
        ],
      };
      this.routeIntegrator.validate(projectRoot, routeDecl);
      addPlanned(routeDecl.file, this.routeIntegrator.generateRouteFilePhp(routeDecl));
    }

    if (opts.dryRun) {
      return {
        dryRun: true,
        createdFiles: plannedWrites.map((w) => w.destination),
        skippedFiles: [],
        migrationFile: migrationDest,
      };
    }

    const tx = this.txManager.begin(projectRoot, `make:crud:${modelName}`);
    const createdFiles: string[] = [];
    const skippedFiles: string[] = [];

    try {
      for (const write of plannedWrites) {
        const hasConflict =
          write.conflict.state !== "none" &&
          write.conflict.state !== "managed_unchanged";
        const resolution = hasConflict
          ? opts.force
            ? "backup_replace"
            : "cancel"
          : "backup_replace";

        const res = this.fileManager.applyWrite(
          projectRoot,
          write,
          resolution,
          tx,
          ownership
        );
        if (res.written) createdFiles.push(write.destination);
        if (res.skipped) skippedFiles.push(write.destination);
      }

      if (doRoutes) {
        adapter.registerModularRouteLoader(projectRoot, tx);
      }

      this.projectManager.writeOwnershipRegistry(projectRoot, ownership);
      tx.commit();

      return {
        dryRun: false,
        transactionId: tx.id,
        createdFiles,
        skippedFiles,
        migrationFile: migrationDest,
      };
    } catch (error) {
      tx.rollback(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  public async generateComponent(
    projectRoot: string,
    componentName: string,
    options: { variants?: string[]; dryRun?: boolean; force?: boolean } = {}
  ): Promise<GeneratorResult> {
    this.projectManager.ensureInitialized(projectRoot);
    const kebab = toKebabCase(componentName);
    const title = toTitleCase(componentName);
    const variants = options.variants?.length ? options.variants : ["default"];
    const variantMap = variants
      .map((v) => `    '${toKebabCase(v)}' => 'border-slate-200 bg-white',`)
      .join("\n");

    const blade = `@props([
    'variant' => '${toKebabCase(variants[0])}',
    'title' => '${title}',
])

@php
$variants = [
${variantMap}
];
$classes = $variants[$variant] ?? $variants['${toKebabCase(variants[0])}'];
@endphp

<div {{ $attributes->merge(['class' => 'rounded-xl border p-6 shadow-xs transition ' . $classes]) }}>
    @if ($title)
        <h3 class="text-base font-semibold text-slate-900">{{ $title }}</h3>
    @endif
    <div class="mt-2 text-sm text-slate-600">
        {{ $slot }}
    </div>
</div>
`;

    const destination = `resources/views/components/${kebab}.blade.php`;
    if (options.dryRun) {
      return { dryRun: true, createdFiles: [destination], skippedFiles: [] };
    }

    const ownership = this.projectManager.readOwnershipRegistry(projectRoot);
    const conflict = this.fileManager.inspectConflict(
      projectRoot,
      destination,
      `custom.component.${kebab}`,
      "1.0.0",
      ownership
    );

    const tx = this.txManager.begin(projectRoot, `make:component:${kebab}`);
    try {
      const resolution =
        conflict.state !== "none" && conflict.state !== "managed_unchanged"
          ? options.force
            ? "backup_replace"
            : "cancel"
          : "backup_replace";

      this.fileManager.applyWrite(
        projectRoot,
        {
          destination,
          operation: "create",
          content: blade,
          owner: `custom.component.${kebab}`,
          version: "1.0.0",
          conflict,
        },
        resolution,
        tx,
        ownership
      );
      this.projectManager.writeOwnershipRegistry(projectRoot, ownership);
      tx.commit();
      return { dryRun: false, transactionId: tx.id, createdFiles: [destination], skippedFiles: [] };
    } catch (error) {
      tx.rollback(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  public async generateModule(
    projectRoot: string,
    moduleName: string,
    options: { fields?: FieldInput[]; api?: boolean; dryRun?: boolean; force?: boolean } = {}
  ): Promise<GeneratorResult> {
    const res = await this.generateCrud(projectRoot, {
      resourceName: moduleName,
      fields: options.fields ?? [
        { name: "name", type: "string", required: true },
        { name: "slug", type: "string", required: true },
        { name: "status", type: "string", required: false },
      ],
      api: options.api,
      dryRun: options.dryRun,
      force: options.force,
    });

    // Also emit local manifest so generated module is manageable by zeLaravel (CLI Spec 6.2)
    const slug = toKebabCase(moduleName);
    const manifestDest = `.zeleravel/modules/${slug}.manifest.json`;
    if (!options.dryRun) {
      const abs = path.join(projectRoot, manifestDest);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(
        abs,
        JSON.stringify(
          {
            id: `module.${slug}`,
            name: toTitleCase(moduleName),
            type: "module",
            version: "1.0.0",
            description: `Generated ${toTitleCase(moduleName)} module`,
            generated_files: res.createdFiles,
            created_at: new Date().toISOString(),
          },
          null,
          2
        ) + "\n",
        "utf8"
      );
      res.createdFiles.push(manifestDest);
    }

    return res;
  }

  private inferCasts(fields: FieldInput[]): Record<string, string> {
    const casts: Record<string, string> = {};
    for (const f of fields) {
      if (f.type === "boolean") casts[f.name] = "boolean";
      else if (f.type === "json") casts[f.name] = "array";
      else if (f.type === "date") casts[f.name] = "date";
      else if (f.type === "dateTime" || f.type === "timestamp") casts[f.name] = "datetime";
      else if (f.type === "decimal") casts[f.name] = "decimal:2";
    }
    return casts;
  }

  private renderFormRequestPhp(modelName: string, fields: FieldInput[]): string {
    const rules = fields
      .map((f) => {
        const list: string[] = [f.required ? "required" : "nullable"];
        if (["string", "text", "longText"].includes(f.type)) list.push("string");
        if (["integer", "bigInteger", "unsignedInteger"].includes(f.type)) list.push("integer");
        if (["decimal", "float", "double"].includes(f.type)) list.push("numeric");
        if (f.type === "boolean") list.push("boolean");
        if (f.type === "date" || f.type === "dateTime") list.push("date");
        return `            '${f.name}' => [${list.map((r) => `'${r}'`).join(", ")}],`;
      })
      .join("\n");

    return `<?php

namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;

class ${modelName}Request extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
${rules}
        ];
    }
}
`;
  }

  private renderControllerPhp(
    modelName: string,
    pluralSlug: string,
    varSingular: string,
    varPlural: string,
    api: boolean,
    useFormRequest: boolean
  ): string {
    const reqType = useFormRequest ? `${modelName}Request` : "Request";
    const reqImport = useFormRequest
      ? `use App\\Http\\Requests\\${modelName}Request;`
      : "use Illuminate\\Http\\Request;";
    const validatedExpr = useFormRequest ? "$request->validated()" : "$request->all()";

    if (api) {
      return `<?php

namespace App\\Http\\Controllers;

${reqImport}
use App\\Models\\${modelName};
use Illuminate\\Http\\JsonResponse;

class ${modelName}Controller extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(${modelName}::query()->latest()->paginate(15));
    }

    public function store(${reqType} $request): JsonResponse
    {
        $${varSingular} = ${modelName}::create(${validatedExpr});
        return response()->json($${varSingular}, 201);
    }

    public function show(${modelName} $${varSingular}): JsonResponse
    {
        return response()->json($${varSingular});
    }

    public function update(${reqType} $request, ${modelName} $${varSingular}): JsonResponse
    {
        $${varSingular}->update(${validatedExpr});
        return response()->json($${varSingular});
    }

    public function destroy(${modelName} $${varSingular}): JsonResponse
    {
        $${varSingular}->delete();
        return response()->json(null, 204);
    }
}
`;
    }

    return `<?php

namespace App\\Http\\Controllers;

${reqImport}
use App\\Models\\${modelName};
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\View\\View;

class ${modelName}Controller extends Controller
{
    public function index(): View
    {
        $${varPlural} = ${modelName}::query()->latest()->paginate(15);
        return view('${pluralSlug}.index', compact('${varPlural}'));
    }

    public function create(): View
    {
        return view('${pluralSlug}.create');
    }

    public function store(${reqType} $request): RedirectResponse
    {
        ${modelName}::create(${validatedExpr});
        return redirect()->route('${pluralSlug}.index')
            ->with('status', '${modelName} created successfully.');
    }

    public function show(${modelName} $${varSingular}): View
    {
        return view('${pluralSlug}.show', compact('${varSingular}'));
    }

    public function edit(${modelName} $${varSingular}): View
    {
        return view('${pluralSlug}.edit', compact('${varSingular}'));
    }

    public function update(${reqType} $request, ${modelName} $${varSingular}): RedirectResponse
    {
        $${varSingular}->update(${validatedExpr});
        return redirect()->route('${pluralSlug}.index')
            ->with('status', '${modelName} updated successfully.');
    }

    public function destroy(${modelName} $${varSingular}): RedirectResponse
    {
        $${varSingular}->delete();
        return redirect()->route('${pluralSlug}.index')
            ->with('status', '${modelName} deleted successfully.');
    }
}
`;
  }

  private renderIndexBlade(
    modelName: string,
    pluralSlug: string,
    varPlural: string,
    fields: FieldInput[]
  ): string {
    const title = toTitleCase(pluralize(modelName));
    const headers = fields
      .map((f) => `                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">${toTitleCase(f.name)}</th>`)
      .join("\n");
    const cells = fields
      .map((f) => `                    <td class="px-4 py-3 text-sm text-slate-700">{{ $item->${f.name} }}</td>`)
      .join("\n");

    return `<div class="mx-auto max-w-6xl px-4 py-8">
    <div class="mb-6 flex items-center justify-between">
        <div>
            <h1 class="text-2xl font-semibold text-slate-900">${title}</h1>
            <p class="mt-1 text-sm text-slate-500">Manage ${title.toLowerCase()} records.</p>
        </div>
        <a href="{{ route('${pluralSlug}.create') }}" class="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            New ${modelName}
        </a>
    </div>

    @if (session('status'))
        <div class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {{ session('status') }}
        </div>
    @endif

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <table class="min-w-full divide-y divide-slate-200">
            <thead class="bg-slate-50">
                <tr>
${headers}
                    <th class="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse ($${varPlural} as $item)
                <tr class="hover:bg-slate-50">
${cells}
                    <td class="px-4 py-3 text-right text-sm space-x-2">
                        <a href="{{ route('${pluralSlug}.show', $item) }}" class="text-slate-600 hover:text-slate-900">View</a>
                        <a href="{{ route('${pluralSlug}.edit', $item) }}" class="text-blue-600 hover:text-blue-800">Edit</a>
                        <form action="{{ route('${pluralSlug}.destroy', $item) }}" method="POST" class="inline">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="text-rose-600 hover:text-rose-800" onclick="return confirm('Delete this record?')">Delete</button>
                        </form>
                    </td>
                </tr>
                @empty
                <tr>
                    <td colspan="${fields.length + 1}" class="px-4 py-8 text-center text-sm text-slate-500">
                        No ${title.toLowerCase()} found.
                    </td>
                </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="mt-4">
        {{ $${varPlural}->links() }}
    </div>
</div>
`;
  }

  private renderFormBlade(
    modelName: string,
    pluralSlug: string,
    varSingular: string,
    fields: FieldInput[],
    mode: "create" | "edit"
  ): string {
    const isEdit = mode === "edit";
    const action = isEdit
      ? `{{ route('${pluralSlug}.update', $${varSingular}) }}`
      : `{{ route('${pluralSlug}.store') }}`;

    const inputs = fields
      .map((f) => {
        const label = toTitleCase(f.name);
        const valExpr = isEdit
          ? `{{ old('${f.name}', $${varSingular}->${f.name}) }}`
          : `{{ old('${f.name}') }}`;
        const reqAttr = f.required ? " required" : "";

        if (f.type === "text" || f.type === "longText") {
          return `        <div>
            <label for="${f.name}" class="block text-sm font-medium text-slate-700">${label}</label>
            <textarea id="${f.name}" name="${f.name}" rows="4"${reqAttr} class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">${valExpr}</textarea>
            @error('${f.name}') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
        </div>`;
        }

        const inputType = ["integer", "bigInteger", "unsignedInteger", "decimal", "float", "double"].includes(f.type)
          ? "number"
          : f.type === "date"
            ? "date"
            : "text";

        return `        <div>
            <label for="${f.name}" class="block text-sm font-medium text-slate-700">${label}</label>
            <input id="${f.name}" name="${f.name}" type="${inputType}" value="${valExpr}"${reqAttr} class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
            @error('${f.name}') <p class="mt-1 text-xs text-rose-600">{{ $message }}</p> @enderror
        </div>`;
      })
      .join("\n\n");

    return `<div class="mx-auto max-w-2xl px-4 py-8">
    <h1 class="mb-6 text-2xl font-semibold text-slate-900">${isEdit ? "Edit" : "Create"} ${modelName}</h1>

    <form action="${action}" method="POST" class="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        @csrf
        ${isEdit ? "@method('PUT')" : ""}

${inputs}

        <div class="flex items-center justify-end gap-3 pt-2">
            <a href="{{ route('${pluralSlug}.index') }}" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</a>
            <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">${isEdit ? "Save Changes" : "Create"}</button>
        </div>
    </form>
</div>
`;
  }

  private renderShowBlade(
    modelName: string,
    pluralSlug: string,
    varSingular: string,
    fields: FieldInput[]
  ): string {
    const rows = fields
      .map(
        (f) => `        <div class="py-3 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt class="text-sm font-medium text-slate-500">${toTitleCase(f.name)}</dt>
            <dd class="mt-1 text-sm text-slate-900 sm:col-span-2 sm:mt-0">{{ $${varSingular}->${f.name} }}</dd>
        </div>`
      )
      .join("\n");

    return `<div class="mx-auto max-w-3xl px-4 py-8">
    <div class="mb-6 flex items-center justify-between">
        <h1 class="text-2xl font-semibold text-slate-900">${modelName} Details</h1>
        <div class="space-x-2">
            <a href="{{ route('${pluralSlug}.edit', $${varSingular}) }}" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Edit</a>
            <a href="{{ route('${pluralSlug}.index') }}" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back</a>
        </div>
    </div>

    <dl class="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-6 py-2 shadow-xs">
${rows}
    </dl>
</div>
`;
  }
}
