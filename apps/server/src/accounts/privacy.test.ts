import type { AccountDataResponse, AccountResponse } from '@ltw/contracts';
import type { LightMyRequestResponse } from 'fastify';
import { describe, expect, it } from 'vitest';

import type { ChatStore } from '../chat/chat-store.ts';
import { memoryChat } from '../http/app.ts';
import { SEREN, signInTable, type SignInTable } from '../testing/sign-in.ts';

/**
 * A person's data (docs/adr/0062-account-privacy.md §2–3, Stage 699a): the account's copy holds
 * the account, its sign-ins and what it wrote, never a hash or someone else's message; deleting
 * asks for the password and the login, refuses a DM, and leaves nothing of the person: the login
 * is free again, every sign-in ends, the seat is gone and the story stays.
 */
const PASSWORD = 'correct horse battery';

function cookieOf(response: LightMyRequestResponse, name: string): string | null {
  const header = response.headers['set-cookie'];
  const values = Array.isArray(header) ? header : header === undefined ? [] : [header];
  return (
    values.map((value) => value.split(';')[0] ?? '').find((p) => p.startsWith(`${name}=`)) ?? null
  );
}

/** The DM with an account, and Seren joining with one; Seren and the DM have each said a line. */
async function table(): Promise<{
  table: SignInTable;
  history: ChatStore;
  dm: { account: string; session: string };
  seren: { account: string; session: string };
}> {
  const chat = memoryChat();
  const table = await signInTable({ chat });
  const dmJoined = await table.redeem(
    await table.dmInvitation(),
    {},
    {
      newAccount: { login: 'ada-dm', password: PASSWORD, displayName: 'Ada' },
    },
  );
  const dm = {
    account: cookieOf(dmJoined, 'ltw_account'),
    session: cookieOf(dmJoined, 'ltw_session'),
  };
  if (!dm.account || !dm.session) throw new Error('no DM cookies');
  const { token } = await table.invite(dm.session, SEREN);
  const joined = await table.redeem(
    token,
    {},
    {
      newAccount: { login: 'seren', password: PASSWORD, displayName: 'Seren' },
    },
  );
  const seren = {
    account: cookieOf(joined, 'ltw_account'),
    session: cookieOf(joined, 'ltw_session'),
  };
  if (!seren.account || !seren.session) throw new Error('no player cookies');
  // Archives made before in-person play still belong in each person's data export.
  const record = {
    campaignId: 'ravenford',
    channel: 'table' as const,
    voice: 'out-of-character' as const,
    recipientId: null,
    at: new Date(table.clock.now()).toISOString(),
  };
  await chat.store.add({
    ...record,
    messageId: 'historical-player',
    speakerId: SEREN,
    text: 'Seren looks for tracks.',
  });
  await chat.store.add({
    ...record,
    messageId: 'historical-dm',
    speakerId: null,
    text: 'The rain washed them away.',
  });
  // The evening ends: Seren's star and wish, and the DM's own (ADR 0071 §2).
  const ended = await table.send(
    'POST',
    '/campaigns/ravenford/commands',
    { cookie: dm.session },
    { commandId: 'privacy-test.end', command: { type: 'EndSession', sessionId: 'ravenford-s1' } },
  );
  expect(ended.statusCode).toBe(200);
  const reflect = (cookie: string, perspective: string, characterId: string | null, star: string) =>
    table.send(
      'POST',
      `/campaigns/ravenford/reflections?perspective=${perspective}`,
      { cookie },
      { sessionId: 'ravenford-s1', characterId, star, wish: `${star} — a wish` },
    );
  expect((await reflect(seren.session, 'PLAYER', SEREN, 'The tracks in the rain')).statusCode).toBe(
    204,
  );
  expect((await reflect(dm.session, 'DM', null, 'You all listened')).statusCode).toBe(204);
  return {
    table,
    history: chat.store,
    dm: { account: dm.account, session: dm.session },
    seren: { account: seren.account, session: seren.session },
  };
}

