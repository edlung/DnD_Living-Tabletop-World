import { fileURLToPath } from 'node:url';

import { behindEdition, behindPages } from './sync.ts';

/**
 * node scripts/studio-pages/cli.ts [--check]
 *
 * Writes the numbers of the books' heroes, opponents and battlefields into the studio's kept pages
 * (`campaigns/`), then rebuilds the illustrated edition of the site from them. `--check` writes
 * nothing and fails when either is behind.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const check = process.argv.includes('--check');
const pages = await behindPages(root, !check);
const edition = await behindEdition(root, !check);
const said = [
  ...pages,
  ...(edition.length
    ? [`editions/illustrated: ${String(edition.length)} files, ${edition.slice(0, 3).join(', ')} …`]
    : []),
];
process.stdout.write(
  `${said.length ? said.join('\n') : 'The pages and the edition are up to date.'}\n`,
);
if (check && said.length) process.exitCode = 1;
