import { readFile } from 'node:fs/promises';
import { confirmedPictures } from '../campaign-shared/curated-art.ts';
import type { CampaignRevision } from '../../packages/contracts/src/index.ts';
import { campaignCanonicalJson } from '../../apps/server/src/workshop/packages/content.ts';
import type { HeroKey } from './data.ts';
import { HERO_KEYS } from './data.ts';
import { buildLighthousePackage } from './package.ts';
import { packRoot } from './render-common.ts';

/** Resolve local art keys only against the confirmed, exact campaign revision. */
export async function lighthouseArt(revision: CampaignRevision) {
  const party = revision.content.party;
  if (
    party.some((key) => !HERO_KEYS.includes(key as HeroKey)) ||
    campaignCanonicalJson(revision.content) !==
      campaignCanonicalJson(buildLighthousePackage(party as HeroKey[]))
  )
    throw new Error(
      'This campaign does not match the authored Lighthouse package. Review edits before mapping art.',
    );
  return confirmedPictures('lighthouse', packRoot, revision);
}

export async function readNativePackage() {
  return JSON.parse(await readFile(new URL('package.json', packRoot), 'utf8')) as unknown;
}
