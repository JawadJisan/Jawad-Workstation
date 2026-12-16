export type Failure<Field extends string = never> = {
  code: "VALIDATION" | "RATE_LIMITED" | "UPSTREAM";
  /** Safe to show to a visitor. */
  message: string;
  fields?: Partial<Record<Field, string>>;
};

/** What services return, so expected failures are values and not exceptions. */
export type Result<Data, Field extends string = never> =
  { ok: true; data: Data } | { ok: false; error: Failure<Field> };
