import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

import { env } from "@/server/env";

/** Says which key was used, so a later key can work next to this one. */
const VERSION = "v1";
const ALGORITHM = "aes-256-gcm";

const key = () => Buffer.from(env().ENCRYPTION_KEY, "hex");

/**
 * Encrypts a secret for the database. `boundTo` names the row, for example
 * "totp:abc". The result can't be opened with another name, so a secret copied
 * to a different row is useless.
 */
export function seal(secret: string, boundTo: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key(), iv);
  cipher.setAAD(Buffer.from(boundTo));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data]
    .map((part) =>
      typeof part === "string" ? part : part.toString("base64url"),
    )
    .join(":");
}

/** Throws when the text was changed or belongs to another row. */
export function unseal(sealed: string, boundTo: string): string {
  const [version, iv, tag, data] = sealed.split(":");
  if (version !== VERSION || !iv || !tag || data === undefined) {
    throw new Error("Not an encrypted value of a known version.");
  }
  const decipher = createDecipheriv(
    ALGORITHM,
    key(),
    Buffer.from(iv, "base64url"),
    { authTagLength: 16 },
  );
  decipher.setAAD(Buffer.from(boundTo));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** A code to write down: 80 random bits as XXXX-XXXX-XXXX-XXXX. */
export function randomCode(): string {
  const letters = Array.from(
    randomBytes(16),
    // 256 is a multiple of 32, so every letter is equally likely.
    (byte) => ALPHABET[byte % ALPHABET.length],
  ).join("");
  return letters.replace(/(.{4})(?=.)/g, "$1-");
}

/**
 * The stored form of a random code. It needs no key or slow hash, because the
 * codes are too long to guess. Spaces, dashes and case don't matter.
 */
export function hashCode(code: string): string {
  const letters = code.toUpperCase().replace(/[^A-Z2-7]/g, "");
  return createHash("sha256").update(letters).digest("hex");
}
