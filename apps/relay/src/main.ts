import { createRelay } from './server.ts';
import { TableStore } from './tables.ts';

/**
 * Starts the relay (ADR 0077): `RELAY_ORIGINS` lists the origins a card may post from (comma
 * separated), `PORT` and `HOST` where it listens. Run with Node 24 (`node src/main.ts`).
 */
const origins = (process.env['RELAY_ORIGINS'] ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
if (origins.length === 0) {
  process.stderr.write('relay: set RELAY_ORIGINS\n');
  process.exit(1);
}
const port = Number(process.env['PORT'] ?? 8080);
const host = process.env['HOST'] ?? '0.0.0.0';
// `RELAY_TABLES`: the folder for tables kept by a code (offline Stage 1710); none, none kept.
const folder = process.env['RELAY_TABLES'];
const tables = folder ? new TableStore(folder) : undefined;
if (tables) {
  await tables.ready();
  setInterval(() => void tables.sweep().catch(() => undefined), 60 * 60 * 1000).unref();
}
const server = createRelay({ origins, ...(tables ? { tables } : {}) });
server.listen(port, host, () => {
  process.stdout.write(`relay: listening on ${host}:${String(port)} for ${origins.join(', ')}\n`);
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.close();
    server.closeAllConnections();
    process.exit(0);
  });
}
