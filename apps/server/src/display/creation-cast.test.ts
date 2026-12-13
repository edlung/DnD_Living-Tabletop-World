import type {
  CastResponse,
  CharacterAbilityRolls,
  RollFeedResponse,
  DisplayPairingResponse,
} from '@ltw/contracts';
import { expect, it } from 'vitest';
import { SEREN, signInTable } from '../testing/sign-in.ts';

const scene = { kind: 'scene' as const, locationId: null };
const base = '/campaigns/ravenford/';
const cast = base + 'display/cast';
async function setup() {
  const table = await signInTable();
  const dm = await table.signInWith(await table.dmInvitation());
  const player = await table.signInWith((await table.invite(dm, SEREN)).token);
  const device = await table.send('POST', '/display/pair', {}, {});
  const setCookie = device.headers['set-cookie'];
  const display = (Array.isArray(setCookie) ? setCookie : [setCookie])
    .find((c) => c?.startsWith('ltw_display='))
    ?.split(';')[0];
  if (!display) throw new Error('No display session cookie');
  expect(
    (
      await table.send(
        'POST',
        base + 'displays',
        { cookie: dm },
        { code: device.json<DisplayPairingResponse>().code },
      )
    ).statusCode,
  ).toBe(201);
  const read = async (cookie: string) =>
    (await table.send('GET', cast, { cookie })).json<CastResponse>();
  const select = (mode: 'whole' | 'rolls') =>
    table.send(
      'POST',
      cast,
      { cookie: dm },
      { cast: { ...scene, creation: { seatId: SEREN, mode } } },
    );
  const roll = async (index: number) =>
    (
      await table.send(
        'POST',
        base + 'characters/ability-rolls',
        { cookie: player },
        { set: null, index },
      )
    ).json<CharacterAbilityRolls>().rolls[index];
  return { table, dm, player, display, read, select, roll };
}
it('keeps a saved creation cast and private ability receipts off the shared display', async () => {
  const { table, dm, player, display, read, select, roll } = await setup();
  try {
    expect((await select('whole')).statusCode).toBe(400);
    expect((await select('rolls')).statusCode).toBe(400);
    expect(
      (
        await table.send(
          'POST',
          base + 'display/creation-page',
          { cookie: player },
          { name: 'draft' },
        )
      ).statusCode,
    ).toBe(404);
    await table.displays.writeCast(
      'ravenford',
      { ...scene, creation: { seatId: SEREN, mode: 'whole' } },
      new Date(table.clock.now()).toISOString(),
    );
    await roll(0);
    const view = await read(display);
    expect(view.cast).toEqual(scene);
    expect(view.creationShow).toBeUndefined();
    expect((await read(dm)).creationShow).toBeUndefined();
    const feed = (
      await table.send('GET', base + 'rolls?perspective=PARTY', { cookie: display })
    ).json<RollFeedResponse>();
    expect(feed.rolls.filter((e) => e.subject.kind === 'creation-ability')).toHaveLength(0);
  } finally {
    await table.app.close();
  }
});
