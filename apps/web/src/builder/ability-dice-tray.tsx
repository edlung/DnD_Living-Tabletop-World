import { countAbilityDice, type AbilityDice } from '@ltw/contracts';
import { useEffect, useRef, useState } from 'react';
import { listenForUnlock, playImpacts } from '../dice/audio.ts';
import {
  playRecordedLanding,
  playRecordedThrow,
  prepareDiceTray,
  warmDiceTake,
} from '../dice/recorded-playback.ts';
import type { DiceEngine } from '../dice/engine/index.ts';
import { animates, useDiceSettings } from '../dice/settings.ts';
import { nativeHaptic } from '../native/signals.ts';
import { Glyph } from '../visual/glyph.tsx';

export interface AbilityThrow {
  readonly index: number;
  readonly faces: AbilityDice;
}

/** Bound both loading and playback, including a browser that suspends WebGL mid-throw. */
function bounded<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      resolve(null);
    }, ms);
    void promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

export function AbilityDiceTray({
  active,
  last,
  onLand,
  spectator = false,
}: {
  readonly active: AbilityThrow | null;
  readonly last: AbilityDice | undefined;
  readonly onLand: () => void;
  readonly spectator?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Promise<DiceEngine | null> | null>(null);
  const audio = useRef<AbortController | null>(null);
  const settings = useDiceSettings();
  const latest = useRef({ onLand, settings });
  latest.current = { onLand, settings };
  const [stage, setStage] = useState<'still' | 'rolling' | 'landed'>('still');
  const [mark, setMark] = useState<{ x: number; y: number } | undefined>(undefined);
  const motion = animates(settings);
  useEffect(() => listenForUnlock(), []);
  useEffect(() => {
    if (!canvas.current?.closest("[data-campaign-theme='lighthouse']")) return;
    return prepareDiceTray('4d6');
  }, []);
  useEffect(() => () => audio.current?.abort(), []);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !motion) return;
    const lifetime = new AbortController();
    // Warm the renderer while the player reads the rule. Dispose even if textures finish after leaving.
    const renderer = import('../dice/engine/index.ts')
      .then((module) =>
        lifetime.signal.aborted ? null : module.createDiceEngine(element, lifetime.signal, 'tray'),
      )
      .catch(() => null);
    engine.current = renderer;
    return () => {
      lifetime.abort();
      engine.current = null;
      void renderer.then((loaded) => {
        loaded?.dispose();
      });
    };
  }, [motion]);
  useEffect(() => {
    if (!active) return;
    const run = new AbortController();
    audio.current?.abort();
    audio.current = run;
    let finished = false;
    const stopped = () => run.signal.aborted;
    setMark(undefined);
    setStage('still');
    const play = async () => {
      const lighthouse = !!canvas.current?.closest("[data-campaign-theme='lighthouse']");
      if (lighthouse) warmDiceTake('4d6');
      const loaded =
        motion && !document.hidden && engine.current ? await bounded(engine.current, 3000) : null;
      if (stopped()) return;
      if (loaded) {
        const { dropped } = countAbilityDice(active.faces);
        try {
          const result = loaded.throw(
            active.faces.map((value, i) => ({ sides: 6, value, dropped: i === dropped })),
            'obsidian',
            'ability/' + String(active.index) + '/' + active.faces.join('-'),
            'tray',
          );
          setStage('rolling');
          const sound = latest.current.settings;
          if (lighthouse) playRecordedThrow(result, '4d6', run.signal);
          else if (sound.sound) playImpacts(result.hits, sound.volume, run.signal);
          const at = await bounded(result.landed, spectator ? 14_000 : 10_000);
          if (stopped()) return;
          if (at) {
            setMark(at.centers[dropped]);
            setStage('landed');
            if (lighthouse && !spectator)
              await new Promise<void>((resolve) => setTimeout(resolve, 1000));
          } else {
            loaded.clear();
            setStage('still');
          }
        } catch {
          setStage('still');
        }
      }
      if (!stopped()) {
        if (!loaded && lighthouse && latest.current.settings.sound)
          playRecordedLanding('4d6', run.signal);
        if (!spectator) nativeHaptic('dice');
        finished = true;
        latest.current.onLand();
      }
    };
    void play();
    return () => {
      // A reduced-motion tray shows its number immediately. Let the short recorded tail finish.
      if (!finished) run.abort();
    };
  }, [active, motion, spectator]);
  const visible3d = motion && stage !== 'still';
  return (
    <div
      className="ability-tray"
      data-throwing={(!!active && visible3d && !spectator) || undefined}
      data-stage={visible3d ? stage : 'still'}
      aria-hidden="true"
    >
      <canvas ref={canvas} className={visible3d ? 'is-visible' : undefined} />
      {visible3d && mark && (
        <span
          className="ability-drop-mark"
          style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%` }}
        >
          ×
        </span>
      )}
      {active && !spectator && stage === 'landed' && (
        <div className="ability-landing-score">
          {active.faces.map((value, i) =>
            i === countAbilityDice(active.faces).dropped ? (
              <del key={i}>{value}</del>
            ) : (
              <span key={i}>{value}</span>
            ),
          )}
          <strong>= {countAbilityDice(active.faces).total}</strong>
        </div>
      )}
      {!visible3d &&
        (last && !active ? (
          <div className="ability-still-dice">
            {last.map((n, i) => (
              <span
                key={i}
                className={i === countAbilityDice(last).dropped ? 'is-discarded' : undefined}
              >
                {n}
              </span>
            ))}
          </div>
        ) : (
          <div className="ability-tray-inscription">
            <Glyph name="roll" />
          </div>
        ))}
    </div>
  );
}
