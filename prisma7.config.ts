import { existsSync } from "node:fs";

import { defineConfig } from "prisma/config";

// Prisma 7 reads no .env files by itself. The order is the same as in Next.js:
// real environment variables win, then .env.local, then .env.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrations need a direct connection, not the pooled one. The value is
  // empty while `prisma generate` runs on a machine without a database.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
