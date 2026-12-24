import type { Hero } from '../../data.ts';
import { gaugeLine } from '../../dm/fight-gauge.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { lineOf } from '../../story/edit.ts';
import { MOST_FOES, type Line, type Night, type OwnBook, type Scene } from '../../story/types.ts';
import type { Strength } from '../../fight/balance.ts';
import { ABILITIES, ABILITY, evening, plural, signed, SKILLS } from '../../words.ts';
import { arched, hush, ink, pageHead, picture, pressing, seal, sign, word } from '../kit.ts';
import { bonusOf } from '../master/check.ts';
import { leafAt, type Desk } from '../master/desk.ts';
import { cx } from '../view.ts';
import { area, line as field } from './field.ts';
import { askLibrary, saidOf } from './library.ts';
import { picker } from './picker.ts';
import { leafOf, nightAt, sceneAt, WHERE } from './state.ts';

/** The right page under the pen: what the open line is about, or the place the scene is in (ADR 0124). */
const HARD: readonly (readonly [number, string])[] = [
  [10, 'легко'],
  [12, 'чуть сложнее'],
  [15, 'средне'],
  [18, 'сложно'],
  [20, 'трудно'],
];
const COMMON = [
  ...['perception', 'investigation', 'insight', 'athletics', 'acrobatics', 'stealth'],
  ...['persuasion', 'deception', 'intimidation', 'survival', 'arcana', 'medicine'],
];

function personPage(desk: Desk, book: OwnBook, key: string, into: string): Html {
  const person = book.people.find((x) => x.key === key);
  if (!person) return raw('');
  const at = `person:${key}`;
  return h`<div class="card wr" data-k="p-${key}"><div class="shrine">${arched(desk.look, desk.look.portrait(key))}<div>
      ${field(`${at}:name`, person.name, { label: 'Имя', seen: 'Как зовут', empty: 'Имя', extra: 'wr-title' })}
      ${area(`${at}:look`, person.look ?? '', { label: 'Как выглядит', seen: 'Как выглядит: прочтёте, когда войдёт', empty: 'Одна фраза, по которой его узнают', extra: 'wr-aloud' })}</div></div>
    ${area(`${at}:voice`, person.voice ?? '', { label: 'Голос', seen: 'Голос', empty: 'Как говорит: медленно, шёпотом, с присказкой', extra: 'wr-more' })}
    ${area(`${at}:want`, person.want ?? '', { label: 'Чего хочет', seen: 'Чего хочет', empty: 'Одно желание, из-за которого он здесь', extra: 'wr-more' })}
    ${area(`${at}:secret`, person.secret ?? '', { label: 'Скрывает', seen: 'Скрывает', empty: 'Чего не скажет сам', extra: 'wr-more' })}
    <p class="words">${into ? ink({ act: 'pen-pick', data: { what: 'person', into } }, 'Выбрать другое лицо', { mark: 'party' }) : ink({ act: 'pen-drop-person', data: { key } }, 'Убрать из истории')}</p></div>`;
}

/** The names of those who could do it, best first: a check nobody can pass is seen while it is written. */
function whoCan(heroes: readonly Hero[], one: Line): Html {
  const { trial } = one;
  if (!trial) return raw('');
  const way = {
    kind: trial.kind,
    ...(trial.kind === 'skill' ? { skill: trial.of } : { ability: trial.of }),
  };
  const best = heroes
    .map((hero) => ({ hero, bonus: bonusOf(hero, way) }))
    .sort((a, b) => b.bonus - a.bonus);
  return h`<p class="soft">У ваших героев: ${best.map(({ hero, bonus }) => `${hero.name.split(' ')[0] ?? ''} ${signed(bonus)}`).join(', ')}.</p>`;
}

