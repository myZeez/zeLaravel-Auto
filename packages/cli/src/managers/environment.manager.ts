import { execa } from "execa";
import semver from "semver";

export interface ToolCheckResult {
  name: string;
  available: boolean;
  version: string | null;
  raw?: string;
}

export interface EnvironmentReport {
  os: NodeJS.Platform;
  node: ToolCheckResult;
  npm: ToolCheckResult;
  php: ToolCheckResult;
  composer: ToolCheckResult;
  git: ToolCheckResult;
}

function extractSemver(raw: string): string | null {
  const match = raw.match(/(\d+\.\d+\.\d+)/);
  if (match) return match[1];
  const shortMatch = raw.match(/(\d+\.\d+)/);
  if (shortMatch) return `${shortMatch[1]}.0`;
  return null;
}

async function probeTool(
  name: string,
  command: string,
  args: string[]
): Promise<ToolCheckResult> {
  try {
    const res = await execa(command, args, {
      reject: false,
      timeout: 8000,
    });
    const combined = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim();
    if (res.exitCode === 0) {
      return {
        name,
        available: true,
        version: extractSemver(combined),
        raw: combined.split(/\r?\n/)[0] ?? combined,
      };
    }
    return { name, available: false, version: null };
  } catch {
    return { name, available: false, version: null };
  }
}

export class EnvironmentManager {
  public async detect(): Promise<EnvironmentReport> {
    const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
    const [node, npm, php, composer, git] = await Promise.all([
      probeTool("node", process.execPath, ["-v"]),
      probeTool("npm", npmCmd, ["-v"]),
      probeTool("php", "php", ["-v"]),
      probeTool("composer", "composer", ["--version"]),
      probeTool("git", "git", ["--version"]),
    ]);

    return {
      os: process.platform,
      node,
      npm,
      php,
      composer,
      git,
    };
  }

  public isVersionCompatible(
    actualVersion: string | null,
    range: string
  ): boolean {
    if (!actualVersion) return false;
    const coerced = semver.coerce(actualVersion);
    if (!coerced) return false;
    return semver.satisfies(coerced, range, { includePrerelease: true });
  }
}
