/**
 * The dice shared by the clients (offline Stage 1210, moved from `apps/web/src/dice/`): the regular
 * solids and their label slots, landing a throw on a value by relabelling (`landOn`), the bevelled
 * mesh and the throw's physics recorded once and played back (`simulate`).
 * The synthesized knocks are `@ltw/sound`.
 * A die's value always comes from the caller; nothing here decides a number.
 */
export * from './solids.ts';
export * from './landing.ts';
export * from './mesh.ts';
export * from './simulate.ts';
