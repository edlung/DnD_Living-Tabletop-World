import { figureName } from '../../short-names.ts';
import type { Hero } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import { optionName, waysOf } from '../../dm/evening-extras.ts';
import { heardWay } from '../../dm/heard-roll.ts';
import { seatOf } from '../../dm/phones.ts';
import { h, raw, type Html } from '../../html.ts';
import { current, rollOnTable, show, type CheckCall, type PublicRoll } from '../../link.ts';
import { newId } from '../../remote/hand.ts';
import { recordRequest, requests } from '../../dm/roll-requests.ts';
import { relayAvailable, sendTell } from '../../remote/relay.ts';
import { tableRoom } from '../../remote/room.ts';
import { roll, type RollSpec } from '../../roll.ts';
import { abilityMod, saveBonus, skillBonus } from '../../sheet.ts';
import { ABILITIES, ABILITY, SKILLS, signed } from '../../words.ts';
import { face, hush, ink, pageHead, seal, word } from '../kit.ts';
import { cluesHere } from './finds.ts';
import { leafAt, type Asked, type CheckDraft, type Desk, type Way } from './desk.ts';
import { itemsOf, pageOf, type Item } from './script.ts';
import { openItem } from './story.ts';

/**
 * A check: who tries, what they are good at, how hard it is. The seal calls the table to it — the
 * TV names the roll and the heroes, the asked phones show a die, and a hero without a phone is
 * thrown for here. The difficulty stays on this page.
 */
const COMMON = [
  'perception',
  'investigation',
  'insight',
  'athletics',
  'acrobatics',
  'stealth',
  'persuasion',
  'survival',
  'arcana',
  'medicine',
  'intimidation',
  'deception',
];
const HARD: readonly (readonly [number, string])[] = [
  [10, 'легко'],
  [12, 'чуть сложнее'],
  [15, 'средне'],
  [18, 'сложно'],
  [20, 'трудно'],
];

const wayKey = (way: Way['check']): string =>
  [way.kind, way.skill ?? '', way.ability ?? ''].join('.');
const wayOf = (key: string): Way['check'] => {
  const [kind = 'skill', skill = '', ability = ''] = key.split('.');
  return { kind, ...(skill ? { skill } : {}), ...(ability ? { ability } : {}) };
};
/** «Атлетика», «Сила», «Спасбросок: Сила». */
const shortWay = (way: Way['check']): string =>
  way.kind === 'skill' ? (SKILLS[way.skill ?? '']?.name ?? '') : (optionName(way) ?? '');

export function bonusOf(hero: Hero, way: Way['check']): number {
  if (way.kind === 'skill') return skillBonus(hero.sheet, way.skill ?? '');
  const ability = ABILITIES.find((x) => x === way.ability) ?? 'str';
  return way.kind === 'save' ? saveBonus(hero.sheet, ability) : abilityMod(hero.sheet, ability);
}

/** The ways of the scene's check a «Проверка» step names; all of them when it names none. */
export function stepWays(desk: Desk, item: Item): readonly Way[] {
  // A story of the master's own says it in the step itself (ADR 0124).
  if (item.kind === 'roll' && item.step?.ways?.length) return item.step.ways;
  const page = pageOf(desk.campaign, leafAt(desk));
  const ways = waysOf(page?.check);
  if (item.kind !== 'roll' || !ways.length) return [];
  const named = ways.filter((way) =>
    (item.step?.text ?? '').includes(optionName(way.check) ?? '\n'),
  );
  return named.length ? named : ways;
}

function draftFor(desk: Desk, from: string, ways: readonly Way[]): CheckDraft {
  const { draft } = desk.ui;
  if (draft?.from === from) return draft;
  const [first] = ways;
  const made: CheckDraft = {
    from,
    way: first?.check ?? { kind: 'skill', skill: 'perception' },
    dc: first?.dc ?? 12,
    heroes: [],
  };
  desk.ui.draft = made;
  return made;
}

