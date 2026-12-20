/**
 * The table's soundscapes (ADR 0059, brought back in offline Stage 1390, ADR 0083): every one
 * synthesized, nothing recorded. The DM picks one for the room; silence is `null`.
 */
export const AMBIENCES = ['rain', 'wind', 'fire', 'crowd', 'night'] as const;
export type Ambience = (typeof AMBIENCES)[number];

export const AMBIENCE_WORD: Readonly<Record<Ambience, string>> = {
  rain: 'Дождь',
  wind: 'Ветер',
  fire: 'Очаг',
  crowd: 'Толпа',
  night: 'Ночь',
};

export const isAmbience = (value: unknown): value is Ambience =>
  typeof value === 'string' && (AMBIENCES as readonly string[]).includes(value);
