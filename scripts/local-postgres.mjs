import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

import pg from "pg";

/** The Postgres programs that come with the embedded-postgres package. */
async function loadBinaries() {
  const system = process.platform === "win32" ? "windows" : process.platform;
  // The binaries are a dependency of embedded-postgres, not of this project.
  const ours = createRequire(path.resolve("package.json"));
  const theirs = createRequire(ours.resolve("embedded-postgres"));
  const file = theirs.resolve(`@embedded-postgres/${system}-${process.arch}`);
  return import(pathToFileURL(file).href);
}

/**
 * Starts a real Postgres server from node_modules and applies all migrations.
 * Used by `pnpm db:dev` and by the tests. It uses pg_ctl and not the package's
 * own class, which stops the server by force on Windows and leaves processes
 * behind.
 */
export async function startPostgres({ directory, port, persistent }) {
  const { initdb, pg_ctl: pgCtl } = await loadBinaries();
  const data = path.resolve(directory);
  const run = (program, args) =>
    execFileSync(program, args, { stdio: "ignore" });

  const isNew = !existsSync(path.join(data, "PG_VERSION"));
  if (isNew) {
    run(initdb, [
      `--pgdata=${data}`,
      "--username=postgres",
      "--auth=trust",
      // The default on Windows is the system code page, which has no Bangla.
      "--encoding=UTF8",
      "--locale=C",
    ]);
  }

  const isRunning = () => {
    try {
      run(pgCtl, ["status", "-D", data]);
      return true;
    } catch {
      return false;
    }
  };
  if (!isRunning()) {
    run(pgCtl, [
      "start",
      "-w",
      "-D",
      data,
      "-l",
      path.join(data, "server.log"),
      "-o",
      // A zone other than UTC, to catch dates that depend on the server.
      `-p ${port} -c timezone=Asia/Dhaka`,
    ]);
  }

  const stop = async () => {
    if (isRunning()) run(pgCtl, ["stop", "-w", "-m", "fast", "-D", data]);
    if (!persistent) rmSync(data, { recursive: true, force: true });
  };

  const url = `postgresql://postgres:postgres@localhost:${port}/neural_shell`;
  try {
    if (isNew) {
      const client = new pg.Client(url.replace(/neural_shell$/, "postgres"));
      await client.connect();
      await client.query("CREATE DATABASE neural_shell");
      await client.end();
    }
    migrate(url, ["migrate", "deploy"]);
  } catch (error) {
    await stop();
    throw error;
  }
  return { url, stop };
}

/** Runs the Prisma CLI against one database and returns its output. */
export function migrate(url, args) {
  return runNode(url, ["node_modules/prisma/build/index.js", ...args]);
}

/** Runs a Node script against one database and returns its output. */
export function runNode(url, args) {
  return execFileSync(process.execPath, args, {
    encoding: "utf8",
    env: {
      ...process.env,
      DATABASE_URL_UNPOOLED: url,
      PRISMA_HIDE_UPDATE_MESSAGE: "1",
    },
  });
}
