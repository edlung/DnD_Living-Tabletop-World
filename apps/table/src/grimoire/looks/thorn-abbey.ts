import type { LookData } from '../look.ts';

/**
 * «Аббатство спящих шипов» in its gothic dress: the paintings, figures and ink drawings made by the
 * OpenAI image model for the accepted design (`docs/design/grimoire`), tied to the book's own
 * scenes and steps. Originals: `living-tabletop-world-art/grimoire-2026-12-23` and
 * `grimoire-thorn-2026-12-23`.
 */
const S1 = 'twice-open-gate-scene-1';
const S2 = 'twice-open-gate-scene-2';
const S3 = 'twice-open-gate-scene-3';
const M1 = 'river-overhead-scene-1';
const M2 = 'river-overhead-scene-2';

export const THORN_ABBEY: LookData = {
  book: 'thorn-abbey',
  cover: 'key',
  camp: 'camp',
  places: { 'pilgrim-yard': 'yard', 'mill-cistern': 'mill' },
  pagePlaces: { [S1]: 'pilgrim-yard' },
  faces: {
    'arina-klen': 'arina',
    'yar-glen': 'yar',
    'mira-siv': 'mira',
    'olta-renn': 'olta',
    'sava-tes': 'sava',
    'nika-ors': 'nika',
    'teren-yasen': 'teren',
    'rada-lis': 'rada',
    'nerin-sor': 'nerin',
    'siv-orven': 'siv',
    'illa-dalm': 'illa',
    'torv-esna': 'torv',
    'deya-veres': 'deya',
    'elsen-vey': 'elsen',
    'quiet-gardener': 'gardener',
  },
  foes: {
    'root-waterbearers': ['m-water-1', 'm-water-2', 'm-water-3'],
    'empty-cloaks': ['m-cloak-1', 'm-cloak-2', 'm-cloak-3'],
    'briar-shields': ['m-shield-1', 'm-shield-2', 'm-shield-3'],
  },
  tall: {
    'arina-klen': 2.45,
    'yar-glen': 2.2,
    'mira-siv': 2.4,
    'olta-renn': 2.65,
    'rada-lis': 2.1,
    'torv-esna': 2.45,
    'quiet-gardener': 2.9,
  },
  plates: {
    'twice-open-gate:opening#read': 'key',
    'twice-open-gate:opening#0': 'yard',
    [`${S1}#read`]: 'yard',
    [`${S1}#1`]: 'hearth',
    [`${S1}#4`]: 'shelter',
    [`${S1}#5`]: 'shelter',
    [`${S1}#6`]: 'stone',
    [`${S1}#11`]: 'rain',
    [`${S2}#read`]: 'cart',
    [`${S2}#1`]: 'wheel',
    [`${S2}#2`]: 'pots',
    [`${S2}#3`]: 'wraps',
    [`${S2}#8`]: 'wheel',
    [`${S2}#11`]: 'gate',
    [`${S3}#read`]: 'fork',
    [`${S3}#1`]: 'steps',
    [`${S3}#3`]: 'voice',
    [`${S3}#6`]: 'path',
    'twice-open-gate:ending#read': 'night',
    'river-overhead:opening#read': 'mill',
    'river-overhead:opening#0': 'mill',
    [`${M1}#read`]: 'river',
    [`${M1}#1`]: 'stones',
    [`${M1}#4`]: 'bowl',
    [`${M2}#read`]: 'bowl',
    [`${M2}#4`]: 'foes',
    [`${M2}#9`]: 'foes',
  },
  inks: {
    [`${S1}#1`]: 'hearth',
    [`${S1}#4`]: 'shelter',
    [`${S1}#6`]: 'rings',
    [`${S2}#1`]: 'wheel',
    [`${S2}#2`]: 'pots',
    [`${S2}#3`]: 'wraps',
    [`${S2}#11`]: 'gate',
    [`${S3}#1`]: 'prints',
    [`${S3}#3`]: 'mask',
    [`${S3}#6`]: 'slabs',
    [`${M1}#1`]: 'millstones',
    [`${M1}#4`]: 'bowl',
    [`${M2}#4`]: 'basket',
    [`${M2}#9`]: 'basket',
  },
};
