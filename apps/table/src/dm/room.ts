import { onSoundChange, soundOut } from '@ltw/sound';

import { AmbiencePlayer } from '../ambience/player.ts';
import { AMBIENCE_WORD, isAmbience, type Ambience } from '../ambience/kinds.ts';
import type { Campaign } from '../data.ts';
import { store } from '../html.ts';
import { soundOn } from '../sound.ts';
import { write } from './journal.ts';

/**
 * The room around the book (offline Stage 1390, ADR 0083): the night page and the large type,
 * kept on this device for every book, and the table's sound — a synthesized soundscape the DM picks
 * in the TV's menu, played from the DM's device (so through the TV when it carries the sound),
 * quiet while the book's sound is off, kept for the book and picked up again after the first press.
 */
const NIGHT = 'night';
const TYPE = 'type';

export const nightOn = (): boolean => store.get<boolean>(NIGHT, false);
export const largeType = (): boolean => store.get<boolean>(TYPE, false);

function paintRoom(dm: HTMLElement): void {
  dm.dataset['night'] = nightOn() ? 'on' : 'off';
  dm.dataset['type'] = largeType() ? 'large' : 'normal';
  for (const button of dm.querySelectorAll<HTMLElement>('[data-act="night"]'))
    button.setAttribute('aria-pressed', String(nightOn()));
  for (const button of dm.querySelectorAll<HTMLElement>('[data-act="type"]'))
    button.setAttribute('aria-pressed', String(largeType()));
}

export function bindRoom(dm: HTMLElement, campaign: Campaign): () => void {
  const key = `ambience:${campaign.id}`;
  const kept = store.get<unknown>(key, null);
  let chosen: Ambience | null = isAmbience(kept) ? kept : null;
  let player: AmbiencePlayer | null = null;

  const paintSound = () => {
    for (const button of dm.querySelectorAll<HTMLElement>('[data-act="ambience"]'))
      button.setAttribute('aria-pressed', String((button.dataset['arg'] || null) === chosen));
  };
  /** Plays what is chosen when sound may run here; the book's switch silences it. */
  const sync = () => {
    const out = soundOut();
    if (!out) return;
    player ??= new AmbiencePlayer(out.context, out.out);
    player.volume(1);
    player.play(soundOn() ? chosen : null);
  };
  const timer = window.setInterval(() => {
    player?.fill();
  }, 500);
  const offSound = onSoundChange(sync);

  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target || !dm.contains(target)) return;
    switch (target.dataset['act']) {
      case 'night':
        store.set(NIGHT, !nightOn());
        paintRoom(dm);
        break;
      case 'type':
        store.set(TYPE, !largeType());
        paintRoom(dm);
        break;
      case 'ambience': {
        const arg = target.dataset['arg'] ?? '';
        chosen = isAmbience(arg) ? arg : null;
        store.set(key, chosen);
        // The sound is tried while reading too: it is logged in an evening, and begins none.
        write(campaign, 'tv', `Звук стола: ${chosen ? AMBIENCE_WORD[chosen] : 'тишина'}`, {
          begins: false,
        });
        paintSound();
        sync();
        break;
      }
      case 'sound':
        // The book's own press switched the sound (it runs first): the soundscape follows.
        sync();
        break;
    }
  };
  dm.addEventListener('click', onClick);
  paintRoom(dm);
  paintSound();
  sync();
  return () => {
    window.clearInterval(timer);
    offSound();
    dm.removeEventListener('click', onClick);
    player?.play(null);
  };
}
