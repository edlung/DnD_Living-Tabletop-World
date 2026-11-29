import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { campaignBookSchema, campaignPackageSchema } from '@ltw/contracts';

import type { ExportPicture, ExportSource } from '../campaigns/export/content.ts';
import { CAMPAIGN_LIBRARY_DIR } from '../campaigns/library.ts';

/**
 * An export source read straight from the repository's library files, for the exporters' tests
 * (docs/adr/0076-campaign-export.md): the real book and package, each picture's bytes replaced by a
 * few marked bytes of the stated size, so no test decodes an image.
 */
export function fixtureSource(campaignId: string, variantId?: string): ExportSource {
  const dir = join(CAMPAIGN_LIBRARY_DIR, campaignId);
  const library = JSON.parse(readFileSync(join(dir, 'library.json'), 'utf8')) as {
    title: string;
    genre: string;
    audience: string;
    pitch: string;
    tone: string;
    duration: string;
    defaultVariant: string;
    variants: { id: string; players: number; label: string; file: string }[];
    pictures: {
      file: string;
      purpose: ExportPicture['purpose'];
      subjects: Record<string, string[]>;
    }[];
  };
  const variant = library.variants.find((v) => v.id === (variantId ?? library.defaultVariant));
  if (!variant) throw new Error(`${campaignId}: no variant ${variantId ?? ''}`);
  const pkg = campaignPackageSchema.parse(
    JSON.parse(readFileSync(join(dir, variant.file), 'utf8')),
  );
  const book = campaignBookSchema.parse(JSON.parse(readFileSync(join(dir, 'book.json'), 'utf8')));
  const pictures = library.pictures.map((p): ExportPicture => ({
    file: p.file,
    purpose: p.purpose,
    subjects: p.subjects[variant.id] ?? [],
    bytes: new TextEncoder().encode(`picture:${p.file}`),
    width: p.purpose === 'battle-map' ? 1400 : 768,
    height: p.purpose === 'battle-map' ? 1200 : 768,
    ...(p.purpose === 'battle-map' ? { png: new TextEncoder().encode(`png:${p.file}`) } : {}),
  }));
  return {
    campaign: {
      id: campaignId,
      title: library.title,
      genre: library.genre,
      audience: library.audience,
      pitch: library.pitch,
      tone: library.tone,
      duration: library.duration,
    },
    variant: { id: variant.id, players: variant.players, label: variant.label },
    pkg,
    book,
    pictures,
  };
}
