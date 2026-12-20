import { deviceWords, readDiary } from '../diary/diary.ts';
import { diaryFile, type DiaryFile } from '../diary/log.ts';
import { cleanCode, seal, tableId, unseal, type Sealed } from './table-code.ts';

/**
 * The phones' diaries gathered into the DM's book (offline Stage 1750, ADR 0106): the book asks
 * every card of the table with a one-time code; a player who agrees sends this phone's diary,
 * sealed with that code and the hero's key, to the server's store of tables (ADR 0109); the book
 * takes each hero's back. Nothing goes without the player's press, and the server holds only what
 * it cannot read.
 */
export interface DiaryAsk {
  readonly code: string;
}

export function readDiaryAsk(body: Readonly<Record<string, unknown>>): DiaryAsk | null {
  const code = typeof body['code'] === 'string' ? cleanCode(body['code']) : null;
  return code ? { code } : null;
}

const place = (code: string, hero: string) => `${code}:${hero}`;
const url = async (key: string) => `${location.origin}/relay/v1/tables/${await tableId(key)}`;

/** This phone's diary sent for the hero; true when the server kept it. */
export async function sendDiary(ask: DiaryAsk, hero: string): Promise<boolean> {
  const key = place(ask.code, hero);
  const text = JSON.stringify(diaryFile(readDiary(), deviceWords()));
  const answer = await fetch(await url(key), {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(await seal(key, text)),
  }).catch(() => null);
  return answer?.ok ?? false;
}

/** The hero's diary sent under the book's code, or null while it has not come. */
export async function takeDiary(code: string, hero: string): Promise<DiaryFile | null> {
  const key = place(code, hero);
  const answer = await fetch(await url(key), { cache: 'no-store' }).catch(() => null);
  if (!answer?.ok) return null;
  try {
    return JSON.parse(await unseal(key, (await answer.json()) as Sealed)) as DiaryFile;
  } catch {
    return null;
  }
}
