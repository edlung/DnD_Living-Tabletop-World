import type { Ability } from '../data.ts';
import type { Mode as RollMode, Outcome } from '../fight/rules.ts';
import type { FightState } from '../link.ts';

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
  /** The Sneak Attack was thrown by the book for this blow. */
  readonly sneaked?: boolean;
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
      /** The number was typed by the master: its damage is asked for next, not awaited from a phone. */
      readonly typed?: true;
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
  | {
      readonly kind: 'conditions';
      readonly target: string;
      readonly rounds: number | null;
    }
  /** Damage to several figures at once (offline Stage 1580): who is caught, whole or by half. */
  | {
      readonly kind: 'area';
      readonly by?: string;
      readonly step: 'who' | 'how';
      readonly value: string;
      readonly hit: Readonly<Record<string, 'full' | 'half'>>;
      /** What a save asks for, when a spell asks it: «Ловкость, Сл 13». */
      readonly ask?: {
        readonly ability: Ability;
        readonly dc: number;
        readonly title: string;
        /** Whoever saves takes nothing (a cantrip), not half. */ readonly negates?: boolean;
      };
      /** The saves the phones answered with, by figure. */
      readonly heard?: Readonly<Record<string, number>>;
    }
  | { readonly kind: 'join' }
  /** Every initiative on one sheet, typed over the book's (study of 2026-12-28). */
  | { readonly kind: 'order' }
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
  /** The blow applied last: a step back opens its outcome again, with the number to correct. */
  struck: { readonly state: FightState; readonly attempt: Attempt } | null;
  /** A line the slip shows once: a concentration check to make, a damage told to a player. */
  notice: string | null;
  /** Whoever holds a spell and was hurt: the save that keeps it waits (`fight-vigil.ts`). */
  hold: { readonly id: string; readonly dc: number } | null;
  /** What waits for its target while somebody is let into the fight. */
  waits: Mode | null;
}

export const ui: Ui = {
  encounter: null,
  picked: null,
  mode: { kind: 'idle' },
  lastTarget: new Map(),
  struck: null,
  notice: null,
  hold: null,
  waits: null,
};

/** A fresh sheet for another fight. */
export function focus(encounter: string): void {
  if (ui.encounter === encounter) return;
  ui.encounter = encounter;
  ui.picked = null;
  ui.mode = { kind: 'idle' };
  ui.lastTarget.clear();
  ui.struck = null;
  ui.notice = null;
  ui.hold = null;
  ui.waits = null;
}
