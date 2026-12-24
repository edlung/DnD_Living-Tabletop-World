import { confirmRest } from './rest-check.ts';
import type { Sheet } from '../data.ts';
import { pointsToSlot, slotToPoints } from './font-of-magic.ts';
import { h, must } from '../html.ts';
import { castWith, circlesFor, paintCast } from './card-cast.ts';
import { damageNow, paintCrit } from './card-crit.ts';
import { acBonus } from './purse.ts';
import type { RollResult } from '../roll.ts';
import { mod, signed } from '../words.ts';
import { downMarkup, NO_SAVES } from './death.ts';
import {
  featuresPanel,
  hpNote,
  inspirationChip,
  restPanel,
  sheetMarkup,
  type SheetKind,
} from './card-parts.ts';
import { featuresAt } from './features.ts';
import { conditionRow, itemsPanel, pursePanel } from './card-belongings.ts';
import { pressBelongings } from './card-belongings-press.ts';
import { lastingToggled, repaintLasting } from './card-own.ts';
import type { RiseHost } from './card-rise.ts';
import { unableToAttack, speedOf } from './ailments.ts';
import type { Item } from '../data.ts';
import {
  endShortRest,
  gainTemp,
  heal,
  hitDice,
  hitDieRefusal,
  longRest,
  markUse,
  nudge,
  spendHitDie,
  takeDamage,
  usesLeft,
  type Kept,
} from './hero-state.ts';

/**
 * The presses of offline Stage 1350 on the hero's card: hit points by a number, the class
 * features' uses and rolls, the rests, Heroic Inspiration. The card owns the kept state and the
 * throw; this module changes the state through `save` and repaints the parts it touches. Offline
 * Stage 1360 added the purse, the found things, the conditions and the call for a pause
 * (`card-belongings*.ts`) on the same sheet.
 */
export interface ComfortHost {
  readonly root: HTMLElement;
  readonly sheet: Sheet;
  readonly max: number;
  readonly kept: () => Kept;
  readonly save: (next: Kept) => void;
  /** Throws a roll on the card (and to the TV when the card sends there); returns its result. */
  readonly throwRoll: (label: string, formula: string, combat?: boolean) => RollResult;
  /** The book's equipment for the hero, beside what the player wrote down. */
  readonly items: readonly Item[];
  /** Asks the table for a pause; resolves to what to tell the player. */
  readonly askPause: () => Promise<string>;
  /** The book rolls no death saving throws (`Campaign.noDeathSaves`). */
  readonly gentle: boolean;
  /** The book has a path for this hero (ADR 0114): «Как играть» says what it is. */
  readonly paths: boolean;
  readonly hpClosed: (lost?: number) => void;
  /** What a hero of a new level chooses (`card-rise.ts`). */
  readonly rise: RiseHost;
  /** The player gives the hero another name. */
  readonly rename: (name: string) => void;
  /** The hero was wounded: a spell that is held may be lost. */
  readonly hurt: (amount: number) => void;
}

