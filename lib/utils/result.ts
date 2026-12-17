export type ErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "UNAUTHENTICATED"
  | "STEP_UP_REQUIRED"
  | "UPSTREAM";

export type Failure<Field extends string = never> = {
  code: ErrorCode;
  /** Safe to show to a visitor. */
  message: string;
  fields?: Partial<Record<Field, string>>;
};

/** What services return, so expected failures are values and not exceptions. */
export type Result<Data, Field extends string = never> =
  { ok: true; data: Data } | { ok: false; error: Failure<Field> };

/** Shorthand for a failed result. */
export function fail(
  code: ErrorCode,
  message: string,
): { ok: false; error: Failure } {
  return { ok: false, error: { code, message } };
}
