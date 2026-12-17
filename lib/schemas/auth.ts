import { z } from "zod";

const totp = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter the 6 digits from your app."));

const longCode = z
  .string()
  .trim()
  .min(16, "Enter the whole code.")
  .max(40, "That code is too long.");

export const nothing = z.undefined();
export const idInput = z.object({ id: z.string().min(1).max(64) });
export const totpInput = z.object({ code: totp });
export const stepUpInput = z.object({
  code: z.union([totp, longCode], "Enter 6 digits or a whole backup code."),
});
export const enrolInput = z.object({ code: longCode });
export const recoveryInput = z.object({ backupCode: longCode, totp });
