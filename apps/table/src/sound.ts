import { listenForUnlock } from '@ltw/sound';
import { store } from './html.ts';

/** The dice's knocks (the product's synthesized ones): on or off, kept on this device. */
let unlocked = false;
/** Sound may start only after a press; the first press anywhere unlocks it. */
export function allowSound(): void {
  if (unlocked) return;
  unlocked = true;
  listenForUnlock();
}

export const soundOn = (): boolean => store.get('sound', true);
export const setSound = (on: boolean): void => {
  store.set('sound', on);
};
