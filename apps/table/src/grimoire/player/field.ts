import { steadyHead, whenLifted } from '../../player/card-steady.ts';
import { figureOf, fightOf } from '../../dm/own-fight.ts';
import type { Campaign, Hero } from '../../data.ts';
import { h, must, raw, store, type Html } from '../../html.ts';
import { ailing } from '../../player/card-belongings.ts';
import type { Kept } from '../../player/hero-state.ts';
import { onField, type FieldFigure, type RemoteField } from '../../remote/field.ts';
import { sendMove } from '../../remote/relay.ts';
import { joinedRoom } from '../../remote/room.ts';
import { gazes, turnedOver } from '../facing.ts';
import { lookOf } from '../look.ts';
import { picture, seal } from '../kit.ts';
import { paintCrit } from '../../player/card-crit.ts';
import { spellDice, SPELLS, spellsOf } from '../../player/spells.ts';
import { spellPower, weaponRoll } from '../../sheet.ts';
import { signed, WEAPONS } from '../../words.ts';
import { figureName } from '../../short-names.ts';
import { cx, patch } from '../view.ts';

/**
 * The board of the fight in the player's hands (`remote/field.ts`): in the hero's turn the player
 * touches a square, sees the figure over it, and leads it there; on the table the figure follows.
 */
interface Asked {
  readonly x: number;
  readonly y: number;
}

/** The hero's arms beside the board: a blow is struck where one stands, not on another page. */
function arms(hero: Hero): Html {
  return h`<div class="f-arms" data-k="arms" role="group" aria-label="Чем ударить">${hero.weapons.map(
    (w) => {
      const blow = weaponRoll(hero.sheet, w.id);
      const weapon = WEAPONS[w.id];
      if (!blow || !weapon) return raw('');
      return h`<p data-k="arm-${w.id}"><b>${weapon.name}</b><button type="button" class="ink" data-combat data-p="roll" data-formula="1к20${signed(blow.attack).replace('−', '-')}" data-label="${weapon.name}: атака" data-d20="1"><span>атака ${signed(blow.attack)}</span></button><button type="button" class="ink" data-combat data-p="roll" data-formula="${blow.damage.replace('−', '-')}" data-label="${weapon.name}: урон"><span>урон ${blow.damage}</span></button></p>`;
    },
  )}${magic(hero)}<p data-k="arm-more"><button type="button" class="ink" data-page="deeds"><span>Всё, что я умею</span></button></p></div>`;
}

/** The spells that wound, a press each: the cantrips at hand, the rest one fold away. */
function magic(hero: Hero): Html {
  const power = spellPower(hero.sheet);
  if (!power) return raw('');
  const lines = spellsOf(hero.sheet, hero.spells).flatMap(({ id }) => {
    const spell = SPELLS[id];
    const dice = spellDice(hero.sheet, id);
    if (!spell || !dice || spell.dice?.kind !== 'damage') return [];
    const formula = dice.replace('−', '-');
    return [
      {
        level: spell.level,
        line: h`<p data-k="spell-${id}"><b>${spell.name}</b>${
          spell.attack
            ? h`<button type="button" class="ink" data-combat data-p="roll" data-formula="1к20${signed(power.attack).replace('−', '-')}" data-label="${spell.name}: атака" data-d20="1"><span>атака ${signed(power.attack)}</span></button>`
            : ''
        }<button type="button" class="ink" data-combat data-p="roll" data-formula="${formula}" data-label="${spell.name}: урон"><span>урон ${dice}</span></button>${spell.level ? h`<button type="button" class="ink" data-p="cast" data-id="${id}"><span>Сотворить</span></button>` : ''}</p>`,
      },
    ];
  });
  const near = lines.filter((x) => x.level === 0).map((x) => x.line);
  const far = lines.filter((x) => x.level > 0).map((x) => x.line);
  return h`${near}${far.length ? h`<details data-k="magic"><summary>Заклинания кругов</summary>${far}</details>` : ''}`;
}

/** What came of the hero's own blow, as the table was told of it. */
function landed(hero: Hero, said: string, more: boolean): string {
  if (!said.startsWith(hero.name)) return said;
  if (/промах/.test(said)) return more ? 'Промах. Ход ещё ваш: можно шагнуть.' : 'Промах.';
  if (/критическ/i.test(said)) return 'Критическое попадание! Бросьте урон.';
  return /попада/.test(said) ? 'Попадание! Бросьте урон.' : said;
}

