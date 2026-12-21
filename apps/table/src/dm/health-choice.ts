import { h, type Html } from '../html.ts';
import type { Fighter, FightState } from '../link.ts';
import { sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { describeVitals, vitals } from '../remote/vitals.ts';
import { differsFromPhone, heroStatus } from './fight-state.ts';
import { lastHeard } from './fight-store.ts';

function conflict(campaign: string, f: Fighter) {
  const phone = lastHeard(campaign, f.source ?? f.id);
  if (!phone || !differsFromPhone(f, phone) || f.hp === null || !f.maxHp) return null;
  const book = vitals({ ...f, hp: f.hp, max: f.maxHp });
  const before = vitals(phone);
  return { phone, book, before, version: JSON.stringify([book, before, phone.device]) };
}

export function healthChoice(campaign: string, f: Fighter): Html | '' {
  const c = conflict(campaign, f);
  if (!c) return '';
  return h`<section class="slip-warn" role="status" data-health="${c.version}">
 <b>${f.name} · хиты расходятся</b><span>В книге ${describeVitals(c.book)}. На телефоне ${describeVitals(c.before)}.</span>
 <span>Пока хиты ведёт мастер. ${c.book.max !== c.before.max ? 'Сверьте уровень на листе.' : ''}</span>
 <div class="slip-row">
 ${c.book.max === c.before.max ? h`<button type="button" class="paper-btn" data-act="fight-hp-offer" data-id="${f.id}">Предложить игроку хиты книги</button>` : ''}
 <button type="button" class="paper-btn" data-act="fight-hp-phone" data-id="${f.id}">Взять хиты телефона</button></div></section>`;
}
export function chooseHealth(
  campaign: string,
  state: FightState,
  id: string,
  button: HTMLElement,
  phone: boolean,
): FightState {
  const f = state.fighters.find((x) => x.id === id);
  const c = f && conflict(campaign, f);
  if (!c || c.version !== button.closest<HTMLElement>('[data-health]')?.dataset['health'])
    return state;
  if (phone) return heroStatus(state, c.phone, 0, true);
  void sendTell(tableRoom(campaign), {
    v: 1,
    campaign,
    kind: 'health',
    to: c.phone.hero,
    body: { book: c.book, before: c.before },
  }).then((count) => {
    button.textContent = count ? 'Ждём согласия игрока' : 'Нет связи. Повторить';
  });
  return state;
}
