import { MAX_LEVEL } from '../levels.ts';
import { canKeepByCode, codeWords, myCode } from '../remote/table-code.ts';
import { serverSaved } from './evening-save.ts';
import { baseLevel, chosenLevel, partySizes } from '../party.ts';
import { groupWords, type Campaign, type Chapter, type Page } from '../data.ts';
import { h, icon, paragraphs, raw, store, type Html } from '../html.ts';
import { unsaved } from '../keep.ts';
import { evening, plural } from '../words.ts';
import { castButton, chip, dmText, minutes, plate, readAloud } from './cards.ts';
import {
  checkWays,
  eveningFacts,
  gainsAndRest,
  levelUp,
  puzzleCard,
  waysOf,
} from './evening-extras.ts';
import { local as localFight } from './fight-store.ts';
import { decisionFork, defeatFork, discoveryFork, refusalFork } from './forks.ts';
import { eveningOn, evenings, journalOf } from './journal.ts';
import { canHand, restButton } from './hand-ui.ts';
import type { Leaf, SpreadView } from './leaves.ts';
import { marksOf, pathNow } from './path.ts';
import { pathList, playedButton } from './path-ui.ts';
import { toldStory, toldTonight } from './told.ts';
import { whoPlays } from './who-ui.ts';
import { scenePlayed, script } from './script.ts';
import { storyPlace } from './back.ts';

/**
 * The story's spreads (docs/OFFLINE_TABLE_PLAN.md §2): the title page, the contents, and for every
 * evening its opening, its scenes and its ending. The left page is what the DM reads; the right
 * page is the table — the picture for the TV, the people, the roll, the fight.
 */
const chapterOf = (campaign: Campaign, n: number): Chapter | undefined =>
  campaign.chapters.find((c) => c.number === n);

const chapterMinutes = (chapter: Chapter): number =>
  chapter.pages.reduce((sum, page) => sum + (page.minutes ?? 0), 0);

export function titleSpread(campaign: Campaign, leaves: readonly Leaf[]): SpreadView {
  const brief = campaign.brief;
  const first = leaves.findIndex((l) => l.kind === 'chapter');
  const fact = (label: string, value: unknown) =>
    value === undefined || value === null || value === ''
      ? raw('')
      : h`<div class="fact"><dt>${label}</dt><dd>${typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value)}</dd></div>`;
  return {
    head: 'Начало',
    left: h`<div class="title-page">
      <span class="eyebrow">Книга мастера</span>
      <h1 class="book-title">${campaign.title}</h1>
      <p class="book-world">${campaign.world.worldName ?? ''}</p>
      ${groupWords(campaign) ? h`<p class="book-group">Группа игроков: <b>${groupWords(campaign)}</b></p>` : ''}
      <div class="ornament-rule"></div>
      ${paragraphs(brief.intent)}
      <dl class="facts compact">
        ${
          partySizes(campaign).length > 1
            ? h`<div class="fact"><dt>Игроков</dt><dd class="party-sizes" role="group" aria-label="Сколько игроков за столом">${partySizes(
                campaign,
              ).map(
                (n) =>
                  h`<button type="button" data-act="party" data-size="${n}" aria-pressed="${String(n === campaign.heroes.length)}">${n}</button>`,
              )}</dd></div>`
            : fact('Игроков', brief['partySize'])
        }
        ${whoPlays(campaign)}
        <div class="fact"><dt>Уровень героев</dt><dd class="level-step" role="group" aria-label="Уровень героев">
          <button type="button" data-act="level" data-delta="-1" aria-label="Уровень ниже" ${chosenLevel(campaign) <= baseLevel(campaign) ? 'disabled' : ''}>${icon('minus')}</button>
          <b>${chosenLevel(campaign)}</b>
          <button type="button" data-act="level" data-delta="1" aria-label="Уровень выше" ${chosenLevel(campaign) >= MAX_LEVEL ? 'disabled' : ''}>${icon('plus')}</button>
        </dd></div>
        ${fact('Возраст', campaign.audience)}
        ${fact('Длительность', brief.duration)}
      </dl>
      <h3>Перед первым вечером</h3>
      <ol class="steps">
        <li>Подключите телевизор вторым экраном и выведите заставку.</li>
        <li>Раздайте героев: страница «Герои», QR-код на телефон игрока.</li>
        <li>Скажите, чего в этой игре не будет (список справа).</li>
        <li>Откройте вечер первый: слева то, что вы читаете, справа то, что видит стол.</li>
      </ol>
      <div class="cast-row"><button type="button" class="cast is-wide is-quiet" data-act="go" data-to="${leaves.findIndex((l) => l.kind === 'reference' && l.rules === true)}">${icon('book')}<span>Ведёте впервые? Как вести игру</span></button></div>
    </div>`,
    right: h`<div class="stack">
      ${plate(campaign.cover, { kind: 'cover' }, 'Заставка кампании')}
      <div class="two-lists">
        ${brief.include?.length ? h`<section><h3>В игре есть</h3><ul class="ticks">${brief.include.map((x) => h`<li>${x}</li>`)}</ul></section>` : ''}
        ${brief.exclude?.length ? h`<section><h3>Чего не будет</h3><ul class="crosses">${brief.exclude.map((x) => h`<li>${x}</li>`)}</ul></section>` : ''}
      </div>
      ${brief.tone ? h`<section><h3>Тон</h3>${paragraphs(brief.tone)}</section>` : ''}
      <button type="button" class="primary" data-act="go" data-to="${first}">${icon('book')}<span>Открыть ${evening(1).toLowerCase()}</span></button>
      <a class="cast is-wide is-quiet print-link" href="#print-${campaign.id}">${icon('scroll')}<span>Напечатать листы героев и памятку</span></a>
    </div>`,
  };
}