/** Up to six faces in one row, more in two even ones. */
const inRow = (count: number): number => (count <= 6 ? Math.max(4, count) : Math.ceil(count / 2));
/** The press that takes everybody at once. */
const ALL = '*';

const facesRow = (desk: Desk, chosen: readonly string[], way: Way['check']): Html =>
  h`<ul class="who4" style="--n:${inRow(desk.campaign.heroes.length)}">${desk.campaign.heroes.map(
    (hero) => {
      const on = chosen.includes(hero.key);
      return h`<li data-k="${hero.key}"><button type="button" data-act="g-who" data-key="${hero.key}" class="${on ? 'on' : ''}" aria-pressed="${String(on)}">${face(desk.look.face(hero.key))}<b>${figureName(hero.name)}</b><small>${signed(bonusOf(hero, way))}</small></button></li>`;
    },
  )}</ul>`;

export function checkCard(
  desk: Desk,
  o: {
    readonly from: string;
    readonly ways: readonly Way[];
    readonly text: string;
    /** What comes of it, when the step tells the two apart. */
    readonly step?: Item['step'];
  },
): Html {
  const { asked } = desk.ui;
  if (asked && (asked.from === o.from || !o.from)) return askedCard(desk, asked, o.text, o.step);
  const draft = draftFor(desk, o.from, o.ways);
  const free = !o.ways.length;
  const key = wayKey(draft.way);
  const dcs = [
    ...HARD,
    ...(HARD.some(([n]) => n === draft.dc) ? [] : [[draft.dc, 'по книге'] as const]),
  ];
  const words = free
    ? h`<p class="words">${COMMON.map((skill) => {
        const way = { kind: 'skill', skill };
        return word(
          { act: 'g-way', data: { key: wayKey(way) } },
          shortWay(way),
          wayKey(way) === key,
        );
      })}</p><details data-k="saves"><summary>Спасбросок</summary><p class="words">${ABILITIES.map(
        (ability) => {
          const way = { kind: 'save', ability };
          return word(
            { act: 'g-way', data: { key: wayKey(way) } },
            ABILITY[ability].name,
            wayKey(way) === key,
          );
        },
      )}</p></details>`
    : o.ways.length > 1
      ? h`<p class="words">${o.ways.map((way) =>
          word(
            { act: 'g-way', data: { key: wayKey(way.check), dc: way.dc ?? 12 } },
            `${optionName(way.check) ?? ''}${way.dc ? `, Сл ${String(way.dc)}` : ''}`,
            wayKey(way.check) === key,
          ),
        )}</p>`
      : raw('');
  const names = desk.campaign.heroes
    .filter((hero) => draft.heroes.includes(hero.key))
    .map((hero) => figureName(hero.name));
  return h`<div class="card" data-k="check-${o.from}">${pageHead(
    free ? 'Проверка' : shortWay(draft.way),
    free ? 'Кто и что пробует сделать?' : `Сложность ${String(draft.dc)}. Кто пробует?`,
  )}<div class="how">${facesRow(desk, draft.heroes, draft.way)}<p class="words">${word({ act: 'g-who', data: { key: ALL } }, 'весь отряд', draft.heroes.length === desk.campaign.heroes.length)}</p>${words}
    ${free ? h`<p class="words">${[...dcs].sort((a, b) => a[0] - b[0]).map(([n, w]) => word({ act: 'g-dc', data: { n } }, h`<b>${n}</b> ${w}`, n === draft.dc))}</p>` : ''}
    <div class="do1">${seal({ act: 'g-ask' }, names.length ? `${names.length > 1 ? 'Бросают' : 'Бросает'} ${list(names)}` : 'Выберите героя', 'die', { off: !names.length, big: true })}</div>
    ${o.text ? h`${dmText(o.text)}${failure(desk)}` : ''}</div></div>`;
}

