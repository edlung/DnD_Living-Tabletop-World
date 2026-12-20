import { sendPause } from '../remote/relay.ts';
import { joinedRoom } from '../remote/room.ts';

/**
 * The card's call for a pause and its answer (offline Stage 1360, ADR 0080; playtest 2026-12-09,
 * finding 4). The relay's answer only says the call reached an open book, so the card says «ушла»;
 * «Мастер увидел» is said when the DM presses «Понятно» — the book then tells every card `paused`,
 * without a name, and only a card that asked in the last quarter of an hour says it.
 */
const ASKED_FOR_MS = 15 * 60_000;
const asked = new Map<string, number>();

export async function askPause(campaign: string): Promise<string> {
  const room = joinedRoom(campaign);
  const count = room ? await sendPause(room, campaign) : null;
  if (count === null) return 'Нет связи со столом: скажите мастеру сами или покажите знак.';
  if (count === 0) return 'Книга мастера сейчас закрыта: скажите мастеру сами.';
  asked.set(campaign, Date.now());
  return 'Просьба ушла мастеру. Когда он нажмёт «Понятно», здесь появится отметка.';
}

/** The book says its DM saw a call: true once for the card that asked. */
export function pauseSeen(campaign: string, now: number = Date.now()): boolean {
  const at = asked.get(campaign);
  if (at === undefined) return false;
  asked.delete(campaign);
  return now - at < ASKED_FOR_MS;
}
