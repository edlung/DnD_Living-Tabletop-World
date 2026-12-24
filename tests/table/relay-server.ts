import { Hub, LIMITS } from '../../apps/relay/src/hub.ts';
import { createRelay } from '../../apps/relay/src/server.ts';
import { TableStore } from '../../apps/relay/src/tables.ts';

/**
 * The relay the journeys play through (`playwright.table.config.ts`): the product's own in all but
 * one thing. The relay lets one address post 150 times a minute, which is a whole table at home;
 * here every table of every worker posts from 127.0.0.1 at a machine's speed, and the limit of one
 * home turned down the rolls of whichever journey came last. The limits have tests of their own
 * (`apps/relay/src/hub.test.ts`).
 */
const OFTEN = 100_000;

// A home puts its table on the server thirty times an hour at most; several whole runs do more.
const tables = new TableStore('test-results/relay-tables', { perHour: OFTEN });
await tables.ready();
const server = createRelay({
  origins: ['http://127.0.0.1:4620'],
  hub: new Hub({ ...LIMITS, postsPerAddress: OFTEN, postsPerRoom: OFTEN }),
  tables,
});
server.listen(4621, '127.0.0.1');
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.closeAllConnections();
    process.exit(0);
  });
}
