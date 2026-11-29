import type { CampaignBookChapter } from '@ltw/contracts';

import { slugFile, type ExportContent, type ExportPerson, type ExportPicture } from './content.ts';
import { howToRun } from './foundry-about.ts';
import { markdownBook } from './markdown-book.ts';
import { CLASS_RU, SKILL_RU, WEAPON_RU, actionLinesRu, statLinesRu } from './terms-ru.ts';
import type { ZipEntry } from './zip.ts';

/**
 * A library campaign as a Markdown pack (docs/adr/0076-campaign-export.md §4): one file for the
 * campaign, each evening, person, hero, creature, place, clue and encounter, linked by relative
 * paths; the pictures beside them; the handouts and the pictures a table may see in `Для-игроков`.
 * Obsidian opens it as a vault, Notion imports it, any editor or VTT takes its text.
 */
export interface MarkdownPaths {
  readonly root: string;
  /** A file's path inside the pack for a kind and key, or undefined when the pack has none. */
  readonly of: (kind: string, key: string) => string | undefined;
  /** A relative link from one file of the pack to another. */
  readonly link: (from: string, kind: string, key: string, label?: string) => string;
  readonly picture: (from: string, picture: ExportPicture, alt: string) => string;
}

const FOLDERS: Readonly<Record<string, string>> = {
  chapter: 'Вечера',
  person: 'Персонажи',
  hero: 'Герои',
  creature: 'Противники',
  place: 'Места',
  clue: 'Улики',
  encounter: 'Встречи',
  handout: 'Для-игроков/Раздатки',
};

function relative(from: string, to: string): string {
  const a = from.split('/').slice(0, -1);
  const b = to.split('/');
  let i = 0;
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i += 1;
  // Only what would break a Markdown link is escaped; letters stay readable in any editor.
  return [...a.slice(i).map(() => '..'), ...b.slice(i)]
    .map((part) => part.replace(/[ ()%<>]/gu, (c) => encodeURIComponent(c)))
    .join('/');
}

export function markdownPaths(content: ExportContent): MarkdownPaths {
  const { campaign, variant } = content.source;
  const root = slugFile(`${campaign.title} ${variant.label}`, campaign.id);
  const files = new Map<string, string>();
  const taken = new Set<string>();
  const add = (kind: string, key: string, name: string) => {
    const folder = FOLDERS[kind] ?? kind;
    let file = `${folder}/${slugFile(name, key)}.md`;
    for (let n = 2; taken.has(file); n += 1)
      file = `${folder}/${slugFile(name, key)}-${String(n)}.md`;
    taken.add(file);
    files.set(`${kind}:${key}`, file);
  };
  const book = content.source.book;
  for (const chapter of book?.chapters ?? [])
    add(
      'chapter',
      chapter.key,
      `Вечер ${String(chapter.number).padStart(2, '0')} ${chapter.title}`,
    );
  for (const person of content.people) add('person', person.key, person.name);
  for (const person of book?.people ?? [])
    if (!files.has(`person:${person.key}`)) add('person', person.key, person.name);
  for (const hero of content.heroes) add('hero', hero.key, hero.name);
  for (const group of content.groups) add('creature', group.key, group.name);
  for (const place of content.places) add('place', place.key, place.name);
  for (const clue of book?.clues ?? []) add('clue', clue.key, clue.name);
  for (const encounter of content.encounters) add('encounter', encounter.key, encounter.title);
  for (const handout of book?.handouts ?? []) add('handout', handout.key, handout.title);
  const of = (kind: string, key: string) => {
    if (kind === 'person' && !files.has(`person:${key}`)) {
      if (files.has(`hero:${key}`)) return files.get(`hero:${key}`);
      const group = content.groupOf.get(key);
      if (group) return files.get(`creature:${group}`);
    }
    return files.get(`${kind}:${key}`);
  };
  const link = (from: string, kind: string, key: string, label?: string) => {
    const target = of(kind, key);
    const name = (label ?? content.nameOf(key)).replaceAll('[', '(').replaceAll(']', ')');
    return target ? `[${name}](${relative(from, target)})` : name;
  };
  const picture = (from: string, pic: ExportPicture, alt: string) =>
    `![${alt.replaceAll('[', '(').replaceAll(']', ')')}](${relative(from, `Картинки/${pic.file}`)})`;
  return { root, of, link, picture };
}

