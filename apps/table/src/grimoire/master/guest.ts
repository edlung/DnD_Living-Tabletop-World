import { figureName } from '../../short-names.ts';
import { BUILDS, CLASS, type Build } from '../../builds/builds.ts';
import { BUILD_WORDS, CLASS_WORDS } from '../../builds/names.ts';
import type { Campaign, Hero } from '../../data.ts';
import { activeFight, carryFight } from '../../dm/fight-store.ts';
import { copyOf } from '../../dm/hero-health.ts';
import { keepBelongings } from '../../dm/veterans.ts';
import { facesFor, faceName, faceRef, meetFaces, type Face, type FaceRef } from '../../faces.ts';
import { buildFor, CLASS_ORDER, hasMagic } from '../../hero-class.ts';
import { NAME_MAX } from '../../hero-names.ts';
import { h, raw, store, type Html } from '../../html.ts';
import { rowsOf } from '../../growth/store.ts';
import { freshTale, taleOf } from '../../growth/strangers.ts';
import { TALES } from '../../growth/tales.ts';
import { grownTo } from '../../risen.ts';
import {
  dropOwnHero,
  goneOwn,
  isOwn,
  keepOwnHero,
  MOST_AT_TABLE,
  ownAsHero,
  ownHeroes,
  takeBackOwn,
  type OwnHero,
} from '../../own-heroes.ts';
import { chosenLevel, seatAll } from '../../party.ts';
import { classLine } from '../../player/subclass.ts';
import { SPELLS, spellsOf } from '../../player/spells.ts';
import { ABOUT_MAX } from '../../remote/kept.ts';
import { bookOf } from '../../groups.ts';
import { wovenFor } from '../../studio/sheets.ts';
import { CLASSES, plural, WEAPONS } from '../../words.ts';
import { arched, face, ink, pageHead, picture, pressing, seal, word } from '../kit.ts';
import { cx } from '../view.ts';
import { keepTab, openAnew, type Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * «Свой герой» (ADR 0122): whoever the book does not know. The left page is who that is — a face, a
 * name, a few words; the right one what they can do and where they sit. The numbers come with the
 * class, so nobody has to know the rules to make a hero.
 */
export interface Guest {
  /** The hero whose page is written over, or null for a new one. */
  readonly key: string | null;
  name: string;
  about: string;
  build: string;
  /** The class was chosen by hand: another face does not change it any more. */
  chosen: boolean;
  face: FaceRef | null;
  /** The face was picked by hand: another choice of whose faces to show leaves it. */
  picked: boolean;
  /** So many faces lie open, and whose. */
  shown: number;
  who: 'all' | 'm' | 'f';
  /** Whose place the hero takes; '' for a seat of their own, null until it was thought of. */
  instead: string | null;
  /** «Отпустить» was pressed once. */
  off: boolean;
  /** What the hero's own story is about. */
  tale: string | null;
}
const FEW = 12;
const MORE = 24;

const blank = (): Guest => ({
  ...{ key: null, name: '', about: '', build: 'fighter-defender', chosen: false, face: null },
  picked: false,
  ...{ shown: FEW, who: 'all', instead: null, off: false, tale: null },
});

/** The page opened for a hero of the table's own, as they are now. */
function written(campaign: Campaign, hero: Hero, own: OwnHero): Guest {
  return {
    ...blank(),
    ...{ key: own.key, name: hero.name, build: own.build, chosen: true, face: own.face },
    picked: true,
    tale: taleOf(own).id,
    about: copyOf(campaign.id, own.key)?.state.about ?? '',
  };
}

const everyone = ({ campaign }: Desk): readonly Hero[] => campaign.roster ?? campaign.heroes;

/** What is being written lives on while the book is drawn anew (a phone gave its hero a name). */
const drafts = new Map<string, Guest>();
function guestOf(desk: Desk): Guest {
  const { id } = desk.campaign;
  const found = drafts.get(id) ?? blank();
  found.face ??= free(desk, found)[0]?.ref ?? null;
  found.tale ??= freshTale(ownHeroes(id));
  drafts.set(id, found);
  return found;
}

/** Faces nobody at this table has. */
function free(desk: Desk, guest: Guest): readonly Face[] {
  const { campaign } = desk;
  const taken = new Set(
    everyone(desk)
      .filter((hero) => hero.own?.key !== guest.key || !hero.own)
      .flatMap((hero) =>
        hero.own
          ? [faceName(hero.own.face)]
          : campaign.heroes.includes(hero)
            ? [faceName({ book: campaign.id.split('.')[0] ?? '', hero: hero.key })]
            : [],
      ),
  );
  const wanted = facesFor(campaign).filter(
    (one) => guest.who === 'all' || !one.gender || one.gender === guest.who,
  );
  const left = wanted.filter((one) => !taken.has(faceName(one.ref)));
  // A face from a book this shelf would not offer here is still the hero's own: it lies first.
  const known = asWas(desk, guest);
  const own = known?.own?.face;
  if (known && own && !left.some((one) => faceName(one.ref) === faceName(own)))
    left.unshift({ ref: own, name: known.name, title: '', src: desk.look.face(known.key) ?? '' });
  // Better a twin than nobody.
  return left.length ? left : wanted;
}

function faces(desk: Desk, guest: Guest): Html {
  const all = free(desk, guest);
  const has = guest.face ? faceName(guest.face) : '';
  return h`<h3>Лицо</h3><p class="words">${(
    [
      ['all', 'все'],
      ['m', 'мужчины'],
      ['f', 'женщины'],
    ] as const
  ).map(([who, name]) =>
    word({ act: 'g-guest-who', data: { who } }, name, guest.who === who),
  )}</p><ul class="faces-to-wear">${all.slice(0, guest.shown).map((one) => {
    const name = faceName(one.ref);
    return h`<li data-k="${name}"><button type="button" class="${cx(name === has && 'on')}" ${pressing({ act: 'g-guest-face', data: { face: name } })} aria-pressed="${String(name === has)}" aria-label="Лицо: ${one.name}${one.title ? `, «${one.title}»` : ''}" title="${one.title ? `«${one.title}»` : one.name}">${picture(one.src)}</button></li>`;
  })}</ul>${all.length > guest.shown ? h`<p class="words">${ink({ act: 'g-guest-more' }, 'Ещё лица', { mark: 'party' })}</p>` : ''}`;
}

/** The hero of an open sheet while their face is the one they came with. */
const asWas = (desk: Desk, guest: Guest): Hero | undefined =>
  everyone(desk).find(
    (hero) =>
      hero.own &&
      hero.own.key === guest.key &&
      guest.face &&
      faceName(hero.own.face) === faceName(guest.face),
  );

/** The face of the open draft as a picture: the one chosen, or an empty frame. */
function faceNow(desk: Desk, guest: Guest): string | null {
  const known = asWas(desk, guest);
  if (known) return desk.look.portrait(known.key);
  const at = guest.face ? faceName(guest.face) : '';
  const found = facesFor(desk.campaign).find((one) => faceName(one.ref) === at);
  return found?.src.replace(/\.t\.webp$/, '.webp') ?? null;
}

/** What the hero can do, by the class and the build, at the table's level. */
function deeds(campaign: Campaign, guest: Guest): Html {
  const made = ownAsHero(campaign, {
    ...{ key: 'own-0', name: guest.name, build: guest.build },
    face: guest.face ?? { book: '', hero: '' },
  });
  const { rises } = (guest.key ? copyOf(campaign.id, guest.key)?.state : null) ?? {};
  const { sheet } = grownTo(made, chosenLevel(campaign), rises);
  const arms = made.weapons.flatMap((w) => WEAPONS[w.id]?.name.toLowerCase() ?? []);
  const spells = spellsOf(sheet, made.spells).flatMap((x) => SPELLS[x.id]?.name ?? []);
  return h`<p class="guest-facts"><b>${classLine(sheet).replace(' · ', '. ')}.</b> Хиты\u00a0${sheet.hitPoints.max}, КД\u00a0${sheet.armorClass}, скорость\u00a0${sheet.speedFt}\u00a0футов. ${arms.length ? `В руках: ${arms.join(', ')}.` : ''} ${spells.length ? `Заклинаний: ${String(spells.length)}, среди них ${spells.slice(0, 3).join(', ')}.` : ''}</p>`;
}

function trades(campaign: Campaign, guest: Guest): Html {
  const magic = hasMagic(campaign);
  const now = BUILDS[guest.build]?.classId ?? 'fighter';
  const classes = CLASS_ORDER.filter((id) => magic || !CLASS[id].magicOnly);
  const builds = Object.entries(BUILDS).filter(([, build]) => build.classId === now);
  return h`<h3>Кем будет</h3><p class="words">${classes.map((id) =>
    word({ act: 'g-guest-class', data: { class: id } }, CLASSES[id] ?? id, id === now),
  )}</p><p class="soft">${CLASS_WORDS[now]}${!magic && CLASS[now].caster ? ' Но в этой истории магии нет, и заклинаний не будет.' : ''}</p>
    <p class="words"><b>Какой:</b> ${builds.map(([id]) => word({ act: 'g-guest-build', data: { build: id } }, BUILD_WORDS[id] ?? id, id === guest.build))}</p>${deeds(campaign, guest)}`;
}

/** What the hero's own story is about: it gives them two paths no book has written (ADR 0123). */
function story({ campaign }: Desk, guest: Guest): Html {
  const tale = TALES.find((one) => one.id === guest.tale) ?? TALES[0];
  const begun = guest.key && rowsOf(campaign).heroes[guest.key]?.deeds;
  return h`<h3>О чём история героя</h3><p class="words">${
    begun
      ? h`<b>${tale.name}</b>`
      : TALES.map((one) =>
          word({ act: 'g-guest-tale', data: { tale: one.id } }, one.name, one === tale),
        )
  }</p><p class="soft">${tale.about} ${begun ? 'Путь уже начат, и историю не сменить.' : 'Лучше спросить самого игрока: отсюда вырастет личный путь.'}</p>`;
}

/** A hero whose paths were written for this very book has no other story here (ADR 0126). */
const woven = ({ campaign }: Desk, guest: Guest): Html | null =>
  guest.face && wovenFor(guest.face, bookOf(campaign.id))
    ? h`<p class="soft">Личный путь этого героя написан для этой книги.</p>`
    : null;

/** Where the hero sits: a seat more, while there is one, or somebody's place. */
export function seatRow(desk: Desk, act: string, instead: string | null): Html {
  const { campaign, look } = desk;
  const sit = campaign.heroes;
  const room = sit.length < MOST_AT_TABLE;
  return h`<h3>Место</h3><div class="gather guest-seat"><p class="words">${room ? word({ act, data: { key: '' } }, 'ещё одно', instead === '') : ''}<b>${room ? 'или вместо:' : 'Вместо кого:'}</b></p>
    <ul class="who-list" style="--n:${sit.length}">${sit.map((hero) => h`<li data-k="${hero.key}"><button type="button" ${pressing({ act, data: { key: hero.key } })} aria-pressed="${String(instead === hero.key)}" aria-label="Вместо: ${hero.name}">${face(look.face(hero.key))}<b>${figureName(hero.name)}</b></button></li>`)}</ul></div>`;
}

export function guest(desk: Desk): Spread {
  const { campaign, look } = desk;
  const g = guestOf(desk);
  const sits = campaign.heroes.some((hero) => hero.key === g.key);
  return {
    left: h`<div class="card guest" data-k="guest-l">${pageHead(g.key ? 'Лист героя' : 'Свой герой', g.key ? '' : 'Для того, кто пришёл со своей задумкой, или когда героев книги не хватает. Бои книга пересчитает сама.')}
      <div class="shrine">${arched(look, faceNow(desk, g))}<div>
        <label class="guest-field"><span>Имя</span><input data-guest="name" data-k="guest-name" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" value="${g.name}" placeholder="Как зовут?" /></label>
        <p class="words">${ink({ act: 'g-guest-name' }, 'Подсказать', { mark: 'die' })}</p>
        <label class="guest-field"><span>Кто это</span><textarea data-own data-guest="about" data-k="guest-about" rows="3" maxlength="${ABOUT_MAX}" placeholder="Откуда герой, чего хочет, чего боится">${g.about}</textarea></label></div></div>
      ${faces(desk, g)}<p class="words only1">${ink({ act: 'g-side', data: { side: 'r' } }, 'Дальше: кем будет', { key: 'guest-on' })}</p></div>`,
    right: h`<div class="card guest" data-k="guest-r">${trades(campaign, g)}${campaign.growth ? (woven(desk, g) ?? story(desk, g)) : ''}${g.key ? '' : seatRow(desk, 'g-guest-seat', g.instead ?? (campaign.heroes.length < MOST_AT_TABLE ? '' : null))}
      <div class="do1">${seal({ act: 'g-guest-keep' }, g.key ? 'Записать' : 'Посадить за стол', g.key ? 'letter' : 'candle', { big: true, key: 'guest' })}</div>
      ${
        g.key
          ? h`<p class="words">${sits ? '' : ink({ act: 'party', data: { key: g.key } }, 'Вернуть за стол', { mark: 'party' })}${ink({ act: 'g-guest-off' }, g.off ? 'Точно отпустить?' : 'Отпустить героя')}</p>${g.off ? h`<p class="soft">Если герой только пропустит вечер, снимите его на «Сборе», и лист останется. Отпущенного можно вернуть, пока не отпустили другого.</p>` : ''}`
          : ''
      }</div>`,
  };
}

/** Everyone's first names, to give one to whoever has none. */
function nameFor(desk: Desk, guest: Guest): string {
  const gender =
    guest.who === 'all'
      ? facesFor(desk.campaign).find(
          (one) => guest.face && faceName(one.ref) === faceName(guest.face),
        )?.gender
      : guest.who;
  const used = new Set(everyone(desk).map((hero) => hero.name.split(' ')[0]));
  const names = facesFor(desk.campaign)
    .filter((one) => !gender || one.gender === gender)
    .map((one) => one.name.split(' ')[0] ?? '')
    .filter((name) => name.length > 2 && !used.has(name) && name !== guest.name);
  return names[Math.floor(Math.random() * names.length)] ?? '';
}

function keep(desk: Desk, guest: Guest, say: (text: string) => void): boolean {
  const { campaign } = desk;
  const name = guest.name.trim();
  if (!name) {
    say('Как зовут героя? Впишите имя на левой странице.');
    desk.ui.side = 'l';
    window.setTimeout(() => {
      document.querySelector<HTMLInputElement>('.grimoire [data-guest="name"]')?.focus();
    }, 0);
    return true;
  }
  const wears = guest.face ?? free(desk, guest)[0]?.ref;
  if (!wears) return false;
  const before = everyone(desk).find((hero) => hero.own?.key === guest.key && hero.own)?.own;
  const key = keepOwnHero(campaign.id, {
    ...{ name, build: guest.build, face: wears },
    ...(guest.tale ? { tale: guest.tale } : {}),
    ...(before ? { key: before.key } : {}),
    ...(before?.came ? { came: before.came } : {}),
    ...(before?.shield !== undefined && before.build === guest.build
      ? { shield: before.shield }
      : {}),
  });
  store.drop(`heroname:${campaign.id}:${key}`);
  if (!before) {
    const stay = campaign.heroes.map((hero) => hero.key).filter((x) => x !== guest.instead);
    seatAll({ ...campaign, roster: [...everyone(desk), { key } as Hero] }, [...stay, key]);
    carryFight(campaign, [...stay, key]);
  }
  // The phone is given its hero anew only when there is something new to give.
  const about = guest.about.trim();
  if (!before || about !== (copyOf(campaign.id, key)?.state.about ?? ''))
    keepBelongings(campaign, key, { about });
  drafts.delete(campaign.id);
  const count = campaign.heroes.length + (guest.instead ? 0 : 1);
  open(
    desk,
    key,
    before
      ? 'Лист героя переписан. Телефон игрока получит его сам.'
      : activeFight(campaign, null)
        ? `${name} за столом. В начатый бой героя вводит «Добавить бойца».`
        : `${name} за столом. Героев теперь ${String(count)}, бои пересчитаны.`,
    { wears, stay: before !== undefined },
  );
  return false;
}

/** The book opens anew on the hero's page: the party has changed. */
function open(
  desk: Desk,
  key: string | null,
  words: string,
  { wears, stay = true }: { readonly wears?: FaceRef; readonly stay?: boolean } = {},
): void {
  Object.assign(desk.ui, { tab: 'heroes', hero: key, side: 'r' });
  keepTab(desk.campaign.id, 'heroes', key);
  void meetFaces(wears ? [wears] : [])
    .catch(() => undefined)
    .then(() => {
      openAnew(words, stay);
    });
}

/** The presses of the page: true when the book is to be drawn again, null for another's press. */
export function pressGuest(
  desk: Desk,
  act: string,
  data: DOMStringMap,
  say: (text: string) => void,
): boolean | null {
  if (act !== 'g-guest' && !act.startsWith('g-guest-')) return null;
  const { ui, campaign } = desk;
  if (act === 'g-guest') {
    const hero = everyone(desk).find((x) => x.key === data['key']);
    const had = drafts.get(campaign.id);
    // A new hero half-way made is found as it was left.
    if (hero?.own) drafts.set(campaign.id, written(campaign, hero, hero.own));
    else if (had?.key) drafts.delete(campaign.id);
    Object.assign(ui, { tab: 'guest', tool: null, side: 'l' });
    return true;
  }
  const g = guestOf(desk);
  switch (act) {
    case 'g-guest-face': {
      g.face = faceRef(data['face'] ?? '');
      g.picked = true;
      const trade = facesFor(campaign).find((x) => faceName(x.ref) === data['face'])?.trade;
      if (!g.chosen && trade && (hasMagic(campaign) || !CLASS[trade as Build['classId']].magicOnly))
        g.build = buildFor(trade as Build['classId'], '');
      return true;
    }
    case 'g-guest-who':
      g.who = data['who'] === 'm' || data['who'] === 'f' ? data['who'] : 'all';
      g.shown = FEW;
      if (!g.picked) g.face = free(desk, g)[0]?.ref ?? g.face;
      return true;
    case 'g-guest-more':
      g.shown += MORE;
      return true;
    case 'g-guest-class':
      Object.assign(g, {
        build: buildFor((data['class'] ?? 'fighter') as Build['classId'], g.about),
        chosen: true,
      });
      return true;
    case 'g-guest-build':
      if (BUILDS[data['build'] ?? '']) Object.assign(g, { build: data['build'], chosen: true });
      return true;
    case 'g-guest-tale':
      g.tale = data['tale'] ?? null;
      return true;
    case 'g-guest-seat':
      g.instead = data['key'] ?? '';
      return true;
    case 'g-guest-name': {
      g.name = nameFor(desk, g) || g.name;
      const field = document.querySelector<HTMLInputElement>('.grimoire [data-guest="name"]');
      if (field) field.value = g.name;
      return false;
    }
    case 'g-guest-keep':
      if (!g.key && g.instead === null && campaign.heroes.length >= MOST_AT_TABLE) {
        say(
          `За столом уже ${String(MOST_AT_TABLE)} ${plural(MOST_AT_TABLE, 'герой', 'героя', 'героев')}. Выберите, вместо кого сядет новый.`,
        );
        return false;
      }
      return keep(desk, g, say);
    case 'g-guest-off': {
      if (!g.off || !g.key) {
        g.off = true;
        return true;
      }
      const key = g.key;
      const stay = campaign.heroes.map((hero) => hero.key).filter((x) => x !== key);
      dropOwnHero(campaign.id, key);
      // The seat goes with the hero; a table too small for the book is filled by the book.
      if (stay.length < campaign.heroes.length) {
        seatAll({ ...campaign, roster: everyone(desk).filter((x) => x.key !== key) }, stay);
        carryFight(campaign, stay);
      }
      drafts.delete(campaign.id);
      open(desk, null, 'Герой отпущен. Передумали? «Вернуть» ждёт под списком героев.');
      return false;
    }
    case 'g-guest-back': {
      const back = takeBackOwn(campaign.id);
      if (!back) return true;
      if (campaign.heroes.length < MOST_AT_TABLE) {
        const all = [...campaign.heroes.map((hero) => hero.key), back.key];
        seatAll({ ...campaign, roster: [...everyone(desk), { key: back.key } as Hero] }, all);
        carryFight(campaign, all);
      }
      open(desk, back.key, `${back.name} снова здесь.`, { wears: back.face });
      return false;
    }
    default:
      return false;
  }
}

/** What is typed is kept as it is typed: a press on a seal must not lose it. */
export function guestTyped({ campaign }: Desk, field: EventTarget | null): void {
  const draft = drafts.get(campaign.id);
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || !draft)
    return;
  const what = field.dataset['guest'];
  if (what === 'name') draft.name = field.value;
  if (what === 'about') draft.about = field.value;
}

/** The table's own heroes who do not play tonight, to be found again; and the two ways to one more. */
export function ownWays(desk: Desk, past: boolean, more: Html): Html {
  const rest = everyone(desk).filter(
    (hero) => isOwn(hero.key) && !desk.campaign.heroes.some((x) => x.key === hero.key),
  );
  const gone = goneOwn(desk.campaign.id);
  return h`${rest.length ? h`<p class="words"><b>Пропускают вечер:</b> ${rest.map((hero) => ink({ act: 'g-guest', data: { key: hero.key } }, hero.name, { key: `rest-${hero.key}` }))}</p>` : ''}<p class="words">${ink({ act: 'g-guest' }, 'Новый герой', { mark: 'quill', key: 'guest-new' })}${more}${gone ? ink({ act: 'g-guest-back' }, `Вернуть: ${gone.name}`, { mark: 'turn', key: 'guest-back' }) : ''}${past ? ink({ act: 'g-tab', data: { tab: 'past' } }, 'Герои из прошлой истории', { mark: 'party', key: 'past' }) : raw('')}</p>`;
}
