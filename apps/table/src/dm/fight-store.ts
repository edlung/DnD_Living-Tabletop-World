import { write } from './journal.ts';
import { tellCards } from './tell-cards.ts';
import { tellField } from './tell-field.ts';
import { tellTurn } from './tell-turn.ts';
import { tagDeclarations, settleReceipts } from './fight-receipts.ts';
import { checkWithdrawn, retract, tellHurt } from './tell-hurt.ts';
import { stepBack, whatWas } from './fight-mend.ts';
import { allFights, fightName, fightOf, forgetOwnFight, isOwnFight } from './own-fight.ts';
import type { Campaign, Encounter } from '../data.ts';
import { store } from '../html.ts';
import { screenFighter } from '../remote/screen.ts';
import { struckOf } from '../remote/struck.ts';
import { current, show, type Fighter, type FightState, type TvView } from '../link.ts';
import { armourOf, byMaster, healthOf, keepByMaster, type ByMaster } from './hero-health.ts';
import {
  freshFight,
  heroStatus,
  keepHeroHp,
  rollInitiative,
  upgradeSaved,
  write as writeLine,
  type HeroStatus,
} from './fight-state.ts';

/**
 * Where a fight lives on the DM's device (offline Stages 1250, 1340): per book, party size and
 * fight, in `store` (so the state file carries it), and what of it goes to the TV. Started, it is
 * played on the sheet; ended, its summary stays until the DM closes it.
 */
export interface Local {
  readonly started: boolean;
  /** Ended: the sheet shows the summary of `state` (ADR 0078 §6). */
  readonly ended?: boolean;
  readonly state: FightState;
}

const fights = new Map<string, Local>();

const keyOf = (campaign: Campaign, encounter: string) =>
  // Per party size: a table of five fights other foes than a table of three (offline Stage 1300).
  `${campaign.id}:${String(campaign.heroes.length)}:${encounter}`;

/** What the table looked at when a fight was laid out: it comes back when the fight ends. */
const beforeKey = (campaign: string): string => `beforefight:${campaign}`;
export function keepBefore(campaign: string, view: TvView): void {
  store.set(beforeKey(campaign), view);
}
/** Only a picture of a place or of a moment is worth coming back to. */
export function viewBefore(campaign: string): TvView | null {
  const was = store.get<TvView | null>(beforeKey(campaign), null);
  store.drop(beforeKey(campaign));
  return was?.kind === 'scene' || was?.kind === 'title' ? was : null;
}

/** The newest status each hero's phone sent while the book was open (ADR 0078 §4). */
const heard = new Map<string, HeroStatus>();

/**
 * The hit points the DM keeps for heroes with no phone (offline Stage 1440), per book: a hero hurt
 * in one fight comes to the next as it left. A matching status or the DM’s decision releases the hero.
 */
function rememberByDm(campaign: Campaign, state: FightState): void {
  const was = byMaster(campaign);
  const next = new Map<string, ByMaster>(Object.entries(was));
  for (const f of state.fighters) {
    if (f.kind !== 'hero') continue;
    const hero = f.source ?? f.id;
    if (f.byDm && f.hp !== null)
      next.set(hero, {
        hp: f.hp,
        max: f.maxHp ?? f.hp,
        temp: f.temp ?? 0,
        manual: f.manual ?? false,
        ...(f.saves ? { saves: f.saves } : {}),
      });
    else if (f.heard) next.delete(hero);
  }
  const kept = Object.fromEntries(next);
  if (JSON.stringify(kept) !== JSON.stringify(was)) keepByMaster(campaign, kept);
}

/**
 * A long rest for the heroes whose hit points the DM keeps by hand (offline Stage 1580): whole
 * again, temporary ones gone. Answers how many heroes it was.
 */
