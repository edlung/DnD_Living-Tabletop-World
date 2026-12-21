export function confirmRest(action: string, inFight: boolean, approved: boolean): boolean {
  return inFight && !approved && ['hit-die', 'short-end', 'long-end'].includes(action);
}
