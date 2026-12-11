import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveInventoryRoot } from "../src/core/context.js";
import { ZeLaravelError } from "../src/core/errors.js";
import { InventoryManager } from "../src/managers/inventory.manager.js";
import { assertSafeRelativePath, resolveSafePath } from "../src/utils/path-security.js";
import { validateManifest } from "../src/validators/manifest.validator.js";

const VALID_BASE = {
  id: "ui.sample-card",
  name: "Sample Card",
  type: "component",
  version: "1.0.0",
  description: "Sample card component",
  compatibility: {
    zeleravel: "^1.0.0",
    laravel: "^12.0",
    php: "^8.2",
  },
  dependencies: { inventory: [], packages: [], capabilities: [] },
  files: [
    {
      source: "files/card.blade.php",
      destination: "resources/views/components/ui/sample-card.blade.php",
      operation: "copy",
    },
  ],
};

describe("Manifest Validation & Security", () => {
  it("accepts a valid manifest", () => {
    const parsed = validateManifest(VALID_BASE);
    expect(parsed.id).toBe("ui.sample-card");
    expect(parsed.type).toBe("component");
  });

  it("rejects invalid manifest format with ZL001", () => {
    expect(() => validateManifest({ id: "BAD ID" })).toThrowError(ZeLaravelError);
    try {
      validateManifest({ id: "BAD ID" });
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL001");
    }
  });

  it("rejects path traversal in file destinations with ZL007", () => {
    expect(() => assertSafeRelativePath("../../.env")).toThrowError(ZeLaravelError);
    expect(() => assertSafeRelativePath("/etc/passwd")).toThrowError(ZeLaravelError);
    expect(() => assertSafeRelativePath("C:\\Windows\\win.ini")).toThrowError(ZeLaravelError);

    const malicious = {
      ...VALID_BASE,
      files: [
        {
          source: "files/card.blade.php",
          destination: "../../.env",
          operation: "copy",
        },
      ],
    };
    try {
      validateManifest(malicious);
      expect.unreachable("Should have thrown ZL007");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL007");
    }
  });

  it("ensures resolveSafePath prevents escaping rootDir", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ze-path-"));
    try {
      const ok = resolveSafePath(tmp, "app/Models/Article.php");
      expect(ok.startsWith(path.resolve(tmp))).toBe(true);
      expect(() => resolveSafePath(tmp, "../outside.txt")).toThrowError(ZeLaravelError);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("rejects arbitrary code/command keys and unwhitelisted hooks with ZL014", () => {
    const withExec = {
      ...VALID_BASE,
      shell: "rm -rf /",
    };
    try {
      validateManifest(withExec);
      expect.unreachable("Should reject arbitrary shell key");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL014");
    }

    const withBadHook = {
      ...VALID_BASE,
      hooks: {
        after_install: [{ action: "run_arbitrary_bash" }],
      },
    };
    try {
      validateManifest(withBadHook);
      expect.unreachable("Should reject unwhitelisted hook");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL014");
    }
  });

  it("rejects unregistered data providers with ZL014", () => {
    const withBadProvider = {
      ...VALID_BASE,
      bindings: [
        {
          id: "hack",
          provider: "ArbitraryShellProvider",
          method: "exec",
          target: "data",
        },
      ],
    };
    try {
      validateManifest(withBadProvider);
      expect.unreachable("Should reject unregistered provider");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL014");
    }
  });

  it("rejects duplicate inventory IDs during InventoryManager discovery with ZL002", () => {
    const tmpInv = fs.mkdtempSync(path.join(os.tmpdir(), "ze-inv-dup-"));
    try {
      for (const folder of ["a", "b"]) {
        const dir = path.join(tmpInv, "components", folder);
        fs.mkdirSync(path.join(dir, "files"), { recursive: true });
        fs.writeFileSync(path.join(dir, "files", "card.blade.php"), "<div></div>");
        fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(VALID_BASE));
      }

      const manager = new InventoryManager(tmpInv);
      try {
        manager.load();
        expect.unreachable("Should throw duplicate ID error");
      } catch (err) {
        expect((err as ZeLaravelError).code).toBe("ZL002");
      }
    } finally {
      fs.rmSync(tmpInv, { recursive: true, force: true });
    }
  });

  it("rejects incompatible Laravel versions with ZL003", () => {
    const manager = new InventoryManager(resolveInventoryRoot());
    const entry = manager.require("ui.button");
    try {
      manager.checkCompatibility(entry.manifest, {
        laravelVersion: "10.0.0",
        phpVersion: "8.2.0",
      });
      expect.unreachable("Should reject Laravel 10");
    } catch (err) {
      expect((err as ZeLaravelError).code).toBe("ZL003");
    }
  });

  it("loads and validates ALL built-in inventory manifests cleanly", () => {
    const manager = new InventoryManager(resolveInventoryRoot());
    const items = manager.list();
    expect(items.length).toBeGreaterThanOrEqual(25);
    expect(manager.get("ui.button")).toBeDefined();
    expect(manager.get("module.authentication")).toBeDefined();
    expect(manager.get("module.article")).toBeDefined();
    expect(manager.get("template.admin")).toBeDefined();
    expect(manager.get("template.government")).toBeDefined();
    expect(manager.get("theme.default")).toBeDefined();
  });
});
