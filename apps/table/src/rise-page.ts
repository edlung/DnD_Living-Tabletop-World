import type { Ability, Hero, Sheet } from './data.ts';
import { h, raw, type Html } from './html.ts';
import { buildOf } from './own-heroes.ts';
import {
  advice,
  FEATS,
  featRefusal,
  GRIP,
  HIGHEST,
  NEW_SKILLS,
  POINTS,
  withRises,
  type FeatId,
  type Rise,
} from './rises.ts';
import { initiative, skillBonus, spellPower, weaponRoll } from './sheet.ts';
import { ABILITIES, ABILITY, mod, signed, SKILLS, WEAPONS } from './words.ts';

/**
 * The page a hero's growth is chosen on (ADR 0123): the same on the player's phone and in the
 * master's book. A draft and its presses as plain functions; whoever shows the page keeps the draft
 * and lays the page anew. The last thing said is what becomes of the numbers on the sheet, since a
 * newcomer has nothing else to choose by.
 */
export interface RiseDraft {
  readonly at: number;
  readonly kind: 'up' | FeatId;
  /** The points given: one ability twice, or two once. */
  readonly up: readonly Ability[];
  readonly grip: Ability;
  readonly skills: readonly string[];
}

/** The hero without this level's choice: what the page counts from. */
const without = (hero: Hero, rises: readonly Rise[], at: number): readonly Rise[] =>
  rises.filter((rise) => !(rise.at === at && rise.of === classOf(hero)));
const classOf = (hero: Hero): string => hero.sheet.classes[0]?.classId ?? '';
const sheetWith = (hero: Hero, rises: readonly Rise[]): Sheet =>
  withRises(hero.bare ?? hero.sheet, rises, hero.own?.build ?? buildOf(hero));

export function draftFor(hero: Hero, rises: readonly Rise[], at: number): RiseDraft {
  const before = sheetWith(hero, without(hero, rises, at));
  const was = rises.find((rise) => rise.at === at && rise.of === classOf(hero));
  const points = (from: Rise['up'] = {}): Ability[] =>
    ABILITIES.flatMap((ability) => Array.from({ length: from[ability] ?? 0 }, () => ability));
  const { str, dex } = before.abilities;
  return {
    at,
    kind: was ? (was.feat ?? 'up') : 'up',
    up: points(was && !was.feat ? was.up : advice(before)),
    grip: was?.feat === 'grappler' ? (points(was.up)[0] ?? 'str') : dex > str ? 'dex' : 'str',
    skills: was?.skills ?? [],
  };
}

/** The draft as it would be written down; null while something is still to be chosen. */
export function riseOf(hero: Hero, draft: RiseDraft, when: number): Rise | null {
  const head = { at: draft.at, of: classOf(hero), when };
  const { kind } = draft;
  if (kind === 'up') {
    if (draft.up.length !== POINTS) return null;
    const up: Partial<Record<Ability, number>> = {};
    for (const ability of draft.up) up[ability] = (up[ability] ?? 0) + 1;
    return { ...head, up };
  }
  if (kind === 'grappler') return { ...head, feat: kind, up: { [draft.grip]: 1 } };
  if (kind !== 'skilled') return { ...head, feat: kind };
  return draft.skills.length === NEW_SKILLS ? { ...head, feat: kind, skills: draft.skills } : null;
}

/** A press on the page: `what` and `id` are the button's `data-rise` and `data-id`. */
export function pressed(
  hero: Hero,
  rises: readonly Rise[],
  draft: RiseDraft,
  what: string,
  id: string,
): RiseDraft {
  const ability = id as Ability;
  switch (what) {
    case 'kind':
      return { ...draft, kind: id as RiseDraft['kind'] };
    case 'up': {
      const before = sheetWith(hero, without(hero, rises, draft.at));
      const had = draft.up.filter((x) => x === ability).length;
      const others = draft.up.filter((x) => x !== ability);
      // Nothing, one point, two, one again: every press changes what is seen.
      const up =
        had === POINTS || (had && before.abilities[ability] + had >= HIGHEST)
          ? [...others, ...draft.up.filter((x) => x === ability).slice(1)]
          : had
            ? [ability, ability]
            : [...draft.up, ability].slice(-POINTS);
      return { ...draft, up };
    }
    case 'grip':
      return { ...draft, grip: ability };
    case 'skill':
      return {
        ...draft,
        skills: draft.skills.includes(id)
          ? draft.skills.filter((x) => x !== id)
          : [...draft.skills, id].slice(-NEW_SKILLS),
      };
    default:
      return draft;
  }
}

const pointsWords = (up: Rise['up'] = {}): string =>
  ABILITIES.flatMap((a) => (up[a] ? `${ABILITY[a].name} +${String(up[a])}` : [])).join(', ');

/** «Ловкость +2», «Борец, Сила +1», «Одарённый: Анализ, История, Скрытность». */
export function riseWords(rise: Rise): string {
  if (!rise.feat) return pointsWords(rise.up);
  const { name } = FEATS[rise.feat];
  if (rise.skills) return `${name}: ${rise.skills.map((x) => SKILLS[x]?.name ?? x).join(', ')}`;
  return rise.up ? `${name}, ${pointsWords(rise.up)}` : name;
}

