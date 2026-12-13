import { onSoundChange, soundOut } from './audio.ts';
import type { Throw } from './engine/engine.ts';
import {
  landingPassage,
  passagesForThrow,
  type DiceTake,
  type RecordedPassage,
} from './recorded-dice.ts';
import { getDiceSettings, onDiceSettingsChange } from './settings.ts';

const urls = import.meta.glob<string>('./samples/*.wav', {
  eager: true,
  query: '?url',
  import: 'default',
});
const banks = new WeakMap<AudioContext, Map<DiceTake, Promise<AudioBuffer | null>>>();

function load(context: AudioContext, take: DiceTake): Promise<AudioBuffer | null> {
  const bank = banks.get(context) ?? new Map<DiceTake, Promise<AudioBuffer | null>>();
  banks.set(context, bank);
  const cached = bank.get(take);
  if (cached) return cached;
  const url = urls['./samples/' + take + '.wav'];
  if (!url) return Promise.resolve(null);
  const pending = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      return context.decodeAudioData(await res.arrayBuffer());
    })
    .catch(() => {
      bank.delete(take);
      return null;
    });
  bank.set(take, pending);
  return pending;
}

/** Let the first take download while the 3D renderer prepares its meshes. */
export function warmDiceTake(take: DiceTake | null): void {
  const sound = soundOut();
  if (take && sound && getDiceSettings().sound) void load(sound.context, take);
}

/** Decode the usual take as soon as this device allows sound, before the first button press to roll. */
export function prepareDiceTray(take: DiceTake): () => void {
  function prepare() {
    if (!soundOut() || !getDiceSettings().sound) return;
    warmDiceTake(take);
    stop();
  }
  const offAudio = onSoundChange(prepare);
  const offSettings = onDiceSettingsChange(prepare);
  function stop() {
    offAudio();
    offSettings();
  }
  prepare();
  return stop;
}

function playPassage(
  sound: NonNullable<ReturnType<typeof soundOut>>,
  buffer: AudioBuffer,
  part: RecordedPassage,
  elapsed: number,
  signal: AbortSignal,
) {
  const { context, out } = sound;
  const skipped = Math.max(0, elapsed - part.at) * part.rate;
  const remaining = part.length - skipped;
  if (signal.aborted || !getDiceSettings().sound || remaining < 0.012) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = part.rate;
  const pan = context.createStereoPanner();
  pan.pan.value = part.pan * 0.4;
  const level = context.createGain();
  const volume = () => {
    const settings = getDiceSettings();
    return settings.sound ? settings.volume : 0;
  };
  level.gain.value = volume();
  const unsubscribe = onDiceSettingsChange(() => {
    level.gain.setTargetAtTime(volume(), context.currentTime, 0.005);
  });
  const fade = context.createGain();
  const now = context.currentTime;
  const end = now + remaining / part.rate;
  fade.gain.setValueAtTime(0, now);
  fade.gain.linearRampToValueAtTime(1, now + 0.003);
  fade.gain.setValueAtTime(1, end - 0.006);
  fade.gain.linearRampToValueAtTime(0, end);
  source.connect(fade).connect(pan).connect(level).connect(out);
  const stop = () => {
    const t = context.currentTime;
    level.gain.cancelScheduledValues(t);
    level.gain.setTargetAtTime(0, t, 0.003);
    source.stop(t + 0.016);
  };
  signal.addEventListener('abort', stop, { once: true });
  source.onended = () => {
    signal.removeEventListener('abort', stop);
    unsubscribe();
    source.disconnect();
    fade.disconnect();
    pan.disconnect();
    level.disconnect();
  };
  source.start(now, part.offset + skipped, remaining);
}

export function playRecordedThrow(thrown: Throw, take: DiceTake, signal: AbortSignal): void {
  const sound = soundOut();
  if (!sound || !getDiceSettings().sound || signal.aborted) return;
  let ready: { buffer: AudioBuffer; plan: RecordedPassage[] } | undefined;
  let next = 0;
  void load(sound.context, take).then((buffer) => {
    if (buffer && !signal.aborted)
      ready = { buffer, plan: passagesForThrow(take, buffer.duration, thrown) };
  });
  thrown.onFrame((elapsed) => {
    if (!ready || signal.aborted) return;
    let part = ready.plan[next];
    while (part && part.at <= elapsed) {
      playPassage(sound, ready.buffer, part, elapsed, signal);
      part = ready.plan[++next];
    }
  });
}

/** With motion off, only the recorded last contact accompanies the result. */
export function playRecordedLanding(take: DiceTake, signal: AbortSignal): void {
  const sound = soundOut();
  if (!sound || !getDiceSettings().sound || signal.aborted) return;
  const requested = performance.now();
  void load(sound.context, take).then((buffer) => {
    if (buffer && performance.now() - requested < 400) {
      playPassage(sound, buffer, landingPassage(take, buffer.duration), 0, signal);
    }
  });
}