export function contentsSpread(
  campaign: Campaign,
  leaves: readonly Leaf[],
  ribbonChapter: number | null,
): SpreadView {
  const at = (test: (l: Leaf) => boolean) => leaves.findIndex(test);
  const parts: [string, string, number][] = [
    ['Мир', 'Карта и места', at((l) => l.kind === 'world')],
    [
      'Люди',
      `${String(campaign.people.length)} ${plural(campaign.people.length, 'человек', 'человека', 'человек')} истории`,
      at((l) => l.kind === 'people'),
    ],
    ['Герои', 'Готовые герои для игроков', at((l) => l.kind === 'heroes')],
    [
      'Бои',
      `${String(campaign.encounters.length)} ${plural(campaign.encounters.length, 'бой', 'боя', 'боёв')} с картами`,
      at((l) => l.kind === 'fight'),
    ],
    [
      'Улики и раздатки',
      `${String(campaign.clues.length)} улик, ${String(campaign.handouts.length)} раздаток`,
      at((l) => l.kind === 'clues'),
    ],
    ['Справочник', 'Слухи, люди и места под рукой', at((l) => l.kind === 'reference')],
    [
      'Как вести игру',
      'Круг игры, бросок к20, бой за минуту, отдых',
      at((l) => l.kind === 'reference' && l.rules === true),
    ],
  ];
  return {
    head: 'Оглавление',
    left: h`<h2 class="page-title">Оглавление</h2>
      ${pathList(
        campaign,
        leaves,
        pathNow(campaign, ribbonChapter),
        ribbonChapter !== null,
        (n) => {
          const chapter = chapterOf(campaign, n);
          return chapter
            ? `${campaign.places[chapter.place]?.name ?? ''} · ${String(chapter.pages.length)} ${plural(chapter.pages.length, 'сцена', 'сцены', 'сцен')} · ≈${(chapterMinutes(chapter) / 60).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} ч`
            : '';
        },
      )}`,
    right: h`<h2 class="page-title">Части книги</h2>
      <ol class="toc parts">${parts.map(
        ([title, sub, index]) => h`<li><button type="button" data-act="go" data-to="${index}">
          <span class="toc-title">${title}</span><span class="toc-meta">${sub}</span><span class="toc-page">${index + 1}</span></button></li>`,
      )}</ol>
      <section class="legend"><h3>Как читать страницу</h3>
        <p><span class="aloud-swatch"></span> Рамка «Прочтите вслух» — текст для игроков, читайте как есть.</p>
        <p><span class="line">«Реплики»</span> — слова людей истории; <button type="button" class="ref person" tabindex="-1">имена</button> открывают карточку человека.</p>
        <p><b class="dc">Сл 12</b> — сложность проверки, её знаете только вы; <button type="button" class="ref roll" tabindex="-1">1к6</button> бросается одним касанием.</p>
        <p>${icon('cast')} «На ТВ» выводит картинку на телевизор; сам текст книги на экран не попадает никогда.</p>
      </section>`,
  };
}

