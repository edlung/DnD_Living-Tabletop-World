import { soundOut } from '@ltw/sound';

import { soundOn } from '../sound.ts';

/**
 * The small sounds of a book: a leaf that turns, wax under a seal. Made on the spot from noise, as
 * the dice's knocks are; quiet, and silent when the table's sound is off or not yet allowed.
 */
let grain: AudioBuffer | null = null;

function rustle(
  at: number,
  o: { long: number; from: number; to: number; loud: number; q: number },
): void {
  const sound = soundOut();
  if (!sound) return;
  const { context, out } = sound;
  if (!grain) {
    grain = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = grain.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const start = context.currentTime + at;
  const source = context.createBufferSource();
  source.buffer = grain;
  source.loop = true;
  const band = context.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = o.q;
  band.frequency.setValueAtTime(o.from, start);
  band.frequency.exponentialRampToValueAtTime(o.to, start + o.long);
  const level = context.createGain();
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(o.loud, start + o.long * 0.3);
  level.gain.exponentialRampToValueAtTime(0.0001, start + o.long);
  source.connect(band).connect(level).connect(out);
  source.start(start, Math.random() * 0.5);
  source.stop(start + o.long + 0.02);
}

/** A leaf rises, runs through the air and lies down. */
export function pageSound(): void {
  if (!soundOn()) return;
  rustle(0, { long: 0.3, from: 1700, to: 4200, loud: 0.05, q: 0.7 });
  rustle(0.26, { long: 0.34, from: 4400, to: 1500, loud: 0.06, q: 0.6 });
  rustle(0.66, { long: 0.12, from: 700, to: 260, loud: 0.09, q: 1.2 });
}

/** A seal pressed into warm wax. */
export function sealSound(): void {
  if (!soundOn()) return;
  rustle(0, { long: 0.09, from: 420, to: 120, loud: 0.2, q: 1.4 });
  rustle(0.05, { long: 0.14, from: 1400, to: 500, loud: 0.03, q: 0.8 });
}

/** A heavy drawer runs out of the case and stops. */
export function drawerSound(): void {
  if (!soundOn()) return;
  rustle(0, { long: 0.44, from: 210, to: 330, loud: 0.12, q: 0.9 });
  rustle(0.4, { long: 0.12, from: 190, to: 80, loud: 0.26, q: 1.3 });
}
