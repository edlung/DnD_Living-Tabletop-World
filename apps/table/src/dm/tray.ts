import { dieFace, type BookArt } from '../art.ts';
import type { Campaign } from '../data.ts';
import type { DiceStage } from '../dice-stage.ts';
import { h, icon, must, raw } from '../html.ts';
import { rollOnTable } from '../link.ts';
import {
  formulaOf,
  MAX_DICE,
  MAX_GROUP,
  MAX_MODIFIER,
  parse,
  roll,
  type RollResult,
  type RollSpec,
  type Sides,
} from '../roll.ts';
import { signed } from '../words.ts';

/**
 * The dice tray at the foot of the DM's book: dice gathered with a press each, a modifier,
 * advantage or disadvantage, then a throw for the DM alone (ivory dice over the book) or for the
 * whole table (on the TV, over its dimmed picture).
 */
const SIDES: readonly Sides[] = [4, 6, 8, 10, 12, 20, 100];

/** The dice tray; `aside` (the sound and the TV's miniature) closes its row on the right. */
export function trayMarkup(art: BookArt, aside = ''): string {
  return h`<footer class="tray" aria-label="Кубики мастера">
    <button type="button" class="tray-fold" data-fold aria-expanded="false" aria-label="Кубики: показать набор">${icon('dice')}<span class="tray-fold-word">к20</span></button>
    <div class="tray-dice" role="group" aria-label="Кубики">${SIDES.map(
      (s) =>
        h`<button type="button" class="die-button" data-die="${s}" aria-label="Добавить к${s}">${dieFace(art, s)}<b class="die-count" hidden></b></button>`,
    )}</div>
    <div class="tray-mod" role="group" aria-label="Модификатор">
      <button type="button" data-mod="-1" aria-label="Меньше">${icon('minus')}</button><output class="tray-mod-value">+0</output><button type="button" data-mod="1" aria-label="Больше">${icon('plus')}</button>
    </div>
    <div class="tray-mode" role="group" aria-label="Преимущество или помеха">
      <button type="button" data-mode="advantage" aria-pressed="false">Преим.</button><button type="button" data-mode="disadvantage" aria-pressed="false">Помеха</button>
    </div>
    <output class="tray-formula" aria-live="polite">к20</output>
    <button type="button" class="tray-clear" data-clear aria-label="Сбросить кубики">${icon('close')}</button>
    <div class="tray-go">
      <button type="button" class="tray-self" data-where="self">${icon('lock')}<span>Себе</span></button>
      <button type="button" class="tray-table" data-where="table">${icon('tv')}<span>На стол</span></button>
    </div>
    <button type="button" class="tray-log-toggle" data-log aria-expanded="false" aria-label="Последние броски">${icon('list')}</button>
    <div class="tray-log" hidden><h4>Последние броски</h4><div data-requests></div><ol></ol></div>
    <div class="tray-side">${raw(aside)}</div>
  </footer>`.text;
}

export class Tray {
  readonly #root: HTMLElement;
  readonly #campaign: Campaign;
  readonly #stage: DiceStage;
  readonly #pool = new Map<Sides, number>();
  #modifier = 0;
  #mode: 'advantage' | 'disadvantage' | null = null;
  #label = 'Бросок';
  readonly #log: { total: number; where: 'self' | 'table' | 'player'; words: string }[] = [];

  constructor(root: HTMLElement, campaign: Campaign, stage: DiceStage) {
    this.#root = root;
    this.#campaign = campaign;
    this.#stage = stage;
    root.addEventListener('click', (event) => {
      this.#press(event.target as Element);
    });
    root.addEventListener('contextmenu', (event) => {
      const die = (event.target as Element).closest<HTMLElement>('[data-die]');
      if (!die) return;
      event.preventDefault();
      const sides = Number(die.dataset['die']) as Sides;
      this.#pool.set(sides, Math.max(0, (this.#pool.get(sides) ?? 0) - 1));
      this.#paint();
    });
  }

