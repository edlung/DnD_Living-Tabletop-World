import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createThrowawayDatabase, type ThrowawayDatabase } from '../testing/throwaway-database.ts';
import { PostgresTableStore } from './postgres-table-store.ts';
import type { CheckRequestRecord, TableRollRecord } from './table-store.ts';

/**
 * The table's rolls on PostgreSQL (migration 0025, Stage 510): append-only rolls, the latest first
 * read back oldest first, and a request answered exactly once however answers race.
 */
let database: ThrowawayDatabase;
let pool: pg.Pool;

beforeEach(async () => {
  database = await createThrowawayDatabase({ migrate: true });
  pool = new pg.Pool({ connectionString: database.url });
});

afterEach(async () => {
  await pool.end();
  await database.drop();
});

const roll = (rollId: string, changes: Partial<TableRollRecord> = {}): TableRollRecord => ({
  rollId,
  campaignId: 'ravenford',
  rollerId: 'elowen-starwhisper',
  subject: { kind: 'dice' },
  groups: [{ purpose: 'dice', dice: [{ sides: 20, value: 12 }], modifier: 1, total: 13 }],
  hidden: false,
  entered: false,
  audienceId: null,
  confirmed: false,
  requestId: null,
  at: '2026-11-01T20:00:00.000Z',
  ...changes,
});

const request = (requestId: string, groupId: string | null = null): CheckRequestRecord => ({
  requestId,
  campaignId: 'ravenford',
  groupId,
  characterId: 'elowen-starwhisper',
  check: { kind: 'skill', skill: 'athletics' },
  mode: 'normal',
  dc: 12,
  private: false,
  status: 'open',
  rollId: null,
  total: null,
  at: '2026-11-01T20:00:00.000Z',
});

