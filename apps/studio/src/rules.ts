import type { Scene } from './book.ts';
import type { Story, WovenPath } from './types.ts';

/**
 * What a written text must keep before anybody sees it: the rules of the library's own paths
 * (`docs/CAMPAIGN_TEXT_STANDARD.md` §10, `scripts/campaign-text/growth.py`), as far as a text can be held to them
 * without reading it. Each broken one is said in words the writer can act on.
 */
export const LIMITS = {
  about: [120, 520],
  story: [700, 2200],
  bond: [120, 600],
  arrival: [80, 400],
  beginning: [110, 420],
  title: [3, 40],
  skill: [3, 40],
  deed: [45, 170],
  effect: [90, 260],
  gift: [35, 200],
  echo: [45, 200],
  thread: [60, 320],
  prompt: [45, 260],
} as const satisfies Record<string, readonly [number, number]>;
type Field = keyof typeof LIMITS;

const WORD = /[а-яёА-ЯЁ]+(?:-[а-яёА-ЯЁ]+)*/g;
/** Russian has no `\b` in JavaScript: a word's edge is where no letter stands. */
const words = (inside: string): RegExp =>
  new RegExp(`(?<![а-яёА-ЯЁ])(?:${inside})(?![а-яёА-ЯЁ])`, 'i');
const RULES = words(
  'бонус[а-я]*|хит(?:ы|ов|а|ам)|урон(?:а|у|ом|е)?|КД|Сл|преимуществ[а-я]*|помех(?:а|и|у|ой)|уров(?:ень|ня|не)|раунд[а-я]*|спасброс[а-я]*|инициатив[а-я]*|ячейк[а-я]*|модификатор[а-я]*|характеристик[а-я]*',
);
const EMPTY = words(
  'гармони[а-я]*|баланс[а-я]*|потенциал[а-я]*|трансформаци[а-я]*|осозна[а-я]*|по-настоящему|внутренн[а-я]+ (?:голос|мир|сил|свет)[а-я]*|истинн[а-я]*|не просто',
);
const ONE = words('ты|теб[яе]|тобой|тво(?:й|я|ё|и|ю|его|ей|их|им|ими|ём|ему)');
const MANY = words('вы|вас|вам|вами|ваш(?:а|е|и|у|его|ей|их|им|ими|ем|ему)?');

const unquoted = (text: string): string => text.replace(/«[^»]*»/g, '«»');

/** Whether the book says «ты» to its players: the new path speaks as the others do. */
export function saysYou(sample: string): 'ты' | 'вы' {
  const count = (rx: RegExp) => [...sample.matchAll(new RegExp(rx.source, 'gi'))].length;
  return count(MANY) > count(ONE) ? 'вы' : 'ты';
}

const ENDINGS =
  '(?:а|у|ы|е|ой|ою|и|ю|я|ём|ем|ом|ей|ею|ью|ь|й|ия|ии|ию|ией|ьи|ьей|ье|ью|ам|ами|ах|ым|ого|ому|ую|ая|ое|ый|ий)';
/** «Мастер Ильер», «Капитан Руна»: the name is the next word, and the first one is anybody's. */
const TITLES = new Set(
  (
    'мастер мастерица капитан господин госпожа отец мать матушка батюшка сестра брат дядя тётя тётка дед дедушка ' +
    'баба бабушка доктор профессор инспектор старый старая старик старуха барон баронесса граф графиня князь княгиня ' +
    'король королева принц принцесса судья сержант лейтенант майор комиссар сэр леди лорд хозяин хозяйка смотритель ' +
    'смотрительница хранитель хранительница сторож страж аббат аббатиса монах настоятель настоятельница учитель ' +
    'учительница малый малая большой большая первый первая последний последняя архивариус кузнец лодочник паромщик ' +
    'голос тень дух совет человек женщина мальчик девочка ночной ночная'
  ).split(' '),
);
/** The first name in any case: «Вера» also as «Веру», «Матвей» as «Матвея». */
export function nameIn(full: string): RegExp | null {
  const first = (full.match(WORD) ?? []).find(
    (w) => /^[А-ЯЁ]/.test(w) && w.length > 2 && !TITLES.has(w.toLowerCase()),
  );
  if (!first) return null;
  const root = first.replace(/[аяоеёиыуюйь]$/, '');
  return new RegExp(`(?<![а-яёА-ЯЁ])${root}${ENDINGS}${root === first ? '?' : ''}(?![а-яёА-ЯЁ])`);
}

