import { BUILDS, CLASS, type Build } from '../../builds/builds.ts';
import { BUILD_WORDS, CLASS_WORDS } from '../../builds/names.ts';
import type { Campaign } from '../../data.ts';
import { buildFor, CLASS_ORDER, hasMagic } from '../../hero-class.ts';
import { NAME_MAX } from '../../hero-names.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { ownAsHero } from '../../own-heroes.ts';
import { ABOUT_MAX } from '../../remote/kept.ts';
import {
  madeSoFar,
  playerDoes,
  StudioError,
  writeDown,
  type By,
  type Made,
  type Who,
} from '../../studio/link.ts';
import { tryPicture } from '../../studio/sheets.ts';
import { isBusy, jobWords, tradeWords, troubleWords } from '../../studio/words.ts';
import { CLASSES, WEAPONS } from '../../words.ts';
import { arched, face, picture, pressing, seal, word } from '../kit.ts';
import { lookOf } from '../look.ts';
import { cx, growNote, markMore, patch, watchScroll } from '../view.ts';

/**
 * «Мой герой» (ADR 0126): the player makes a hero of their own on the phone, in four pages of the sheet to
 * come: who it is, the portrait, the story, and the master's hands. What is written is kept on
 * the device as it is typed and at the studio with every press, so a phone put away loses nothing.
 */
type Page = 'who' | 'portrait' | 'story' | 'hand';
const PAGES: readonly (readonly [Page, string])[] = [
  ['who', 'Кто'],
  ['portrait', 'Портрет'],
  ['story', 'История'],
  ['hand', 'Мастеру'],
];
const LOOK_MAX = 600;
const STORY_MAX = 2600;
const BUSY_MS = 2500;
const WAIT_MS = 6000;

interface Draft {
  /** «Она» or «он» is the player's to say: taken for granted, a grey fisherman was painted as a woman. */
  who: Omit<{ -readonly [K in keyof Who]: Who[K] }, 'gender'> & { gender: Who['gender'] | null };
  page: Page;
  about: string;
  story: string;
  /** The writing the words came from, by its hour: another one takes their place, a late answer never does. */
  of: string;
}
const draftKey = (id: string): string => `ltw-studio-draft:${id}`;

/** The last story that was written, or '' while there is none to tell it by. */
const writing = ({ jobs, story }: Made): string =>
  story && jobs.story?.state === 'done' ? String(jobs.story.at) : '';

function draftOf(made: Made): Draft {
  const fresh: Draft = {
    who: {
      ...{
        name: '',
        gender: null,
        build: 'fighter-defender',
        trade: '',
        look: '',
        idea: '',
        tie: '',
      },
      ...made.who,
    },
    ...{ page: 'who', about: made.story?.about ?? '', story: made.story?.story ?? '' },
    of: writing(made),
  };
  try {
    const kept = JSON.parse(
      localStorage.getItem(draftKey(made.id)) ?? 'null',
    ) as Partial<Draft> | null;
    if (!kept || made.stand !== 'making') return fresh;
    const who = { ...fresh.who, ...kept.who };
    return {
      ...fresh,
      who: BUILDS[who.build] ? who : { ...who, build: fresh.who.build },
      page: PAGES.some(([page]) => page === kept.page) ? (kept.page ?? 'who') : 'who',
      // Words mended here come before those at the studio, while the story is the same one.
      ...((!fresh.of || kept.of === fresh.of) && kept.story && kept.about
        ? { about: kept.about, story: kept.story }
        : {}),
    };
  } catch {
    return fresh;
  }
}

/** What the sheet will put in the hero's hands in this very book: the painter must not invent a sword. */
function inHands(campaign: Campaign, build: string): string {
  const { weapons, sheet } = ownAsHero(campaign, {
    ...{ key: 'own-0', name: '', build },
    face: { book: '', hero: '' },
  });
  // A book without arms gives its heroes a staff for the rules' sake; nobody there is seen with one.
  const names = sheet.plain ? [] : weapons.flatMap((w) => WEAPONS[w.id]?.name.toLowerCase() ?? []);
  return names.length ? `. Из оружия: ${names.join(', ')}` : '. Оружия в этой истории не носят';
}