function trialPage(desk: Desk, one: Line): Html {
  const trial = one.trial ?? { kind: 'skill' as const, of: 'perception', dc: 12 };
  const way = (kind: string, of: string, name: string) =>
    word(
      { act: 'pen-trial', data: { key: one.key, kind, of } },
      name,
      trial.kind === kind && trial.of === of,
    );
  const rest = Object.keys(SKILLS).filter((id) => !COMMON.includes(id));
  return h`<div class="card" data-k="trial-${one.key}">${pageHead('Проверка', 'За столом эта строка сама позовёт к броску: телефоны покажут кость, книга сравнит сумму.')}
    <h3>Что пригодится</h3><p class="words">${COMMON.map((id) => way('skill', id, SKILLS[id]?.name ?? ''))}</p>
    <details data-k="trial-more" ${COMMON.includes(trial.of) ? '' : 'open'}><summary>Другие умения, просто характеристика или спасбросок</summary>
      <p class="words">${rest.map((id) => way('skill', id, SKILLS[id]?.name ?? ''))}</p>
      <p class="words"><b>Характеристика.</b> ${ABILITIES.map((id) => way('ability', id, ABILITY[id].name))}</p>
      <p class="words"><b>Спасбросок.</b> ${ABILITIES.map((id) => way('save', id, ABILITY[id].name))}</p></details>
    <h3>Насколько трудно</h3><p class="words">${HARD.map(([dc, name]) => word({ act: 'pen-trial', data: { key: one.key, dc } }, h`${name} <small>${dc}</small>`, trial.dc === dc))}</p>
    ${whoCan(desk.campaign.heroes, one)}
    ${hush(h`<p>Сложность видите только вы. Напишите, что будет и при неудаче: история не должна вставать.</p>`)}</div>`;
}

const STRONG: readonly (readonly [Strength, string])[] = [
  ['light', 'стычка'],
  ['ordinary', 'обычный бой'],
  ['hard', 'тяжёлый бой'],
];
function warPage(desk: Desk, one: Line): Html {
  const war = one.war ?? { field: null, foes: [], strength: 'ordinary' as const };
  const at = `line:${one.key}`;
  const many = war.foes.reduce((sum, foe) => sum + foe.count, 0);
  const fight = desk.campaign.encounters.find((e) => e.key === one.key);
  const step = (foe: (typeof war.foes)[number], by: number, words: string, off: boolean) =>
    h`<button type="button" class="step" data-k="${by > 0 ? 'more' : 'less'}" ${pressing({ act: 'pen-foe', data: { key: one.key, foe: foe.key, by } })} aria-label="${words}: ${foe.name}" ${off ? 'disabled' : ''}>${by > 0 ? '+' : '−'}</button>`;
  return h`<div class="card brawl" data-k="war-${one.key}">${pageHead('Бой', 'Поле, противники и насколько трудно. Числа посчитаны под героев, которые сели за стол.')}
    <h3>Где</h3>${
      war.field
        ? h`<button type="button" class="wr-field-map" ${pressing({ act: 'pen-pick', data: { what: 'field', into: at } })}>${picture(war.field.map.thumb ?? war.field.map.src)}<span><b>${war.field.name}</b><small>Выбрать другое поле</small></span></button>`
        : h`<p class="words">${ink({ act: 'pen-pick', data: { what: 'field', into: at } }, 'Выбрать поле боя', { mark: 'eye', extra: 'main', key: 'field' })}</p>`
    }
    <h3>С кем</h3>${
      war.foes.length
        ? h`<ul class="brawlers wr-foes">${war.foes.map(
            (foe) =>
              h`<li class="on" data-k="foe-${foe.key}">${picture(foe.token?.src)}<span><input data-own data-pen-foe="${one.key}/${foe.key}" value="${foe.name}" maxlength="40" autocomplete="off" aria-label="Как зовут: ${foe.name}" /></span>${step(foe, -1, 'Меньше', false)}<output>${foe.count}</output>${step(foe, 1, 'Больше', many >= MOST_FOES)}</li>`,
          )}</ul>`
        : ''
    }
    <p class="words">${many < MOST_FOES ? ink({ act: 'pen-pick', data: { what: 'foe', into: at } }, war.foes.length ? 'Добавить противника' : 'Выбрать противника', { mark: 'swords', extra: war.foes.length ? '' : 'main', key: 'foe' }) : h`<span class="soft">Восемь фигур: больше на поле не ставят.</span>`}</p>
    <h3>Насколько трудно</h3><p class="words">${STRONG.map(([strength, name]) => word({ act: 'pen-strength', data: { key: one.key, strength } }, name, strength === war.strength))}</p>
    ${fight ? hush(gaugeLine(desk.campaign, fight)) : h`<p class="soft">Когда будут поле и хотя бы один противник, книга скажет, чего ждать от этого боя.</p>`}</div>`;
}

