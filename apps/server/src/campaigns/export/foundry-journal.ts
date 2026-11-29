import type { CampaignBook, CampaignBookChapter, CampaignBookPage } from '@ltw/contracts';

import type { ExportPerson } from './content.ts';
import {
  page,
  type FoundryContext,
  type FoundryJournal,
  type FoundryPage,
} from './foundry-model.ts';
import {
  escapeHtml,
  field,
  heading,
  image,
  list,
  paragraphs,
  plainList,
  readAloud,
  uuidLink,
} from './html.ts';

/**
 * The DM's book as Foundry VTT journals (docs/adr/0076-campaign-export.md §3): an evening a
 * journal, a scene a page with its choices and what follows each; the people, places, clues and
 * encounters as journals of pages the scenes link to. Every journal is closed to players.
 */
/** A link to a key's page, else to its actor, else its name alone. */
const link = (context: FoundryContext, kind: string, key: string): string => {
  const uuid =
    (kind === 'actor' ? undefined : context.pageUuid(kind, key)) ?? context.actorUuid(key);
  const name = context.content.nameOf(key);
  return uuid ? uuidLink(uuid, name) : escapeHtml(name);
};

const journal = (
  context: FoundryContext,
  key: string,
  name: string,
  folder: string | null,
  sort: number,
  pages: readonly FoundryPage[],
): FoundryJournal => ({
  _id: context.id(key),
  name,
  folder,
  sort,
  ownership: { default: 0 },
  pages,
});

function scenePage(context: FoundryContext, scene: CampaignBookPage, sort: number): FoundryPage {
  const forks = scene.forks ?? [];
  const choices = scene.choices.map(
    (choice, i) =>
      `<strong>${escapeHtml(choice)}</strong>${forks[i] ? `<p>${escapeHtml(forks[i])}</p>` : ''}`,
  );
  const body = [
    readAloud(scene.readAloud),
    paragraphs(scene.text),
    field('Проверка', scene.check.line),
    field('Если не вышло', scene.failForward),
    choices.length > 0 ? heading(3, 'Выборы — и что будет дальше') + list(choices) : '',
    scene.people.length > 0
      ? `<p><strong>Кто в сцене:</strong> ${scene.people.map((p) => link(context, 'person', p.person)).join(', ')}</p>`
      : '',
    field('Вопрос к столу', scene.question),
    field('Заметка', scene.note),
  ].join('');
  return page(context, `page:scene:${scene.key}`, scene.title, body, sort);
}

function chapterJournal(
  context: FoundryContext,
  book: CampaignBook,
  chapter: CampaignBookChapter,
  folder: string,
): FoundryJournal {
  const twistsHere = (book.twists ?? []).flatMap((twist) => [
    ...twist.seeds
      .filter((seed) => seed.chapter === chapter.number)
      .map((seed) => `Посеять — «${twist.title}»: ${seed.text}`),
    ...(twist.reveal.chapter === chapter.number
      ? [`Поворот — «${twist.title}»: ${twist.reveal.text}`]
      : []),
  ]);
  const handouts = book.handouts.filter((h) => chapter.handouts.includes(h.key));
  const overview = [
    field('Цель', chapter.goal),
    field('Место', context.content.nameOf(chapter.place)),
    readAloud(chapter.readAloud),
    heading(3, 'Заметка ведущего'),
    paragraphs(chapter.dmNote),
    chapter.people.length > 0
      ? heading(3, 'Кто здесь') + list(chapter.people.map((key) => link(context, 'person', key)))
      : '',
    chapter.clues.length > 0
      ? heading(3, 'Улики') + list(chapter.clues.map((key) => link(context, 'clue', key)))
      : '',
    handouts.length > 0
      ? heading(3, 'Раздатки') +
        list(
          handouts.map(
            (h) =>
              `${link(context, 'handout', h.key)}${h.unlock ? ` — ${escapeHtml(h.unlock)}` : ''}`,
          ),
        )
      : '',
    chapter.encounters.length > 0
      ? heading(3, 'Встречи') +
        list(chapter.encounters.map((key) => link(context, 'encounter', key)))
      : '',
    twistsHere.length > 0 ? heading(3, 'Повороты сюжета в этот вечер') + plainList(twistsHere) : '',
    chapter.spotlight.length > 0
      ? heading(3, 'Каждому герою — свой момент') + plainList(chapter.spotlight)
      : '',
    chapter.puzzle
      ? heading(3, 'Загадка') +
        paragraphs(chapter.puzzle.prompt) +
        plainList(chapter.puzzle.hints.map((hint) => `Подсказка: ${hint}`)) +
        field('Решение', chapter.puzzle.solution)
      : '',
  ].join('');
  const ending = [
    paragraphs(chapter.ending),
    chapter.consequences.length > 0
      ? heading(3, 'Что из этого следует') +
        plainList(
          chapter.consequences.map((c) => `Если ${c.if.replace(/^Если\s+/u, '')} — ${c.then}`),
        )
      : '',
    chapter.reward.length > 0 ? heading(3, 'Награда') + plainList(chapter.reward) : '',
    field('Отдых', chapter.rest),
    chapter.detour ? field('Обход', `${chapter.detour.choice} ${chapter.detour.result}`) : '',
    ...chapter.guide.map((g) => heading(3, g.title) + paragraphs(g.text)),
  ].join('');
  const pages = [
    page(context, `page:chapter:${chapter.key}`, 'Вечер: цель и начало', overview, 0),
    ...chapter.pages.map((scene, i) => scenePage(context, scene, (i + 1) * 100)),
    page(context, `page:chapter-end:${chapter.key}`, 'Конец вечера', ending, 100_000),
  ];
  const name = `Вечер ${String(chapter.number).padStart(2, '0')}. ${chapter.title}`;
  return journal(
    context,
    `journal:chapter:${chapter.key}`,
    name,
    folder,
    chapter.number * 10,
    pages,
  );
}

