import type { TestProject } from "vitest/node";

import { startTemporaryPostgres } from "../temporary-postgres";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  const { url, stop } = await startTemporaryPostgres(54330);
  project.provide("databaseUrl", url);
  return stop;
}
