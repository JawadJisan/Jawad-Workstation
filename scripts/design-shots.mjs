/**
 * Screenshots of every page at 1440px and 390px wide, for design reviews.
 *
 *   pnpm design:shots                    into docs/design/shots/latest
 *   pnpm design:shots docs/design/after  into another folder
 *
 * It starts its own server and temporary database, like the e2e tests.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "docs/design/shots/latest");
const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", "--project", "design"],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, DESIGN_SHOTS: out },
  },
);
console.log(`Screenshots: ${out}`);
process.exit(result.status ?? 1);
