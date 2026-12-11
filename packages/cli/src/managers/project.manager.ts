import fs from "node:fs";
import path from "node:path";
import semver from "semver";
import { ZELERAVEL_VERSION } from "../core/context.js";
import { ZeLaravelError } from "../core/errors.js";
import { computeFileSha256, normalizePosixPath } from "../utils/path-security.js";

export interface ProjectMetadata {
  zeleravel_version: string;
  project_name: string;
  framework: {
    name: "laravel";
    version: string;
  };
  php?: string;
  frontend: {
    css: string;
    version: string;
    javascript?: string;
  };
  database: {
    driver: string;
  };
  theme?: string;
  design_system?: string;
  initialized_at?: string;
}

export interface InstalledInventoryRecord {
  version: string;
  installed_at: string;
  type?: string;
  variant?: string;
  dependencies?: string[];
  capabilities?: string[];
}

export interface InstalledRegistry {
  inventory: Record<string, InstalledInventoryRecord>;
}

export interface OwnershipEntry {
  path: string;
  inventory: string;
  version: string;
  hash: string;
  status: "managed" | "modified" | "detached";
  created_at?: string;
}

export interface OwnershipRegistry {
  files: OwnershipEntry[];
}

export interface DetectedLaravelProject {
  root: string;
  name: string;
  laravelVersion: string;
  phpVersion: string;
  frontendCss: string;
  frontendCssVersion: string;
  frontendJs: string;
  databaseDriver: string;
  isInitialized: boolean;
}

export const METADATA_DIR = ".zeleravel";

export class ProjectManager {
  public getMetadataDir(projectRoot: string): string {
    return path.join(projectRoot, METADATA_DIR);
  }

