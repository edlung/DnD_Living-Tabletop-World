/**
 * The table's sound shared by the clients (offline Stage 1210, moved from `apps/web/src/dice/`):
 * the synthesized knock of every bounce, the chime, the one audio context unlocked on a press and
 * the switch's events. Kept apart from `@ltw/dice` so a client loads it before the 3D chunk.
 */
export * from './audio.ts';