const quote = (text: string | undefined): string =>
  text
    ? text
        .split(/\n+/u)
        .map((line) => `> ${line.trim()}`)
        .join('\n>\n')
    : '';
const field = (label: string, text: string | undefined): string =>
  text ? `**${label}:** ${text}` : '';
const join = (...parts: readonly string[]): string =>
  `${parts.filter((part) => part !== '').join('\n\n')}\n`;
const bullets = (items: readonly string[]): string => items.map((item) => `- ${item}`).join('\n');

function personFile(paths: MarkdownPaths, file: string, person: ExportPerson): string {
  const b = person.book;
  return join(
    `# ${person.name}`,
    person.image ? paths.picture(file, person.image, person.name) : '',
    b ? field('Внешность', b.look) : '',
    b ? field('Что знают все', b.public) : person.description,
    b ? field('Чего хочет', b.want) : '',
    b ? field('Голос', b.voice) : '',
    (b?.lines ?? []).length > 0
      ? `## Что говорит\n\n${bullets((b?.lines ?? []).map((l) => `**${l.when}:** ${l.say}`))}`
      : '',
    (b?.knows ?? []).length > 0 ? `## Что знает\n\n${bullets(b?.knows ?? [])}` : '',
    b ? field('Чего не сделает', b.boundary) : '',
    b ? field('Может предложить', b.offer) : '',
    b?.secret ? `## Тайна (только для ведущего)\n\n${b.secret}` : '',
    b ? field('Тайна выходит наружу, когда', b.reveal) : '',
    b ? field('Может измениться', b.change) : '',
    person.statBlock ? statBlockMd(person.statBlock) : '',
  );
}

function statBlockMd(block: NonNullable<ExportPerson['statBlock']>): string {
  return join(
    '## Блок характеристик',
    bullets(statLinesRu(block).map((line) => `**${line.name}:** ${line.text}`)),
    '### Действия',
    bullets(actionLinesRu(block).map((line) => `**${line.name}.** ${line.text}`)),
  ).trim();
}

function heroFile(
  paths: MarkdownPaths,
  file: string,
  hero: ExportPerson,
  items: readonly string[],
): string {
  const sheet = hero.sheet;
  return join(
    `# ${hero.name}`,
    hero.image ? paths.picture(file, hero.image, hero.name) : '',
    hero.description,
    sheet
      ? bullets([
          `**Класс и уровень:** ${sheet.classes.map((c) => `${CLASS_RU[c.classId] ?? c.classId} ${String(c.level)}`).join(', ')}`,
          `**КД:** ${String(sheet.armorClass)} · **Хиты:** ${String(sheet.hitPoints.max)} · **Скорость:** ${String(sheet.speedFt)} фт.`,
          `**Характеристики:** СИЛ ${String(sheet.abilities.str)}, ЛОВ ${String(sheet.abilities.dex)}, ТЕЛ ${String(sheet.abilities.con)}, ИНТ ${String(sheet.abilities.int)}, МДР ${String(sheet.abilities.wis)}, ХАР ${String(sheet.abilities.cha)}`,
          ...(sheet.skills.proficient.length > 0
            ? [`**Навыки:** ${sheet.skills.proficient.map((s) => SKILL_RU[s]?.ru ?? s).join(', ')}`]
            : []),
          ...(sheet.weapons.length > 0
            ? [`**Оружие:** ${sheet.weapons.map((w) => WEAPON_RU[w] ?? w).join(', ')}`]
            : []),
        ])
      : '',
    items.length > 0 ? `## Снаряжение\n\n${bullets(items)}` : '',
  );
}

