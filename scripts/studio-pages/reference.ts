import type { Hero } from '../../apps/table/src/data.ts';
import { SPELLS, spellsOf } from '../../apps/table/src/player/spells.ts';
import { WEAPONS } from '../../apps/table/src/words.ts';
import { SPELL_ART, WEAPON_ART } from '../table-packs/kit-art.ts';
import type { Party } from './fights.ts';
import { className, levelOf, vitals } from './heroes.ts';
import { words } from './html.ts';

/** The cards of a book's reference page (`campaigns/interface/<id>.html`) with today's numbers. */
const range = (values: readonly number[]): string => {
  const [low, high] = [Math.min(...values), Math.max(...values)];
  return low === high ? String(low) : `${String(low)}–${String(high)}`;
};
const bare = (name: string): string => name.replace(/ \d+$/, '');

/** An opponent's hit points follow the party and the evening: the card gives the whole range. */
function creature(name: string, parties: readonly Party[]): string | null {
  const blocks = parties.flatMap(({ encounters }) =>
    encounters.flatMap(({ foes }) =>
      Object.values(foes).flatMap((foe) =>
        words(bare(foe.name)) === bare(name) ? [foe.statBlock] : [],
      ),
    ),
  );
  if (!blocks.length) return null;
  return [
    `Хиты ${range(blocks.map((b) => b.hitPoints.max))}`,
    `КД ${range(blocks.map((b) => b.armorClass))}`,
    `Скорость ${range(blocks.map((b) => b.speedFt))} футов`,
  ].join(' · ');
}

const pictured = (name: string, art: string | undefined): string =>
  art ? `<a href="kit/${art}.webp">${words(name)}</a>` : words(name);

function kit(hero: Pick<Hero, 'sheet' | 'weapons' | 'spells'>): string {
  const weapons = hero.weapons.map(({ id }) => pictured(WEAPONS[id]?.name ?? id, WEAPON_ART[id]));
  const spells = spellsOf(hero.sheet, hero.spells).map(({ id }) =>
    pictured(SPELLS[id]?.name ?? id, SPELL_ART.has(id) ? `spells/${id}` : undefined),
  );
  return (
    `<p><b>Оружие</b> · ${weapons.join(', ')}</p>` +
    (spells.length ? `<p><b>Заклинания</b> · ${spells.join(', ')}</p>` : '')
  );
}

export function referencePage(
  page: string,
  heroes: readonly Hero[],
  parties: readonly Party[],
  book: string,
): string {
  const seen = new Set<string>();
  const out = page.replace(
    /<article class="entry (character|creature)">[\s\S]*?<\/article>/g,
    (card, kind: string) => {
      const name = /<h3>([^<]*)<\/h3>/.exec(card)?.[1] ?? '';
      const small = (line: string) =>
        card.replace(/<small>[^<]*<\/small>/, () => `<small>${line}</small>`);
      if (kind === 'creature') {
        const line = creature(name, parties);
        // A quiet creature nobody fights keeps its card without numbers.
        return small(line ?? '');
      }
      const hero = heroes.find((h) => words(h.name) === name);
      if (!hero) throw new Error(`${book}: no hero «${name}» in the book`);
      seen.add(hero.key);
      return small(`${className(hero)} ${String(levelOf(hero))} · ${vitals(hero)}`).replace(
        /(<details><summary>Оружие и заклинания<\/summary>)[\s\S]*?(<\/details>)/,
        (_all, open: string, close: string) => open + kit(hero) + close,
      );
    },
  );
  const lost = heroes.filter((h) => !seen.has(h.key));
  if (lost.length) throw new Error(`${book}: no card for ${lost.map((h) => h.name).join(', ')}`);
  return out;
}