export function restByDm(campaign: Campaign): number {
  const kept = Object.entries(byMaster(campaign));
  if (!kept.length) return 0;
  keepByMaster(
    campaign,
    Object.fromEntries(
      kept.map(([hero, was]) => [
        hero,
        { ...was, hp: was.max, temp: 0, manual: true, saves: { ok: 0, fail: 0 } },
      ]),
    ),
  );
  return kept.length;
}

export function encounterOf(campaign: Campaign, key: string | null | undefined): Encounter | null {
  return fightOf(campaign, key);
}

/** A saved fight, read with the book's current pictures and the fields Stage 1340 added. */
export function local(campaign: Campaign, encounter: Encounter): Local {
  const key = keyOf(campaign, encounter.key);
  let found = fights.get(key);
  if (!found) {
    const saved = store.get<Local | null>(`fight:${key}`, null);
    found = saved
      ? { ...saved, state: upgradeSaved(campaign, encounter, saved.state) }
      : { started: false, state: freshFight(campaign, encounter) };
    fights.set(key, found);
  }
  return found;
}

/** The fights are read from the device again: a rehearsal has put them back. */
export function rereadFights(campaign: Pick<Campaign, 'id'>): void {
  for (const key of [...fights.keys()])
    if (key.startsWith(`${campaign.id}:`)) {
      fights.delete(key);
      steps.delete(key);
    }
}

function savedFight(campaign: Campaign, encounter: Encounter): Local | null {
  const key = keyOf(campaign, encounter.key);
  return (
    fights.get(key) ??
    (store.get<Local | null>(`fight:${key}`, null) ? local(campaign, encounter) : null)
  );
}

/** After a reload the book can be open on a scene while the fight carries on. */
export function activeFight(campaign: Campaign, selected: string | null): FightState | null {
  const active = (key: string | null) => {
    const encounter = encounterOf(campaign, key);
    const found = encounter && savedFight(campaign, encounter);
    return found?.started && !found.ended ? found.state : null;
  };
  const picked = active(selected);
  if (picked) return picked;
  const shown = current(campaign.id)?.view;
  const onTv = shown?.kind === 'fight' ? active(shown.fight.encounter) : null;
  if (onTv) return onTv;
  const running = allFights(campaign)
    .map((e) => active(e.key))
    .filter((x) => x !== null);
  return running.length === 1 ? (running[0] ?? null) : null;
}

/** A line for everybody about a hero in the fight that goes on; false when they are in none. */
export function sayInFight(
  campaign: Campaign,
  hero: string,
  words: (name: string) => string,
): boolean {
  const state = activeFight(campaign, null);
  const f = state?.fighters.find((x) => x.kind === 'hero' && (x.source ?? x.id) === hero);
  if (!state || !f) return false;
  save(
    campaign,
    { started: true, state: writeLine(state, { text: words(f.name), public: true }) },
    false,
  );
  return true;
}

/** The fight without those who got up from the table; the turn stays with whoever has it, or passes on. */
export function without(state: FightState, who: readonly string[]): FightState {
  const stays = (f: Fighter) => f.kind !== 'hero' || who.includes(f.source ?? f.id);
  const fighters = state.fighters.filter(stays);
  if (fighters.length === state.fighters.length) return state;
  const before = state.fighters.slice(0, state.turn).filter(stays).length;
  return { ...state, fighters, turn: fighters.length ? before % fighters.length : 0 };
}

/**
 * A fight is kept by the number of heroes at the table. When somebody sits down or gets up in the
 * middle of one (`who` plays from now on), it goes on (ADR 0122): a newcomer joins it with
 * «Добавить бойца».
 */
export function carryFight(campaign: Campaign, who: readonly string[]): void {
  const state = activeFight(campaign, null);
  if (!state) return;
  const from = keyOf(campaign, state.encounter);
  const to = `${campaign.id}:${String(who.length)}:${state.encounter}`;
  const next: Local = { started: true, state: without(state, who) };
  fights.delete(from);
  store.drop(`fight:${from}`);
  fights.set(to, next);
  store.set(`fight:${to}`, next);
}