export function mountMaker(host: HTMLElement, campaign: Campaign, first: Made, by: By): () => void {
  let made = first;
  const draft = draftOf(made);
  const look = lookOf(campaign);
  let trouble = '';
  /** A press that waits for its answer. */
  let sending = false;
  let gone = false;

  const keep = () => {
    try {
      localStorage.setItem(draftKey(made.id), JSON.stringify(draft));
    } catch {
      // The studio has what was sent.
    }
  };
  /** Named, and spoken of as «она» or «он»: before that nothing is asked of the studio. */
  const met = (): boolean => draft.who.name.trim() !== '' && draft.who.gender !== null;
  const own = made.stand === 'making';
  if (!own) draft.page = 'hand';

  // ---- The pages ----

  const note = (words: string, busy = false): Html =>
    words
      ? h`<p class="${cx('maker-note', busy && 'is-busy')}" data-k="note" role="status">${words}</p>`
      : raw('');
  const field = (name: keyof Who, label: string, rows: number, hint: string): Html =>
    h`<label class="guest-field" data-k="f-${name}"><span>${label}</span><textarea data-own data-who="${name}" rows="${rows}" maxlength="${LOOK_MAX}" placeholder="${hint}">${draft.who[name]}</textarea></label>`;

  const whoPage = (): Html => {
    const magic = hasMagic(campaign);
    const now = BUILDS[draft.who.build]?.classId ?? 'fighter';
    const classes = CLASS_ORDER.filter((id) => magic || !CLASS[id].magicOnly);
    const builds = Object.entries(BUILDS).filter(([, build]) => build.classId === now);
    return h`<h2>Кто ваш герой</h2>
      <label class="guest-field" data-k="f-name"><span>Имя</span><input data-own data-who="name" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${draft.who.name}" placeholder="Как зовут?" /></label>
      <p class="words" role="group" aria-label="О герое говорят"><b>О герое говорят:</b> ${word({ act: 'm-gender', data: { to: 'f' } }, 'она', draft.who.gender === 'f')}${word({ act: 'm-gender', data: { to: 'm' } }, 'он', draft.who.gender === 'm')}</p>
      ${draft.who.gender ? '' : h`<p class="soft" data-k="spoken">Выберите: по этому слову пишут портрет и историю.</p>`}
      <h3>Что умеет</h3><p class="words">${classes.map((id) => word({ act: 'm-class', data: { to: id } }, CLASSES[id] ?? id, id === now))}</p>
      <p class="soft">${CLASS_WORDS[now]}${!magic && CLASS[now].caster ? ' Но в этой истории магии нет, и заклинаний не будет.' : ''}</p>
      <p class="words"><b>Какой:</b> ${builds.map(([id]) => word({ act: 'm-build', data: { to: id } }, BUILD_WORDS[id] ?? id, id === draft.who.build))}</p>
      <div class="do1">${seal({ act: 'm-page', data: { to: 'portrait' } }, 'Дальше: портрет', 'eye', { big: true, off: !met() })}</div>
      ${met() ? '' : h`<p class="soft">${draft.who.name.trim() ? 'Осталось выбрать: «она» или «он».' : 'Сначала дайте герою имя.'}</p>`}`;
  };

  const portraitPage = (): Html => {
    const job = made.jobs.portrait;
    const busy = job?.state === 'busy';
    const left = made.left.portrait ?? 0;
    const shown = made.chosen;
    const ready = met() && draft.who.look.trim().length >= 10;
    const words = field(
      'look',
      'Как герой выглядит',
      3,
      'Возраст, лицо, волосы, одежда, вещь, с которой не расстаётся',
    );
    const paint = (name: string) =>
      busy || !left
        ? ''
        : seal({ act: 'm-paint' }, name, 'eye', { big: true, off: !ready || sending });
    const waiting = note(jobWords('portrait', job), busy);
    if (shown === null)
      return h`<h2>Портрет</h2>${words}${waiting}<div class="do1">${paint('Написать портрет')}</div>
        <p class="soft">${ready ? `Художник пишет героя в красках этой книги. Попыток осталось: ${String(left)}.` : met() ? 'Расскажите о внешности хотя бы одной фразой. Героя узнают по мелочам: шрам, шапка, чужая брошь.' : 'Сначала закладка «Кто»: имя, «она» или «он».'}</p>`;
    return h`<h2>Портрет</h2><div class="maker-shrine" data-k="shrine">${arched(look, tryPicture(made.id, shown).src)}</div>
      ${
        made.portraits.length > 1
          ? h`<ul class="faces-to-wear" aria-label="Какой портрет ваш">${made.portraits.map((n) => h`<li data-k="p${n}"><button type="button" class="${cx(n === shown && 'on')}" ${pressing({ act: 'm-choose', data: { n } })} aria-pressed="${String(n === shown)}" aria-label="Портрет ${n}">${picture(tryPicture(made.id, n).thumb)}</button></li>`)}</ul>`
          : ''
      }
      ${waiting}
      <div class="do1">${seal({ act: 'm-page', data: { to: 'story' } }, 'Дальше: история', 'letter', { big: true, off: busy })}</div>
      <h3>${left ? 'Не похож?' : 'Как вы его описали'}</h3>${words}<div class="do1">${paint('Написать другой')}</div>
      <p class="soft">${left ? `Поправьте слова и попросите ещё раз, прежний портрет останется. Попыток осталось: ${String(left)}.` : 'Попытки кончились, выберите из написанных.'}</p>`;
  };

  const tieRow = (): Html =>
    made.ties.length
      ? h`<h3>Кого или что герой знает</h3><ul class="maker-ties">${[
          { key: '', name: 'пусть решит книга', kind: 'place' as const },
          ...made.ties,
        ].map(({ key, name, kind }) => {
          const on = draft.who.tie === key;
          const src = kind === 'person' ? look.face(key) : null;
          return h`<li data-k="t-${key}"><button type="button" class="${cx(on && 'on')}" ${pressing({ act: 'm-tie', data: { to: key } })} aria-pressed="${String(on)}">${src ? face(src) : ''}<span>${name}</span></button></li>`;
        })}</ul>`
      : raw('');

  const storyPage = (): Html => {
    const job = made.jobs.story;
    const busy = job?.state === 'busy';
    const left = made.left.story ?? 0;
    const tie = made.ties.find((x) => x.key === made.story?.tie);
    const tell = (name: string) =>
      busy || !left
        ? ''
        : h`<div class="do1">${seal({ act: 'm-tell' }, name, 'letter', { big: true, off: sending || !met() })}</div>${met() ? '' : h`<p class="soft">Сначала закладка «Кто»: имя, «она» или «он».</p>`}`;
    const idea = h`${field('idea', 'Ваша задумка', 3, 'Откуда герой, чего хочет, чего боится, что натворил')}${tieRow()}`;
    const waiting = note(jobWords('story', job), busy);
    if (!made.story || busy)
      return h`<h2>История</h2>${busy ? waiting : ''}${idea}${busy ? '' : waiting}${tell('Написать историю')}
        <p class="soft">${left && !busy ? `Попыток осталось: ${String(left)}. ` : ''}Историю прочтут мастер и весь стол.</p>`;
    return h`<h2>История</h2>${waiting}
      <section class="maker-told" data-k="told"><p class="soft">Правьте как хотите: последнее слово за вами.${tie ? ` Книга связала героя ${tie.kind === 'person' ? 'вот с кем' : 'вот с чем'}: ${tie.name}.` : ''}</p>
      <label class="guest-field" data-k="w-about"><span>Коротко, для листа</span><textarea data-own data-words="about" rows="3" maxlength="${ABOUT_MAX}">${draft.about}</textarea></label>
      <label class="guest-field" data-k="w-story"><span>История</span><textarea data-own data-words="story" rows="10" maxlength="${STORY_MAX}">${draft.story}</textarea></label></section>
      <div class="do1">${seal({ act: 'm-page', data: { to: 'hand' } }, 'Дальше: к мастеру', 'candle', { big: true })}</div>
      ${left ? h`<h3>Не то?</h3>${idea}${tell('Написать иначе')}<p class="soft">Новая история займёт место этой. Попыток осталось: ${String(left)}.</p>` : ''}`;
  };

  const handPage = (): Html => {
    const { chosen, story, stand } = made;
    const card = h`${chosen === null ? '' : h`<div class="maker-shrine is-small" data-k="shrine">${arched(look, tryPicture(made.id, chosen).src)}</div>`}<h2>${draft.who.name || 'Ваш герой'}</h2><p>${tradeWords(draft.who.build)}</p>`;
    if (stand !== 'making')
      return h`${card}${note(
        stand === 'offered'
          ? 'Герой у мастера. Как только он сядет за стол, здесь откроется его лист.'
          : 'Мастер принял героя. Книга пишет ему место в истории, лист откроется сам.',
        true,
      )}<div class="maker-read">${paragraphs(story?.story)}</div>`;
    const missing = [
      ...(draft.who.name.trim() ? [] : ['имя']),
      ...(draft.who.gender ? [] : ['«она» или «он»']),
      ...(chosen === null ? ['портрет'] : []),
      ...(story ? [] : ['история']),
    ];
    return h`${card}
      ${made.word ? h`<div class="maker-word" data-k="word"><b>Мастер вернул героя</b><p>${made.word}</p></div>` : ''}
      ${missing.length ? h`<p>Ещё нужно: ${missing.join(', ')}.</p>` : h`<p>${draft.about}</p>`}
      <div class="do1">${seal({ act: 'm-offer' }, 'Отдать мастеру', 'candle', { big: true, off: missing.length > 0 || isBusy(made) || sending })}</div>
      <p class="soft">Мастер прочтёт историю и посадит героя за стол. До этого он может вернуть героя с просьбой что-нибудь поправить.</p>`;
  };

  const DRAWN: Readonly<Record<Page, () => Html>> = {
    who: whoPage,
    portrait: portraitPage,
    story: storyPage,
    hand: handPage,
  };
  host.innerHTML =
    h`<div class="player maker"><header class="maker-head"><p>${campaign.title}</p><h1>Мой герой</h1></header><div class="maker-body"></div></div>`.text;
  const body = host.querySelector<HTMLElement>('.maker-body');
  const draw = () => {
    if (!body || gone) return;
    const making = made.stand === 'making';
    patch(
      body,
      h`<nav class="p-tabs" data-k="tabs" aria-label="Мой герой" ${making ? '' : 'hidden'}>${PAGES.map(([page, name]) => h`<button type="button" data-k="tab-${page}" class="${cx(page === draft.page && 'on')}" ${pressing({ act: 'm-page', data: { to: page } })} aria-pressed="${String(page === draft.page)}">${name}</button>`)}</nav>
      <div class="sheet scroll" data-k="sheet" tabindex="0" role="region" aria-label="${PAGES.find(([page]) => page === draft.page)?.[1] ?? ''}"><section class="maker-page" data-k="page-${draft.page}">${trouble ? h`<p class="maker-note is-bad" data-k="trouble" role="alert">${trouble}</p>` : ''}${DRAWN[draft.page]()}</section></div>`,
    );
    for (const area of body.querySelectorAll('textarea')) growNote(area);
    markMore(host);
  };

  // ---- What is asked of the studio ----

  const learn = (next: Made) => {
    const written = writing(next);
    // Another story was written: its words take the place of the last one's.
    if (next.story && written && written !== draft.of) {
      Object.assign(draft, { about: next.story.about, story: next.story.story, of: written });
      for (const name of ['about', 'story'] as const) {
        const area = host.querySelector<HTMLTextAreaElement>(`[data-words="${name}"]`);
        if (area) area.value = draft[name];
      }
    }
    const moved = next.stand !== made.stand;
    if (moved) draft.page = 'hand';
    made = next;
    keep();
    if (made.stand === 'seated' && made.seat) {
      try {
        localStorage.removeItem(draftKey(made.id));
      } catch {
        // Nothing of it matters any more.
      }
      location.hash = made.seat;
    } else if (moved) window.setTimeout(() => host.querySelector('.sheet')?.scrollTo(0, 0), 0);
  };
  const ask = async (work: () => Promise<Made>): Promise<boolean> => {
    if (sending) return false;
    sending = true;
    trouble = '';
    draw();
    try {
      learn(await work());
      return true;
    } catch (error) {
      trouble = troubleWords(error instanceof StudioError ? error.status : -1);
      return false;
    } finally {
      sending = false;
      draw();
    }
  };
  /** The words as they stand: sent before anything is made of them. */
  const sent = async (): Promise<Made> => {
    const { who, about, story } = draft;
    const { gender } = who;
    if (!gender) throw new Error('maker: she or he?');
    const mended =
      made.story &&
      about.trim() &&
      story.trim() &&
      (about !== made.story.about || story !== made.story.story);
    return writeDown(made.id, by, {
      who: { ...who, gender, trade: `${tradeWords(who.build)}${inHands(campaign, who.build)}` },
      ...(mended ? { story: { about, story } } : {}),
    });
  };
  const make = (what: 'portrait' | 'story' | 'offer') =>
    ask(async () => {
      learn(await sent());
      return playerDoes(made.id, by, what);
    });

  const go = (page: Page) => {
    draft.page = page;
    trouble = '';
    keep();
    draw();
    host.querySelector('.sheet')?.scrollTo(0, 0);
    // Whatever was typed is safe at the studio too, whichever page is opened next.
    if (made.stand === 'making' && met() && !sending)
      void sent().then(
        (next) => {
          learn(next);
          draw();
        },
        () => undefined,
      );
  };

  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target || target.hasAttribute('disabled')) return;
    const to = target.dataset['to'] ?? '';
    switch (target.dataset['act']) {
      case 'm-page':
        go(to as Page);
        return;
      case 'm-gender':
        draft.who.gender = to === 'm' ? 'm' : 'f';
        break;
      case 'm-class':
        draft.who.build = buildFor(to as Build['classId'], draft.who.idea);
        break;
      case 'm-build':
        if (BUILDS[to]) draft.who.build = to;
        break;
      case 'm-tie':
        draft.who.tie = to;
        break;
      case 'm-choose': {
        const n = Number(target.dataset['n']);
        void ask(() => writeDown(made.id, by, { chosen: n }));
        return;
      }
      case 'm-paint':
        void make('portrait');
        return;
      case 'm-tell':
        void make('story');
        return;
      case 'm-offer':
        void make('offer');
        return;
      default:
        return;
    }
    keep();
    draw();
  };
  let ready = '';
  const onInput = (event: Event) => {
    const area = event.target;
    if (!(area instanceof HTMLInputElement || area instanceof HTMLTextAreaElement)) return;
    const { who, words } = area.dataset;
    if (who === 'name' || who === 'look' || who === 'idea') draft.who[who] = area.value;
    if (words === 'about' || words === 'story') draft[words] = area.value;
    if (area instanceof HTMLTextAreaElement) growNote(area);
    keep();
    // A seal wakes or sleeps with the first and the last letter, not with each.
    const now = `${String(draft.who.name.trim() !== '')}${String(draft.who.look.trim().length >= 10)}`;
    if (now !== ready) {
      ready = now;
      draw();
    }
  };
  host.addEventListener('click', onClick);
  host.addEventListener('input', onInput);
  watchScroll(host);
  // A phone turned on its side sets the words in other lines: the fields are measured anew.
  const sized = new ResizeObserver(() => {
    for (const area of host.querySelectorAll('textarea')) growNote(area);
    markMore(host);
  });
  sized.observe(host);
  draw();

  // While something is made, or the master has the hero, the phone looks again by itself.
  let timer = 0;
  const watch = () => {
    timer = window.setTimeout(
      () => {
        const wait = isBusy(made) || made.stand !== 'making';
        if (document.hidden || sending || !wait) {
          watch();
          return;
        }
        void madeSoFar(made.id, by)
          .then(
            (next) => {
              if (gone) return;
              const changed = JSON.stringify(next) !== JSON.stringify(made);
              learn(next);
              if (changed) draw();
            },
            (error: unknown) => {
              // Let go by the master, or the invitation ran out.
              if (error instanceof StudioError && error.status === 404) {
                trouble = troubleWords(404);
                draw();
              }
            },
          )
          .finally(() => {
            if (!gone) watch();
          });
      },
      isBusy(made) ? BUSY_MS : WAIT_MS,
    );
  };
  watch();
  return () => {
    gone = true;
    window.clearTimeout(timer);
    sized.disconnect();
    host.removeEventListener('click', onClick);
    host.removeEventListener('input', onInput);
    host.innerHTML = '';
  };
}
