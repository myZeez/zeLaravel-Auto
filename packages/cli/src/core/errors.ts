export enum ExitCode {
  SUCCESS = 0,
  GENERAL_ERROR = 1,
  INVALID_ARGUMENTS = 2,
  VALIDATION_ERROR = 3,
  DEPENDENCY_ERROR = 4,
  FILE_CONFLICT = 5,
  TRANSACTION_FAILURE = 6,
  ENVIRONMENT_ERROR = 7,
}

export type ErrorCode =
  | "ZL001"
  | "ZL002"
  | "ZL003"
  | "ZL004"
  | "ZL005"
  | "ZL006"
  | "ZL007"
  | "ZL008"
  | "ZL009"
  | "ZL010"
  | "ZL011"
  | "ZL012"
  | "ZL013"
  | "ZL014"
  | "ZL015";

export const ERROR_DEFINITIONS: Record<
  ErrorCode,
  { title: string; defaultExitCode: ExitCode }
> = {
  ZL001: { title: "Invalid manifest", defaultExitCode: ExitCode.VALIDATION_ERROR },
  ZL002: { title: "Inventory error", defaultExitCode: ExitCode.VALIDATION_ERROR },
  ZL003: { title: "Incompatible framework", defaultExitCode: ExitCode.ENVIRONMENT_ERROR },
  ZL004: { title: "Dependency error", defaultExitCode: ExitCode.DEPENDENCY_ERROR },
  ZL005: { title: "Circular dependency detected", defaultExitCode: ExitCode.DEPENDENCY_ERROR },
  ZL006: { title: "File conflict detected", defaultExitCode: ExitCode.FILE_CONFLICT },
  ZL007: { title: "Invalid destination path", defaultExitCode: ExitCode.VALIDATION_ERROR },
  ZL008: { title: "Database schema error", defaultExitCode: ExitCode.VALIDATION_ERROR },
  ZL009: { title: "Route conflict detected", defaultExitCode: ExitCode.VALIDATION_ERROR },
  ZL010: { title: "Laravel project not detected", defaultExitCode: ExitCode.ENVIRONMENT_ERROR },
  ZL011: { title: "Invalid configuration or arguments", defaultExitCode: ExitCode.INVALID_ARGUMENTS },
  ZL012: { title: "Transaction failed", defaultExitCode: ExitCode.TRANSACTION_FAILURE },
  ZL013: { title: "Environment or package error", defaultExitCode: ExitCode.ENVIRONMENT_ERROR },
  ZL014: { title: "Unsupported command or action", defaultExitCode: ExitCode.INVALID_ARGUMENTS },
  ZL015: { title: "Permission or rendering error", defaultExitCode: ExitCode.GENERAL_ERROR },
};

export interface ZeLaravelErrorOptions {
  code: ErrorCode;
  message: string;
  exitCode?: ExitCode;
  details?: Record<string, unknown>;
  resolution?: string;
  inventoryId?: string;
  cause?: unknown;
}

export class ZeLaravelError extends Error {
  public readonly code: ErrorCode;
  public readonly title: string;
  public readonly exitCode: ExitCode;
  public readonly details?: Record<string, unknown>;
  public readonly resolution?: string;
  public readonly inventoryId?: string;

  constructor(options: ZeLaravelErrorOptions) {
    super(options.message);
    this.name = "ZeLaravelError";
    this.code = options.code;
    this.title = ERROR_DEFINITIONS[options.code].title;
    this.exitCode = options.exitCode ?? ERROR_DEFINITIONS[options.code].defaultExitCode;
    this.details = options.details;
    this.resolution = options.resolution;
    this.inventoryId = options.inventoryId;
    if (options.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }

  public toJSON(): Record<string, unknown> {
    return {
      code: this.code,
      title: this.title,
      message: this.message,
      ...(this.inventoryId ? { inventoryId: this.inventoryId } : {}),
      ...(this.details ? { details: this.details } : {}),
      ...(this.resolution ? { resolution: this.resolution } : {}),
    };
  }
}

export function isZeLaravelError(error: unknown): error is ZeLaravelError {
  return error instanceof ZeLaravelError;
}
