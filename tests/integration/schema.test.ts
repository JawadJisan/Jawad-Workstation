import { expect, inject, it } from "vitest";

import { migrate } from "../../scripts/local-postgres.mjs";

it("has a migration for every change in schema.prisma", () => {
  // Exits with code 2, and so throws, when the two differ.
  const output = migrate(inject("databaseUrl"), [
    "migrate",
    "diff",
    "--from-config-datasource",
    "--to-schema=prisma/schema.prisma",
    "--exit-code",
  ]);
  expect(output).toContain("No difference detected");
}, 30_000);
