/**
 * The dice's sound. Since 2026-11-30 (owner) the impacts are real: single hits cut from recordings
 * of dice on a table (`hits-data.ts`, CC0), played lower and heavier for a large die and higher
 * and lighter for the small dice of a big handful. Until they are decoded, or where decoding fails,
 * the synthesized impacts of Stage 510 (docs/PRODUCT_COMPLETION_PLAN.md decision 3) stand in. Each bounce the throw's simulation reports plays one impact — a resin die on a wooden
 * table (a sharp click, the die's ring, the table's knock) or two dice knocking together — at its
 * time, loudness from its speed, panned to where it happened. The browser lets sound start only
 * after a gesture, so the context is created on the first press or key.
 */
let context: AudioContext | null = null;
let master: GainNode | null = null;
let limiter: DynamicsCompressorNode | null = null;
const banks = new Map<'table' | 'die', AudioBuffer[]>();
/** The real impacts once decoded: a die on the table, dice among dice. */
let recorded: { table: AudioBuffer[]; dice: AudioBuffer[] } | null = null;
let recordedLoading = false;
let nextHit = 0;
const soundListeners = new Set<() => void>();

const tell = () => {
  for (const listener of soundListeners) listener();
};

/** Creates (or resumes) the audio context; call from a user gesture. */
export function unlockAudio(): void {
  if (typeof AudioContext === 'undefined') return;
  if (!context) {
    context = new AudioContext();
    limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    // An automated browser (tests) builds the same graph but keeps it off the speakers.
    if (!navigator.webdriver) limiter.connect(context.destination);
    master = context.createGain();
    master.connect(limiter);
    context.addEventListener('statechange', tell);
    void loadRecorded();
  }
  if (context.state === 'suspended') void context.resume();
  tell();
}

function bytesOf(base64: string): ArrayBuffer {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}

/** Decodes the recorded impacts (a separate chunk, fetched once sound is unlocked). */
async function loadRecorded(): Promise<void> {
  const audio = context;
  if (!audio || recorded || recordedLoading) return;
  recordedLoading = true;
  try {
    const { hits } = await import('./hits-data.ts');
    const decode = (list: readonly string[]) =>
      Promise.all(list.map((item) => audio.decodeAudioData(bytesOf(item))));
    const [table, dice] = await Promise.all([decode(hits.table), decode(hits.dice)]);
    if (table.length && dice.length) recorded = { table, dice };
  } catch {
    recorded = null;
  } finally {
    recordedLoading = false;
  }
}

/** Whether sound plays on this screen: a press unlocked it and the browser lets it run. */
export const soundRunning = (): boolean => context?.state === 'running';

/**
 * Where every sound of the table goes (docs/adr/0059-atmosphere.md): the running context and the
 * limiter the dice share; null until a press unlocked sound on this screen.
 */
export function soundOut(): { readonly context: AudioContext; readonly out: AudioNode } | null {
  return context && limiter && context.state === 'running' ? { context, out: limiter } : null;
}

/** Called whenever sound starts or stops running on this screen; returns its removal. */
export function onSoundChange(listener: () => void): () => void {
  soundListeners.add(listener);
  return () => {
    soundListeners.delete(listener);
  };
}

/** Unlocks on the first press or key anywhere; harmless to call more than once. */
export function listenForUnlock(): () => void {
  const unlock = () => {
    unlockAudio();
  };
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
  return () => {
    window.removeEventListener('pointerdown', unlock, { capture: true });
    window.removeEventListener('keydown', unlock, { capture: true });
  };
}

interface Mode {
  readonly hz: number;
  readonly decay: number;
  readonly gain: number;
}

/** A pseudo-random sequence, so the impacts sound alike from one session to the next. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/**
 * One impact as samples: a click of noise lasting a few milliseconds (high-passed), the die's
 * resonant modes ringing out, and for the table a low knock.
 */