const letterPage = (one: Line): Html =>
  h`<div class="card" data-k="letter-${one.key}">${pageHead('Письмо', 'Таким оно ляжет на стол или придёт на телефон героя.')}<article class="note">${one.name ? h`<h3>${one.name}</h3>` : ''}${one.text ? paragraphs(one.text) : h`<p class="soft">Здесь появится текст.</p>`}</article></div>`;

/** The place the scene is in: its picture, its name in this story, what is there. */
function placePage(desk: Desk, book: OwnBook, key: string, into: string): Html {
  const place = book.places.find((x) => x.key === key);
  if (!place)
    return h`<div class="card" data-k="noplace">${pageHead('Где это происходит', 'Начните с картины: по ней пишутся и слова.')}${picture(desk.look.margin('g-scribe'), 'margin1')}
      <div class="how"><div class="do1">${seal({ act: 'pen-pick', data: { what: 'place', into } }, 'Выбрать место', 'eye', { big: true, key: 'place' })}</div>
      <p class="soft">В библиотеке больше пятисот нарисованных мест: таверны, леса, башни, корабли. Столу картину покажете одним нажатием.</p></div></div>`;
  const said = place.description ? undefined : saidOf(place.img?.src);
  return h`<div class="card wr" data-k="pl-${key}"><figure class="plate" data-k="plate">${picture(place.img?.src)}</figure>
    ${field(`place:${key}:name`, place.name, { label: 'Название места', empty: 'Как называется это место', extra: 'wr-title' })}
    ${area(`place:${key}:description`, place.description, { label: 'Что здесь есть', seen: 'Что здесь есть: для вас', empty: 'Выходы, люди, странности. Столу эти слова не видны.', extra: 'wr-more' })}
    <p class="words">${ink({ act: 'pen-pick', data: { what: 'place', into: `place:${key}:img` } }, 'Сменить картину', { mark: 'eye', key: 'repaint' })}${into ? ink({ act: 'pen-pick', data: { what: 'place', into } }, 'Другое место', { mark: 'steps', key: 'elsewhere' }) : ink({ act: 'pen-drop-place', data: { key } }, 'Убрать из истории')}${said?.description ? ink({ act: 'pen-said', data: { key } }, 'Взять слова книги, из которой картина', { mark: 'quill' }) : ''}</p></div>`;
}

