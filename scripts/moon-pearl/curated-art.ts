import { readFile } from 'node:fs/promises';
import { confirmedPictures } from '../campaign-shared/curated-art.ts';
import type { CampaignRevision } from '../../packages/contracts/src/index.ts';
import { campaignCanonicalJson } from '../../apps/server/src/workshop/packages/content.ts';
import type { HeroKey } from './data.ts';
import { HERO_KEYS } from './data.ts';
import { buildPearlPackage } from './package.ts';
import { packRoot } from './render-common.ts';

/** Resolve local art keys only against the confirmed, exact campaign revision. */
export async function pearlArt(revision: CampaignRevision) {
  const party = revision.content.party;
  if (
    party.some((key) => !HERO_KEYS.includes(key as HeroKey)) ||
    campaignCanonicalJson(revision.content) !==
      campaignCanonicalJson(buildPearlPackage(party as HeroKey[]))
  )
    throw new Error(
      'This campaign does not match the authored Pearl package. Review edits before mapping art.',
    );
  return confirmedPictures('moon-pearl', packRoot, revision);
}

export async function readNativePackage() {
  return JSON.parse(await readFile(new URL('package.json', packRoot), 'utf8')) as unknown;
}
