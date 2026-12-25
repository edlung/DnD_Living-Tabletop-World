import { DEFAULT_IMAGE_MODEL, IMAGE_MODELS } from './images.ts';
import { MICROS } from './ledger.ts';
import { DEFAULT_TEXT_MODEL, TEXT_MODELS } from './writer.ts';

/** What the studio is told by its environment. A model without a known price is refused at the start. */
export interface Config {
  readonly origins: readonly string[];
  readonly host: string;
  readonly port: number;
  readonly data: string;
  readonly books: string;
  readonly textKey: string;
  readonly textModel: string;
  readonly imageKey: string;
  readonly imageModel: string;
  readonly monthMicros: number;
}
/** The owner's limit of 2026-12-25: dollars for a calendar month. */
export const MONTH_DOLLARS = 50;

export function readConfig(
  env: Readonly<Record<string, string | undefined>>,
): Config | { readonly problems: readonly string[] } {
  const problems: string[] = [];
  const need = (name: string): string => {
    const value = env[name]?.trim() ?? '';
    if (!value) problems.push(`set ${name}`);
    return value;
  };
  const origins = need('STUDIO_ORIGINS')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const books = need('STUDIO_BOOKS');
  if (books && !/^https?:\/\//.test(books)) problems.push('STUDIO_BOOKS: an http(s) address');
  const textModel = env['STUDIO_TEXT_MODEL']?.trim() || DEFAULT_TEXT_MODEL;
  const imageModel = env['STUDIO_IMAGE_MODEL']?.trim() || DEFAULT_IMAGE_MODEL;
  if (!Object.hasOwn(TEXT_MODELS, textModel)) problems.push(`STUDIO_TEXT_MODEL: ${textModel}?`);
  if (!Object.hasOwn(IMAGE_MODELS, imageModel)) problems.push(`STUDIO_IMAGE_MODEL: ${imageModel}?`);
  const dollars = Number(env['STUDIO_MONTH_DOLLARS']?.trim() || MONTH_DOLLARS);
  // The owner's word is the most; an environment can only be thriftier.
  if (!Number.isFinite(dollars) || dollars < 0 || dollars > MONTH_DOLLARS)
    problems.push(`STUDIO_MONTH_DOLLARS: from 0 to ${String(MONTH_DOLLARS)}`);
  const config: Config = {
    ...{ origins, books, textModel, imageModel },
    host: env['HOST'] ?? '0.0.0.0',
    port: Number(env['PORT'] ?? 8080),
    data: need('STUDIO_DATA'),
    textKey: need('ANTHROPIC_API_KEY'),
    imageKey: need('OPENROUTER_API_KEY'),
    monthMicros: Math.floor(dollars * MICROS),
  };
  return problems.length ? { problems } : config;
}
