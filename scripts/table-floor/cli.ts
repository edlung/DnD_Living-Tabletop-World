import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { checkScript, checkStyles, type FloorFinding } from './check.ts';

/** Usage: node scripts/table-floor/cli.ts [dist/assets]. Exits 1 when the built client is under its floor. */
const dist = fileURLToPath(new URL('../../apps/table/dist/', import.meta.url));
const dirs = process.argv[2] ? [process.argv[2]] : [`${dist}assets`];
const found: FloorFinding[] = [];
let checked = 0;
for (const dir of dirs)
  for (const name of await readdir(dir).catch(() => [] as string[])) {
    if (!/\.(?:css|js)$/.test(name)) continue;
    const text = await readFile(`${dir}/${name}`, 'utf8');
    found.push(...(name.endsWith('.css') ? checkStyles(name, text) : checkScript(name, text)));
    checked += 1;
  }
for (const finding of found) console.error(`FAIL  ${finding.file}: ${finding.what}`);
console.log(
  `table-floor: ${String(checked)} built files checked, ${String(found.length)} under the floor`,
);
if (!checked) {
  console.error('No built client found: run `pnpm run table:build` first.');
  process.exitCode = 1;
}
if (found.length) {
  console.error('See docs/adr/0100: write what an old browser reads, or guard the call.');
  process.exitCode = 1;
}
