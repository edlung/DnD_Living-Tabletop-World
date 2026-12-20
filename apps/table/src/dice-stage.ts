import { closeThrow, openThrow, warmThrow } from './player/throw.ts';
import type { RollResult } from './roll.ts';

/**
 * The DM's and the TV's dice, thrown as the player's are: Astra's throw from the Lighthouse demo
 * (commit f285e9b5, carried into `src/player/throw.ts` and `src/player/dice3d/`). Each die tumbles
 * across its own stretch of table in the campaign's enamel, the total rises at the foot. The DM's
 * book shows it as a dialog closed with «Закрыть» or Esc; the TV, where nobody presses, lets it go
 * by itself a while after the dice are still.
 */
export interface StageOptions {
  /** The campaign whose enamel the dice wear (it can change on the TV). */
  readonly campaign: () => string;
  /** The small line above the roll's name: who rolls and for whom. */
  readonly who: string;
  /** The TV: no button, and the throw goes `hold` ms after the dice are still. */
  readonly hold?: number;
}

export class DiceStage {
  readonly #root: HTMLElement;
  readonly #options: StageOptions;

  /** `root` holds the throw; for the DM it is the book, made inert under the throw. */
  constructor(root: HTMLElement, options: StageOptions) {
    this.#root = root;
    this.#options = options;
  }

  /** Loads the dice ahead of the first roll (it takes a moment the first time). */
  warm(): void {
    warmThrow();
  }

  /**
   * Throws the dice of `result` and shows its total; a new roll replaces one still showing. `quick`
   * (the fight's rolls, ADR 0078): the throw closes by itself that many ms after the dice are still,
   * «Закрыть» and Esc still close it sooner.
   */
  show(result: RollResult, by?: { who: string; title: string }, quick?: number): Promise<void> {
    const { campaign, who, hold } = this.#options;
    return openThrow(
      this.#root,
      { campaign: campaign(), who: by?.who ?? who, title: by?.title ?? result.label, result },
      hold !== undefined
        ? { closable: false, hold, deep: true }
        : quick !== undefined
          ? { hold: quick, deep: true }
          : { deep: true },
    );
  }

  hide(): void {
    closeThrow();
  }
}