function personBody(context: FoundryContext, person: ExportPerson): string {
  const b = person.book;
  const actor = context.actorUuid(person.key);
  return [
    person.image ? image(context.asset(person.image), person.name) : '',
    b ? field('Внешность', b.look) : '',
    b ? field('Что знают все', b.public) : paragraphs(person.description),
    b ? field('Чего хочет', b.want) : '',
    b ? field('Голос', b.voice) : '',
    (b?.lines ?? []).length > 0
      ? heading(3, 'Что говорит') +
        list(
          (b?.lines ?? []).map(
            (l) => `<strong>${escapeHtml(l.when)}:</strong> ${escapeHtml(l.say)}`,
          ),
        )
      : '',
    (b?.knows ?? []).length > 0 ? heading(3, 'Что знает') + plainList(b?.knows ?? []) : '',
    b ? field('Чего не сделает', b.boundary) : '',
    b ? field('Может предложить', b.offer) : '',
    b ? field('Тайна (только для ведущего)', b.secret) : '',
    b ? field('Тайна выходит наружу, когда', b.reveal) : '',
    b ? field('Может измениться', b.change) : '',
    actor ? `<p>${uuidLink(actor, 'Актёр на листе')}</p>` : '',
  ].join('');
}

/** The evenings, the people, the places, the clues, the encounters and the handouts. */
export function bookJournals(
  context: FoundryContext,
  folders: { readonly root: string; readonly evenings: string; readonly handouts: string },
): FoundryJournal[] {
  const { content } = context;
  const book = content.source.book;
  const out: FoundryJournal[] = [];
  if (book) {
    for (const chapter of book.chapters)
      out.push(chapterJournal(context, book, chapter, folders.evenings));
  }
  const bookOnly = (book?.people ?? []).filter(
    (p) => !content.people.some((person) => person.key === p.key),
  );
  const people: ExportPerson[] = [
    ...content.people,
    ...bookOnly.map((b): ExportPerson => ({
      key: b.key,
      name: b.name,
      kind: 'npc',
      description: b.public,
      book: b,
    })),
  ];
  out.push(
    journal(
      context,
      'journal:people',
      'Персонажи',
      folders.root,
      20,
      people.map((person, i) =>
        page(context, `page:person:${person.key}`, person.name, personBody(context, person), i),
      ),
    ),
  );
  out.push(
    journal(
      context,
      'journal:places',
      'Места',
      folders.root,
      30,
      content.places.map((place, i) =>
        page(
          context,
          `page:place:${place.key}`,
          place.name,
          (place.image ? image(context.asset(place.image), place.name) : '') +
            paragraphs(place.description),
          i,
        ),
      ),
    ),
  );
  out.push(
    journal(
      context,
      'journal:clues',
      'Улики',
      folders.root,
      40,
      (book?.clues ?? []).map((clue, i) =>
        page(
          context,
          `page:clue:${clue.key}`,
          clue.name,
          [
            clue.place ? field('Где', content.nameOf(clue.place)) : '',
            field('Что видно', clue.appearance),
            field('Что это значит (для ведущего)', clue.statement),
            field('Как найти', clue.discovery),
            field('Если не нашли', clue.fallback),
            clue.subjects.length > 0
              ? `<p><strong>О ком:</strong> ${clue.subjects.map((key) => link(context, 'person', key)).join(', ')}</p>`
              : '',
          ].join(''),
          i,
        ),
      ),
    ),
  );
  out.push(
    journal(
      context,
      'journal:encounters',
      'Встречи',
      folders.root,
      50,
      content.encounters.map((e, i) => {
        const field2 = e.battlefield;
        const fighters = e.combatants.map(
          (c) =>
            `${link(context, 'actor', c.entity)} — ${c.side === 'party' ? 'отряд' : 'противник'}, клетка ${String(c.position.x + 1)}:${String(c.position.y + 1)}`,
        );
        return page(
          context,
          `page:encounter:${e.key}`,
          e.title,
          [
            field('Место', content.nameOf(e.location)),
            paragraphs(e.trigger),
            field('Поле', `${String(field2.width)} × ${String(field2.height)} клеток`),
            field2.difficult.length > 0
              ? field(
                  'Трудная местность',
                  field2.difficult.map((s) => `${String(s.x + 1)}:${String(s.y + 1)}`).join(', '),
                )
              : '',
            field2.cover.length > 0
              ? field(
                  'Укрытия',
                  field2.cover
                    .map(
                      (s) =>
                        `${String(s.x + 1)}:${String(s.y + 1)} (${s.level === 'half' ? 'половина' : s.level === 'three-quarters' ? 'три четверти' : 'полное'})`,
                    )
                    .join(', '),
                )
              : '',
            heading(3, 'Участники') + list(fighters),
          ].join(''),
          i,
        );
      }),
    ),
  );
  for (const [i, handout] of (book?.handouts ?? []).entries())
    out.push(
      journal(context, `journal:handout:${handout.key}`, handout.title, folders.handouts, i, [
        page(context, `page:handout:${handout.key}`, handout.title, paragraphs(handout.text), 0),
      ]),
    );
  return out;
}