export function bindComfort(host: ComfortHost): {
  readonly press: (what: string, target: HTMLElement) => boolean;
  readonly paintHp: () => void;
  /** Draws again what the kept state shows (after a change from outside: the DM's fight). */
  readonly refresh: () => void;
  readonly cancelHp: () => void;
  readonly close: () => void;
} {
  const { root, sheet, max } = host;
  const slot = must<HTMLElement>(root, '.sheet-slot');
  let open: SheetKind | null = null;
  let value = '';
  let arg = '';
  let note: string | null = null;
  let restApproved = false;
  let opener: HTMLElement | null = null;

  const paintHp = () => {
    const kept = host.kept();
    must<HTMLElement>(root, '.hp-now').textContent = String(kept.hp);
    must<HTMLElement>(root, '.hp-note').innerHTML = hpNote(kept, max).text;
    root.classList.toggle('is-down', kept.hp === 0);
    for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-combat]')) {
      button.disabled = unableToAttack(kept) || button.hasAttribute('data-spent');
    }
    must<HTMLElement>(root, '.death-slot').innerHTML =
      kept.hp === 0 ? downMarkup(kept.saves ?? NO_SAVES, host.gentle).text : '';
  };
  const swap = (selector: string, html: string) => {
    const old = root.querySelector(selector);
    if (!old) return;
    const focused = document.activeElement;
    const keep =
      focused instanceof HTMLElement && old.contains(focused)
        ? [focused.dataset['p'], focused.dataset['id'], focused.dataset['i']]
        : null;
    old.outerHTML = html;
    if (keep) {
      const [p, id, i] = keep;
      const again = root.querySelector<HTMLElement>(
        `${selector} [data-p="${p ?? ''}"]${id ? `[data-id="${id}"]` : ''}${i ? `[data-i="${i}"]` : ''}`,
      );
      again?.focus();
    }
  };
  const paintParts = () => {
    const kept = host.kept();
    swap('.panel.features', featuresPanel(sheet, kept).text);
    swap('.panel.rests', restPanel(sheet, kept).text);
    swap('.cond-row', conditionRow(kept).text);
    must<HTMLElement>(root, '.save-result').hidden = true;
    swap('.panel.purse', pursePanel(kept).text);
    swap('.panel.items-panel', itemsPanel(host.items, kept).text);
    const speed = root.querySelector('.speed-now');
    if (speed) speed.textContent = String(speedOf(kept, sheet.speedFt));
    // The spell slots' marks (the features' own are painted anew with their panel).
    for (const s of root.querySelectorAll<HTMLElement>('.spell-book .slot')) {
      const level = Number(s.dataset['level'] ?? 0);
      s.classList.toggle('is-spent', Number(s.dataset['i']) < (kept.slots[level] ?? 0));
      s.setAttribute('aria-pressed', String(s.classList.contains('is-spent')));
    }
    paintCast(root, sheet, kept);
    paintCrit(root);
    const ac = root.querySelector('.ac-now');
    if (ac) ac.textContent = String(sheet.armorClass + acBonus(kept));
  };
  // While a sheet is open the card under it does not answer: no press, no focus, not read aloud.
  const behind = () =>
    root.querySelectorAll<HTMLElement>(':scope > .player-scroll, :scope > .player-dice');
  const paintSheet = () => {
    for (const el of behind()) el.inert = open !== null;
    root.classList.toggle('has-sheet', open !== null);
    slot.dataset['open'] = open ?? '';
    slot.innerHTML = open
      ? sheetMarkup(
          open,
          sheet,
          host.kept(),
          max,
          { value, arg, note, ...(open === 'rise' ? { page: host.rise.page() } : {}) },
          host.gentle,
          host.paths,
        ).text
      : '';
  };
  const openSheet = (kind: SheetKind, from: HTMLElement) => {
    restApproved = from.dataset['dmRest'] === 'true';
    open = kind;
    value = '';
    arg = from.dataset['arg'] ?? from.dataset['id'] ?? '';
    note = null;
    opener = from;
    if (kind === 'rise') host.rise.open(Number(arg));
    paintSheet();
    // The first control the sheet is for, in this order (not the order on the page: the close
    // button comes first there).
    const first = [
      '.found-name',
      '.rise-kinds [aria-pressed="true"]',
      '.keypad button',
      '.card-cond',
      '.cast-circles button',
      '.sheet-actions .is-primary',
      '.sheet-x',
    ]
      .map((selector) => slot.querySelector<HTMLElement>(selector))
      .find((el) => el !== null);
    first?.focus();
  };
  const close = (lost?: number) => {
    if (!open) return;
    if (open === 'hp') host.hpClosed(lost);
    open = null;
    paintSheet();
    if (opener?.isConnected) opener.focus();
    else root.querySelector<HTMLElement>('.hp-open')?.focus();
  };
  const change = (next: Kept) => {
    host.save(next);
    paintParts();
    paintHp();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    if ((open !== 'hp' && open !== 'coin') || event.metaKey || event.ctrlKey || event.altKey)
      return;
    // The keys are the keypad's: a Backspace must not take the browser back a page (WebKit does).
    if (/^[0-9]$/.test(event.key)) typeKey(event.key);
    else if (event.key === 'Backspace') typeKey('back');
    else return;
    event.preventDefault();
  };
  /** A key of the hit points' keypad: up to three digits, «⌫» and «C». */
  const typeKey = (key: string) => {
    const digits = open === 'coin' ? 6 : 3;
    value =
      key === 'back' ? value.slice(0, -1) : key === 'clear' ? '' : (value + key).slice(0, digits);
    note = null;
    value = value.replace(/^0+/, '');
    const focused = (document.activeElement as HTMLElement | null)?.dataset['key'];
    paintSheet();
    if (focused) slot.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus();
  };
  document.addEventListener('keydown', onKey);

  const press = (what: string, target: HTMLElement): boolean => {
    const kept = host.kept();
    if (confirmRest(what, !!root.querySelector('.turn-line:not([hidden])'), restApproved)) {
      // Said on the sheet itself: the second press is the player's word that the master agreed.
      restApproved = true;
      note =
        'Бой ещё идёт. Отдыхают в бою, только если разрешил мастер. Разрешил? Нажмите ещё раз.';
      paintSheet();
      return true;
    }
    switch (what) {
      case 'name-save':
        host.rename(slot.querySelector<HTMLInputElement>('.hero-called')?.value ?? '');
        return true;
      case 'cast': {
        const id = target.dataset['id'] ?? '';
        const circles = circlesFor(sheet, kept, id);
        const chosen = Number(target.dataset['circle'] ?? circles[0]?.circle ?? 0);
        if (!target.dataset['circle'] && circles.length > 1) {
          openSheet('cast', target);
          return true;
        }
        const done = castWith(sheet, kept, id, chosen);
        change(done.kept);
        if (open === 'cast') close();
        // Cast from beside the board, the word of it is said there.
        root.dispatchEvent(new CustomEvent('ltw-cast', { detail: done.said }));
        const card = root.querySelector(`[data-spell="${id}"]`);
        for (const old of root.querySelectorAll('.cast-said')) old.remove();
        card?.insertAdjacentHTML(
          'beforeend',
          h`<p class="cast-said" role="status">${done.said}</p>`.text,
        );
        return true;
      }
      case 'sheet':
        openSheet((target.dataset['sheet'] ?? 'hp') as SheetKind, target);
        return true;
      case 'sheet-close':
        close();
        return true;
      case 'rise': {
        if (host.rise.press(target)) {
          close();
          // The card is drawn again with the grown sheet, as after a level's change.
          window.dispatchEvent(new HashChangeEvent('hashchange'));
          return true;
        }
        const { rise = '', id = '' } = target.dataset;
        const { scrollTop = 0 } = slot.querySelector('.player-sheet') ?? {};
        paintSheet();
        const page = slot.querySelector('.player-sheet');
        if (page) page.scrollTop = scrollTop;
        slot
          .querySelector<HTMLElement>(`[data-rise="${rise}"][data-id="${id}"]`)
          ?.focus({ preventScroll: true });
        return true;
      }
      case 'key':
        typeKey(target.dataset['key'] ?? '');
        return true;
      case 'hp-apply': {
        const n = Number(value);
        const kind = target.dataset['kind'];
        if (!n) return true;
        change(
          kind === 'damage'
            ? takeDamage(kept, max, n)
            : kind === 'heal'
              ? heal(kept, max, n)
              : gainTemp(kept, n),
        );
        close(kind === 'damage' ? kept.hp - host.kept().hp : undefined);
        if (kind === 'damage') host.hurt(n);
        return true;
      }
      case 'hp':
        change(nudge(kept, max, Number(target.dataset['delta'] ?? 0)));
        return true;
      case 'hit-die': {
        if (hitDieRefusal(sheet, kept, max)) return true;
        const { sides } = hitDice(sheet, kept);
        const con = mod(sheet.abilities.con);
        const result = host.throwRoll(
          'Кость хитов',
          `1к${String(sides)}${signed(con).replace('−', '-')}`,
        );
        const die = result.dice[0]?.value ?? 1;
        change(spendHitDie(sheet, kept, max, die).kept);
        paintSheet();
        return true;
      }
      case 'short-end':
        change(endShortRest(sheet, kept));
        close();
        return true;
      case 'long-end':
        change(longRest(kept, max));
        close();
        return true;
      case 'use': {
        const id = target.dataset['id'] ?? '';
        const i = Number(target.dataset['i'] ?? 0);
        const feature = featuresAt(sheet).find((f) => f.id === id);
        if (!feature?.uses) return true;
        const left = usesLeft(kept, id, feature.uses.max);
        // One press, one use: a full mark is spent, a spent one comes back.
        const nextLeft = i < left ? left - 1 : Math.min(feature.uses.max, left + 1);
        change(markUse(kept, id, feature.uses.max - nextLeft));
        return true;
      }
      // The Sorcerer's points to a slot and back (offline Stage 1690).
      case 'font': {
        const circle = Number(target.dataset['circle'] ?? 0);
        const next =
          target.dataset['dir'] === 'points'
            ? slotToPoints(sheet, kept, circle)
            : pointsToSlot(sheet, kept, circle);
        if (next) change(next);
        return true;
      }
      case 'feature': {
        const all = featuresAt(sheet);
        const feature = all.find((f) => f.id === target.dataset['id']);
        const action = feature?.action;
        if (!action || (action.combat && unableToAttack(kept))) return true;
        const pays = action.spends ? all.find((f) => f.id === action.spends) : undefined;
        if (pays?.uses && usesLeft(kept, pays.id, pays.uses.max) === 0) return true;
        const result = host.throwRoll(
          action.label,
          damageNow(action.label, action.formula, feature.id),
          action.combat,
        );
        let next = kept;
        if (pays?.uses) next = markUse(next, pays.id, (next.uses?.[pays.id] ?? 0) + 1);
        if (action.heals) next = heal(next, max, result.total);
        change(next);
        return true;
      }
      case 'lasting':
        host.save(lastingToggled(kept, Number(target.dataset['i'] ?? 0)));
        repaintLasting(root, host.kept());
        return true;
      case 'inspired': {
        const on = !(kept.inspired === true);
        host.save({ ...kept, inspired: on });
        target.outerHTML = inspirationChip({ ...kept, inspired: on }).text;
        root.querySelector<HTMLElement>('[data-p="inspired"]')?.focus();
        return true;
      }
      default:
        return pressBelongings(what, target, {
          kept,
          change,
          value,
          arg,
          slot,
          say: (text) => {
            note = text;
            paintSheet();
          },
          repaint: paintSheet,
          close,
          askPause: host.askPause,
        });
    }
  };
  return {
    press,
    paintHp,
    refresh: () => {
      paintParts();
      paintHp();
      if (open === 'conditions') paintSheet();
    },
    // A withdrawal dismisses only the current edit. The card still needs its keyboard.
    cancelHp: () => {
      if (open === 'hp') close();
    },
    close: () => {
      document.removeEventListener('keydown', onKey);
      open = null;
      paintSheet();
    },
  };
}