function plainFaults(text: string, field: Field, at: string): string[] {
  const [least, most] = LIMITS[field];
  const out: string[] = [];
  if (text.length < least || text.length > most)
    out.push(`${at}: ${String(text.length)} знаков, нужно от ${String(least)} до ${String(most)}`);
  if (/[A-Za-z]/.test(text)) out.push(`${at}: латинские буквы`);
  if (/ {2}|\s-\s|\.\.\.|"|\s[,.!?;:]/.test(text))
    out.push(`${at}: кавычки только «», тире «—», многоточие «…», без лишних пробелов`);
  if (/[*_#<>[\]{}]/.test(text)) out.push(`${at}: без разметки и ключей в скобках`);
  const empty = EMPTY.exec(text);
  if (empty) out.push(`${at}: общее слово «${empty[0]}», скажите вещью или поступком`);
  return out;
}

const isText = (x: unknown): x is string => typeof x === 'string' && x === x.trim() && x !== '';
const record = (x: unknown): Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : {};

/** A story read from the writer's answer: whole, or what is wrong with it. */
export function readStory(
  value: unknown,
  ties: readonly string[],
  /** The book's own heroes: any of them may be absent, and none is this player's to speak of. */
  heroes: readonly string[] = [],
): { readonly story: Story | null; readonly faults: readonly string[] } {
  const { about, story, tie } = record(value);
  if (!isText(about) || !isText(story) || typeof tie !== 'string')
    return { story: null, faults: ['нужны непустые about, story и tie'] };
  const faults = [
    ...plainFaults(about, 'about', 'about'),
    ...plainFaults(story, 'story', 'story'),
    ...(ties.includes(tie) ? [] : [`tie: нужен один из ключей ${ties.join(', ')}`]),
    ...[about, story].flatMap((text, i) => {
      const found = RULES.exec(text) ?? /\d+/.exec(text);
      return found ? [`${i ? 'story' : 'about'}: слово правил или цифры «${found[0]}»`] : [];
    }),
    ...heroes.flatMap((name) => {
      const found = nameIn(name)?.exec(`${about} ${story}`);
      return found ? [`story: назван другой герой книги «${found[0]}», его может не быть`] : [];
    }),
  ];
  return { story: { about, story, tie }, faults };
}

export interface PathsFrame {
  readonly scenes: readonly Scene[];
  /** The people of the story: no text of the player's names them. */
  readonly people: readonly string[];
  /** The other heroes: nobody's text names them, since anyone may be absent. */
  readonly heroes: readonly string[];
  readonly titles: readonly string[];
  readonly you: 'ты' | 'вы';
}
export interface DraftPaths {
  readonly bond: string;
  readonly arrival: string;
  readonly beginning: string;
  readonly paths: readonly [Omit<WovenPath, 'key'>, Omit<WovenPath, 'key'>];
}
/** Where in a book a deed and a technique are offered (§10). */
const DEEDS_TILL = 0.67;
const SKILLS_FROM = 0.2;

export function readPaths(
  value: unknown,
  frame: PathsFrame,
): { readonly draft: DraftPaths | null; readonly faults: readonly string[] } {
  const faults: string[] = [];
  const root = record(value);
  const share = new Map(frame.scenes.map((x) => [x.key, x.share]));
  const said = (x: unknown): string => frame.titles.concat().find((t) => same(t, String(x))) ?? '';
  const cast = frame.people.flatMap((name) => nameIn(name) ?? []);
  const others = frame.heroes.flatMap((name) => nameIn(name) ?? []);

  const text = (x: unknown, field: Field, at: string, reader: 'player' | 'master'): string => {
    if (!isText(x)) {
      faults.push(`${at}: нет текста`);
      return '';
    }
    faults.push(...plainFaults(x, field, at));
    const bare = unquoted(x);
    for (const rx of others) {
      const named = rx.exec(x);
      if (named)
        faults.push(`${at}: назван другой герой «${named[0]}», его может не быть за столом`);
    }
    if (reader === 'player') {
      for (const rx of cast) {
        const named = rx.exec(x);
        if (named) faults.push(`${at}: игрок прочтёт имя из истории «${named[0]}»`);
      }
      const rule = RULES.exec(x) ?? /\d+/.exec(x);
      if (rule) faults.push(`${at}: слово правил или цифры «${rule[0]}»`);
      const wrong = (frame.you === 'вы' ? ONE : MANY).exec(bare);
      if (wrong) faults.push(`${at}: книга говорит игроку «${frame.you}», а здесь «${wrong[0]}»`);
    } else {
      const wrong = ONE.exec(bare);
      if (wrong) faults.push(`${at}: мастеру говорят «вы», а здесь «${wrong[0]}»`);
    }
    return x;
  };
  const prompts = (x: unknown, at: string): Record<string, string> => {
    const list = Array.isArray(x) ? (x as unknown[]).map(record) : [];
    if (list.length < 1 || list.length > 3) faults.push(`${at}: нужно две подсказки`);
    const out: Record<string, string> = {};
    for (const one of list.slice(0, 3)) {
      const scene = typeof one['scene'] === 'string' ? one['scene'] : '';
      if (!share.has(scene)) faults.push(`${at}: сцены [${scene.slice(0, 60)}] в книге нет`);
      else if (scene in out) faults.push(`${at}: сцена [${scene}] дважды`);
      else out[scene] = text(one['text'], 'prompt', `${at}.${scene}`, 'master');
    }
    return out;
  };
  const span = (map: Record<string, string>) => Object.keys(map).map((key) => share.get(key) ?? 0);

  const bond = text(root['bond'], 'bond', 'bond', 'master');
  const arrival = text(root['arrival'], 'arrival', 'arrival', 'master');
  const beginning = text(root['beginning'], 'beginning', 'beginning', 'master');
  if (beginning && !asks(beginning)) faults.push('beginning: в конце нужен вопрос игроку');

  const paths = (['first', 'second'] as const).map((name) => {
    const path = record(record(root['paths'])[name]);
    const at = `paths.${name}`;
    const mine = (field: 'title' | 'deed' | 'skill' | 'effect' | 'gift' | 'echo') =>
      text(path[field], field, `${at}.${field}`, 'player');
    const made = {
      ...{ title: mine('title'), deed: mine('deed'), skill: mine('skill') },
      ...{ effect: mine('effect'), gift: mine('gift'), echo: mine('echo') },
      threads: (['afterDeed', 'afterSkill', 'epilogue'] as const).map((key) =>
        text(path[key], 'thread', `${at}.${key}`, 'master'),
      ) as [string, string, string],
      deedAt: prompts(path['deedAt'], `${at}.deedAt`),
      skillAt: prompts(path['skillAt'], `${at}.skillAt`),
    };
    for (const title of [made.title, made.skill])
      if (title && said(title)) faults.push(`${at}: название «${title}» в книге уже есть`);
    if (made.gift && !made.gift.includes('?')) faults.push(`${at}.gift: нужен вопрос игроку`);
    if (made.threads[2] && !asks(made.threads[2]))
      faults.push(`${at}.epilogue: в конце нужен вопрос для эпилога`);
    const [deeds, skills] = [span(made.deedAt), span(made.skillAt)];
    if (deeds.some((x) => x > DEEDS_TILL))
      faults.push(`${at}.deedAt: поступок предлагают в первых двух третях книги (до 67%)`);
    if (deeds.length && Math.min(...deeds) > 0.5)
      faults.push(`${at}.deedAt: хотя бы одна сцена из первой половины книги`);
    if (skills.some((x) => x < SKILLS_FROM))
      faults.push(`${at}.skillAt: приём не раньше 20% книги`);
    if (skills.length && Math.max(...skills) < 0.5)
      faults.push(`${at}.skillAt: хотя бы одна сцена из второй половины книги`);
    if (deeds.length && skills.length && Math.min(...skills) < Math.min(...deeds))
      faults.push(`${at}: приём подсказан раньше поступка, который его открывает`);
    return made;
  });
  const [first, second] = paths;
  if (!first || !second) return { draft: null, faults };
  const both = Object.keys(first.deedAt).filter((key) => key in second.deedAt);
  if (both.length) faults.push(`paths: поступки двух путей в одной сцене ${both.join(', ')}`);
  if (same(first.title, second.title) || same(first.skill, second.skill))
    faults.push('paths: у двух путей одинаковые названия');
  return { draft: { bond, arrival, beginning, paths: [first, second] }, faults };
}

const same = (a: string, b: string): boolean => {
  const bare = (x: string) => (x.toLowerCase().replaceAll('ё', 'е').match(WORD) ?? []).join(' ');
  return bare(a) === bare(b) && bare(a) !== '';
};
const asks = (text: string): boolean =>
  text.includes('?') || words('спросите|попросите').test(text);
