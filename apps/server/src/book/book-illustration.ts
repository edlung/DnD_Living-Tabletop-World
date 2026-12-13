import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { z } from 'zod';

import type { CampaignBookFound } from './book-source.ts';

const plates = z.object({
  pages: z.array(
    z.object({
      chapter: z.string(),
      page: z.string().nullable(),
      file: z.string().regex(/^\d{2}-\d{2}\.webp$/),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  ),
});

/** The key selects a leaf of this open book, never a file or another campaign.
 * Load only one plate, independently of the shareable world image pipeline. */
export async function bookIllustration(opened: CampaignBookFound, leaf: string) {
  const directory = opened.illustrationDirectory;
  if (!directory) return null;
  const chapter = opened.book.chapters.find(
    (c) => c.key === leaf || c.pages.some((p) => p.key === leaf),
  );
  if (!chapter) return null;
  try {
    const manifest = plates.parse(
      JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8')),
    );
    const plate = manifest.pages.find(
      (p) => p.chapter === chapter.key && p.page === (leaf === chapter.key ? null : leaf),
    );
    if (!plate) return null;
    const image = await readFile(join(directory, plate.file));
    if (createHash('sha256').update(image).digest('hex') !== plate.sha256) return null;
    return 'data:image/webp;base64,' + image.toString('base64');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
