import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  EXPORT_FORMATS,
  type ExportFormat,
} from '../../apps/server/src/campaigns/export/content.ts';
import {
  exportArchive,
  exportFileName,
  exportSourceOf,
} from '../../apps/server/src/campaigns/export/export-archive.ts';
import { loadCampaignLibrary } from '../../apps/server/src/campaigns/library.ts';

/**
 * The library's campaigns for other platforms, written from the repository
 * (docs/adr/0076-campaign-export.md §5): the same zips the library's downloads give.
 *
 *   node --conditions=@ltw/source scripts/campaign-export/export.ts [campaign…] [--all]
 *     [--variant <id>] [--format foundry|markdown|maps|all] [--out <dir>]
 *
 * With no campaign and no `--all` it lists the campaigns and their party sizes. Without
 * `--variant` each campaign's default party size is written. `--out` defaults to
 * `exports/campaigns`, which git ignores.
 */
const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const flagged = new Set(['--variant', '--format', '--out']);
const names = args.filter((arg, i) => !arg.startsWith('--') && !flagged.has(args[i - 1] ?? ''));

const library = await loadCampaignLibrary();
if (names.length === 0 && !args.includes('--all')) {
  for (const entry of library.entries)
    process.stdout.write(
      `${entry.id}: ${entry.title} — ${entry.variants.map((v) => v.id).join(', ')}\n`,
    );
  process.exit(0);
}
const format = option('--format') ?? 'all';
if (format !== 'all' && !(EXPORT_FORMATS as readonly string[]).includes(format)) {
  process.stderr.write(`--format: one of ${EXPORT_FORMATS.join(', ')} or all\n`);
  process.exit(1);
}
const formats: readonly ExportFormat[] =
  format === 'all' ? EXPORT_FORMATS : [format as ExportFormat];
const out = resolve(option('--out') ?? 'exports/campaigns');
mkdirSync(out, { recursive: true });
const campaigns = args.includes('--all') ? library.entries.map((e) => e.id) : names;
let failed = 0;
for (const id of campaigns) {
  const entry = library.entries.find((e) => e.id === id);
  if (!entry) {
    process.stderr.write(`${id}: no such campaign in the library\n`);
    failed += 1;
    continue;
  }
  const variant = option('--variant') ?? entry.defaultVariant;
  for (const each of formats) {
    const source = await exportSourceOf(library, id, variant, each);
    if (!source) {
      process.stderr.write(`${id}: no party size ${variant}\n`);
      failed += 1;
      break;
    }
    const archive = exportArchive(source, each);
    const file = join(out, exportFileName(source, each).ascii);
    writeFileSync(file, archive);
    process.stdout.write(
      `${id} ${variant} ${each}: ${file} (${String(Math.round(archive.length / 1024))} KB)\n`,
    );
  }
}
process.exit(failed > 0 ? 1 : 0);
