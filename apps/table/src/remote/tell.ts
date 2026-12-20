/**
 * The book's word to the cards (offline Stage 1550, ADR 0095): one small message of a named kind,
 * for one hero or for all. The relay checks the envelope only; a card takes its own book's word,
 * for its own hero or for everyone, and each kind's reader checks every field of the body anew.
 */
export interface Tell {
  readonly v: 1;
  readonly campaign: string;
  readonly kind: string;
  /** The hero it is for; null for every card of the table. */
  readonly to: string | null;
  readonly body: Readonly<Record<string, unknown>>;
}

export function readTell(
  value: unknown,
  campaign: string,
  hero: string,
): { readonly kind: string; readonly body: Readonly<Record<string, unknown>> } | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  const { kind, body } = m;
  const to = m['to'] ?? null;
  if (m['v'] !== 1 || m['campaign'] !== campaign || typeof kind !== 'string') return null;
  if (to !== null && to !== hero) return null;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  return { kind, body: body as Record<string, unknown> };
}
