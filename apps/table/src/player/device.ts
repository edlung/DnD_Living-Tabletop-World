import { store } from '../html.ts';
import { deviceWord } from '../remote/status.ts';

/** This device's own word in a hero's status (offline Stage 1590), kept on the device. */
export const thisDevice = (): string =>
  deviceWord(
    (key) => store.get<string | null>(key, null),
    (key, value) => {
      store.set(key, value);
    },
  );
