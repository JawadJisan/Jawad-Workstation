import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { startPostgres } from "../scripts/local-postgres.mjs";

/** An empty Postgres with every migration applied, deleted when it stops. */
export function startTemporaryPostgres(port: number) {
  return startPostgres({
    directory: path.join(mkdtempSync(path.join(tmpdir(), "neural-")), "db"),
    port,
    persistent: false,
  });
}