describe('the table rolls tables', () => {
  it('keeps rolls append-only, per campaign, the latest ones oldest first', async () => {
    const store = new PostgresTableStore(pool);
    const ids = [
      '00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000003',
    ];
    for (const id of ids) await store.addRoll(roll(id));
    await store.addRoll(roll('00000000-0000-4000-8000-000000000009', { campaignId: 'elsewhere' }));
    const recent = await store.recentRolls('ravenford', 2);
    expect(recent.map((entry) => entry.rollId)).toEqual(ids.slice(1));
    expect(recent[0]).toEqual(roll(ids[1] ?? ''));
    await expect(pool.query('DELETE FROM ltw_table_rolls')).rejects.toThrow();
    await expect(pool.query('UPDATE ltw_table_rolls SET hidden = true')).rejects.toThrow();
  });

  it('selects only a real player’s new public rolls across their seats, including equal timestamps', async () => {
    const store = new PostgresTableStore(pool);
    const playerActorId = 'one-player';
    const append = async (changes: Partial<TableRollRecord>) => {
      const r = roll(randomUUID(), changes);
      await store.addRoll(r);
      return r.rollId;
    };
    await append({ playerActorId });
    const cursor = await store.rollCursor('ravenford');
    await append({ playerActorId, hidden: true });
    await append({ playerActorId, audienceId: 'elowen-starwhisper' });
    await append({ playerActorId: 'other' });
    await append({}); // legacy record or the DM rolling the same character’s check
    await append({ playerActorId, campaignId: 'elsewhere' });
    const first = await append({ playerActorId });
    const second = await append({ playerActorId, rollerId: 'another-hero' });
    expect(
      (await store.publicPlayerRolls('ravenford', playerActorId, cursor, 5)).map((r) => r.rollId),
    ).toEqual([first, second]);
    expect(
      (await store.publicPlayerRolls('ravenford', playerActorId, cursor, 1)).map((r) => r.rollId),
    ).toEqual([second]);
  });

  it('answers a request once however answers race, and cancels only open ones', async () => {
    const store = new PostgresTableStore(pool);
    const requestId = '10000000-0000-4000-8000-000000000001';
    await store.addRequest(request(requestId));
    const answers = await Promise.all(
      ['20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002'].map((id) =>
        store.answerRequest(roll(id, { requestId }), 15),
      ),
    );
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(await store.findRequest('ravenford', requestId)).toMatchObject({
      status: 'rolled',
      total: 15,
      dc: 12,
    });
    expect(await store.recentRolls('ravenford', 10)).toHaveLength(1);
    expect(await store.cancelRequest('ravenford', requestId)).toBe(false);
    const other = '10000000-0000-4000-8000-000000000002';
    await store.addRequest(request(other));
    expect(await store.cancelRequest('ravenford', other)).toBe(true);
    expect((await store.recentRequests('ravenford', 5)).map((entry) => entry.status)).toEqual([
      'cancelled',
      'rolled',
    ]);
  });

  it('keeps the group of a check asked of several at once (migration 0029)', async () => {
    const store = new PostgresTableStore(pool);
    const group = '30000000-0000-4000-8000-000000000001';
    await store.addRequest(request('10000000-0000-4000-8000-000000000003', group));
    await store.addRequest(request('10000000-0000-4000-8000-000000000004'));
    expect((await store.recentRequests('ravenford', 5)).map((entry) => entry.groupId)).toEqual([
      null,
      group,
    ]);
  });

  it('reads an automatic failure from the linked roll after reopening the store', async () => {
    const first = new PostgresTableStore(pool);
    const requestId = randomUUID();
    await first.addRequest({
      ...request(requestId),
      check: { kind: 'save', ability: 'dex' },
      dc: 15,
    });
    const answer = roll(randomUUID(), {
      requestId,
      groups: [
        {
          purpose: 'save',
          dice: [{ sides: 20, value: 18 }],
          modifier: 9,
          total: 27,
          result: 'failure',
          autoFail: true,
        },
      ],
    });
    expect(await first.answerRequest(answer, 27)).toBe(true);
    const reopened = new PostgresTableStore(pool);
    expect((await reopened.recentRequests('ravenford', 1))[0]).toMatchObject({
      total: 27,
      autoFail: true,
    });
    expect(await reopened.findRequest('ravenford', requestId)).toMatchObject({ autoFail: true });
  });

  it('keeps entered and private rolls, private requests and the DM’s confirmation once (0031)', async () => {
    const store = new PostgresTableStore(pool);
    const id = '40000000-0000-4000-8000-000000000001';
    await store.addRoll(roll(id, { entered: true, audienceId: 'elowen-starwhisper' }));
    expect(await store.findRoll('ravenford', id)).toMatchObject({
      entered: true,
      audienceId: 'elowen-starwhisper',
      confirmed: false,
    });
    await store.confirmRoll('ravenford', id, '2026-11-02T10:00:00.000Z');
    await store.confirmRoll('ravenford', id, '2026-11-02T10:01:00.000Z');
    expect(await store.findRoll('ravenford', id)).toMatchObject({ confirmed: true });
    expect((await store.recentRolls('ravenford', 5))[0]).toMatchObject({ confirmed: true });
    await expect(pool.query('DELETE FROM ltw_roll_confirmations')).rejects.toThrow();
    expect(await store.findRoll('ravenford', '40000000-0000-4000-8000-000000000009')).toBeNull();
    const asked = '10000000-0000-4000-8000-000000000009';
    await store.addRequest({ ...request(asked), private: true });
    expect((await store.findRequest('ravenford', asked))?.private).toBe(true);
  });

  it('links a check rolled again to the roll it replaces, once, with its request (0033)', async () => {
    const store = new PostgresTableStore(pool);
    const asked = '10000000-0000-4000-8000-000000000010';
    const first = '50000000-0000-4000-8000-000000000001';
    const check = { subject: { kind: 'skill', skill: 'athletics' }, requestId: asked } as const;
    await store.addRequest(request(asked));
    expect(await store.answerRequest(roll(first, { ...check, mode: 'advantage' }), 13)).toBe(true);
    const again = roll('50000000-0000-4000-8000-000000000002', {
      ...check,
      rerollOf: first,
      mode: 'advantage',
      at: '2026-11-01T20:00:01.000Z',
    });
    expect(await store.addReroll(again, 18)).toBe(true);
    expect(await store.findRequest('ravenford', asked)).toMatchObject({
      status: 'rolled',
      rollId: again.rollId,
      total: 18,
    });
    expect(
      (await store.recentRolls('ravenford', 5)).map((one) => [one.rollId, one.rerollOf, one.mode]),
    ).toEqual([
      [first, undefined, 'advantage'],
      [again.rollId, first, 'advantage'],
    ]);
    // The first is rolled again only once: its request moved on, and the index holds.
    const twice = { ...again, rollId: '50000000-0000-4000-8000-000000000003' };
    expect(await store.addReroll(twice, 20)).toBe(false);
    expect((await store.findRequest('ravenford', asked))?.total).toBe(18);
    const free = '50000000-0000-4000-8000-000000000004';
    await store.addRoll(roll(free, { subject: { kind: 'skill', skill: 'stealth' } }));
    const replace = (rollId: string) => roll(rollId, { rerollOf: free, mode: 'normal' });
    expect(await store.addReroll(replace('50000000-0000-4000-8000-000000000005'), 9)).toBe(true);
    expect(await store.addReroll(replace('50000000-0000-4000-8000-000000000006'), 9)).toBe(false);
    expect(await store.findRoll('ravenford', '50000000-0000-4000-8000-000000000006')).toBeNull();
  });
});