  #spec(): RollSpec {
    const dice = SIDES.filter((s) => (this.#pool.get(s) ?? 0) > 0).map((s) => ({
      sides: s,
      count: this.#pool.get(s) ?? 0,
    }));
    return {
      label: this.#label,
      dice: dice.length ? dice : [{ sides: 20, count: 1 }],
      modifier: this.#modifier,
      mode: this.#mode,
    };
  }

  #press(target: Element): void {
    const fold = target.closest<HTMLElement>('[data-fold]');
    if (fold) {
      const open = !this.#root.hasAttribute('data-open');
      this.#root.toggleAttribute('data-open', open);
      fold.setAttribute('aria-expanded', String(open));
      fold.setAttribute('aria-label', open ? 'Кубики: свернуть набор' : 'Кубики: показать набор');
      return;
    }
    const die = target.closest<HTMLElement>('[data-die]');
    if (die) {
      const sides = Number(die.dataset['die']) as Sides;
      const all = [...this.#pool.values()].reduce((a, b) => a + b, 0);
      const count = this.#pool.get(sides) ?? 0;
      // As many as a table throws: no more than the roll's own limits.
      if (count >= MAX_GROUP || all >= MAX_DICE) return;
      this.#pool.set(sides, count + 1);
      this.#label = 'Бросок';
      this.#paint();
      return;
    }
    const modifier = target.closest<HTMLElement>('[data-mod]');
    if (modifier) {
      this.#modifier = Math.max(
        -MAX_MODIFIER,
        Math.min(MAX_MODIFIER, this.#modifier + Number(modifier.dataset['mod'])),
      );
      this.#paint();
      return;
    }
    const mode = target.closest<HTMLElement>('[data-mode]');
    if (mode) {
      const wanted = mode.dataset['mode'] as 'advantage' | 'disadvantage';
      this.#mode = this.#mode === wanted ? null : wanted;
      this.#paint();
      return;
    }
    if (target.closest('[data-clear]')) {
      this.#pool.clear();
      this.#modifier = 0;
      this.#mode = null;
      this.#label = 'Бросок';
      this.#paint();
      return;
    }
    const go = target.closest<HTMLElement>('[data-where]');
    if (go) {
      this.throw(this.#spec(), go.dataset['where'] === 'table' ? 'table' : 'self');
      return;
    }
    const log = target.closest<HTMLElement>('[data-log]');
    if (log) {
      const box = must<HTMLElement>(this.#root, '.tray-log');
      box.hidden = !box.hidden;
      log.setAttribute('aria-expanded', String(!box.hidden));
      log.removeAttribute('data-news');
    }
  }

  #paint(): void {
    for (const button of this.#root.querySelectorAll<HTMLElement>('[data-die]')) {
      const count = this.#pool.get(Number(button.dataset['die']) as Sides) ?? 0;
      const badge = must<HTMLElement>(button, '.die-count');
      badge.hidden = count === 0;
      badge.textContent = String(count);
      button.classList.toggle('is-in', count > 0);
    }
    must<HTMLElement>(this.#root, '.tray-mod-value').textContent = signed(this.#modifier);
    for (const button of this.#root.querySelectorAll<HTMLElement>('[data-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset['mode'] === this.#mode));
    }
    must<HTMLElement>(this.#root, '.tray-formula').textContent = formulaOf(this.#spec());
    must<HTMLElement>(this.#root, '.tray-fold-word').textContent = formulaOf(this.#spec());
  }

  /** Sets the tray from a formula written in the book ("1к6+2") and throws it for the DM. */
  fromFormula(formula: string, label: string, where: 'self' | 'table' = 'self'): void {
    const spec = parse(formula, label);
    this.#pool.clear();
    for (const d of spec.dice) this.#pool.set(d.sides, d.count);
    this.#modifier = spec.modifier;
    this.#mode = null;
    this.#label = label;
    this.#paint();
    this.throw(this.#spec(), where);
  }

  #keep(entry: { total: number; where: 'self' | 'table' | 'player'; words: string }): void {
    this.#log.unshift(entry);
    this.#log.length = Math.min(this.#log.length, 12);
    const said = { self: 'себе', table: 'стол', player: 'игрок' };
    must<HTMLElement>(this.#root, '.tray-log ol').innerHTML = this.#log
      .map(
        (line) =>
          h`<li class="${line.where}"><span>${said[line.where]}</span><b>${line.total}</b><span>${line.words}</span></li>`
            .text,
      )
      .join('');
  }

  /**
   * A player's roll heard from a phone (playtest 2026-12-09, finding 11): kept in the log in the
   * DM's words, with a mark on the log's button until it is opened. Answers the words, for a toast.
   */
  heard(total: number, words: string): string {
    this.#keep({ total, where: 'player', words });
    const closed = must<HTMLElement>(this.#root, '.tray-log').hidden !== false;
    must<HTMLElement>(this.#root, '.tray-log-toggle').toggleAttribute('data-news', closed);
    return words;
  }

  /** Throws `spec` for the DM or for the table and keeps it in the tray's log; `quick` as `DiceStage.show`. */
  throw(spec: RollSpec, where: 'self' | 'table', quick?: number): RollResult {
    const result = roll(spec);
    this.#keep({ total: result.total, where, words: `${result.label} · ${result.formula}` });
    if (where === 'table') rollOnTable({ campaign: this.#campaign.id, result });
    else void this.#stage.show(result, undefined, quick);
    return result;
  }
}
