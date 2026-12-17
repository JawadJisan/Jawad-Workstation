import { readdirSync } from "node:fs";
import path from "node:path";

import { beforeAll, expect, it, vi } from "vitest";

import { db } from "@/server/db/client";

import { stubEnv } from "./env";

// Nobody is signed in: no cookies at all.
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ set: vi.fn(), get: vi.fn() }),
}));
stubEnv();

/** Everything that may run without signing in. Think twice before adding one. */
const PUBLIC = new Set([
  "actions/auth.ts enrol",
  "actions/auth.ts recover",
  "actions/contact.ts sendMessage",
]);

const filesIn = (directory: string) =>
  readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.posix.join(directory, file.replaceAll("\\", "/")));

const actions = import.meta.glob<
  Record<string, (...input: unknown[]) => Promise<unknown>>
>("../../actions/**/*.ts");
const handlers = import.meta.glob<
  Record<string, (request: Request, context: unknown) => Promise<Response>>
>("../../app/api/private/**/route.ts");

beforeAll(async () => {
  await db().$executeRaw`TRUNCATE "AuditLog"`;
});

// Loads every action with all it needs, which is slow the first time.
it(
  "every private action refuses a signed-out caller",
  { timeout: 60_000 },
  async () => {
    const seen = new Set<string>();
    for (const [file, load] of Object.entries(actions)) {
      for (const [name, action] of Object.entries(await load())) {
        const id = `${file.replace("../../", "")} ${name}`;
        seen.add(id);
        if (PUBLIC.has(id)) continue;
        expect(await action({ id: "x", code: "123456" }), id).toMatchObject({
          ok: false,
          error: { code: "UNAUTHENTICATED" },
        });
      }
    }
    // The list above can't hide a renamed action, and no file was missed.
    expect([...PUBLIC].filter((id) => !seen.has(id))).toEqual([]);
    expect(new Set([...seen].map((id) => id.split(" ")[0]))).toEqual(
      new Set(filesIn("actions")),
    );
    expect(await db().auditLog.count()).toBe(0);
  },
);

it("every private route handler refuses a signed-out caller", async () => {
  for (const [file, load] of Object.entries(handlers)) {
    for (const [method, handler] of Object.entries(await load())) {
      if (!/^[A-Z]+$/.test(method)) continue;
      const response = await handler(
        new Request("http://localhost:3000/api/private", { method }),
        { params: Promise.resolve({ id: "x" }) },
      );
      expect(response.status, `${method} ${file}`).toBe(401);
    }
  }
});

it("every dashboard page checks the owner itself", async () => {
  const { readFileSync } = await import("node:fs");
  const pages = filesIn("app/dashboard").filter((file) =>
    /(page|layout)\.tsx$/.test(file),
  );
  expect(pages.length).toBeGreaterThan(0);
  for (const page of pages) {
    expect(readFileSync(page, "utf8"), page).toContain("await requireOwner()");
  }
});
