import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { env } from "@/server/env";

import { PrismaClient } from "./generated/client";

// Kept on globalThis so hot reloads in `pnpm dev` reuse one connection pool.
const store = globalThis as typeof globalThis & { prisma?: PrismaClient };

/** Connects on first use, so a build doesn't need a database. */
export function db(): PrismaClient {
  store.prisma ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: env().DATABASE_URL,
      max: 5,
      // Long enough for a sleeping Neon database to wake up.
      connectionTimeoutMillis: 10_000,
      // Let go quickly, so an idle site lets Neon go back to sleep.
      idleTimeoutMillis: 5_000,
    }),
  });
  return store.prisma;
}
