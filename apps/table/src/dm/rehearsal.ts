// A TV setup choice lives only for this open book. It never suppresses changes to the game.
const active = new Set<string>();
export const rehearsing = (id: string): boolean => active.has(id);
export function setRehearsal(id: string, on: boolean): void {
  if (on) active.add(id);
  else active.delete(id);
}
