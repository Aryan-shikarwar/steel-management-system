export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "CONFIG_MISSING"
  | "DATABASE_ERROR"
  | "INTERNAL";

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly statusCode: number;

  constructor(code: AppErrorCode, message: string, statusCode?: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode ?? defaultStatusForCode(code);
  }
}

function defaultStatusForCode(code: AppErrorCode): number {
  switch (code) {
    case "UNAUTHORIZED":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "VALIDATION":
      return 400;
    case "NOT_FOUND":
      return 404;
    case "CONFLICT":
      return 409;
    case "CONFIG_MISSING":
      return 503;
    case "DATABASE_ERROR":
    case "INTERNAL":
    default:
      return 500;
  }
}

export interface ActionFailure {
  success: false;
  error: string;
  code?: AppErrorCode;
}

export interface ActionSuccess<T = Record<string, never>> {
  success: true;
  data?: T;
}

export type ActionResult<T = Record<string, never>> = ActionSuccess<T> | ActionFailure;

export function isPostgresError(err: unknown, code: string): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: unknown };
  return candidate.code === code;
}

export function toUserMessage(err: unknown, fallback: string): string {
  if (err instanceof AppError) {
    return err.message;
  }
  if (isPostgresError(err, "23505")) {
    return "A record with the same unique identifier already exists.";
  }
  if (isPostgresError(err, "23503")) {
    return "Referenced record does not exist or is currently in use.";
  }
  if (isPostgresError(err, "42501")) {
    return "Permission denied for this operation.";
  }
  if (isPostgresError(err, "22P02")) {
    return "Invalid input format provided.";
  }
  if (err instanceof Error && err.message && err.message.length < 200) {
    return err.message;
  }
  return fallback;
}
