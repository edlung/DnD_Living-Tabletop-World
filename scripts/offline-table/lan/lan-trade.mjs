// The room transports requests. Only the book can acknowledge a durable write.
// Use a fresh one-use ticket for each seat and command, independent of TV resets.
import { randomBytes } from 'node:crypto';
import './power-rules.js';
import './life-rules.js';
import './growth-rules.js';
import './calendar-rules.js';
import './weather-rules.js';
import './camp-rules.js';
import './road-rules.js';
import './loot-rules.js';
import './market-rules.js';
import './craft-rules.js';
import './sight-rules.js';
import './move-rules.js';
import './reach-rules.js';
import './spell-rules.js';
import './pulse-rules.js';
import './charm-rules.js';
import './area-rules.js';
import './grip-rules.js';
import './tactic-rules.js';
import './action-rules.js';
import './effect-rules.js';
import './gear-rules.js';
import './quest-rules.js';
import './contact-rules.js';
import './clue-rules.js';
import './decision-rules.js';
import './strike-rules.js';
import './trade-rules.js';

const rules = globalThis.TradeRules;
const ticket = () => randomBytes(16).toString('hex');
export function seat(player) {
  player.permit = ticket();
  player.receipt = null;
  player.order = null;
}
export function forBook(room, body, players) {
  if (body.inventory === null || rules.valid(body.inventory)) room.inventory = body.inventory;
  room.strikes = body.strikes ?? null;
  room.walks = body.walks ?? null;
  room.actions = body.actions ?? null;
  const requests = [];
  for (const p of players) {
    const order = p.order;
    if (!order) continue;
    const result = body.results?.find?.((r) => r?.id === order.id);
    if (
      result &&
      (result.error === null || Object.hasOwn(rules.errors, result.error)) &&
      (result.error ||
        order.change.type === 'walk' ||
        room.inventory?.bags[p.hero].last === order.id)
    ) {
      p.receipt = { id: order.id, error: result.error };
      p.order = null;
      p.permit = ticket();
    } else requests.push(order);
  }
  return { revision: room.inventory?.seq ?? null, requests };
}
export function forPlayer(room, p, body) {
  if (!p.hero) return null;
  if (
    body.action === 'trade' &&
    body.ticket === p.permit &&
    !p.order &&
    body.hero === p.hero &&
    rules.command(body.change) &&
    room.inventory
  ) {
    p.order = { id: p.permit, by: p.hero, change: body.change };
  }
  const ledger = room.inventory;
  const current = body.known === ledger?.seq && body.hero === p.hero && body.seat === p.permit;
  return {
    permit: p.permit,
    ...(room.actions?.[p.hero] ? { actions: room.actions[p.hero] } : {}),
    ...(room.walks?.[p.hero] ? { walk: room.walks[p.hero] } : {}),
    ...(room.strikes?.[p.hero] ? { strike: room.strikes[p.hero] } : {}),
    pending: !!p.order,
    receipt: p.receipt,
    ...(!current || !ledger ? { stock: ledger ? rules.view(ledger, p.hero) : null } : {}),
  };
}