export function markdownFiles(content: ExportContent): ZipEntry[] {
  const paths = markdownPaths(content);
  const { campaign, variant } = content.source;
  const book = content.source.book;
  const out: ZipEntry[] = [];
  const used = new Map<string, ExportPicture>();
  const put = (file: string, text: string) =>
    out.push({ path: `${paths.root}/${file}`, data: text });
  const track = (paths2: MarkdownPaths): MarkdownPaths => ({
    ...paths2,
    picture: (from, pic, alt) => {
      used.set(pic.file, pic);
      return paths2.picture(from, pic, alt);
    },
  });
  const p = track(paths);

  put('00-О-кампании.md', markdownBook(content, p, '00-О-кампании.md'));
  for (const chapter of book?.chapters ?? []) {
    const file = p.of('chapter', chapter.key) ?? '';
    put(file, chapterMd(content, p, file, chapter));
  }
  for (const person of content.people) {
    const file = p.of('person', person.key) ?? '';
    put(file, personFile(p, file, person));
  }
  for (const b of book?.people ?? []) {
    if (content.people.some((person) => person.key === b.key)) continue;
    const file = p.of('person', b.key) ?? '';
    put(
      file,
      personFile(p, file, {
        key: b.key,
        name: b.name,
        kind: 'npc',
        description: b.public,
        book: b,
      }),
    );
  }
  for (const hero of content.heroes) {
    const file = p.of('hero', hero.key) ?? '';
    const carried = content.items
      .filter((i) => i.holder === hero.key)
      .map((i) => `**${i.name}.** ${i.description}`);
    put(file, heroFile(p, file, hero, carried));
  }
  for (const group of content.groups) {
    const file = p.of('creature', group.key) ?? '';
    put(
      file,
      join(
        `# ${group.name}`,
        group.image ? p.picture(file, group.image, group.name) : '',
        group.members.length > 1 ? `Их ${String(group.members.length)}.` : '',
        group.description,
        group.statBlock ? statBlockMd(group.statBlock) : '',
      ),
    );
  }
  for (const place of content.places) {
    const file = p.of('place', place.key) ?? '';
    const here = content.encounters.filter((e) => e.location === place.key);
    put(
      file,
      join(
        `# ${place.name}`,
        place.image ? p.picture(file, place.image, place.name) : '',
        place.description,
        here.length > 0
          ? `## Встречи здесь\n\n${bullets(here.map((e) => p.link(file, 'encounter', e.key)))}`
          : '',
        place.battleMap
          ? `## Поле боя\n\n${p.picture(file, place.battleMap, `Поле боя: ${place.name}`)}`
          : '',
      ),
    );
  }
  for (const clue of book?.clues ?? []) {
    const file = p.of('clue', clue.key) ?? '';
    put(
      file,
      join(
        `# ${clue.name}`,
        clue.place ? field('Где', p.link(file, 'place', clue.place)) : '',
        field('Что видно', clue.appearance),
        field('Что это значит (для ведущего)', clue.statement),
        field('Как найти', clue.discovery),
        field('Если не нашли', clue.fallback),
        clue.subjects.length > 0
          ? field('О ком', clue.subjects.map((key) => p.link(file, 'person', key)).join(', '))
          : '',
      ),
    );
  }
  for (const e of content.encounters) {
    const file = p.of('encounter', e.key) ?? '';
    const sq = (s: { x: number; y: number }) => `${String(s.x + 1)}:${String(s.y + 1)}`;
    put(
      file,
      join(
        `# ${e.title}`,
        field('Место', p.link(file, 'place', e.location)),
        e.trigger,
        field('Поле', `${String(e.battlefield.width)} × ${String(e.battlefield.height)} клеток`),
        e.battlefield.difficult.length > 0
          ? field('Трудная местность', e.battlefield.difficult.map(sq).join(', '))
          : '',
        e.battlefield.cover.length > 0
          ? field('Укрытия', e.battlefield.cover.map(sq).join(', '))
          : '',
        `## Участники\n\n${bullets(e.combatants.map((c) => `${p.link(file, 'person', c.entity)} — ${c.side === 'party' ? 'отряд' : 'противник'}, клетка ${sq(c.position)}`))}`,
        e.map ? p.picture(file, e.map, `Поле боя: ${e.title}`) : '',
      ),
    );
  }
  for (const handout of book?.handouts ?? []) {
    const file = p.of('handout', handout.key) ?? '';
    put(file, join(`# ${handout.title}`, handout.text));
  }
  if (content.items.length > 0)
    put(
      'Предметы.md',
      join(
        '# Предметы',
        bullets(
          content.items.map(
            (i) =>
              `**${i.name}**${i.holder ? ` (у ${content.nameOf(i.holder)})` : ''}. ${i.description}`,
          ),
        ),
      ),
    );
  const forPlayers = [content.worldMap, ...content.heroes.map((h) => h.image)].filter(
    (pic): pic is ExportPicture => pic !== undefined,
  );
  for (const pic of forPlayers)
    out.push({ path: `${paths.root}/Для-игроков/Картинки/${pic.file}`, data: pic.bytes });
  for (const pic of used.values())
    out.push({ path: `${paths.root}/Картинки/${pic.file}`, data: pic.bytes });
  out.unshift({
    path: `${paths.root}/README.md`,
    data: readme(content, variant.players, campaign.title),
  });
  return out;
}