export function impact(rate: number, kind: 'table' | 'die', seed: number): Float32Array {
  const random = seeded(seed);
  const seconds = kind === 'table' ? 0.2 : 0.12;
  const samples = new Float32Array(Math.round(seconds * rate));
  const detune = () => 0.88 + random() * 0.24;
  const modes: Mode[] =
    kind === 'table'
      ? [
          { hz: 3100 * detune(), decay: 0.034, gain: 0.32 },
          { hz: 4500 * detune(), decay: 0.024, gain: 0.22 },
          { hz: 6400 * detune(), decay: 0.016, gain: 0.15 },
          { hz: 8600 * detune(), decay: 0.01, gain: 0.08 },
          { hz: 820 * detune(), decay: 0.014, gain: 0.22 },
        ]
      : [
          { hz: 3600 * detune(), decay: 0.03, gain: 0.34 },
          { hz: 5300 * detune(), decay: 0.02, gain: 0.24 },
          { hz: 7700 * detune(), decay: 0.014, gain: 0.16 },
          { hz: 9900 * detune(), decay: 0.009, gain: 0.08 },
        ];
  const phases = modes.map(() => random() * Math.PI * 2);
  const thumpHz = 120 + random() * 60;
  let previous = 0;
  let filtered = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const t = i / rate;
    // A half-millisecond rise keeps the start from clicking.
    const rise = Math.min(1, t / 0.0005);
    const noise = random() * 2 - 1;
    // One-pole high-pass at ~1.6 kHz: the click's sharp edge without rumble.
    filtered = 0.8 * (filtered + noise - previous);
    previous = noise;
    let value = filtered * Math.exp(-t / 0.0026) * 0.9;
    for (const [index, mode] of modes.entries()) {
      value +=
        mode.gain *
        Math.exp(-t / mode.decay) *
        Math.sin(2 * Math.PI * mode.hz * t + (phases[index] ?? 0));
    }
    if (kind === 'table') {
      value += 0.5 * Math.exp(-t / 0.028) * Math.sin(2 * Math.PI * thumpHz * t);
    }
    samples[i] = value * rise;
  }
  const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
  for (let i = 0; i < samples.length; i += 1) samples[i] = ((samples[i] ?? 0) / peak) * 0.9;
  return samples;
}

function bank(kind: 'table' | 'die'): AudioBuffer[] {
  const known = banks.get(kind);
  if (known || !context) return known ?? [];
  const audio = context;
  const built = Array.from({ length: 6 }, (_, index) => {
    const samples = impact(audio.sampleRate, kind, (kind === 'table' ? 101 : 707) + index * 37);
    const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
    return buffer;
  });
  banks.set(kind, built);
  return built;
}

export interface Impact {
  /** Seconds from now. */
  readonly time: number;
  /** Impact speed (the simulation's units). */
  readonly speed: number;
  /** −1 (left) to 1 (right). */
  readonly pan: number;
  readonly withDie: boolean;
  /** How large the die looks on its screen, 0 (a speck among many) to 1 (one big die). */
  readonly size?: number;
}

/** The pitch and loudness a die of this look-size gives its recorded hit. */
export function voiceOf(size: number): { readonly rate: number; readonly level: number } {
  const s = Math.min(1, Math.max(0, size));
  return { rate: 1.34 - 0.56 * s, level: 0.5 + 0.5 * s };
}

/** Plays a throw's impacts at their times; `volume` is 0–1. Silent until unlocked. */
export function playImpacts(impacts: readonly Impact[], volume: number): void {
  if (!context || !master || context.state !== 'running' || volume <= 0) return;
  master.gain.value = volume * 0.8;
  const start = context.currentTime + 0.02;
  if (!recorded) void loadRecorded();
  for (const [index, hit] of impacts.entries()) {
    const strength = Math.min(1, hit.speed / 14);
    if (recorded) {
      const list = hit.withDie ? recorded.dice : recorded.table;
      const real = list[nextHit++ % list.length];
      if (!real) continue;
      const voice = voiceOf(hit.size ?? 0.6);
      const source = context.createBufferSource();
      source.buffer = real;
      source.playbackRate.value = voice.rate * (0.97 + strength * 0.06);
      const gain = context.createGain();
      gain.gain.value = voice.level * (0.1 + 0.9 * strength * strength);
      const pan = context.createStereoPanner();
      pan.pan.value = hit.pan * 0.7;
      source.connect(gain).connect(pan).connect(master);
      source.start(start + hit.time);
      continue;
    }
    const sounds = bank(hit.withDie ? 'die' : 'table');
    const buffer = sounds[index % sounds.length];
    if (!buffer) continue;
    const source = context.createBufferSource();
    source.buffer = buffer;
    // Harder knocks ring a little higher; loudness follows speed, softly capped.
    source.playbackRate.value = 0.94 + strength * 0.12;
    const gain = context.createGain();
    gain.gain.value = 0.08 + 0.92 * strength * strength;
    const pan = context.createStereoPanner();
    pan.pan.value = hit.pan * 0.7;
    source.connect(gain).connect(pan).connect(master);
    source.start(start + hit.time);
  }
}

/**
 * The companion's alert (docs/adr/0044-online-play.md §3): two soft bell notes, synthesized like the
 * dice, at the dice's volume. Silent until unlocked.
 */
export function playChime(volume: number): void {
  if (!context || !master || context.state !== 'running' || volume <= 0) return;
  master.gain.value = volume * 0.8;
  const start = context.currentTime + 0.02;
  for (const [index, hz] of [880, 1318.5].entries()) {
    const at = start + index * 0.16;
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.value = hz;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.35, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.9);
    tone.connect(gain).connect(master);
    tone.start(at);
    tone.stop(at + 0.95);
  }
}