/** What the TV gets: no log but its last public line (foes' numbers stay in the book). */
export function forTv(state: FightState): FightState {
  const struck = struckOf(state);
  return {
    encounter: state.encounter,
    round: state.round,
    turn: state.turn,
    fighters: state.fighters.map(screenFighter),
    event: state.event ?? null,
    ...(struck ? { struck } : {}),
  };
}

/**
 * Keeps the fight; `cast` sends it to the TV, and a TV already showing it follows every change.
 */
export function save(campaign: Campaign, next: Local, cast: boolean): void {
  const key = keyOf(campaign, next.state.encounter);
  const before = fights.get(key)?.state ?? null;
  next = { ...next, state: tagDeclarations(before, next.state) };
  fights.set(key, next);
  store.set(`fight:${key}`, next);
  const tv = current(campaign.id);
  const onTv =
    tv?.campaign === campaign.id &&
    tv.view.kind === 'fight' &&
    tv.view.fight.encounter === next.state.encounter;
  if (next.started && !next.ended && (cast || onTv))
    show(campaign.id, { kind: 'fight', fight: forTv(next.state) });
  // The heroes' conditions to their players' phones (offline Stage 1400).
  tellCards(campaign, next.state, next.started && !next.ended);
  // …and whose turn it is (offline Stage 1550).
  tellTurn(campaign, next.state, next.started && !next.ended);
  tellField(
    campaign,
    encounterOf(campaign, next.state.encounter),
    next.state,
    next.started && !next.ended,
  );
  // …and the damage a hero took, when the phone keeps the hero's hit points (playtest finding 3).
  if (next.started && !next.ended) tellHurt(campaign, before, next.state);
  if (next.started) rememberByDm(campaign, next.state);
}

const seen = (state: FightState, id: string, now: Partial<Fighter>): FightState => ({
  ...state,
  fighters: state.fighters.map((f) => (f.id === id ? { ...f, ...now } : f)),
});

/** Return a running encounter to the TV. Only a fresh encounter rolls initiative. */
export function start(campaign: Campaign, encounter: Encounter): Local {
  const found = local(campaign, encounter);
  if (found.started) {
    if (!found.ended) show(campaign.id, { kind: 'fight', fight: forTv(found.state) });
    return found;
  }
  let state = rollInitiative(campaign, encounter);
  for (const hero of campaign.heroes) {
    const status = lastHeard(campaign.id, hero.key);
    if (status && !byMaster(campaign)[hero.key]) state = heroStatus(state, status);
  }
  // A hero no phone speaks for is the book's from the first round (playtest 2026-12-09, finding 10),
  // and comes as wounded as the last fight, the master or the phone's last word left the hero; a
  // matching status takes the hero back.
  for (const f of state.fighters) {
    const hero = campaign.heroes.find((x) => x.key === (f.source ?? f.id));
    if (f.kind !== 'hero' || !hero) continue;
    state = seen(state, f.id, { ac: armourOf(campaign, hero) });
    if (f.hp !== null) continue;
    const was = healthOf(campaign, hero);
    const { hp, max, temp, saves } = was;
    state =
      was.by === 'nobody'
        ? keepHeroHp(state, f.id, max)
        : seen(keepHeroHp(state, f.id, max, hp), f.id, {
            temp,
            manual: byMaster(campaign)[hero.key]?.manual ?? hp !== max,
            ...(saves ? { saves } : {}),
          });
    const status = lastHeard(campaign.id, hero.key);
    if (status) state = heroStatus(state, status);
  }
  const next = { started: true, state };
  steps.delete(keyOf(campaign, encounter.key));
  save(campaign, next, true);
  write(campaign, 'fight', `${fightName(encounter)} начат`);
  return next;
}