function chapterMd(
  content: ExportContent,
  p: MarkdownPaths,
  file: string,
  chapter: CampaignBookChapter,
): string {
  const book = content.source.book;
  const handouts = (book?.handouts ?? []).filter((h) => chapter.handouts.includes(h.key));
  const scenes = chapter.pages.map((scene) => {
    const forks = scene.forks ?? [];
    return join(
      `## ${scene.title}`,
      quote(scene.readAloud),
      scene.text,
      field('Проверка', scene.check.line),
      field('Если не вышло', scene.failForward),
      scene.choices.length > 0
        ? `### Выборы — и что будет дальше\n\n${scene.choices.map((c, i) => `${String(i + 1)}. **${c}**${forks[i] ? `\n\n   ${forks[i]}` : ''}`).join('\n\n')}`
        : '',
      scene.people.length > 0
        ? field('Кто в сцене', scene.people.map((x) => p.link(file, 'person', x.person)).join(', '))
        : '',
    ).trim();
  });
  return join(
    `# Вечер ${String(chapter.number)}. ${chapter.title}`,
    field('Цель', chapter.goal),
    field('Место', p.link(file, 'place', chapter.place)),
    quote(chapter.readAloud),
    `**Заметка ведущего.** ${chapter.dmNote}`,
    chapter.people.length > 0
      ? field('Кто здесь', chapter.people.map((k) => p.link(file, 'person', k)).join(', '))
      : '',
    chapter.clues.length > 0
      ? field('Улики', chapter.clues.map((k) => p.link(file, 'clue', k)).join(', '))
      : '',
    handouts.length > 0
      ? field(
          'Раздатки',
          handouts
            .map((h) => `${p.link(file, 'handout', h.key)}${h.unlock ? ` (${h.unlock})` : ''}`)
            .join('; '),
        )
      : '',
    chapter.encounters.length > 0
      ? field('Встречи', chapter.encounters.map((k) => p.link(file, 'encounter', k)).join(', '))
      : '',
    ...scenes,
    `## Конец вечера\n\n${chapter.ending}`,
    chapter.consequences.length > 0
      ? `### Что из этого следует\n\n${bullets(chapter.consequences.map((c) => `${c.if} — ${c.then}`))}`
      : '',
  );
}

function readme(content: ExportContent, players: number, title: string): string {
  return join(
    `# ${title} — набор Markdown`,
    `Кампания «Живого стола» для ${String(players)} игроков и ведущего. Правила — D&D 5e (SRD 5.2.1). Тексты на русском.`,
    '## Как пользоваться',
    bullets([
      '**Obsidian:** «Открыть папку как хранилище» — ссылки между файлами работают сразу.',
      '**Notion:** «Импорт» → «Markdown и CSV» → выберите этот архив.',
      '**Homebrewery, GM Binder:** скопируйте текст нужного файла в редактор.',
      '**Roll20, Owlbear Rodeo и другие VTT без импорта:** загрузите карты и фишки (архив «Карты и фишки»), раздатки вставьте как заметки.',
      '**Печать:** откройте файл в любом редакторе Markdown и сохраните в PDF.',
    ]),
    '## Что где',
    bullets([
      '`00-О-кампании.md` — обзор, герои, повороты сюжета, финалы с эпилогами, развилки, карман ведущего.',
      '`Вечера/` — книга ведущего: у каждой сцены слова для чтения вслух, проверка, выборы и то, что будет после каждого.',
      '`Персонажи/`, `Герои/`, `Противники/`, `Места/`, `Улики/`, `Встречи/` — карточки, на которые ссылаются вечера.',
      '`Для-игроков/` — раздатки и картинки, которые можно показывать за столом. Всё остальное — только для ведущего.',
    ]),
    `Порядок ведения в Foundry описан в его модуле; для других платформ — то же: ${howToRun(content)[1] ?? ''}`,
    'Механика — из SRD 5.2.1 (CC-BY-4.0, Wizards of the Coast). Тексты, карты и рисунки — материалы «Живого стола».',
  );
}
