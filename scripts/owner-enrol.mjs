/**
 * Prints a code that registers one passkey without signing in. For the first
 * setup, and for when everything is lost: it also resets TOTP and the backup
 * codes once the passkey exists. Whoever can read the database address can run
 * it, so that address is as valuable as a password.
 *
 *   pnpm owner:enrol                      the database in .env.local
 *   DATABASE_URL_UNPOOLED=... pnpm owner:enrol     another one
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";

import pg from "pg";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const url = process.env.DATABASE_URL_UNPOOLED;
const email = process.env.CONTACT_TO_EMAIL;
if (!url || !email) {
  console.error("Set DATABASE_URL_UNPOOLED and CONTACT_TO_EMAIL first.");
  process.exit(1);
}

// The same format as randomCode and hashCode in server/services/crypto.ts.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const letters = Array.from(randomBytes(16), (byte) => ALPHABET[byte % 32]);
const code = letters.join("").replace(/(.{4})(?=.)/g, "$1-");
const codeHash = createHash("sha256").update(letters.join("")).digest("hex");

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query(
    `INSERT INTO "User" ("id", "name", "email", "emailVerified", "updatedAt")
     SELECT $1, 'Jawad', $2, true, now()
     WHERE NOT EXISTS (SELECT 1 FROM "User")`,
    [randomUUID(), email],
  );
  // Only the newest code works.
  await client.query(
    `UPDATE "EnrolmentCode" SET "usedAt" = now() WHERE "usedAt" IS NULL`,
  );
  await client.query(
    `INSERT INTO "EnrolmentCode" ("id", "codeHash", "purpose", "expiresAt")
     VALUES ($1, $2, 'FIRST', now() + interval '15 minutes')`,
    [randomUUID(), codeHash],
  );
  await client.query("COMMIT");
} finally {
  await client.end();
}

console.log(`Database: ${new URL(url).host}`);
console.log(`Code:     ${code}`);
console.log("Open /login/enrol within 15 minutes. The code works once.");