describe('a person’s data', () => {
  it('copies the account, its sign-ins and what it wrote, nothing secret and nobody else’s', async () => {
    const { table: t, dm, seren } = await table();
    // The adventure ends (ADR 0072 §2): the DM's last words, and what Seren's hero keeps.
    const chapter = await t.send(
      'POST',
      '/campaigns/ravenford/chronicle',
      { cookie: dm.session },
      { title: 'The first evening', perspective: 'PARTY', from: 0 },
    );
    const { chronicleId } = chapter.json<{ chronicleId: string }>();
    const finished = await t.send(
      'POST',
      '/campaigns/ravenford/ending?perspective=DM',
      { cookie: dm.session },
      { finished: true, line: 'Home at last.' },
    );
    expect(finished.statusCode).toBe(204);
    const kept = await t.send(
      'POST',
      '/campaigns/ravenford/keepsakes?perspective=PLAYER',
      { cookie: seren.session },
      {
        characterId: SEREN,
        keep: { kind: 'chapter', refId: chronicleId, line: 'My first adventure.' },
      },
    );
    expect(kept.statusCode).toBe(204);
    const response = await t.send('GET', '/account/data', { cookie: seren.account });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-disposition']).toMatch(
      /^attachment; filename="ltw-seren-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    const data = response.json<AccountDataResponse>();
    expect(data.account).toMatchObject({ login: 'seren', displayName: 'Seren' });
    expect(data.sessions.length).toBeGreaterThan(0);
    const campaign = data.campaigns[0];
    expect(campaign?.characters.map((character) => character.entityId)).toEqual([SEREN]);
    expect(campaign?.chat.map((line) => line.text)).toEqual(['Seren looks for tracks.']);
    // Her own star and wish, with the session's title; never the DM's.
    expect(campaign?.reflections).toEqual([
      expect.objectContaining({
        session: 'Session 1: Arrival in Ravenford',
        star: 'The tracks in the rain',
        wish: 'The tracks in the rain — a wish',
      }),
    ]);
    // What her hero keeps; the DM's last words are the DM's, in the DM's copy.
    expect(campaign?.keepsakes).toEqual([
      {
        at: expect.any(String) as string,
        hero: expect.any(String) as string,
        label: 'The first evening',
        line: 'My first adventure.',
      },
    ]);
    expect(campaign?.closingLine).toBeNull();
    expect(response.body).not.toContain('Home at last.');
    const theirs = (await t.send('GET', '/account/data', { cookie: dm.account })).json<
      typeof data
    >();
    expect(theirs.campaigns[0]).toMatchObject({ keepsakes: [], closingLine: 'Home at last.' });
    expect(response.body).not.toContain('You all listened');
    expect(response.body).not.toMatch(/scrypt|token|password_hash|passwordHash/);
    expect((await t.send('GET', '/account/data')).statusCode).toBe(401);
  });

  it('deletes a player’s account with its password and login, and leaves nothing of them', async () => {
    const { table: t, history, seren } = await table();
    const remove = (body: unknown) =>
      t.send('POST', '/account/delete', { cookie: seren.account }, body);
    expect((await remove({ login: 'seren', password: 'not the password' })).statusCode).toBe(403);
    expect((await remove({ login: 'someone', password: PASSWORD })).statusCode).toBe(403);
    expect((await remove({ login: 'seren' })).statusCode).toBe(400);
    const deleted = await remove({ login: 'Seren', password: PASSWORD });
    expect(deleted.statusCode).toBe(204);
    expect(String(deleted.headers['set-cookie'])).toMatch(/ltw_account=;.*Max-Age=0/);
    // Every sign-in ended: the account's and the campaign's.
    expect((await t.send('GET', '/account', { cookie: seren.account })).statusCode).toBe(401);
    expect(
      (
        await t.send('GET', '/campaigns/ravenford/lobby?perspective=PLAYER', {
          cookie: seren.session,
        })
      ).statusCode,
    ).toBe(401);
    // The login is free and the old password opens nothing.
    expect(
      (await t.send('POST', '/auth/sign-in', {}, { login: 'seren', password: PASSWORD }))
        .statusCode,
    ).toBe(401);
    expect(await t.accounts.findByLogin('seren')).toBeNull();
    // Public history from older campaigns stays in the archive after the author leaves.
    expect((await history.recent('ravenford', 20)).map((entry) => entry.text)).toContain(
      'Seren looks for tracks.',
    );
  });

  it('leaves a DM’s account to the operator', async () => {
    const { table: t, dm } = await table();
    const refused = await t.send(
      'POST',
      '/account/delete',
      { cookie: dm.account },
      { login: 'ada-dm', password: PASSWORD },
    );
    expect(refused.statusCode).toBe(409);
    expect(refused.json<{ reason: string }>().reason).toBe('dm-seat');
    expect(
      (await t.send('GET', '/account', { cookie: dm.account })).json<AccountResponse>().login,
    ).toBe('ada-dm');
  });
});
