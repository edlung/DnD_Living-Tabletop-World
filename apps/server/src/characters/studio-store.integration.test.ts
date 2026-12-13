import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { it, expect } from 'vitest';
import { createThrowawayDatabase } from '../testing/throwaway-database.ts';
import { PostgresNoteStore } from '../notes/postgres-note-store.ts';
import { PostgresStudio } from './studio-store.ts';

it('commits one paid request and the first approved edition across concurrent connections', async () => {
  const database = await createThrowawayDatabase({ migrate: true });
  const pool = new pg.Pool({ connectionString: database.url });
  try {
    const store = new PostgresStudio(pool),
      notes = new PostgresNoteStore(pool);
    const key = { campaign: 'lighthouse', actor: 'player', id: randomUUID() };
    const row = {
      ...key,
      kind: 'portrait' as const,
      draft: randomUUID(),
      digest: 'example',
      created: Date.now(),
      hash: null,
      result: null,
    };
    expect((await Promise.all([store.claim(row), store.claim(row)])).sort()).toEqual([false, true]);
    await store.finish(key, { status: 'portrait', portraitId: key.id }, 'sha256:picture');
    expect(await store.get(key)).toMatchObject({
      kind: 'portrait',
      hash: 'sha256:picture',
      draft: row.draft,
    });
    const record = {
      campaignId: key.campaign,
      characterId: 'iva',
      body: 'Left the harbour.',
      writtenBy: 'player' as const,
      updatedAt: new Date().toISOString(),
    };
    await Promise.all([
      store.accept(record, 'sha256:picture'),
      store.accept(record, 'sha256:picture'),
    ]);
    expect((await notes.backstory(key.campaign, 'iva'))?.body).toBe(record.body);
    await notes.writeBackstory({ ...record, body: '' });
    await store.accept(record, 'sha256:other');
    expect(await notes.backstory(key.campaign, 'iva')).toBeNull();
    await store.forgetOwner(key.campaign, key.actor);
    expect(await store.get(key)).toBeNull();
    expect(await store.portrait(key.campaign, 'iva')).toBe('sha256:picture');
  } finally {
    await pool.end();
    await database.drop();
  }
});
