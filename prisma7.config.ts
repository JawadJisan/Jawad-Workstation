import { existsSync } from "node:fs";

import { defineConfig } from "prisma/config";

// Prisma 7 doesn't read .env by itself. Real environment variables win.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrations need a direct connection, not the pooled one. The value is
  // empty while `prisma generate` runs on a machine without a database.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
