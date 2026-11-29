import type { ExportContent } from './content.ts';
import type { MarkdownPaths } from './markdown.ts';

/**
 * The Markdown pack's first file (docs/adr/0076-campaign-export.md §4): what the campaign is, its
 * heroes and its start, the turns of its story, its endings with their epilogues, the roads it can
 * take and the DM's pocket.
 */
const TRUTH: Readonly<Record<string, string>> = {
  true: 'правда',
  false: 'неправда',
  partial: 'отчасти правда',
};

const quote = (text: string | undefined): string =>
  text
    ? text
        .split(/\n+/u)
        .map((line) => `> ${line.trim()}`)
        .join('\n>\n')
    : '';
const bullets = (items: readonly string[]): string => items.map((item) => `- ${item}`).join('\n');
const field = (label: string, text: string | undefined): string =>
  text ? `**${label}:** ${text}` : '';

export function markdownBook(content: ExportContent, p: MarkdownPaths, file: string): string {
  const { campaign, variant, pkg, book } = content.source;
  const parts = [
    `# ${campaign.title}`,
    field('Жанр', `${campaign.genre} · ${campaign.audience}`),
    field('Отряд', `${String(variant.players)} — ${variant.label}`),
    campaign.pitch,
    field('Тон', campaign.tone),
    field('Длительность', campaign.duration),
    content.cover ? p.picture(file, content.cover, campaign.title) : '',
    '## Герои',
    bullets(content.heroes.map((hero) => p.link(file, 'hero', hero.key))),
    '## Вечера',
    bullets(
      (book?.chapters ?? []).map((c) =>
        p.link(file, 'chapter', c.key, `Вечер ${String(c.number)}. ${c.title}`),
      ),
    ),
    '## Начало',
    field('Мир', pkg.world.worldName),
    field(
      'Первое место',
      pkg.world.startLocation ? p.link(file, 'place', pkg.world.startLocation) : undefined,
    ),
    quote(pkg.world.opening),
    content.worldMap ? p.picture(file, content.worldMap, 'Карта мира') : '',
  ];
  if ((book?.twists ?? []).length > 0) {
    parts.push('## Повороты сюжета');
    for (const twist of book?.twists ?? [])
      parts.push(
        `### ${twist.title}`,
        field('Что кажется и что на деле', twist.turn),
        bullets(twist.seeds.map((seed) => `Посеять в вечер ${String(seed.chapter)}: ${seed.text}`)),
        field(`Раскрытие (вечер ${String(twist.reveal.chapter)})`, twist.reveal.text),
        field('Что меняется после', twist.after),
      );
  }
  if ((book?.endings ?? []).length > 0) {
    parts.push('## Финалы и эпилоги');
    for (const ending of book?.endings ?? [])
      parts.push(
        `### ${ending.title}`,
        field('Когда', ending.requires),
        field('Что выходит', ending.outcome),
        field('Цена', ending.cost),
        ending.epilogue ? `**Эпилог — прочтите вслух:**\n\n${quote(ending.epilogue)}` : '',
      );
  }
  const routes = book?.routes;
  if (routes)
    parts.push(
      '## Развилки кампании',
      field('Решение', routes.decision),
      field('Отказ', `${routes.refusal.choice} ${routes.refusal.ending}`),
      field(
        'Разгадка',
        `${routes.discovery.choice} ${routes.discovery.inference} ${routes.discovery.ending}`,
      ),
      field('Поражение', `${routes.defeat.cost} ${routes.defeat.stakes} ${routes.defeat.ending}`),
    );
  const pocket = book?.pocket;
  if (pocket)
    parts.push(
      '## Карман ведущего',
      '### Слухи',
      bullets(pocket.rumours.map((r) => `${r.text} — *${TRUTH[r.truth] ?? r.truth}.* ${r.note}`)),
      '### Места вне дороги',
      bullets(pocket.places.map((x) => `**${x.name}.** ${x.text}`)),
      '### Прохожие',
      bullets(pocket.people.map((x) => `**${x.name}.** ${x.look} ${x.line} ${x.knows}`)),
    );
  return `${parts.filter((part) => part !== '').join('\n\n')}\n`;
}
