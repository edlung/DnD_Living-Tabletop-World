import { campaignPackageSchema } from '@ltw/contracts';
import sharp from 'sharp';

import type { CampaignLibrary } from '../library.ts';
import {
  exportContent,
  slugFile,
  type ExportFormat,
  type ExportPicture,
  type ExportSource,
} from './content.ts';
import { foundryFiles } from './foundry.ts';
import { markdownFiles } from './markdown.ts';
import { vttFiles } from './vtt.ts';
import { zip } from './zip.ts';

/**
 * A library campaign's export as a zip (docs/adr/0076-campaign-export.md §1, §6): the library's
 * listing, package, book and pictures read into an export source — each picture's size from
 * sharp, and for the maps' export each battle map as PNG — then written in the chosen format.
 */
const MAX_INPUT_PIXELS = 40_000_000;

export async function exportSourceOf(
  library: CampaignLibrary,
  campaignId: string,
  variantId: string,
  format: ExportFormat,
): Promise<ExportSource | null> {
  const found = library.exportOf(campaignId, variantId);
  if (!found) return null;
  const pictures: ExportPicture[] = [];
  for (const picture of found.pictures) {
    const image = sharp(picture.bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' });
    const meta = await image.metadata();
    const png =
      format === 'maps' && picture.purpose === 'battle-map'
        ? new Uint8Array(await image.png({ compressionLevel: 9 }).toBuffer())
        : undefined;
    pictures.push({
      file: picture.file,
      purpose: picture.purpose,
      subjects: picture.subjects,
      bytes: picture.bytes,
      width: meta.width,
      height: meta.height,
      ...(png ? { png } : {}),
    });
  }
  const { entry } = found;
  return {
    campaign: {
      id: entry.id,
      title: entry.title,
      genre: entry.genre,
      audience: entry.audience,
      pitch: entry.pitch,
      tone: entry.tone,
      duration: entry.duration,
    },
    variant: found.variant,
    pkg: campaignPackageSchema.parse(JSON.parse(found.packageJson)),
    book: found.book,
    pictures,
  };
}

export function exportArchive(source: ExportSource, format: ExportFormat): Uint8Array {
  const content = exportContent(source);
  const files =
    format === 'foundry'
      ? foundryFiles(content)
      : format === 'markdown'
        ? markdownFiles(content)
        : vttFiles(content);
  return zip(files);
}

/** The archive's file name: ASCII for every browser, and the campaign's own words for those that read them. */
export function exportFileName(
  source: ExportSource,
  format: ExportFormat,
): { ascii: string; utf8: string } {
  const tail = { foundry: 'foundry', markdown: 'markdown', maps: 'maps' }[format];
  return {
    ascii: `${source.campaign.id}-${source.variant.id}-${tail}.zip`,
    utf8: `${slugFile(source.campaign.title, source.campaign.id)}-${source.variant.id}-${tail}.zip`,
  };
}
