import "server-only";

import { prismaAdapter } from "better-auth/adapters/prisma";

import { db } from "./client";

/** Better Auth's own access to its tables. */
export const authAdapter = () =>
  prismaAdapter(db(), { provider: "postgresql" });
