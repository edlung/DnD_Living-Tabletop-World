import { write } from './journal.ts';
import { tellCards } from './tell-cards.ts';
import { tellTurn } from './tell-turn.ts';
import { tagDeclarations, settleReceipts } from './fight-receipts.ts';
import { checkWithdrawn, retract, tellHurt } from './tell-hurt.ts';
import { stepBack, whatWas } from './fight-mend.ts';
import type { Campaign, Encounter } from '../data.ts';
import { store } from '../html.ts';
import { screenFighter } from '../remote/screen.ts';
import { current, show, type FightState } from '../link.ts';
import {
  freshFight,
  heroStatus,
  keepHeroHp,
  rollInitiative,
  upgradeSaved,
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

/** The newest status each hero's phone sent while the book was open (ADR 0078 §4). */
const heard = new Map<string, HeroStatus>();

/**
 * The hit points the DM keeps for heroes with no phone (offline Stage 1440), per book: a hero hurt
 * in one fight comes to the next as it left. A matching status or the DM’s decision releases the hero.
 */
interface ByDm {
  readonly hp: number;
  readonly max: number;
  readonly temp: number;
  readonly saves?: HeroStatus['saves'];
  readonly manual?: boolean;
}
const byDmKey = (campaign: Campaign) => `herohp:${campaign.id}`;
const byDmOf = (campaign: Campaign) => store.get<Record<string, ByDm>>(byDmKey(campaign), {});

function rememberByDm(campaign: Campaign, state: FightState): void {
  const was = byDmOf(campaign);
  const next = new Map(Object.entries(was));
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
  if (JSON.stringify(kept) !== JSON.stringify(was)) store.set(byDmKey(campaign), kept);
}

/**
 * A long rest for the heroes whose hit points the DM keeps by hand (offline Stage 1580): whole
 * again, temporary ones gone. Answers how many heroes it was.
 */
export function restByDm(campaign: Campaign): number {
  const kept = Object.entries(byDmOf(campaign));
  if (!kept.length) return 0;
  store.set(
    byDmKey(campaign),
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
  return campaign.encounters.find((e) => e.key === key) ?? null;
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
  const running = campaign.encounters.map((e) => active(e.key)).filter((x) => x !== null);
  return running.length === 1 ? (running[0] ?? null) : null;
}

/** What the TV gets: no log but its last public line (foes' numbers stay in the book). */
export function forTv(state: FightState): FightState {
  return {
    encounter: state.encounter,
    round: state.round,
    turn: state.turn,
    fighters: state.fighters.map(screenFighter),
    event: state.event ?? null,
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
  // …and the damage a hero took, when the phone keeps the hero's hit points (playtest finding 3).
  if (next.started && !next.ended) tellHurt(campaign, before, next.state);
  if (next.started) rememberByDm(campaign, next.state);
}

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
    if (status && !byDmOf(campaign)[hero.key]) state = heroStatus(state, status);
  }
  // Heroes the DM kept by hand in an earlier fight and no phone has spoken for since.
  for (const [hero, kept] of Object.entries(byDmOf(campaign))) {
    const f = state.fighters.find((x) => x.kind === 'hero' && (x.source ?? x.id) === hero);
    const sheet = campaign.heroes.find((x) => x.key === hero)?.sheet;
    if (!f || f.hp !== null || !sheet) continue;
    state = keepHeroHp(
      state,
      f.id,
      sheet.hitPoints.max,
      kept.hp === 0 ? 0 : kept.hp + (sheet.hitPoints.max - kept.max),
    );
    state = {
      ...state,
      fighters: state.fighters.map((x) =>
        x.id === f.id
          ? {
              ...x,
              temp: kept.temp,
              manual: kept.manual ?? kept.hp !== kept.max,
              ...(kept.saves ? { saves: kept.saves } : {}),
            }
          : x,
      ),
    };
    const status = lastHeard(campaign.id, hero);
    if (status) state = heroStatus(state, status);
  }
  // A hero no phone ever spoke for is the book's from the first round (playtest 2026-12-09,
  // finding 10): no press per hero per fight; a matching status takes the hero back.
  for (const f of state.fighters) {
    const sheet = campaign.heroes.find((x) => x.key === (f.source ?? f.id))?.sheet;
    if (f.kind === 'hero' && f.hp === null && sheet)
      state = keepHeroHp(state, f.id, sheet.hitPoints.max);
  }
  const next = { started: true, state };
  steps.delete(keyOf(campaign, encounter.key));
  save(campaign, next, true);
  write(campaign, 'fight', `Бой «${encounter.title}» начат`);
  return next;
}

/** The DM closes the summary: the fight is ready to be played again. */
export function reset(campaign: Campaign, encounter: Encounter): void {
  steps.delete(keyOf(campaign, encounter.key));
  save(campaign, { started: false, state: freshFight(campaign, encounter) }, false);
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
  for (const encounter of campaign.encounters) {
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