export function chapterSpread(campaign: Campaign, n: number, leaves: readonly Leaf[]): SpreadView {
  const chapter = chapterOf(campaign, n);
  if (!chapter) return { head: '', left: raw(''), right: raw('') };
  const place = campaign.places[chapter.place];
  const people = chapter.people.map((key) => campaign.people.find((p) => p.key === key));
  const clues = campaign.clues.filter((c) => chapter.clues.includes(c.key));
  const handouts = campaign.handouts.filter((x) => chapter.handouts.includes(x.key));
  const fights = campaign.encounters.filter((e) => chapter.encounters.includes(e.key));
  const found = marksOf(campaign).found;
  const sceneIndex = (page: number) =>
    leaves.findIndex((l) => l.kind === 'scene' && l.chapter === n && l.page === page);
  // Where the table is in the evening's scenes (playtest 2026-12-09, finding 6).
  const here = storyPlace(campaign, leaves);
  return {
    head: `${evening(n)} · ${chapter.title}`,
    left: h`<span class="eyebrow">${evening(n)}</span>
      <h1 class="chapter-title">${chapter.title}</h1>
      <div class="goal"><span class="goal-label">${icon('flag')}Цель вечера</span><p>${chapter.goal}</p></div>
      ${eveningFacts(campaign, chapter)}
      ${readAloud(chapter.readAloud, 'Прочтите вслух в начале вечера')}
      ${
        chapter.steps?.length
          ? script(
              campaign,
              `${chapter.key}:opening`,
              chapter.steps,
              undefined,
              chapter.pages[0]?.title,
              'Конец вступления',
            )
          : ''
      }
      ${chapter.spotlight?.length ? h`<section><h3>Кому дать сыграть</h3><ul class="spotlight">${chapter.spotlight.map((s) => h`<li>${s}</li>`)}</ul></section>` : ''}`,
    right: h`<div class="stack">
      ${plate(place?.img, { kind: 'scene', place: chapter.place }, place?.name ?? '')}
      <div class="cast-row">${castButton({ kind: 'title', chapter: n }, 'Заголовок вечера на ТВ', 'is-wide')}${castButton({ kind: 'map', here: chapter.place }, 'Карта на ТВ', 'is-wide')}</div>
      <section><h3>Сцены вечера</h3><ol class="scene-list">${chapter.pages.map((page, index) => {
        const played = scenePlayed(campaign, page.key, page.steps ?? [], page.readAloud);
        const now = !played && sceneIndex(index) === here;
        return h`<li class="${played ? 'is-played' : now ? 'is-here' : ''}"><button type="button" data-act="go" data-to="${sceneIndex(index)}"><span>${page.title}${played ? h` <small class="scene-mark">${icon('check')}сыграна</small>` : now ? h` <small class="scene-mark">остановились здесь</small>` : ''}</span><span class="toc-meta">${minutes(page.minutes)}</span></button></li>`;
      })}</ol></section>
      ${people.length ? h`<section><h3>Люди вечера</h3><div class="chips">${people.map((p) => chip(p))}</div></section>` : ''}
      ${fights.length ? h`<section><h3>Бой</h3>${fights.map((f) => h`<button type="button" class="line-button" data-act="go-fight" data-key="${f.key}">${icon('sword')}<span>${f.title}</span></button>`)}</section>` : ''}
      ${clues.length ? h`<section><h3>Улики</h3><div class="chips">${clues.map((c) => h`<button type="button" class="tag${found.includes(c.key) ? ' is-found' : ''}" data-act="clue" data-key="${c.key}">${found.includes(c.key) ? icon('check') : ''}${c.name}</button>`)}</div></section>` : ''}
      ${handouts.length ? h`<section><h3>Раздатки</h3>${handouts.map((x) => h`<div class="line-button is-static">${icon('scroll')}<span>${x.title}</span>${castButton({ kind: 'handout', handout: x.key }, '', 'is-small')}</div>`)}</section>` : ''}
      ${puzzleCard(chapter)}
      <details class="dm-note"><summary>Что нужно знать мастеру</summary>${dmText(chapter.dmNote)}</details>
      ${refusalFork(campaign, n)}
    </div>`,
  };
}

/** A check's presses: the call on the TV by each way, the ask to a phone, the DM's own d20. */
function checkTools(page: Page, ways: ReturnType<typeof waysOf>): Html {
  if (!page.check) return raw('');
  return h`${ways.length > 1 ? checkWays(page.check) : ''}
    <div class="cast-row">
      ${ways.length === 1 ? checkWays(page.check) : ''}
      ${ways.length && canHand() ? h`<button type="button" class="cast is-wide is-quiet" data-act="ask-roll" data-ways="${JSON.stringify(ways.map((way) => way.check))}">${icon('people')}<span>Попросить бросок на телефоне</span></button>` : ''}
      <button type="button" class="cast is-wide is-quiet" data-act="roll" data-formula="1к20" data-label="${page.title}">${icon('lock')}<span>Бросить себе к20</span></button>
    </div>`;
}