/** What the scene says of a check that failed. */
const failure = (desk: Desk): Html => {
  const text = pageOf(desk.campaign, leafAt(desk))?.failForward;
  return text ? hush(h`<p><b>Если не вышло.</b> ${text}</p>`) : raw('');
};

export const list = (names: readonly string[]): string =>
  names.length < 2
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} и ${names[names.length - 1] ?? ''}`;

/** What to tell after a check the script did not foresee: what lies here, or what goes wrong. */
function own(desk: Desk, good: boolean): Html {
  if (!good)
    return h`<p>Не вышло, но история идёт дальше: пусть это чего-то стоит.</p>${failure(desk)}`;
  const here = cluesHere(desk.campaign, leafAt(desk));
  return h`<p>${here.text ? 'Герой что-то заметил. Возьмите находку этой сцены или придумайте мелочь сами.' : 'Дайте герою то, чего он искал, или верную примету: в этой сцене книга ничего не прячет.'}</p>${here}`;
}

type Answer = 'waits' | 'passed' | 'failed' | 'none';
const WAITS: Readonly<Record<Answer, string>> = {
  waits: ', телефон ждёт броска',
  passed: ', игрок пропустил бросок',
  failed: ', автоматический провал: так велит состояние',
  none: '',
};
/** What came back from the phones that were asked, besides the numbers. */
function answersOf(desk: Desk, asked: Asked): ReadonlyMap<string, Answer> {
  const lines = requests(desk.campaign.id).filter((line) => asked.requests.includes(line.id));
  return new Map(
    asked.phones.map((hero) => {
      const line = lines.find((x) => x.to === hero);
      const answer: Answer = line?.autoFailed?.includes(hero)
        ? 'failed'
        : line?.skipped?.includes(hero)
          ? 'passed'
          : 'waits';
      return [hero, answer] as const;
    }),
  );
}

/** What came of it in the step's own words: only the half that came. */
function cameOf(good: boolean, step: Item['step']): Html | null {
  if (!step?.won && !step?.lost) return null;
  const words = good ? step.won : step.lost;
  return words
    ? h`<p class="came">${words}</p>`
    : h`<p>${good ? 'Получилось: дайте герою то, чего он хотел.' : 'Не вышло, но история идёт дальше: пусть это чего-то стоит.'}</p>`;
}

function askedCard(desk: Desk, asked: Asked, text: string, step: Item['step']): Html {
  const heroes = desk.campaign.heroes.filter((hero) => asked.heroes.includes(hero.key));
  const answers = answersOf(desk, asked);
  const lost = (hero: Hero) => answers.get(hero.key) === 'failed';
  const all = heroes.every((hero) => asked.got[hero.key] ?? lost(hero));
  const good = heroes.filter((hero) => (asked.got[hero.key]?.total ?? -99) >= asked.dc);
  return h`<div class="card" data-k="asked-${asked.id}">${pageHead(shortWay(asked.way), `Сложность ${String(asked.dc)}`)}
    <ul class="rolls">${heroes.map((hero) => {
      const got = asked.got[hero.key];
      const bonus = bonusOf(hero, asked.way);
      const kept = got?.dice.find((die) => !die.dropped)?.value;
      return h`<li data-k="${hero.key}">${face(desk.look.face(hero.key))}<p><b>${hero.name}</b><small>${
        got
          ? kept === undefined
            ? 'сумма со стола'
            : `${String(kept)} на кости, ${signed(got.modifier)}`
          : `бонус ${signed(bonus)}${WAITS[answers.get(hero.key) ?? 'none']}`
      }</small></p>${
        got
          ? h`<strong class="${got.total >= asked.dc ? 'good' : 'bad'}">${got.total}</strong>${ink({ act: 'g-throw-again', data: { key: hero.key } }, 'Исправить', { extra: 'small' })}`
          : lost(hero)
            ? h`<strong class="bad">провал</strong>`
            : h`<span class="throw-ways">${ink({ act: 'g-roll-for', data: { key: hero.key } }, 'Бросить здесь')}<label>или сумма вслух: <input data-told="${hero.key}" type="number" inputmode="numeric" min="-10" max="60" aria-label="Сумма, которую назвал игрок: ${hero.name}" /></label></span>`
      }</li>`;
    })}</ul>
    <div class="how">${
      all
        ? h`<p class="fate ${good.length ? 'good' : 'bad'}">${good.length === heroes.length ? 'Успех' : good.length ? `Успех: ${list(good.map((x) => figureName(x.name)))}` : 'Неудача'}</p>`
        : h`<p class="soft">На столе все смотрят на фигурку героя. Сложность видите только вы.</p>`
    }${(all && cameOf(good.length > 0, step)) || h`${text ? dmText(text) : ''}${text ? failure(desk) : ''}`}${all && !asked.from ? own(desk, good.length > 0) : ''}
    ${ink({ act: 'g-ask-done' }, !all ? 'Не надо броска' : asked.from ? 'Рассказано, дальше' : 'Рассказано, к шагу сцены', { mark: all ? 'quill' : 'turn', extra: all ? 'main' : '' })}</div></div>`;
}

// ---- The call and what comes of it ----
/** The words the TV says while the table waits: the roll and who makes it, never how hard it is. */
function callFor(desk: Desk, draft: CheckDraft): CheckCall {
  const names = desk.campaign.heroes
    .filter((hero) => draft.heroes.includes(hero.key))
    .map((hero) => hero.name);
  return {
    title: shortWay(draft.way),
    detail: names.length > 1 ? `Берут кости: ${list(names)}` : `Берёт кость ${list(names)}`,
  };
}

/** Calls the chosen heroes: phones that are there are asked, the others are thrown for here. */
function ask(desk: Desk): Asked | null {
  const { draft } = desk.ui;
  const { campaign } = desk;
  if (!draft?.heroes.length) return null;
  const id = newId();
  const { kind, skill, ability } = draft.way;
  const check = { kind, ...(skill ? { skill } : {}), ...(ability ? { ability } : {}) };
  const phones = relayAvailable()
    ? draft.heroes.filter((hero) => seatOf(campaign.id, hero) > 0)
    : [];
  const sent: string[] = [];
  phones.forEach((hero, i) => {
    // Every phone gets a request of its own, so that each answer finds its line.
    const each = i === 0 ? id : newId();
    sent.push(each);
    recordRequest(campaign.id, {
      id: each,
      page: desk.ui.index,
      scene: pageOf(campaign, leafAt(desk))?.title ?? 'Проверка',
      to: hero,
      option: { check, dc: draft.dc },
      seen: [],
      answered: [],
    });
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'ask',
      to: hero,
      body: { id: each, ...check },
    });
  });
  const made: Asked = {
    id,
    way: draft.way,
    dc: draft.dc,
    from: draft.from,
    heroes: draft.heroes,
    got: {},
    phones,
    requests: sent,
  };
  desk.ui.asked = made;
  return made;
}

/** The call goes out: to the phones, and in words over whatever lies on the table. */
export function askTable(desk: Desk): boolean {
  const { draft } = desk.ui;
  if (!draft || !ask(desk)) return false;
  const view = current(desk.campaign.id)?.view ?? { kind: 'cover' as const };
  show(desk.campaign.id, view, callFor(desk, draft));
  return true;
}

/** The master throws for a hero: on the table, for everyone to see. */
export function rollFor(desk: Desk, key: string): void {
  const { asked } = desk.ui;
  const hero = desk.campaign.heroes.find((x) => x.key === key);
  if (!asked || !hero || asked.got[key]) return;
  const spec: RollSpec = {
    label: shortWay(asked.way),
    dice: [{ sides: 20, count: 1 }],
    modifier: bonusOf(hero, asked.way),
  };
  rollOnTable({
    campaign: desk.campaign.id,
    hero: hero.key,
    who: hero.name,
    title: shortWay(asked.way),
    result: roll(spec),
  });
}

/** A player threw a real die and said the sum: it stands as a throw does; true when a field held one. */
export function toldSum(desk: Desk, field: EventTarget | null): boolean {
  const { asked } = desk.ui;
  if (!asked || !(field instanceof HTMLInputElement)) return false;
  const key = field.dataset['told'];
  const total = Math.round(Number(field.value));
  if (!key || field.value.trim() === '' || !Number.isFinite(total)) return false;
  const label = shortWay(asked.way);
  const told = { label, formula: '', dice: [], modifier: 0, total, natural: null, mode: null };
  desk.ui.asked = { ...asked, got: { ...asked.got, [key]: { ...told, id: newId() } } };
  return true;
}

/** A number put down by mistake: the hero throws again. */
export function throwAgain(desk: Desk, key: string): void {
  const { asked } = desk.ui;
  if (!asked) return;
  const got = Object.fromEntries(Object.entries(asked.got).filter(([hero]) => hero !== key));
  desk.ui.asked = { ...asked, got };
}

/** A roll on the table answers the check it was asked for; true when it did. */
export function answer(desk: Desk, thrown: PublicRoll): boolean {
  const { asked } = desk.ui;
  if (!asked) return false;
  const name = (thrown.who ?? '').split(' · ')[0];
  const hero = desk.campaign.heroes.find((x) => x.key === thrown.hero || x.name === name);
  if (!hero || !asked.heroes.includes(hero.key) || asked.got[hero.key]) return false;
  // Another roll of the same hero is not the answer: the title says what was thrown.
  const title = thrown.title ?? thrown.result.label;
  const wanted = asked.way.kind === 'skill' ? shortWay(asked.way) : (optionName(asked.way) ?? '');
  if (title !== wanted && !wanted.endsWith(title)) return false;
  desk.ui.asked = { ...asked, got: { ...asked.got, [hero.key]: thrown.result } };
  return true;
}

/** A phone's own throw that is the very check of the open step lands on its page like an asked one. */
export function unasked(desk: Desk, thrown: PublicRoll): boolean {
  const { ui, campaign } = desk;
  const items = itemsOf(campaign, leafAt(desk));
  const item = items[openItem(desk)];
  const hero = campaign.heroes.find((x) => x.key === thrown.hero);
  if (ui.tab !== 'story' || ui.fight || ui.tool || ui.asked || !item || !hero) return false;
  const way = heardWay(thrown, { line: '', options: [...stepWays(desk, item)] });
  if (!way?.dc) return false;
  ui.asked = {
    id: newId(),
    way: way.check,
    dc: way.dc,
    from: `${item.page}#${String(item.n)}`,
    heroes: [hero.key],
    got: { [hero.key]: thrown.result },
    phones: [hero.key],
    requests: [],
  };
  return true;
}

/** The presses of a check that is being written; true when the press was one. */
export function draftPress(desk: Desk, act: string, data: DOMStringMap): boolean {
  const { draft } = desk.ui;
  if (!draft) return false;
  if (act === 'g-who') {
    const key = data['key'] ?? '';
    const party = desk.campaign.heroes.map((hero) => hero.key);
    const heroes =
      key === ALL
        ? draft.heroes.length === party.length
          ? []
          : party
        : draft.heroes.includes(key)
          ? draft.heroes.filter((x) => x !== key)
          : [...draft.heroes, key];
    desk.ui.draft = { ...draft, heroes };
    return true;
  }
  if (act === 'g-way') {
    const dc = Number(data['dc'] ?? 0);
    desk.ui.draft = { ...draft, way: wayOf(data['key'] ?? ''), dc: dc || draft.dc };
    return true;
  }
  if (act === 'g-dc') {
    desk.ui.draft = { ...draft, dc: Number(data['n'] ?? draft.dc) };
    return true;
  }
  return false;
}
