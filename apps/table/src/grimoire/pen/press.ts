import type { Toast } from '../../dm/toast.ts';
import type { Strength } from '../../fight/balance.ts';
import {
  addLine,
  addNight,
  addScene,
  dropLine,
  lineOf,
  mapLine,
  moveLine,
  moveScene,
  sceneOf,
  usedIn,
  write,
} from '../../story/edit.ts';
import { putBack, takeOut, type What } from '../../story/gone.ts';
import type { LineKind, OwnBook, Trial } from '../../story/types.ts';
import { pressBinding } from './binding.ts';
import { bindFields } from './fields.ts';
import type { Desk } from '../master/desk.ts';
import { askLibrary, choose, saidOf } from './library.ts';
import { PORTION } from './picker.ts';
import {
  atWar,
  begun,
  keepPen,
  leafOf,
  rewrite,
  sceneAt,
  storyOf,
  type Wanted,
  WHERE,
} from './state.ts';
import { again, take } from './take.ts';

/** What the pen does (ADR 0124): the presses that begin with `pen-`, and every word as it is written. */
export interface PenHands {
  readonly draw: () => void;
  readonly open: (index: number, sub: number, forward: boolean) => void;
  readonly say: Toast;
}
const FULL =
  'Браузеру не хватило места, и последние слова не сохранились. Сохраните игру в файл (ящик на полке) и уберите лишнее.';

export interface PenTool {
  /** True when the press was the pen's. */
  readonly press: (act: string, target: HTMLElement) => boolean;
  /** Laid down: whoever begins to play has written enough. */
  readonly lay: () => void;
  /** After every drawing: fields as tall as their words, and what was brought back in its place. */
  readonly drawn: () => void;
  readonly stop: () => void;
}

const NO_PEN: PenTool = {
  press: () => false,
  lay: () => undefined,
  drawn: () => undefined,
  stop: () => undefined,
};
/** The pen of an open book; a printed one has none. */
export const bindPen = (root: HTMLElement, desk: Desk, hands: PenHands): PenTool =>
  desk.campaign.mine ? ownPen(root, desk, hands) : NO_PEN;