/** What the choice does to the numbers a player looks at. */
export function gains(hero: Hero, before: Sheet, after: Sheet): string[] {
  const list: string[] = [];
  const from = (name: string, a: number | string, b: number | string): void => {
    if (a !== b) list.push(`${name} ${String(a)} → ${String(b)}`);
  };
  for (const ability of ABILITIES) {
    const [a, b] = [before.abilities[ability], after.abilities[ability]];
    if (a === b) continue;
    // A bonus grows with every second point: said, or the odd one looks like nothing gained.
    const bonus =
      mod(a) === mod(b)
        ? `бонус пока ${signed(mod(b))}, вырастет на ${String(b + 1)}`
        : `бонус ${signed(mod(a))} → ${signed(mod(b))}`;
    list.push(`${ABILITY[ability].name} ${String(b)}: ${bonus}`);
  }
  from('хиты', before.hitPoints.max, after.hitPoints.max);
  from('КД', before.armorClass, after.armorClass);
  for (const { id } of hero.weapons.slice(0, 1)) {
    const [a, b] = [weaponRoll(before, id), weaponRoll(after, id)];
    if (a && b && a.attack !== b.attack)
      list.push(
        `${WEAPONS[id]?.name.toLowerCase() ?? id} ${signed(a.attack)} → ${signed(b.attack)}, урон ${b.damage}`,
      );
  }
  from('сложность ваших заклинаний', spellPower(before)?.dc ?? 0, spellPower(after)?.dc ?? 0);
  from('инициатива', signed(initiative(before)), signed(initiative(after)));
  for (const id of after.skills.proficient)
    if (!before.skills.proficient.includes(id))
      from(
        SKILLS[id]?.name.toLowerCase() ?? id,
        signed(skillBonus(before, id)),
        signed(skillBonus(after, id)),
      );
  return list;
}

const press = (what: string, id: string): Html =>
  raw(
    ` type="button" data-p="rise" data-rise="${what}" data-id="${id}" data-k="rise-${what}-${id}"`,
  );

function abilities(
  before: Sheet,
  chosen: readonly Ability[],
  what: string,
  only = ABILITIES,
): Html {
  return h`<div class="rise-up">${only.map((a) => {
    const now = before.abilities[a];
    const by = chosen.filter((x) => x === a).length;
    const to = now + by;
    return h`<button ${press(what, a)} aria-pressed="${String(by > 0)}" ${now >= HIGHEST ? 'disabled' : ''} aria-label="${ABILITY[a].name} ${now}${by ? `, станет ${String(to)}` : now >= HIGHEST ? ', больше не растёт' : ''}"><span>${ABILITY[a].name}</span><b>${to}${by ? h`<i>+${by}</i>` : ''}</b><small>бонус ${signed(mod(to))}</small></button>`;
  })}</div>`;
}

function skills(before: Sheet, chosen: readonly string[]): Html {
  const free = Object.entries(SKILLS)
    .filter(([id]) => !before.skills.proficient.includes(id))
    .sort((a, b) => a[1].name.localeCompare(b[1].name, 'ru'));
  return h`<div class="rise-skills">${free.map(
    ([id, skill]) =>
      h`<button ${press('skill', id)} aria-pressed="${String(chosen.includes(id))}">${skill.name}</button>`,
  )}</div>`;
}

/** The page itself, without its frame. */
export function risePage(hero: Hero, rises: readonly Rise[], draft: RiseDraft): Html {
  const others = without(hero, rises, draft.at);
  const before = sheetWith(hero, others);
  const rise = riseOf(hero, draft, 0);
  const after = rise ? sheetWith(hero, [...others, rise]) : before;
  const { kind } = draft;
  const refusal = kind === 'up' ? null : featRefusal(before, kind);
  const news = refusal ? [] : gains(hero, before, after);
  const choice = (id: RiseDraft['kind'], name: string): Html =>
    h`<button ${press('kind', id)} aria-pressed="${String(id === kind)}">${name}</button>`;
  const left = kind === 'up' ? POINTS - draft.up.length : NEW_SKILLS - draft.skills.length;
  return h`<div class="rise">
    <div class="rise-kinds" role="group" aria-label="Чем герой стал сильнее">${choice('up', 'Характеристики')}<span>или черта, особое умение:</span>${(Object.keys(FEATS) as FeatId[]).map((id) => choice(id, FEATS[id].name))}</div>
    <div class="rise-body">${
      kind === 'up'
        ? h`<p>Две прибавки: коснитесь одной дважды или двух по разу.</p>${abilities(before, draft.up, 'up')}`
        : h`<p>${FEATS[kind].text}</p>${
            refusal
              ? ''
              : kind === 'grappler'
                ? abilities(before, [draft.grip], 'grip', GRIP)
                : kind === 'skilled'
                  ? skills(before, draft.skills)
                  : ''
          }`
    }</div>
    <div class="rise-foot"><p class="rise-gain" role="status" data-k="rise-gain">${
      refusal ??
      (news.length
        ? h`<b>Станет:</b> ${news.join('; ')}.`
        : rise
          ? 'Цифры на листе прежние: черта работает за столом.'
          : `Выберите ещё ${String(left)}.`)
    }</p>
    <div class="sheet-actions"><button ${press('keep', String(draft.at))} class="paper-btn is-primary" ${rise && !refusal ? '' : 'disabled'}>Записать</button></div></div></div>`;
}
