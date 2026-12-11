import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ZeLaravelError } from "../../core/errors.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { normalizePosixPath, resolveSafePath } from "../../utils/path-security.js";

export interface TransactionRecord {
  id: string;
  operation: string;
  startedAt: string;
  finishedAt?: string;
  status: "pending" | "committed" | "rolled_back" | "rollback_failed";
  createdFiles: string[];
  backedUpFiles: Array<{ original: string; backupPath: string }>;
  error?: string;
}

export class TransactionManager {
  private readonly projectManager = new ProjectManager();

  public begin(projectRoot: string, operation: string): TransactionSession {
    const id = `tx-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
    return new TransactionSession(projectRoot, id, operation, this.projectManager);
  }
}

export class TransactionSession {
  public readonly record: TransactionRecord;
  private readonly backupDir: string;
  private readonly txLogPath: string;
  private readonly metadataSnapshots = new Map<string, string | null>();
  private finalized = false;

  constructor(
    private readonly projectRoot: string,
    public readonly id: string,
    operation: string,
    private readonly projectManager: ProjectManager
  ) {
    this.backupDir = path.join(this.projectManager.getBackupsDir(projectRoot), id);
    this.txLogPath = path.join(
      this.projectManager.getTransactionsDir(projectRoot),
      `${id}.json`
    );

    this.record = {
      id,
      operation,
      startedAt: new Date().toISOString(),
      status: "pending",
      createdFiles: [],
      backedUpFiles: [],
    };

    // Snapshot metadata files so rollback restores registry consistency
    this.snapshotMetadataFile(this.projectManager.getInstalledJsonPath(projectRoot));
    this.snapshotMetadataFile(this.projectManager.getOwnershipJsonPath(projectRoot));
    this.snapshotMetadataFile(this.projectManager.getProjectJsonPath(projectRoot));
  }

  private snapshotMetadataFile(absPath: string): void {
    if (fs.existsSync(absPath)) {
      this.metadataSnapshots.set(absPath, fs.readFileSync(absPath, "utf8"));
    } else {
      this.metadataSnapshots.set(absPath, null);
    }
  }

  public backupIfExists(relativePath: string): string | null {
    const safeRel = normalizePosixPath(relativePath);
    const absPath = resolveSafePath(this.projectRoot, safeRel);
    if (!fs.existsSync(absPath)) return null;

    // Avoid backing up the same file twice in a single transaction
    const existing = this.record.backedUpFiles.find((b) => b.original === safeRel);
    if (existing) return existing.backupPath;

    const backupTarget = path.join(this.backupDir, safeRel);
    fs.mkdirSync(path.dirname(backupTarget), { recursive: true });
    fs.copyFileSync(absPath, backupTarget);

    this.record.backedUpFiles.push({
      original: safeRel,
      backupPath: backupTarget,
    });
    return backupTarget;
  }

  public trackCreated(relativePath: string): void {
    const safeRel = normalizePosixPath(relativePath);
    if (!this.record.createdFiles.includes(safeRel)) {
      this.record.createdFiles.push(safeRel);
    }
  }

  public commit(): TransactionRecord {
    if (this.finalized) return this.record;
    this.record.status = "committed";
    this.record.finishedAt = new Date().toISOString();
    this.writeLog();
    this.finalized = true;
    return this.record;
  }

  public rollback(errorMessage?: string): TransactionRecord {
    if (this.finalized) return this.record;

    const failures: string[] = [];

    // 1. Remove newly created files in reverse order
    for (const rel of [...this.record.createdFiles].reverse()) {
      try {
        const abs = resolveSafePath(this.projectRoot, rel);
        if (fs.existsSync(abs)) {
          fs.unlinkSync(abs);
        }
      } catch (err) {
        failures.push(`Failed to remove created file ${rel}: ${String(err)}`);
      }
    }

    // 2. Restore backed-up files
    for (const item of [...this.record.backedUpFiles].reverse()) {
      try {
        const abs = resolveSafePath(this.projectRoot, item.original);
        if (fs.existsSync(item.backupPath)) {
          fs.mkdirSync(path.dirname(abs), { recursive: true });
          fs.copyFileSync(item.backupPath, abs);
        }
      } catch (err) {
        failures.push(`Failed to restore ${item.original}: ${String(err)}`);
      }
    }

    // 3. Restore metadata snapshots
    for (const [absPath, content] of this.metadataSnapshots.entries()) {
      try {
        if (content === null) {
          if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
        } else {
          fs.mkdirSync(path.dirname(absPath), { recursive: true });
          fs.writeFileSync(absPath, content, "utf8");
        }
      } catch (err) {
        failures.push(`Failed to restore metadata ${absPath}: ${String(err)}`);
      }
    }

    this.record.error = errorMessage;
    this.record.finishedAt = new Date().toISOString();
    this.record.status = failures.length === 0 ? "rolled_back" : "rollback_failed";
    this.writeLog();
    this.finalized = true;

    if (failures.length > 0) {
      throw new ZeLaravelError({
        code: "ZL012",
        message: `Transaction rollback encountered issues: ${failures.join("; ")}`,
        details: { transactionId: this.id, backupDir: this.backupDir },
        resolution: `Inspect backups in ${this.backupDir} to manually restore affected files.`,
      });
    }

    return this.record;
  }

  private writeLog(): void {
    try {
      fs.mkdirSync(path.dirname(this.txLogPath), { recursive: true });
      fs.writeFileSync(
        this.txLogPath,
        JSON.stringify(this.record, null, 2) + "\n",
        "utf8"
      );
    } catch {
      // Best-effort log persistence
    }
  }
}
