import type { Page } from '@playwright/test';

type Heard = Window & { diceTakes?: string[]; playingDice?: number };

/** Trace the bundled WAV response through the real decoder and the source that plays it. */
export async function watchDiceSound(page: Page) {
  await page.addInitScript(() => {
    const state = window as Heard;
    state.diceTakes = [];
    state.playingDice = 0;
    const bytes = new WeakMap<ArrayBuffer, string>();
    const clips = new WeakMap<AudioBuffer, string>();
    const get = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await get(...args);
      const name = /\/(\d+d\d+)(?:-[\w-]+)?\.wav(?:[?#].*)?$/.exec(response.url)?.[1];
      if (name) {
        const read = response.arrayBuffer.bind(response);
        response.arrayBuffer = async () => {
          const result = await read();
          bytes.set(result, name);
          return result;
        };
      }
      return response;
    };
    window.AudioContext = class extends AudioContext {
      override async decodeAudioData(...args: Parameters<AudioContext['decodeAudioData']>) {
        const decoded = await super.decodeAudioData(...args);
        const name = bytes.get(args[0]);
        if (name) clips.set(decoded, name);
        return decoded;
      }
      override createBufferSource(): AudioBufferSourceNode {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (...args) => {
          start(...args);
          const name = source.buffer && clips.get(source.buffer);
          if (!name) return;
          state.diceTakes?.push(name);
          state.playingDice = (state.playingDice ?? 0) + 1;
          source.addEventListener(
            'ended',
            () => {
              state.playingDice = (state.playingDice ?? 1) - 1;
            },
            { once: true },
          );
        };
        return source;
      }
    };
  });
}

export const heardDice = (page: Page) => page.evaluate(() => (window as Heard).diceTakes ?? []);
export const playingDice = (page: Page) => page.evaluate(() => (window as Heard).playingDice ?? 0);