const feet = (from: Asked, to: Asked): number =>
  Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) * 5;

function board(campaign: Campaign, hero: Hero, field: RemoteField, asked: Asked | null): Html {
  const look = lookOf(campaign);
  const encounter = fightOf(campaign, field.fight);
  const at = (x: number, y: number) =>
    raw(
      `style="left:${((x / field.w) * 100).toFixed(3)}%;top:${((y / field.h) * 100).toFixed(3)}%;width:${(100 / field.w).toFixed(3)}%;height:${(100 / field.h).toFixed(3)}%"`,
    );
  const mine = field.figures.find((f) => f.hero && f.key === hero.key);
  const faceOf = (f: FieldFigure) =>
    f.hero
      ? look.face(f.key)
      : (look.foe(f.key) ??
        look.face(f.key) ??
        encounter?.foes[f.key]?.token?.src ??
        figureOf(campaign, f.key) ??
        field.faces?.[f.key.split('#')[0] ?? ''] ??
        null);
  const to = gazes(
    field.figures.flatMap((f, i) => (f.down ? [] : { ...f, id: String(i) })),
    field.w,
  );
  const token = (f: FieldFigure, i: number) => {
    const src = faceOf(f);
    const turned = turnedOver(src, to.get(String(i)) ?? 0) ? 'turned' : '';
    return h`<span class="${cx('f-token', `side-${f.side}`, f.down && 'is-down', f === mine && 'is-mine', f.hero && f.key === field.at && 'is-turn')}" data-k="f-${i}" ${at(f.x, f.y)}>${src ? picture(src, turned) : h`<b>${f.name.slice(0, 1)}</b>`}</span>`;
  };
  const yours = field.at === hero.key && mine;
  return h`<div class="f-board" data-k="${field.fight}" style="--w:${field.w};--h:${field.h}">${picture(
    encounter?.map?.src ?? field.map,
    'ground',
  )}<i class="f-lines"></i>${
    yours
      ? field.reach.map(
          ([x, y]) =>
            h`<button type="button" class="${cx('f-step', asked?.x === x && asked.y === y && 'on')}" data-k="s-${x}-${y}" data-x="${x}" data-y="${y}" ${at(x, y)} aria-label="Клетка ${x + 1}, ${y + 1}: ${feet(mine, { x, y })} футов"></button>`,
        )
      : ''
  }${field.figures.map(token)}${
    yours && asked
      ? h`<span class="f-ghost" data-k="ghost" ${at(asked.x, asked.y)}>${picture(look.figure(hero.key) ?? look.face(hero.key))}</span>`
      : ''
  }</div>`;
}

function page(
  campaign: Campaign,
  hero: Hero,
  field: RemoteField,
  asked: Asked | null,
  said: string,
  ails: string,
): Html {
  const mine = field.figures.find((f) => f.hero && f.key === hero.key);
  const yours = field.at === hero.key && mine;
  const acting = field.figures.find((f) => f.hero && f.key === field.at);
  const words = said
    ? said
    : yours
      ? asked
        ? `Сюда, ${String(feet(mine, asked))} футов?`
        : field.said.startsWith(hero.name) && /попада|промах|крит/i.test(field.said)
          ? landed(hero, field.said, field.reach.length > 0)
          : field.reach.length
            ? 'Ваш ход. Коснитесь клетки, куда шагнуть, или ударьте.'
            : 'Ваш ход. Дальше не шагнуть, но ударить можно.'
      : acting
        ? `Ходит ${figureName(acting.name)}.`
        : 'Ходит противник.';
  return h`<div class="f-words" data-k="words"><p role="status">${words}</p>${
    yours && asked ? seal({ act: 'f-go' }, 'Поставить', 'swords', { big: true }) : ''
  }</div>${ails ? h`<p class="f-ails" data-k="ails">${ails}</p>` : ''}<div class="f-window" data-k="window" tabindex="0" role="region" aria-label="Поле боя">${board(campaign, hero, field, asked)}</div>${yours && !mine.down ? arms(hero) : field.said ? h`<p class="f-said" data-k="said">${field.said}</p>` : ''}`;
}

