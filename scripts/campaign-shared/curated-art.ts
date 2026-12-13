import type { CampaignRevision } from '../../packages/contracts/src/index.ts';
import { campaignCanonicalJson } from '../../apps/server/src/workshop/packages/content.ts';
import { loadCampaignLibrary } from '../../apps/server/src/campaigns/library.ts';
import { forTable } from '../campaign-library/catalog.ts';
import type { ArtSource } from './campaign-art.ts';

/** One authored series: where its campaigns live, how a source loads and how a package builds. */
export interface ArtSeries<S extends ArtSource = ArtSource> {
  root: URL;
  loadSource(slug: string): Promise<S>;
  buildPackage(s: S, size: number): unknown;
}

/**
 * Binds a reworked campaign's pictures to the entities of one confirmed campaign revision.
 * Only an unedited authored package qualifies: the revision must equal the package built for its
 * party size. Use the same edition-specific cast and maps as normal activation.
 */
export async function curatedArt<S extends ArtSource>(
  series: ArtSeries<S>,
  slug: string,
  revision: CampaignRevision,
) {
  const s = await series.loadSource(slug);
  const party = revision.content.party;
  const size = party.length;
  const expected = s.cast.heroes.slice(0, size).map((h) => h.key);
  if (
    party.join() !== expected.join() ||
    campaignCanonicalJson(revision.content) !== campaignCanonicalJson(series.buildPackage(s, size))
  )
    throw new Error(
      `This campaign does not match the authored ${slug} package. Review edits before mapping art.`,
    );
  return confirmedPictures(slug, new URL(slug + '/', series.root), revision);
}

/** Limit an explicit single-adventure import to that adventure. The server also
 * verifies the package digest and every image before returning the bound set. */
export async function confirmedPictures(slug: string, root: URL, revision: CampaignRevision) {
  const library = await loadCampaignLibrary(undefined, undefined, slug);
  const found = library.picturesFor({ ...revision, content: forTable(root, revision.content) });
  if (!found) throw new Error('This campaign does not match a current edition of ' + slug);
  return found.set;
}