/** The evening's own page: what it is made of. */
function nightPage(desk: Desk, book: OwnBook, night: Night, n: number): Html {
  const last = n === book.nights.length;
  return h`<div class="card" data-k="night-${night.key}">${pageHead('Из чего этот вечер', 'Вечеру хватает трёх сцен: беда приходит к героям, дорога или поиски, последний разговор или бой.', evening(n))}
    <ol class="wr-scenes">${night.scenes.map((scene, i) => sceneRow(desk, book, scene, i, night.scenes.length))}</ol>
    <p class="words">${ink({ act: 'pen-scene', data: { after: night.scenes.at(-1)?.key ?? '', night: night.key } }, 'Добавить сцену', { mark: 'quill', extra: 'main', key: 'scene' })}${last ? ink({ act: 'pen-night' }, 'Следующий вечер', { mark: 'candle', key: 'night' }) : ''}${book.nights.length > 1 ? ink({ act: 'pen-drop-night', data: { key: night.key } }, 'Убрать этот вечер') : ''}</p></div>`;
}
export function sceneRow(desk: Desk, book: OwnBook, scene: Scene, i: number, all: number): Html {
  const to = leafOf(desk, book, scene.key);
  const place = book.places.find((x) => x.key === scene.place);
  const name = scene.title || `Сцена ${String(i + 1)}`;
  const count = scene.lines.length;
  const move = (by: number, words: string, mark: string, off: boolean) =>
    h`<button type="button" data-k="${mark}" ${pressing({ act: 'pen-scene-move', data: { key: scene.key, by } })} aria-label="${words}: ${name}" title="${words}" ${off ? 'disabled' : ''}>${mark}</button>`;
  return h`<li data-k="${scene.key}"><button type="button" class="wr-go" ${pressing({ act: 'pen-go', data: { to } })}>${place?.img ? picture(place.img.thumb ?? place.img.src) : h`<i class="wr-noplace">${sign('eye')}</i>`}<span><b>${name}</b><small>${[place?.name ?? 'место не выбрано', count ? `${String(count)} ${plural(count, 'строка', 'строки', 'строк')}` : 'пока пусто'].join(', ')}</small></span></button><span class="wr-tools">${move(-1, 'Раньше', '↑', i === 0)}${move(1, 'Позже', '↓', i === all - 1)}</span></li>`;
}

function endPage(book: OwnBook, night: Night, n: number): Html {
  const last = n === book.nights.length;
  return h`<div class="card" data-k="end-${night.key}">${pageHead('Когда вечер сыгран', 'Книга сама положит на стол лист о том, что было, и сохранит страницу.')}<div class="how">
    <p>Здесь за столом запишете, чем кончилось: по этим словам следующий вечер напомнит, где остановились.</p>
    ${last ? h`<div class="do1">${seal({ act: 'pen-night' }, 'Начать следующий вечер', 'candle', { big: true, key: 'night' })}</div>` : ''}</div></div>`;
}

export function beside(desk: Desk, book: OwnBook, draw: () => void): Html {
  const { pen } = desk.ui;
  if (pen?.pick) {
    askLibrary(draw);
    return picker(book, pen.pick);
  }
  const leaf = leafAt(desk);
  const night = nightAt(desk, book);
  const scene = sceneAt(desk, book);
  const open = pen?.line ? lineOf(book, pen.line) : undefined;
  if (scene && open && scene.lines.includes(open)) {
    if (open.kind === 'say' && open.person)
      return personPage(desk, book, open.person, `line:${open.key}:person`);
    if (open.kind === 'roll') return trialPage(desk, open);
    if (open.kind === 'fight') return warPage(desk, open);
    if (open.kind === 'letter') return letterPage(open);
  }
  if (scene) return placePage(desk, book, scene.place, `scene:${scene.key}:place`);
  if (!night || !('chapter' in leaf)) return raw('');
  if (pen?.line === WHERE && leaf.kind === 'chapter' && night.place)
    return placePage(desk, book, night.place, `night:${night.key}:place`);
  return leaf.kind === 'ending'
    ? endPage(book, night, leaf.chapter)
    : nightPage(desk, book, night, leaf.chapter);
}
export { personPage, placePage };

/** The seals under the pen: laid down, a new scene; on the other pages, the way back to the scene. */
export function penSeals(desk: Desk, book: OwnBook, extra = ''): Html {
  const night = nightAt(desk, book);
  const scene = sceneAt(desk, book);
  const down = seal({ act: 'pen-down' }, 'Читать', 'eye', { key: 'down' });
  if (desk.ui.tab !== 'story')
    return h`<div class="${cx('seals', 'are-pen', extra)}">${down}${seal({ act: 'g-tab', data: { tab: 'story' } }, 'К сцене', 'candle', { key: 'scene' })}</div>`;
  return h`<div class="${cx('seals', 'are-pen', extra)}">${down}${
    night
      ? seal(
          {
            act: 'pen-scene',
            data: { night: night.key, after: (scene ?? night.scenes.at(-1))?.key ?? '' },
          },
          'Новая сцена',
          'letter',
          { key: 'scene' },
        )
      : ''
  }</div>`;
}
