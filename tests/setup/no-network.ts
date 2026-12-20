import { afterEach } from 'vitest';

/**
 * Every unit test runs with this setup file (`vitest.config.ts`): the global `fetch` is a trap
 * that never reaches the network (ADR 0032, C, kept for the table client after offline Stage
 * 1270: a test that reaches for the network fails instead of depending on it).
 */
// Recognized by the architecture tests through the symbol registry, without importing this file.
const TRAP = Symbol.for('ltw.tests.blockedFetch');
let attempted = 0;

const blockedFetch = Object.defineProperty(
  (): Promise<Response> => {
    attempted += 1;
    return Promise.reject(new Error('outbound network is disabled in tests'));
  },
  TRAP,
  { value: true },
);

globalThis.fetch = blockedFetch;

afterEach(() => {
  const calls = attempted;
  attempted = 0;
  if (calls > 0) {
    throw new Error(`a test attempted ${String(calls)} outbound fetch call(s); inject a fake`);
  }
});