export function sceneSpread(campaign: Campaign, n: number, index: number): SpreadView {
  const chapter = chapterOf(campaign, n);
  const page = chapter?.pages[index];
  if (!chapter || !page) return { head: '', left: raw(''), right: raw('') };
  const place = campaign.places[page.place];
  const present = (page.people ?? []).map((p) => campaign.people.find((x) => x.key === p.person));
  // One way to make the check: its difficulty in the heading. Several: each row says its own.
  const ways = waysOf(page.check);
  const option = ways.length > 1 ? undefined : page.check?.options?.[0];
  const fights = campaign.encounters.filter((e) => page.encounters?.includes(e.key));
  const clues = campaign.clues.filter(
    (c) => chapter.clues.includes(c.key) && c.place === page.place,
  );
  const found = marksOf(campaign).found;
  const handouts = campaign.handouts.filter((x) =>
    page.text.toLowerCase().includes(x.title.toLowerCase().slice(0, 14)),
  );
  return {
    head: `${evening(n)} · ${chapter.title}`,
    left: h`<span class="eyebrow">Сцена ${index + 1} из ${chapter.pages.length}${page.minutes ? ` · ${minutes(page.minutes)}` : ''}</span>
      <h2 class="scene-title">${page.title}</h2>
      ${
        page.steps?.length
          ? script(
              campaign,
              page.key,
              page.steps,
              page.readAloud,
              chapter.pages[index + 1]?.title ?? 'финал вечера',
              undefined,
              // The check's buttons where the DM reads «Бросок» (playtest 2026-12-09, finding 9).
              page.check && ways.length
                ? h`<div class="step-roll">${option?.dc ? h`<p class="step-dc">Сложность: <b class="dc">Сл&nbsp;${option.dc}</b></p>` : ''}${checkTools(page, ways)}
                    <p class="step-heard" role="status" hidden></p></div>`
                : undefined,
            )
          : h`${readAloud(page.readAloud)}
      <section class="how"><h3>Как вести сцену</h3>${dmText(page.text, page.people)}</section>
      ${page.choices?.length ? h`<section><h3>Что могут сделать герои</h3><ul class="choices">${page.choices.map((c) => h`<li>${c}</li>`)}</ul></section>` : ''}`
      }`,
    right: h`<div class="stack">
      ${plate(place?.img, { kind: 'scene', place: page.place }, place?.name ?? '')}
      ${present.length ? h`<section><h3>В сцене</h3><div class="chips">${present.map((p) => chip(p))}</div></section>` : ''}
      ${
        page.check
          ? h`<section class="check-card">
        <h3>${icon('dice')}Проверка${option?.dc ? h` · <b class="dc">Сл&nbsp;${option.dc}</b>` : ''}</h3>
        ${dmText(page.check.line)}
        ${checkTools(page, ways)}
        ${page.failForward ? h`<p class="fail"><b>Если провал.</b> ${page.failForward}</p>` : ''}
      </section>`
          : ''
      }
      ${fights.map((f) => {
        const fight = localFight(campaign, f);
        const label = fight.ended ? 'Итог боя' : fight.started ? 'Продолжить бой' : 'Начать бой';
        return h`<section class="fight-card"><h3>${icon('sword')}Бой: ${f.title}</h3>
        <p class="muted">${Object.values(f.foes)
          .map((foe) => foe.name)
          .join(', ')} · КД и хиты — на странице боя</p>
        <div class="cast-row"><button type="button" class="primary" data-act="${fight.ended ? 'go-fight' : 'start-fight'}" data-key="${f.key}">${icon('sword')}<span>${label}</span></button>
        <button type="button" class="cast is-wide is-quiet" data-act="go-fight" data-key="${f.key}">${icon('book')}<span>Страница боя</span></button></div>
        ${defeatFork(campaign, f.key)}</section>`;
      })}
      ${clues.length ? h`<section><h3>Улики здесь</h3><div class="chips">${clues.map((c) => h`<button type="button" class="tag${found.includes(c.key) ? ' is-found' : ''}" data-act="clue" data-key="${c.key}">${found.includes(c.key) ? icon('check') : ''}${c.name}</button>`)}</div></section>` : ''}
      ${handouts.length ? h`<section><h3>Раздатка</h3>${handouts.map((x) => h`<div class="line-button is-static">${icon('scroll')}<span>${x.title}</span>${castButton({ kind: 'handout', handout: x.key }, '', 'is-small')}</div>`)}</section>` : ''}
    </div>`,
  };
}

/**
 * On an evening's ending: the table's state saved to a file without going to the shelf (offline
 * Stage 1540), with what the file is for and when it was last made.
 */
