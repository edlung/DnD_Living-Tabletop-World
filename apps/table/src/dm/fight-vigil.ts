import type { Campaign } from '../data.ts';
import { deathSave, deathState, type DeathSaves } from '../fight/rules.ts';
import { h, raw, type Html } from '../html.ts';
import type { FightState, Fighter } from '../link.ts';
import type { RollResult, RollSpec } from '../roll.ts';
import { saveBonus } from '../sheet.ts';
import { foeOf, heroOf } from './fight-attacks.ts';
import { write } from './fight-state.ts';
import type { Encounter } from '../data.ts';
import type { Ui } from './fight-ui.ts';

/**
 * The two throws that nobody makes for a hero without a phone (found 2026-12-24 at a table with real
 * dice): the save against death on a fallen hero's turn, and the save that keeps a spell when whoever
 * holds it is hurt. The book throws them, or takes what the player's own die said.
 */
const NONE: DeathSaves = { ok: 0, fail: 0 };
const change = (state: FightState, id: string, to: (f: Fighter) => Fighter): FightState => ({
  ...state,
  fighters: state.fighters.map((f) => (f.id === id ? to(f) : f)),
});

/** Three of one or three of the other, with the throw and its two outcomes by hand. */
export function dyingBlock(f: Fighter, gentle: boolean): Html {
  if (gentle || f.kind !== 'hero' || !f.byDm || f.hp !== 0) return raw('');
  const saves = f.saves ?? NONE;
  const now = deathState(saves);
  const marks = (n: number, kind: 'ok' | 'fail') =>
    h`<span class="vigil-marks is-${kind}" role="img" aria-label="${kind === 'ok' ? 'Успехов' : 'Провалов'}: ${n} из 3">${[0, 1, 2].map((i) => h`<i class="${i < n ? 'on' : ''}"></i>`)}</span>`;
  const by = (how: string, words: string) =>
    h`<button type="button" class="paper-btn" data-act="fight-dying" data-id="${f.id}" data-how="${how}">${words}</button>`;
  return h`<section class="slip-vigil" data-state="${now}"><h4>Спасброски от смерти</h4>
    <p>Успехи ${marks(saves.ok, 'ok')} Провалы ${marks(saves.fail, 'fail')}</p>
    ${
      now === 'dead'
        ? h`<p><b>Герой погиб.</b> Лечение уже не поможет.</p>`
        : now === 'stable'
          ? h`<p><b>Состояние стабильно.</b> Герой без сознания, пока его не вылечат.</p>`
          : h`<div class="slip-row"><button type="button" class="paper-btn is-primary" data-act="fight-dying" data-id="${f.id}" data-how="roll"><span>Бросить к20</span></button>${by('ok', 'Успех: 10 и больше')}${by('fail', 'Провал')}</div>
          <p class="muted small">Двадцать поднимает с 1 хитом, единица считается за два провала.</p>`
    }</section>`;
}

/** Who is to save for a held spell, and against what. */
export function holdBlock(ui: Pick<Ui, 'hold'>, state: FightState): Html {
  const f = state.fighters.find((x) => x.id === ui.hold?.id);
  if (!ui.hold || !f?.concentrating) return raw('');
  return h`<section class="slip-vigil" role="status"><p><b>${f.name} держит заклинание.</b> Спасбросок Телосложения, Сл ${ui.hold.dc}.</p>
    <div class="slip-row"><button type="button" class="paper-btn is-primary" data-act="fight-hold" data-how="roll"><span>Бросить</span></button><button type="button" class="paper-btn" data-act="fight-hold" data-how="kept">Удержано</button><button type="button" class="paper-btn" data-act="fight-hold" data-how="lost">Прервано</button></div></section>`;
}

interface Tools {
  readonly campaign: Campaign;
  readonly encounter: Encounter;
  readonly ui: Ui;
  readonly roll: (spec: RollSpec) => RollResult;
}

/** The presses of both; null when the press is neither's. */
export function vigilPress(
  act: string,
  target: HTMLElement,
  state: FightState,
  { campaign, encounter, ui, roll }: Tools,
): FightState | null {
  const how = target.dataset['how'];
  if (act === 'fight-dying') {
    const f = state.fighters.find((x) => x.id === target.dataset['id']);
    if (!f?.byDm || f.hp !== 0) return state;
    const thrown =
      how === 'roll'
        ? roll({ label: `${f.name}: от смерти`, dice: [{ sides: 20, count: 1 }], modifier: 0 })
            .total
        : how === 'ok'
          ? 10
          : 2;
    const after = deathSave(f.saves ?? NONE, thrown);
    if (after.state === 'up')
      return write(
        change(state, f.id, (x) => ({ ...x, hp: 1, saves: NONE })),
        { text: `${f.name} приходит в себя с 1 хитом`, public: true },
      );
    const said =
      after.state === 'dead'
        ? 'умирает'
        : after.state === 'stable'
          ? 'больше не умирает'
          : thrown >= 10
            ? 'держится'
            : 'слабеет';
    return write(
      change(state, f.id, (x) => ({ ...x, saves: after.saves })),
      { text: `${f.name} ${said}`, public: true },
    );
  }
  if (act !== 'fight-hold' || !ui.hold) return null;
  const { id, dc } = ui.hold;
  const f = state.fighters.find((x) => x.id === id);
  ui.hold = null;
  if (!f) return state;
  let kept = how === 'kept';
  let words = '';
  if (how === 'roll') {
    const hero = heroOf(campaign, f);
    const bonus = hero
      ? saveBonus(hero.sheet, 'con')
      : (foeOf(campaign, encounter, f)?.statBlock.savingThrows?.con ?? 0);
    const { total } = roll({
      label: `${f.name}: спасбросок Телосложения`,
      dice: [{ sides: 20, count: 1 }],
      modifier: bonus,
    });
    kept = total >= dc;
    words = ` (${String(total)} против ${String(dc)})`;
  }
  ui.notice = `${f.name}: заклинание ${kept ? 'удержано' : 'прервано'}${words}.`;
  return kept
    ? state
    : write(
        change(state, id, (x) => ({ ...x, concentrating: false })),
        { text: `${f.name} теряет концентрацию`, public: true },
      );
}
