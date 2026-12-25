import { join } from 'node:path';

import { Books } from './book.ts';
import { Codes } from './codes.ts';
import { readConfig } from './config.ts';
import { openRouterPainter } from './images.ts';
import { Ledger } from './ledger.ts';
import { Maker } from './maker.ts';
import { createStudio } from './server.ts';
import { HeroStore } from './store.ts';
import { claudeWriter } from './writer.ts';

/** Starts the studio (ADR 0126); what it is told is in `config.ts`. Run with Node 24 (`node src/main.ts`). */
const config = readConfig(process.env);
if ('problems' in config) {
  process.stderr.write(`studio: ${config.problems.join('; ')}\n`);
  process.exit(1);
}
const log = (line: Readonly<Record<string, unknown>>) => {
  process.stdout.write(`${JSON.stringify({ at: new Date().toISOString(), ...line })}\n`);
};
const store = new HeroStore(config.data);
const codes = new Codes(join(config.data, 'codes.json'));
const ledger = new Ledger(join(config.data, 'ledger.jsonl'), config.monthMicros);
const books = new Books(config.books);
await store.ready();
// A ledger that cannot be read is a reason not to start: money must never be spent uncounted.
await ledger.spent();
setInterval(() => void store.sweep().catch(() => undefined), 6 * 3_600_000).unref();

const maker = new Maker({
  ...{ store, codes, ledger, books, log },
  paint: openRouterPainter(config.imageKey, config.imageModel),
  imageModel: config.imageModel,
  writer: claudeWriter(config.textKey, config.textModel),
});
const server = createStudio({
  ...{ origins: config.origins, store, codes, books, maker },
  funded: async () => (await ledger.spent()) < ledger.limit,
});
server.listen(config.port, config.host, () => {
  log({ listening: config.port, text: config.textModel, image: config.imageModel });
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.close();
    server.closeAllConnections();
    process.exit(0);
  });
}
