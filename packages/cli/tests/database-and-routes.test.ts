import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LaravelAdapterRegistry } from "../src/adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../src/core/errors.js";
import { DatabaseEngine } from "../src/engines/database/database.engine.js";
import { RouteIntegrator } from "../src/engines/integration/route.integrator.js";

describe("DatabaseEngine, RouteIntegrator & LaravelAdapter", () => {
  it("generates Laravel 12 migration PHP with columns, enum, indexes, and foreign keys", () => {
    const db = new DatabaseEngine();
    const php = db.generateMigrationPhp({
      name: "articles",
      options: { timestamps: true, soft_deletes: true },
      columns: [
        { name: "id", type: "id", nullable: false, unique: false, index: false },
        { name: "user_id", type: "foreignId", nullable: false, unique: false, index: false },
        { name: "title", type: "string", length: 255, nullable: false, unique: false, index: false },
        {
          name: "status",
          type: "enum",
          values: ["draft", "published"],
          default: "draft",
          nullable: false,
          unique: false,
          index: false,
        },
      ],
      indexes: [{ name: "articles_status_idx", type: "index", columns: ["status"] }],
      foreign_keys: [
        {
          column: "user_id",
          references: { table: "users", column: "id" },
          on_delete: "cascade",
          on_update: "cascade",
        },
      ],
    });

    expect(php).toContain("Schema::create('articles'");
    expect(php).toContain("$table->id();");
    expect(php).toContain("$table->enum('status', ['draft', 'published'])->default('draft');");
    expect(php).toContain("$table->softDeletes();");
    expect(php).toContain("$table->foreign('user_id')->references('id')->on('users')->onDelete('cascade')->onUpdate('cascade');");
  });

  it("generates Eloquent model and safely injects relationships without duplicating", () => {
    const db = new DatabaseEngine();
    const modelPhp = db.generateModelPhp({
      name: "Article",
      table: "articles",
      namespace: "App\\Models",
      fillable: ["user_id", "title"],
      casts: { published_at: "datetime" },
      soft_deletes: true,
      relationships: [
        {
          name: "author",
          type: "belongsTo",
          model: "App\\Models\\User",
          foreign_key: "user_id",
        },
      ],
    });

    expect(modelPhp).toContain("use HasFactory, SoftDeletes;");
    expect(modelPhp).toContain("public function author()");
    expect(modelPhp).toContain("$this->belongsTo(\\App\\Models\\User::class, 'user_id')");

    const injected = db.injectRelationshipIntoModelPhp(modelPhp, {
      name: "comments",
      type: "hasMany",
      model: "App\\Models\\Comment",
      foreign_key: "article_id",
    });
    expect(injected.added).toBe(true);
    expect(injected.updated).toContain("public function comments()");

    // Second injection of same method must be a no-op
    const second = db.injectRelationshipIntoModelPhp(injected.updated, {
      name: "comments",
      type: "hasMany",
      model: "App\\Models\\Comment",
    });
    expect(second.added).toBe(false);
  });

  it("detects duplicate route names across route files with ZL009", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ze-route-"));
    try {
      const integrator = new RouteIntegrator();
      const routeDecl = {
        file: "routes/zeleravel/articles.php",
        group: { prefix: "admin/articles", middleware: ["web", "auth"], name: "admin.articles." },
        items: [
          { method: "GET" as const, uri: "/", action: "ArticleController@index", name: "index" },
        ],
      };

      const php = integrator.generateRouteFilePhp(routeDecl);
      const existingFile = path.join(tmp, "routes/zeleravel/other.php");
      fs.mkdirSync(path.dirname(existingFile), { recursive: true });
      fs.writeFileSync(existingFile, php, "utf8");

      try {
        integrator.validate(tmp, routeDecl);
        expect.unreachable("Should reject conflicting route name");
      } catch (err) {
        expect((err as ZeLaravelError).code).toBe("ZL009");
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("resolves Laravel 12 adapter and rejects unsupported versions with ZL003", () => {
    const registry = new LaravelAdapterRegistry();
    const adapter = registry.resolve("12.1.0");
    expect(adapter.name).toContain("Laravel 12");

    try {
      registry.resolve("9.52.0");
      expect.unreachable("Should reject Laravel 9");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL003");
    }
  });
});