function ownPen(root: HTMLElement, desk: Desk, { draw, open, say }: PenHands): PenTool {
  const { ui, campaign } = desk;
  begun(desk);
  const full = () => {
    say(FULL);
  };
  const change = (make: (book: OwnBook) => OwnBook): boolean => {
    settle();
    const book = storyOf(desk);
    if (!book) return false;
    const made = make(book);
    if (made === book) return false;
    if (rewrite(desk, made)) return true;
    full();
    return false;
  };
  /** Taken out at once: it lies in «Убранное», and the notice brings it back with one press. */
  const drop = (what: What, key: string | undefined, words: string): boolean => {
    if (!key || !change((x) => takeOut(x, what, key))) return false;
    say(
      `${words} Лежит в «Главах», в «Убранном».`,
      {
        label: 'Вернуть',
        run: () => {
          back(key);
        },
      },
      15_000,
    );
    return true;
  };
  /** Back in its place, and the book opens there. */
  const back = (key: string) => {
    const one = storyOf(desk)?.gone?.find((x) => x.key === key);
    if (!one || !change((x) => putBack(x, key))) return;
    // The notice that offered it has nothing to offer any more.
    for (const notice of root.querySelectorAll('.toast')) notice.remove();
    Object.assign(pen(), { line: one.what === 'line' ? key : null, pick: null });
    const book = storyOf(desk);
    if (one.what === 'person') Object.assign(ui, { tab: 'people', person: key });
    else if (one.what === 'place') Object.assign(ui, { tab: 'world', place: key });
    else if (book) goTo(one.what === 'line' ? (one.lines?.[0]?.in ?? '') : key);
    draw();
  };
  const { settle, lead, ...fields } = bindFields(root, desk, { draw, full, change });
  const pen = () => (ui.pen ??= { line: null, pick: null });

  const lay = () => {
    settle();
    ui.pen = null;
    keepPen(campaign.id, false);
  };
  const pick = (what: Wanted, into: string) => {
    settle();
    pen().pick = { what, into, words: '', most: PORTION };
    ui.side = 'r';
  };
  const chosen = () => {
    const picked = pen().pick;
    pen().pick = null;
    if (!picked) return;
    // A line whose face or field was chosen goes on where its words are.
    const [of, key] = picked.into.split(':');
    if (of === 'line' && key) {
      pen().line = key;
      if (picked.what === 'person') {
        ui.side = 'l';
        lead(`line:${key}:text`);
      }
    } else if (of === 'place' && key) {
      if (ui.tab === 'story') pen().line = WHERE;
    } else if (of === 'scene' && key) {
      ui.side = 'l';
      const book = storyOf(desk);
      if (book && !sceneOf(book, key)?.aloud) lead(`scene:${key}:aloud`);
    } else if (of === 'night' && key) pen().line = WHERE;
  };

  const warned = (keys: readonly string[]): boolean => {
    if (!atWar(desk, keys)) return false;
    say('Этот бой сейчас идёт. Закончите его, потом меняйте.');
    return true;
  };

  const deeds: Readonly<Record<string, (data: DOMStringMap) => void>> = {
    'pen-up': ({ to }) => {
      ui.pen = { line: null, pick: null };
      // Under the pen a scene is one page, however many it is printed on.
      desk.pages.clear();
      Object.assign(ui, { tool: null, item: null, sub: 0, side: 'l' });
      if (to) ui.tab = 'story';
      keepPen(campaign.id, true);
    },
    'pen-down': () => {
      lay();
      Object.assign(ui, { sub: 0, side: 'l', item: null });
    },
    'pen-at': ({ key }) => {
      Object.assign(pen(), { line: key ?? null, pick: null });
      ui.side = 'r';
    },
    'pen-pick': ({ what, into }) => {
      if (what === 'field' && warned([into?.split(':')[1] ?? ''])) return;
      pick(what as Wanted, into ?? '');
    },
    'pen-pick-off': () => {
      const into = pen().pick?.into ?? '';
      pen().pick = null;
      // A speaker nobody was chosen for is no line yet.
      const [of, key] = into.split(':');
      const book = storyOf(desk);
      const line = of === 'line' && key && book ? lineOf(book, key) : undefined;
      if (line?.kind === 'say' && !line.person && !line.text) change((x) => dropLine(x, line.key));
      if (of !== 'line' || line?.kind === 'say') ui.side = 'l';
    },
    'pen-again': () => {
      askLibrary(draw);
    },
    'pen-try': ({ words }) => {
      const at = pen().pick;
      if (!at) return;
      at.words = at.words === words ? '' : (words ?? '');
      at.most = PORTION;
      const field = root.querySelector<HTMLInputElement>('[data-pen-find]');
      if (field) field.value = at.words;
    },
    'pen-more': () => {
      const at = pen().pick;
      if (at) at.most += PORTION * 2;
    },
    'pen-take': ({ book: from, key }) => {
      const at = pen().pick;
      const book = storyOf(desk);
      if (!at || !book) return;
      const one = choose(book, at.what, '').find((x) => x.book === from && x.key === key);
      if (!one) return;
      change((x) => take(x, at, one));
      chosen();
    },
    'pen-have': ({ key }) => {
      const at = pen().pick;
      if (!at || !key) return;
      change((x) => again(x, at, key));
      chosen();
    },
    'pen-add': ({ kind }) => {
      const book = storyOf(desk);
      const scene = book ? sceneAt(desk, book) : undefined;
      if (!scene) return;
      settle();
      const now = storyOf(desk);
      const made = now ? addLine(now, scene.key, kind as LineKind) : null;
      if (!made) {
        say('В сцене уже тридцать строк. Остальное лучше вынести в новую сцену.');
        return;
      }
      const [key, written] = made;
      change(() => written);
      pen().line = key;
      pen().pick = null;
      if (kind === 'say') pick('person', `line:${key}:person`);
      else if (kind === 'fight') pick('field', `line:${key}`);
      else lead(kind === 'do' || kind === 'roll' ? `line:${key}:text` : `line:${key}:name`);
    },
    'pen-back': ({ key }) => {
      back(key ?? '');
    },
    'pen-move': ({ key, by }) => {
      change((x) => moveLine(x, key ?? '', Number(by)));
    },
    'pen-drop': ({ key }) => {
      if (warned([key ?? ''])) return;
      if (drop('line', key, 'Строка убрана.') && pen().line === key) pen().line = null;
    },
    'pen-foe': ({ key, foe, by }) => {
      if (warned([key ?? ''])) return;
      change((x) =>
        mapLine(x, key ?? '', (line) =>
          line.war
            ? {
                ...line,
                war: {
                  ...line.war,
                  foes: line.war.foes
                    .map((one) =>
                      one.key === foe ? { ...one, count: one.count + Number(by) } : one,
                    )
                    .filter((one) => one.count > 0),
                },
              }
            : line,
        ),
      );
    },
    'pen-strength': ({ key, strength }) => {
      if (warned([key ?? ''])) return;
      change((x) =>
        mapLine(x, key ?? '', (line) =>
          line.war ? { ...line, war: { ...line.war, strength: strength as Strength } } : line,
        ),
      );
    },
    'pen-trial': ({ key, kind, of, dc }) => {
      change((x) =>
        mapLine(x, key ?? '', (line) => {
          const was: Trial = line.trial ?? { kind: 'skill', of: 'perception', dc: 12 };
          return {
            ...line,
            trial: {
              kind: (kind as Trial['kind'] | undefined) ?? was.kind,
              of: of ?? was.of,
              dc: dc ? Number(dc) : was.dc,
            },
          };
        }),
      );
    },
    'pen-said': ({ key }) => {
      const book = storyOf(desk);
      const src = book?.places.find((place) => place.key === key)?.img?.src;
      const said = saidOf(src)?.description;
      if (said) change((x) => write(x, `place:${key ?? ''}:description`, said));
    },
    'pen-scene': ({ night, after }) => {
      settle();
      const book = storyOf(desk);
      const made = book ? addScene(book, night ?? '', after ?? null) : null;
      if (!made) {
        say('В вечере уже двадцать сцен. Для остальных начните следующий вечер.');
        return;
      }
      const [key, written] = made;
      change(() => written);
      Object.assign(pen(), { line: null, pick: null });
      goTo(key);
      lead(`scene:${key}:title`);
    },
    'pen-scene-move': ({ key, by }) => {
      change((x) => moveScene(x, key ?? '', Number(by)));
    },
    'pen-drop-scene': ({ key }) => {
      const book = storyOf(desk);
      const lines = book ? (sceneOf(book, key ?? '')?.lines ?? []) : [];
      if (warned(lines.map((line) => line.key))) return;
      Object.assign(pen(), { line: null, pick: null });
      drop('scene', key, 'Сцена убрана.');
    },
    'pen-night': () => {
      settle();
      const book = storyOf(desk);
      const made = book ? addNight(book) : null;
      if (!made) {
        say('В истории уже тридцать вечеров. Продолжение начните в новой книге.');
        return;
      }
      const [key, written] = made;
      change(() => written);
      Object.assign(pen(), { line: null, pick: null });
      goTo(key);
      lead(`night:${key}:title`);
    },
    'pen-drop-night': ({ key }) => {
      const book = storyOf(desk);
      const lines = book?.nights.find((x) => x.key === key)?.scenes.flatMap((x) => x.lines) ?? [];
      if (warned(lines.map((line) => line.key))) return;
      drop('night', key, 'Вечер убран.');
    },
    'pen-go': ({ to }) => {
      settle();
      Object.assign(pen(), { line: null, pick: null });
      open(Number(to), 0, Number(to) >= ui.index);
    },
    'pen-drop-person': ({ key }) => {
      const used = storyOf(desk) ? usedIn(storyOf(desk) as OwnBook, key ?? '').length : 0;
      drop('person', key, used ? 'Лицо убрано, его слова остались в сценах.' : 'Лицо убрано.');
      Object.assign(ui, { person: null, side: 'l' });
    },
    'pen-drop-place': ({ key }) => {
      const used = storyOf(desk) ? usedIn(storyOf(desk) as OwnBook, key ?? '').length : 0;
      drop('place', key, used ? 'Место убрано, сцены остались без места.' : 'Место убрано.');
      Object.assign(ui, { place: null, side: 'l' });
    },
  };
  function goTo(key: string): void {
    const book = storyOf(desk);
    const at = book ? leafOf(desk, book, key) : -1;
    if (at >= 0) open(at, 0, at >= ui.index);
  }

  return {
    press: (act, target) => {
      if (!act.startsWith('pen-')) return false;
      const deed = deeds[act];
      if (deed) deed(target.dataset);
      else if (!pressBinding(desk, act, target.dataset, change)) return false;
      draw();
      return true;
    },
    lay,
    ...fields,
  };
}
