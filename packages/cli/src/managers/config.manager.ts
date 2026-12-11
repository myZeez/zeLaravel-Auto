import { ZeLaravelError } from "../core/errors.js";
import { ProjectManager, type ProjectMetadata } from "./project.manager.js";

const ALLOWED_CONFIG_KEYS = new Set([
  "project_name",
  "theme",
  "design_system",
  "frontend.css",
  "frontend.version",
  "frontend.javascript",
  "database.driver",
  "framework.version",
]);

const VALID_THEMES = new Set(["blue", "emerald", "violet", "slate", "rose", "amber"]);
const VALID_DB_DRIVERS = new Set(["mysql", "pgsql", "sqlite", "mariadb"]);

export class ConfigManager {
  constructor(private readonly projectManager = new ProjectManager()) {}

  public list(projectRoot: string): ProjectMetadata {
    return this.projectManager.readProjectMetadata(projectRoot);
  }

  public get(projectRoot: string, key: string): unknown {
    const meta = this.projectManager.readProjectMetadata(projectRoot);
    const parts = key.split(".");
    let current: unknown = meta;
    for (const part of parts) {
      if (current && typeof current === "object" && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }
    return current;
  }

  public set(projectRoot: string, key: string, value: string): ProjectMetadata {
    if (!ALLOWED_CONFIG_KEYS.has(key)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Configuration key "${key}" is not supported or read-only.`,
        details: { allowedKeys: Array.from(ALLOWED_CONFIG_KEYS) },
        resolution: `Use one of the allowed keys: ${Array.from(ALLOWED_CONFIG_KEYS).join(", ")}`,
      });
    }

    if (key === "theme" && !VALID_THEMES.has(value)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid theme "${value}".`,
        resolution: `Supported themes: ${Array.from(VALID_THEMES).join(", ")}`,
      });
    }

    if (key === "database.driver" && !VALID_DB_DRIVERS.has(value)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid database driver "${value}".`,
        resolution: `Supported drivers: ${Array.from(VALID_DB_DRIVERS).join(", ")}`,
      });
    }

    const meta = this.projectManager.readProjectMetadata(projectRoot);
    const parts = key.split(".");
    if (parts.length === 1) {
      (meta as unknown as Record<string, unknown>)[parts[0]] = value;
    } else if (parts.length === 2) {
      const parent = (meta as unknown as Record<string, Record<string, unknown>>)[parts[0]];
      if (parent && typeof parent === "object") {
        parent[parts[1]] = value;
      }
    }

    this.projectManager.writeProjectMetadata(projectRoot, meta);
    return meta;
  }
}
