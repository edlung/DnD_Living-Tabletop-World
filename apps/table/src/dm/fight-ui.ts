import type { Mode as RollMode, Outcome } from '../fight/rules.ts';

/**
 * What the fight's sheet is doing between two presses (ADR 0078 §2): which figure's slip is open
 * and which step of an attack or an entry the DM is at. Not kept: a reload opens the fight at its
 * active figure.
 */
export interface Attempt {
  readonly attacker: string;
  readonly target: string;
  /** The attack in the figure's list, or null when the roll names no known weapon. */
  readonly attack: number | null;
  readonly label: string;
  readonly total: number;
  readonly natural: 'twenty' | 'one' | null;
  /** The armour class with the target's cover added. */
  readonly ac: number;
  readonly cover: number;
  readonly outcome: Outcome;
  /** The d20 face that made a Champion's hit critical (offline Stage 1410). */
  readonly champion?: number;
  readonly mode: RollMode;
  readonly reasons: readonly string[];
  /** The damage rolled or typed, and whether it was applied. */
  readonly damage: number | null;
  readonly applied: boolean;
  readonly extra?: number;
}

export type Keypad = 'damage' | 'heal' | 'temp' | 'attack' | 'hit' | 'init';

export type Mode =
  | { readonly kind: 'idle' }
  /** Waiting for a target: a foe's attack, or a hero's attack whose roll is known (`heard`). */
  | {
      readonly kind: 'target';
      readonly attacker: string;
      readonly attack: number | null;
      readonly heard?: {
        readonly total: number;
        readonly natural: 'twenty' | 'one' | null;
        /** The d20's face, for a Champion's 19 (offline Stage 1410). */
        readonly face?: number | null;
      };
      /** The target for a hero's damage that came without an attack (`hit` damage). */
      readonly damage?: number;
      readonly extra?: number;
      /** A target out of the attack's reach, waiting for «всё равно». */
      readonly far?: string;
      /** «Следующий ход» was pressed over damage that waits for its target (`fight-owed.ts`). */
      readonly asked?: boolean;
    }
  | {
      readonly kind: 'result';
      readonly attempt: Attempt;
      /** «Следующий ход» was pressed over damage not applied (`fight-owed.ts`). */
      readonly asked?: boolean;
    }
  | {
      readonly kind: 'keypad';
      readonly target: string;
      readonly purpose: Keypad;
      readonly value: string;
      /** The attack whose damage is typed (`hit` from an outcome). */
      readonly attempt?: Attempt;
    }
  | { readonly kind: 'conditions'; readonly target: string; readonly rounds: number | null }
  /** Damage to several figures at once (offline Stage 1580): who is caught, whole or by half. */
  | {
      readonly kind: 'area';
      readonly by?: string;
      readonly step: 'who' | 'how';
      readonly value: string;
      readonly hit: Readonly<Record<string, 'full' | 'half'>>;
    }
  | { readonly kind: 'join' }
  | { readonly kind: 'log' }
  | { readonly kind: 'notes' }
  | { readonly kind: 'end' };

export interface Ui {
  encounter: string | null;
  /** The figure whose slip is open; null: whoever's turn it is. */
  picked: string | null;
  mode: Mode;
  /** The last target each attacker hit or missed: a hero's damage roll goes there. */
  readonly lastTarget: Map<string, string>;
  /** A line the slip shows once: a concentration check to make, a damage told to a player. */
  notice: string | null;
}

export const ui: Ui = {
  encounter: null,
  picked: null,
  mode: { kind: 'idle' },
  lastTarget: new Map(),
  notice: null,
};

/** A fresh sheet for another fight. */
export function focus(encounter: string): void {
  if (ui.encounter === encounter) return;
  ui.encounter = encounter;
  ui.picked = null;
  ui.mode = { kind: 'idle' };
  ui.lastTarget.clear();
  ui.notice = null;
}