/** Keeps the page of the board; `show` opens it when the hero's turn begins. */
export function bindField(
  root: HTMLElement,
  campaign: Campaign,
  hero: Hero,
  show: (page: string) => void,
): () => void {
  const place = must<HTMLElement>(root, '[data-of="field"]');
  const tab = must<HTMLElement>(root, '[data-page="field"]');
  let field: RemoteField | null = null;
  let asked: Asked | null = null;
  /** The page that lay open when the field came over it. */
  let before = 'deeds';
  let said = '';
  /** A spell was cast and waits for its throw. */
  let cast = '';
  let timer = 0;
  const draw = () => {
    if (!field) return;
    patch(place, page(campaign, hero, field, asked, said || cast, ailingNow()));
    paintCrit(place);
  };
  const ailingNow = (): string => {
    const kept = store.get<Kept | null>(`hero:${campaign.id}:${hero.key}`, null);
    return kept ? ailing(kept) : '';
  };
  /** The own figure in the middle of the window. */
  const center = () => {
    const view = place.querySelector<HTMLElement>('.f-window');
    const mine = place.querySelector<HTMLElement>('.is-mine');
    if (!view || !mine) return;
    view.scrollTo({
      left: mine.offsetLeft - view.clientWidth / 2,
      top: mine.offsetTop - view.clientHeight / 2,
      behavior: 'smooth',
    });
  };
  const stop = onField((next) => {
    const was = field?.at === hero.key;
    field = next;
    steadyHead(root, () => {
      tab.hidden = !next;
      root.classList.toggle('at-war', Boolean(next));
    });
    window.clearTimeout(timer);
    said = '';
    if (next?.at !== hero.key) cast = '';
    if (!next) {
      asked = null;
      if (!place.hidden) show(before);
      return;
    }
    if (asked && !next.reach.some(([x, y]) => x === asked?.x && y === asked.y)) asked = null;
    const now = next.at === hero.key;
    draw();
    // Someone who lies unconscious has one thing to do: the throw against death, on the first page.
    const down = next.figures.some((f) => f.hero && f.key === hero.key && f.down);
    // The own turn opens the field, never from under a finger.
    whenLifted(() => {
      if (now && !was && !root.querySelector('.sheet-slot > *')) {
        if (place.hidden) before = root.dataset['open'] ?? 'deeds';
        show(down ? 'deeds' : 'field');
      }
      if (!place.hidden) center();
    });
  });
  const onClick = (event: MouseEvent) => {
    const at = event.target as Element;
    if (cast && at.closest('[data-p="roll"]')) {
      cast = '';
      draw();
    }
    const step = at.closest<HTMLElement>('.f-step');
    if (step) {
      const to = { x: Number(step.dataset['x']), y: Number(step.dataset['y']) };
      if (asked?.x === to.x && asked.y === to.y) go(to);
      else asked = to;
      draw();
    } else if (at.closest('[data-act="f-go"]') && asked) {
      go(asked);
      draw();
    } else if (at.closest('[data-page="field"]')) window.setTimeout(center, 30);
    else if (at.closest('.f-board') && field?.at === hero.key) {
      asked = null;
      say(
        field.reach.length
          ? 'Туда в этот ход не дойти: шагнуть можно на светлые клетки.'
          : 'В этот ход шагов не осталось.',
      );
    }
  };
  const say = (words: string) => {
    window.clearTimeout(timer);
    said = words;
    draw();
    timer = window.setTimeout(() => {
      said = '';
      draw();
    }, 6000);
  };
  const go = (to: Asked) => {
    const room = joinedRoom(campaign.id);
    if (!field || !room) return;
    const { fight } = field;
    asked = null;
    said = 'Несу фигурку…';
    void sendMove(room, { v: 1, campaign: campaign.id, hero: hero.key, fight, ...to }).then(
      (heard) => {
        if (heard) return;
        said = 'Книга мастера не услышала. Покажите мастеру, куда шагнуть.';
        draw();
      },
    );
    timer = window.setTimeout(() => {
      said = '';
      draw();
    }, 6000);
  };
  const onCast = (event: Event) => {
    if (place.hidden || !(event instanceof CustomEvent)) return;
    cast = String(event.detail);
    draw();
  };
  root.addEventListener('ltw-cast', onCast);
  root.addEventListener('click', onClick);
  return () => {
    window.clearTimeout(timer);
    root.removeEventListener('ltw-cast', onCast);
    root.removeEventListener('click', onClick);
    stop();
  };
}
