import type { Ability, Campaign, Check } from '../data.ts';
import type { PublicRoll } from '../link.ts';
import { ABILITY, SKILLS } from '../words.ts';
import type { Leaf } from './leaves.ts';

/**
 * A player's roll in the DM's words (playtest 2026-12-09, finding 11): who rolled what and the
 * total — and, when it is the check of the scene the book is open at, the difficulty and whether
 * it is met. Kept in the tray's log and said in a toast; never sent anywhere (the difficulty is
 * the DM's).
 */
type Option = NonNullable<Check['options']>[number];

const parts = (roll: PublicRoll) => {
  const [name = '', kind = ''] = (roll.who ?? '').split(' · ');
  return { name, kind, title: roll.title ?? roll.result.label };
};

/** The way of the scene's check a roll is, when it is one with a difficulty. */
export function heardWay(roll: PublicRoll, check: Check | null | undefined): Option | undefined {
  const { kind, title } = parts(roll);
  const matches = (check?.options ?? []).filter((option) => {
    if (!option.dc) return false;
    const { kind: wanted, skill, ability } = option.check;
    if (wanted === 'skill') return !kind && SKILLS[skill ?? '']?.name === title;
    const named = ability && ability in ABILITY ? ABILITY[ability as Ability].name : null;
    return named === title && kind === (wanted === 'save' ? 'спасбросок' : 'проверка');
  });
  return matches.every((m) => m.dc === matches[0]?.dc) ? matches[0] : undefined;
}

export function heardWords(roll: PublicRoll, check: Check | null | undefined): string {
  const { name, kind, title } = parts(roll);
  const what = kind && kind !== 'проверка' ? `${title} (${kind})` : title;
  const said = `${name ? `${name} · ` : ''}${what}: ${String(roll.result.total)}`;
  const way = heardWay(roll, check);
  if (!way?.dc) return said;
  return `${said} против Сл ${String(way.dc)} — ${roll.result.total >= way.dc ? 'успех' : 'провал'}`;
}

/** The check of the scene a leaf is, if it is a scene with one. */
export function checkAt(campaign: Campaign, leaf: Leaf): Check | null | undefined {
  if (leaf.kind !== 'scene') return null;
  return campaign.chapters.find((c) => c.number === leaf.chapter)?.pages[leaf.page]?.check;
}

/**
 * A roll heard from a phone: into the tray's log and under the open scene's «Бросок» steps that
 * ask it. Answers the words, for the book's toast.
 */
export function heardRoll(
  root: HTMLElement,
  tray: { heard: (total: number, words: string) => string },
  roll: PublicRoll,
  check: Check | null | undefined,
  origin = '',
): string {
  const words = tray.heard(
    roll.result.total,
    (origin ? origin + ' · ' : '') + heardWords(roll, check),
  );
  if (origin) return words;
  // Under the «Бросок» steps that ask this very roll; another roll is the toast's and the log's.
  const way = heardWay(roll, check)?.check;
  if (way) {
    const mark = way.skill
      ? `[data-skill="${way.skill}"]`
      : `[data-kind="${way.kind}"][data-ability="${way.ability ?? ''}"]`;
    for (const tools of root.querySelectorAll<HTMLElement>('.step-roll')) {
      const line = tools.querySelector<HTMLElement>('.step-heard');
      const dc = heardWay(roll, check)?.dc;
      if (!line || !tools.querySelector(`[data-act="call"]${mark}[data-dc="${dc}"]`)) continue;
      line.hidden = false;
      line.textContent = words;
    }
  }
  return words;
}