/** The server's copy (offline Stage 1740): saved by itself at the evening's end where there is a code. */
function serverLine() {
  if (!canKeepByCode()) return '';
  const code = myCode();
  if (!code)
    return h`<p class="muted">Стол можно хранить и на сервере сайта под кодом: на полке — «Стол на сервере». Тогда в конце вечера он сохранится туда сам.</p>`;
  const at = serverSaved();
  return h`<p class="muted">Копия на сервере под кодом <b class="table-code">${codeWords(code)}</b> сохраняется сама, когда вы заканчиваете вечер.${at ? ` Последняя — ${new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : ''}</p>`;
}

function saveCard() {
  const saved = store.get<number>('meta:saved', 0);
  const last = saved
    ? `Последний файл — ${new Date(saved).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`
    : 'Файла ещё не было.';
  return h`<section class="save-card" data-unsaved="${String(unsaved())}"><h3>Сохранить стол</h3>
    <p>${unsaved() ? 'Стол изменился с последнего сохранения. ' : 'Стол сохранён. '}${last} Файл вернёт страницы, бои, журнал и копии героев, если браузер сотрёт данные или вы смените устройство.</p>
    <div class="cast-row"><button type="button" class="cast is-wide" data-act="save-state">${icon('flag')}<span>Сохранить состояние в файл</span></button></div>
    ${serverLine()}
  </section>`;
}

export function endingSpread(campaign: Campaign, n: number, leaves: readonly Leaf[]): SpreadView {
  const chapter = chapterOf(campaign, n);
  if (!chapter) return { head: '', left: raw(''), right: raw('') };
  const next = leaves.findIndex((l) => l.kind === 'chapter' && l.chapter === n + 1);
  // What the table may hear of its evening, and after the book's last one of the whole story
  // (offline Stage 1610).
  const lines = journalOf(campaign);
  const tonight = eveningOn(lines) ? toldTonight(campaign, evenings(lines).at(-1) ?? []) : null;
  const story = next < 0 && lines.length ? toldStory(campaign, lines) : null;
  return {
    head: `${evening(n)} · ${chapter.title}`,
    left: h`<span class="eyebrow">Конец вечера</span><h2 class="scene-title">Финал: ${chapter.title}</h2>
      ${
        chapter.ending
          ? chapter.steps?.length
            ? readAloud(chapter.ending, 'Прочтите вслух в конце вечера')
            : h`<section class="how">${dmText(chapter.ending)}</section>`
          : ''
      }
      ${chapter.consequences?.length ? h`<section><h3>Что из этого следует</h3><dl class="ifthen">${chapter.consequences.map((c) => h`<div><dt>${c.if}</dt><dd>${c.then}</dd></div>`)}</dl></section>` : ''}
      ${gainsAndRest(chapter)}
      ${levelUp(campaign, chapter)}`,
    right: h`<div class="stack">
      ${discoveryFork(campaign, n)}
      ${decisionFork(campaign, n)}
      ${chapter.guide?.length ? h`<section><h3>Если пошло иначе</h3>${chapter.guide.map((g) => h`<div class="guide"><b>${g.title}.</b> ${g.text}</div>`)}</section>` : ''}
      ${chapter.detour ? h`<section><h3>Мелочь на обратный путь</h3><p><b>${chapter.detour.choice}</b> ${chapter.detour.result}</p></section>` : ''}
      <section class="close-evening"><h3>Закрыть вечер</h3>
        <p>Выведите заставку, спросите у стола, что запомнилось, и заложите ленту — в следующий раз книга откроется здесь. «Закончить вечер» останавливает журнал и часы: дальше книгу можно читать заранее.</p>
        <div class="cast-row">${castButton({ kind: 'cover' }, 'Заставка на ТВ', 'is-wide')}
        ${tonight?.lines.length ? castButton(tonight, 'Итог вечера на ТВ', 'is-wide') : ''}
        ${story?.lines.length ? castButton(story, 'Конец истории на ТВ', 'is-wide') : ''}
        <button type="button" class="cast is-wide is-quiet" data-act="ribbon">${icon('ribbon')}<span>Заложить ленту</span></button>${playedButton(campaign, n)}
        ${restButton()}
        <button type="button" class="cast is-wide is-quiet" data-act="evening-end">${icon('check')}<span>Закончить вечер</span></button></div>
        ${next >= 0 ? h`<button type="button" class="primary" data-act="go" data-to="${next}">${icon('book')}<span>${evening(n + 1)}</span></button>` : ''}
      </section>
      ${saveCard()}
    </div>`,
  };
}