  public getProjectJsonPath(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "project.json");
  }

  public getInstalledJsonPath(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "installed.json");
  }

  public getOwnershipJsonPath(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "ownership.json");
  }

  public getTransactionsDir(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "transactions");
  }

  public getBackupsDir(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "backups");
  }

  public getPagesDir(projectRoot: string): string {
    return path.join(this.getMetadataDir(projectRoot), "pages");
  }

  public isLaravelProject(dir: string): boolean {
    const artisanPath = path.join(dir, "artisan");
    const composerPath = path.join(dir, "composer.json");
    if (!fs.existsSync(artisanPath) || !fs.existsSync(composerPath)) {
      return false;
    }
    try {
      const composer = JSON.parse(fs.readFileSync(composerPath, "utf8")) as {
        require?: Record<string, string>;
      };
      return Boolean(composer.require?.["laravel/framework"]);
    } catch {
      return false;
    }
  }

  public findProjectRoot(startDir: string): string | null {
    let current = path.resolve(startDir);
    while (true) {
      if (this.isLaravelProject(current)) {
        return current;
      }
      const parent = path.dirname(current);
      if (parent === current) return null;
      current = parent;
    }
  }

  public requireLaravelProject(startDir: string): DetectedLaravelProject {
    const root = this.findProjectRoot(startDir);
    if (!root) {
      throw new ZeLaravelError({
        code: "ZL010",
        message: "Laravel project not detected in the current directory or its parents.",
        details: { currentDirectory: path.resolve(startDir) },
        resolution: `Run this command inside a Laravel project, or create a new one using:\n  ze create my-app`,
      });
    }
    return this.detectLaravelProject(root);
  }

  public detectLaravelProject(root: string): DetectedLaravelProject {
    const composerPath = path.join(root, "composer.json");
    const pkgPath = path.join(root, "package.json");
    const envPath = path.join(root, ".env");

    let composer: { name?: string; require?: Record<string, string> } = {};
    if (fs.existsSync(composerPath)) {
      try {
        composer = JSON.parse(fs.readFileSync(composerPath, "utf8"));
      } catch {
        composer = {};
      }
    }

    let pkg: {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    } = {};
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      } catch {
        pkg = {};
      }
    }

    const rawLaravel = composer.require?.["laravel/framework"] ?? "12.0";
    const laravelCoerced = semver.coerce(rawLaravel)?.version ?? "12.0.0";

    const rawPhp = composer.require?.php ?? "8.2";
    const phpCoerced = semver.coerce(rawPhp)?.version ?? "8.2.0";

    const allNpmDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    const tailwindRaw = allNpmDeps["tailwindcss"];
    const frontendCss = tailwindRaw ? "tailwindcss" : "blade";
    const frontendCssVersion = tailwindRaw
      ? String(semver.coerce(tailwindRaw)?.major ?? 4)
      : "4";

    const frontendJs = allNpmDeps["alpinejs"] ? "alpinejs" : "vanilla";

    let databaseDriver = "mysql";
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, "utf8");
      const match = envContent.match(/^DB_CONNECTION\s*=\s*([^\r\n#]+)/m);
      if (match?.[1]) {
        databaseDriver = match[1].trim().replace(/^["']|["']$/g, "");
      }
    }

    const folderName = path.basename(root);
    const projectName = folderName || composer.name?.split("/").pop() || "laravel-app";

    return {
      root,
      name: projectName,
      laravelVersion: laravelCoerced,
      phpVersion: phpCoerced,
      frontendCss,
      frontendCssVersion,
      frontendJs,
      databaseDriver,
      isInitialized: this.isInitialized(root),
    };
  }

  public isInitialized(projectRoot: string): boolean {
    return (
      fs.existsSync(this.getProjectJsonPath(projectRoot)) &&
      fs.existsSync(this.getInstalledJsonPath(projectRoot)) &&
      fs.existsSync(this.getOwnershipJsonPath(projectRoot))
    );
  }

  public initializeProject(
    projectRoot: string,
    overrides: Partial<ProjectMetadata> = {}
  ): ProjectMetadata {
    const detected = this.detectLaravelProject(projectRoot);
    const metaDir = this.getMetadataDir(projectRoot);

    fs.mkdirSync(metaDir, { recursive: true });
    fs.mkdirSync(this.getTransactionsDir(projectRoot), { recursive: true });
    fs.mkdirSync(this.getBackupsDir(projectRoot), { recursive: true });
    fs.mkdirSync(this.getPagesDir(projectRoot), { recursive: true });

    const metadata: ProjectMetadata = {
      zeleravel_version: ZELERAVEL_VERSION,
      project_name: overrides.project_name ?? detected.name,
      framework: overrides.framework ?? {
        name: "laravel",
        version: detected.laravelVersion,
      },
      php: overrides.php ?? detected.phpVersion,
      frontend: overrides.frontend ?? {
        css: detected.frontendCss,
        version: detected.frontendCssVersion,
        javascript: detected.frontendJs,
      },
      database: overrides.database ?? {
        driver: detected.databaseDriver,
      },
      theme: overrides.theme ?? "blue",
      design_system: overrides.design_system ?? "zeleravel-default",
      initialized_at: new Date().toISOString(),
    };

    const projectJsonPath = this.getProjectJsonPath(projectRoot);
    if (!fs.existsSync(projectJsonPath)) {
      fs.writeFileSync(projectJsonPath, JSON.stringify(metadata, null, 2) + "\n", "utf8");
    }

    const installedPath = this.getInstalledJsonPath(projectRoot);
    if (!fs.existsSync(installedPath)) {
      const initialInstalled: InstalledRegistry = { inventory: {} };
      fs.writeFileSync(installedPath, JSON.stringify(initialInstalled, null, 2) + "\n", "utf8");
    }

    const ownershipPath = this.getOwnershipJsonPath(projectRoot);
    if (!fs.existsSync(ownershipPath)) {
      const initialOwnership: OwnershipRegistry = { files: [] };
      fs.writeFileSync(ownershipPath, JSON.stringify(initialOwnership, null, 2) + "\n", "utf8");
    }

    return this.readProjectMetadata(projectRoot);
  }

  public ensureInitialized(projectRoot: string): ProjectMetadata {
    if (!this.isInitialized(projectRoot)) {
      return this.initializeProject(projectRoot);
    }
    return this.readProjectMetadata(projectRoot);
  }

  public readProjectMetadata(projectRoot: string): ProjectMetadata {
    const p = this.getProjectJsonPath(projectRoot);
    if (!fs.existsSync(p)) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: "zeLaravel is not initialized in this project.",
        resolution: `Run "ze init" inside your Laravel project first.`,
      });
    }
    try {
      return JSON.parse(fs.readFileSync(p, "utf8")) as ProjectMetadata;
    } catch (cause) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Failed to parse ${p}.`,
        cause,
      });
    }
  }

  public writeProjectMetadata(projectRoot: string, metadata: ProjectMetadata): void {
    const p = this.getProjectJsonPath(projectRoot);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(metadata, null, 2) + "\n", "utf8");
  }

  public readInstalledRegistry(projectRoot: string): InstalledRegistry {
    const p = this.getInstalledJsonPath(projectRoot);
    if (!fs.existsSync(p)) {
      return { inventory: {} };
    }
    try {
      return JSON.parse(fs.readFileSync(p, "utf8")) as InstalledRegistry;
    } catch (cause) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Failed to parse ${p}.`,
        cause,
      });
    }
  }

  public writeInstalledRegistry(
    projectRoot: string,
    registry: InstalledRegistry
  ): void {
    const p = this.getInstalledJsonPath(projectRoot);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(registry, null, 2) + "\n", "utf8");
  }

  public readOwnershipRegistry(projectRoot: string): OwnershipRegistry {
    const p = this.getOwnershipJsonPath(projectRoot);
    if (!fs.existsSync(p)) {
      return { files: [] };
    }
    try {
      return JSON.parse(fs.readFileSync(p, "utf8")) as OwnershipRegistry;
    } catch (cause) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Failed to parse ${p}.`,
        cause,
      });
    }
  }

  public writeOwnershipRegistry(
    projectRoot: string,
    registry: OwnershipRegistry
  ): void {
    const p = this.getOwnershipJsonPath(projectRoot);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(registry, null, 2) + "\n", "utf8");
  }

  /**
   * Inspects real disk state against ownership.json to detect manual modifications or missing files.
   */
  public auditOwnership(projectRoot: string): {
    total: number;
    intact: OwnershipEntry[];
    modified: OwnershipEntry[];
    missing: OwnershipEntry[];
  } {
    const registry = this.readOwnershipRegistry(projectRoot);
    const intact: OwnershipEntry[] = [];
    const modified: OwnershipEntry[] = [];
    const missing: OwnershipEntry[] = [];

    for (const entry of registry.files) {
      const normalized = normalizePosixPath(entry.path);
      const absPath = path.resolve(projectRoot, normalized);
      if (!fs.existsSync(absPath)) {
        missing.push(entry);
        continue;
      }
      const currentHash = computeFileSha256(absPath);
      if (currentHash === entry.hash) {
        intact.push(entry);
      } else {
        modified.push(entry);
      }
    }

    return {
      total: registry.files.length,
      intact,
      modified,
      missing,
    };
  }
}
