import { startPostgres } from "./local-postgres.mjs";

// Keeps its data in .postgres between runs. Delete that folder to start again.
const { url, stop } = await startPostgres({
  directory: ".postgres/dev",
  port: 54329,
  persistent: true,
});
console.log(`Postgres is running. Stop it with Ctrl+C.\n${url}`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await stop();
    process.exit(0);
  });
}
// Keep this process alive, so Ctrl+C has something to stop.
setInterval(() => {}, 1 << 30);
