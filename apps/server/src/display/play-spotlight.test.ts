import { expect, it } from 'vitest';
import type { CastResponse, DirectorSelection, DisplayPairingResponse } from '@ltw/contracts';
import { SEREN, signInTable } from '../testing/sign-in.ts';

async function pairedTable() {
  const table = await signInTable();
  const dm = await table.signInWith(await table.dmInvitation());
  const player = await table.signInWith((await table.invite(dm, SEREN)).token);
  const device = await table.send('POST', '/display/pair', {}, {});
  const cookie = device.cookies.find((c) => c.name === 'ltw_display');
  if (!cookie) throw new Error('Missing display cookie');
  const tv = 'ltw_display=' + cookie.value;
  const path = '/campaigns/ravenford/';
  const cast = path + 'display/cast';
  const read = async (cookie: string) =>
    (await table.send('GET', cast, { cookie })).json<CastResponse>();
  const direct = (cookie: string, revision: number, director: DirectorSelection | null) =>
    table.send('POST', cast, { cookie }, { revision, director });
  const paired = await table.send(
    'POST',
    path + 'displays',
    { cookie: dm },
    { code: device.json<DisplayPairingResponse>().code },
  );
  expect(paired.statusCode).toBe(201);
  return { table, dm, player, tv, path, cast, read, direct };
}

it('keeps both seats private and restores the party scene from an older directed screen', async () => {
  const { table, dm, player, tv, path, read, direct } = await pairedTable();
  try {
    expect((await direct(dm, 0, { seatId: SEREN, mode: 'play' })).statusCode).toBe(400);
    expect(
      (
        await table.send(
          'POST',
          path + 'display/scene-gesture',
          { cookie: player },
          { kind: 'inspect' },
        )
      ).statusCode,
    ).toBe(404);
    await table.displays.writeCast(
      'ravenford',
      { shared: { kind: 'scene', locationId: null }, owner: 'private-owner', seatId: SEREN },
      new Date(table.clock.now()).toISOString(),
    );
    const value = await read(tv);
    expect(value.cast).toEqual({ kind: 'scene', locationId: null });
    expect(value.playShow).toBeUndefined();
    expect(value.playSeatId).toBeUndefined();
    expect(JSON.stringify(value)).not.toContain('private-owner');
  } finally {
    await table.app.close();
  }
});
