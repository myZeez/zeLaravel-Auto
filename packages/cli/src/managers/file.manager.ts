import fs from "node:fs";
import path from "node:path";
import { ZeLaravelError } from "../core/errors.js";
import {
  ProjectManager,
  type OwnershipEntry,
  type OwnershipRegistry,
} from "./project.manager.js";
import {
  computeFileSha256,
  computeSha256,
  normalizePosixPath,
  resolveSafePath,
} from "../utils/path-security.js";
import type { TransactionSession } from "../engines/installation/transaction.manager.js";
import type { FileOperationType } from "../validators/manifest.validator.js";

export type ConflictState =
  | "none"
  | "managed_unchanged"
  | "managed_modified"
  | "other_inventory"
  | "unmanaged_existing";

export type ConflictResolutionAction = "skip" | "backup_replace" | "merge" | "cancel";

export interface FileConflictInfo {
  destination: string;
  state: ConflictState;
  existingOwner?: string;
  existingVersion?: string;
  incomingOwner: string;
  incomingVersion: string;
}

export interface PlannedFileWrite {
  destination: string;
  operation: FileOperationType;
  content: string;
  owner: string;
  version: string;
  conflict: FileConflictInfo;
}

export class FileManager {
  constructor(private readonly projectManager = new ProjectManager()) {}

  public inspectConflict(
    projectRoot: string,
    destination: string,
    incomingOwner: string,
    incomingVersion: string,
    ownership?: OwnershipRegistry
  ): FileConflictInfo {
    const safeRel = normalizePosixPath(destination);
    const absPath = resolveSafePath(projectRoot, safeRel);

    if (!fs.existsSync(absPath)) {
      return {
        destination: safeRel,
        state: "none",
        incomingOwner,
        incomingVersion,
      };
    }

    const reg = ownership ?? this.projectManager.readOwnershipRegistry(projectRoot);
    const entry = reg.files.find(
      (f) => normalizePosixPath(f.path) === safeRel
    );

    if (!entry) {
      return {
        destination: safeRel,
        state: "unmanaged_existing",
        incomingOwner,
        incomingVersion,
      };
    }

    if (entry.inventory !== incomingOwner) {
      return {
        destination: safeRel,
        state: "other_inventory",
        existingOwner: entry.inventory,
        existingVersion: entry.version,
        incomingOwner,
        incomingVersion,
      };
    }

    const diskHash = computeFileSha256(absPath);
    if (diskHash === entry.hash) {
      return {
        destination: safeRel,
        state: "managed_unchanged",
        existingOwner: entry.inventory,
        existingVersion: entry.version,
        incomingOwner,
        incomingVersion,
      };
    }

    return {
      destination: safeRel,
      state: "managed_modified",
      existingOwner: entry.inventory,
      existingVersion: entry.version,
      incomingOwner,
      incomingVersion,
    };
  }

  public applyWrite(
    projectRoot: string,
    write: PlannedFileWrite,
    resolution: ConflictResolutionAction,
    tx: TransactionSession,
    ownership: OwnershipRegistry
  ): { written: boolean; skipped: boolean; backedUpTo: string | null } {
    const safeRel = normalizePosixPath(write.destination);
    const absPath = resolveSafePath(projectRoot, safeRel);
    const existed = fs.existsSync(absPath);

    if (existed) {
      if (resolution === "cancel") {
        throw new ZeLaravelError({
          code: "ZL006",
          inventoryId: write.owner,
          message: `File conflict at "${safeRel}" (${write.conflict.state}). Installation cancelled to protect existing changes.`,
          details: {
            destination: safeRel,
            conflictState: write.conflict.state,
            existingOwner: write.conflict.existingOwner,
          },
          resolution: "Resolve the conflict, pass --force to backup and overwrite, or run interactively to choose an action.",
        });
      }

      if (resolution === "skip") {
        return { written: false, skipped: true, backedUpTo: null };
      }
    }

    let backedUpTo: string | null = null;
    if (existed) {
      backedUpTo = tx.backupIfExists(safeRel);
    } else {
      tx.trackCreated(safeRel);
    }

    let finalContent = write.content;

    if (existed && write.operation === "append") {
      const existingText = fs.readFileSync(absPath, "utf8");
      if (!existingText.includes(write.content.trim())) {
        finalContent = `${existingText.trimEnd()}\n\n${write.content}`;
      } else {
        finalContent = existingText;
      }
    } else if (existed && (write.operation === "merge" || resolution === "merge")) {
      finalContent = this.mergeContent(absPath, write.content);
    }

    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, finalContent, "utf8");

    const hash = computeSha256(finalContent);
    this.upsertOwnership(ownership, {
      path: safeRel,
      inventory: write.owner,
      version: write.version,
      hash,
      status: "managed",
      created_at: new Date().toISOString(),
    });

    return { written: true, skipped: false, backedUpTo };
  }

  public removeManagedFile(
    projectRoot: string,
    relativePath: string,
    ownerId: string,
    tx: TransactionSession,
    ownership: OwnershipRegistry,
    options: { allowModified?: boolean } = {}
  ): { removed: boolean; reason?: string } {
    const safeRel = normalizePosixPath(relativePath);
    const entryIndex = ownership.files.findIndex(
      (f) => normalizePosixPath(f.path) === safeRel && f.inventory === ownerId
    );
    if (entryIndex === -1) {
      return { removed: false, reason: "not_owned" };
    }

    const entry = ownership.files[entryIndex];
    const absPath = resolveSafePath(projectRoot, safeRel);

    if (!fs.existsSync(absPath)) {
      ownership.files.splice(entryIndex, 1);
      return { removed: true, reason: "already_missing" };
    }

    // Protect migrations that may already be executed
    if (safeRel.startsWith("database/migrations/")) {
      return { removed: false, reason: "migration_protected" };
    }

    const currentHash = computeFileSha256(absPath);
    if (currentHash !== entry.hash && !options.allowModified) {
      return { removed: false, reason: "modified_by_user" };
    }

    tx.backupIfExists(safeRel);
    fs.unlinkSync(absPath);
    ownership.files.splice(entryIndex, 1);
    return { removed: true };
  }

  private mergeContent(existingPath: string, incoming: string): string {
    const existingText = fs.readFileSync(existingPath, "utf8");
    if (existingPath.endsWith(".json")) {
      try {
        const a = JSON.parse(existingText) as Record<string, unknown>;
        const b = JSON.parse(incoming) as Record<string, unknown>;
        return JSON.stringify(deepMerge(a, b), null, 2) + "\n";
      } catch {
        // Fallback to incoming
      }
    }
    if (existingText.includes(incoming.trim())) {
      return existingText;
    }
    return `${existingText.trimEnd()}\n\n${incoming}`;
  }

  private upsertOwnership(registry: OwnershipRegistry, entry: OwnershipEntry): void {
    const normalized = normalizePosixPath(entry.path);
    const idx = registry.files.findIndex(
      (f) => normalizePosixPath(f.path) === normalized
    );
    if (idx >= 0) {
      registry.files[idx] = entry;
    } else {
      registry.files.push(entry);
    }
  }
}

function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...target };
  for (const [k, v] of Object.entries(source)) {
    if (
      v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      result[k] &&
      typeof result[k] === "object" &&
      !Array.isArray(result[k])
    ) {
      result[k] = deepMerge(
        result[k] as Record<string, unknown>,
        v as Record<string, unknown>
      );
    } else {
      result[k] = v;
    }
  }
  return result;
}