/** The DM closes the summary: the fight is ready to be played again. */
export function reset(campaign: Campaign, encounter: Encounter): void {
  steps.delete(keyOf(campaign, encounter.key));
  save(campaign, { started: false, state: freshFight(campaign, encounter) }, false);
  // The table's own fight was made for once.
  if (isOwnFight(encounter.key)) forgetOwnFight(campaign, encounter.key);
}

/**
 * A hero's status from a phone: remembered, and taken into every started fight of this book and
 * party that has the hero. Returns whether a fight changed.
 */
export function takeStatus(
  campaign: Campaign,
  status: HeroStatus,
  notice?: (text: string) => void,
): boolean {
  const previous = lastHeard(campaign.id, status.hero);
  if (
    status.sentAt &&
    previous?.sentAt &&
    status.device === previous.device &&
    status.sentAt < previous.sentAt
  )
    return false;
  checkWithdrawn(campaign.id, status.hero, status.pending ?? []);
  const receipts = status.receipts ?? [];
  const receiptKey = `hurt-seen:${campaign.id}:${status.hero}`;
  const known = new Set(store.get<string[]>(receiptKey, []));
  const accounted = receipts.reduce((sum, r) => sum + (known.has(r.id) ? 0 : r.lost), 0);
  if (receipts.some((r) => !known.has(r.id))) {
    for (const r of receipts) known.add(r.id);
    store.set(receiptKey, [...known].slice(-64));
  }
  heard.set(`${campaign.id}:${status.hero}`, status);
  let changed = false;
  for (const encounter of allFights(campaign)) {
    const key = keyOf(campaign, encounter.key);
    const found = savedFight(campaign, encounter);
    if (!found?.started) continue;
    const settled = settleReceipts(found.state, status.hero, receipts, !!found.ended);
    if (settled !== found.state && notice)
      for (const l of settled.log ?? []) {
        if (
          l.hurtId &&
          !l.declared &&
          l.accepted &&
          found.state.withdrawn?.some((o) => o.id === l.hurtId)
        )
          notice(l.text);
      }
    if (found.ended) {
      if (settled === found.state) continue;
      // A late acknowledgement only revises its frozen summary. Other ongoing fights keep their turns.
      const updated = { ...found, state: settled };
      fights.set(key, updated);
      store.set('fight:' + key, updated);
      changed = true;
      continue;
    }
    const state = heroStatus(settled, status, accounted);
    if (state === found.state) continue;
    save(campaign, { ...found, state }, false);
    changed = true;
  }
  return changed;
}

/** The status a hero's phone sent last, if any. */
export const lastHeard = (campaign: string, hero: string): HeroStatus | undefined =>
  heard.get(`${campaign}:${hero}`);

/**
 * The DM's steps of each fight, newest last (offline Stage 1460): what «Отменить» goes back to.
 * Kept while the book is open; a reload starts with nothing to undo.
 */
const steps = new Map<string, FightState[]>();
const MAX_STEPS = 40;

/** Before a step of the DM's changes the fight: the state it can be undone to. */
export function remember(campaign: Campaign, found: Local): void {
  const key = keyOf(campaign, found.state.encounter);
  const list = steps.get(key) ?? [];
  if (list[list.length - 1] === found.state) return;
  steps.set(key, [...list, found.state].slice(-MAX_STEPS));
}

export function canUndo(campaign: Campaign, encounter: string): boolean {
  return (steps.get(keyOf(campaign, encounter))?.length ?? 0) > 0;
}

/** Takes the DM's last step back; answers what it was, or null with nothing to undo. */
export function undo(campaign: Campaign, encounter: Encounter): string | null {
  const key = keyOf(campaign, encounter.key);
  const list = steps.get(key) ?? [];
  const before = list[list.length - 1];
  if (!before) return null;
  const found = local(campaign, encounter);
  steps.set(key, list.slice(0, -1));
  save(campaign, { ...found, state: stepBack(before, found.state) }, false);
  return (
    (whatWas(before, found.state) ?? 'последнее действие') +
    retract(campaign.id, before, found.state)
  );
}
