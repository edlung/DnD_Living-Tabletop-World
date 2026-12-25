import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { readConfig } from './config.ts';
import {
  DEFAULT_IMAGE_MODEL,
  IMAGES_URL,
  openAiPainter,
  priceOf as priceOfImage,
} from './images.ts';
import { claudeWriter, priceOf, type WriteAsk } from './writer.ts';

const usage = {
  ...{ input_tokens: 1000, output_tokens: 500 },
  ...{ cache_creation_input_tokens: 10_000, cache_read_input_tokens: 0 },
};
const said = (text: string, stop = 'end_turn') => ({
  ...{ stop_reason: stop, usage },
  content: [
    { type: 'thinking', thinking: '', signature: 's' },
    { type: 'text', text },
  ],
});
/** A client that gives these answers in turn, and remembers what it was asked. */
function client(...answers: (ReturnType<typeof said> | Error)[]) {
  const asked: Record<string, unknown>[] = [];
  const stream = (body: Record<string, unknown>) => {
    asked.push(structuredClone(body));
    const next = answers.shift();
    return {
      finalMessage: () => (next instanceof Error ? Promise.reject(next) : Promise.resolve(next)),
    };
  };
  return { asked, client: { messages: { stream } } as unknown as Pick<Anthropic, 'messages'> };
}
const ask = (check: WriteAsk['check'] = () => []): WriteAsk => ({
  ...{ system: 'Правила', long: 'Книга', task: 'Герой', schema: { type: 'object' } },
  ...{ effort: 'medium', most: 1000, check },
});

describe('the writer', () => {
  it('asks for one shape, with the book cached, and says what it cost', async () => {
    const c = client(said('{"a":1}'));
    const answer = await claudeWriter('k', 'claude-sonnet-5-5', c.client).write(ask());
    expect(answer).toEqual({ kind: 'written', value: { a: 1 }, micros: 32_000 });
    expect(c.asked[0]).toMatchObject({
      model: 'claude-sonnet-5-5',
      output_config: { effort: 'medium', format: { type: 'json_schema' } },
      system: [{ text: 'Правила' }, { text: 'Книга', cache_control: { type: 'ephemeral' } }],
    });
  });

  it('sends an answer back once with what is wrong, thinking and all, and pays for both', async () => {
    const c = client(said('{"a":1}'), said('{"a":2}'));
    const check = (x: unknown) => ((x as { a: number }).a === 2 ? [] : ['a: нужно два']);
    const answer = await claudeWriter('k', 'claude-sonnet-5-5', c.client).write(ask(check));
    expect(answer).toMatchObject({ kind: 'written', value: { a: 2 }, micros: 64_000 });
    const messages = c.asked[1]?.['messages'] as { role: string; content: unknown }[];
    expect(messages.map((x) => x.role)).toEqual(['user', 'assistant', 'user']);
    expect(messages[1]?.content).toEqual(said('{"a":1}').content);
    expect(messages[2]?.content).toContain('a: нужно два');
  });

  it('gives up after the second, and on a refusal, a cut answer, a broken line', async () => {
    const write = (...answers: Parameters<typeof client>) =>
      claudeWriter('k', 'claude-sonnet-5-5', client(...answers).client).write(ask(() => ['нет']));
    expect(await write(said('{}'), said('{}'))).toMatchObject({ kind: 'failed', micros: 64_000 });
    expect(await write(said('', 'refusal'))).toMatchObject({ kind: 'refused', micros: 32_000 });
    expect(await write(said('{"a":', 'max_tokens'))).toMatchObject({
      kind: 'failed',
      micros: 32_000,
    });
    // Nobody knows what a call cost whose answer never came.
    expect(await write(new Anthropic.APIConnectionError({ message: 'cut' }))).toMatchObject({
      kind: 'failed',
      micros: null,
    });
  });

  it('knocks once more where it was turned away, and sends nothing again whose answer was lost', async () => {
    const busy = () => new Anthropic.RateLimitError(429, {}, 'busy', new Headers());
    const write = async (...answers: Parameters<typeof client>) => {
      const c = client(...answers);
      const pauses: number[] = [];
      const pause = (ms: number) => Promise.resolve(pauses.push(ms));
      const answer = await claudeWriter('k', 'claude-sonnet-5-5', c.client, pause).write(ask());
      return { answer, sent: c.asked.length, pauses: pauses.length };
    };
    expect(await write(busy(), said('{}'))).toMatchObject({
      answer: { kind: 'written' },
      sent: 2,
      pauses: 1,
    });
    expect(await write(busy(), busy())).toMatchObject({
      answer: { kind: 'failed', micros: 0 },
      sent: 2,
    });
    const cut = new Anthropic.APIConnectionError({ message: 'cut' });
    expect(await write(cut)).toMatchObject({ answer: { kind: 'failed', micros: null }, sent: 1 });
  });

  it('holds more than any answer can cost, and knows no model without a price', () => {
    const writer = claudeWriter('k', 'claude-sonnet-5-5', client().client);
    const long = { ...ask(), long: 'я'.repeat(90_000), most: 24_000 };
    const dearest =
      2 *
      priceOf('claude-sonnet-5-5', {
        ...usage,
        input_tokens: 0,
        cache_creation_input_tokens: 60_000,
        output_tokens: 24_000,
      });
    expect(writer.most(long)).toBeGreaterThanOrEqual(dearest);
    expect(() => claudeWriter('k', 'some-model', client().client)).toThrow('no price');
  });
});

describe('the painter', () => {
  const painter = (status: number, body: unknown) => {
    const sent: { url: string; body: Record<string, unknown> }[] = [];
    const send = ((url: string, init: RequestInit) => {
      sent.push({ url, body: JSON.parse(init.body as string) as Record<string, unknown> });
      return Promise.resolve(new Response(JSON.stringify(body), { status }));
    }) as unknown as typeof fetch;
    return { sent, paint: openAiPainter('k', DEFAULT_IMAGE_MODEL, send) };
  };
  const wanted = {
    prompt: 'p',
    references: [new Uint8Array([1, 2])],
    shape: '2:3',
    transparent: true,
  } as const;

  /** A picture's tokens as OpenAI names them: the words, the references, what was painted. */
  const usage = {
    ...{ input_tokens: 1700, output_tokens: 1200, total_tokens: 2900 },
    input_tokens_details: { text_tokens: 500, image_tokens: 1200 },
  };

  it('asks for one picture with its references, kept nowhere, and works out the price', async () => {
    const { sent, paint } = painter(200, { data: [{ b64_json: 'AQID' }], usage });
    expect(await paint(wanted)).toEqual({
      ...{ kind: 'image', bytes: new Uint8Array([1, 2, 3]) },
      micros: 500 * 5 + 1200 * 8 + 1200 * 30,
    });
    expect(sent[0]).toMatchObject({
      url: `${IMAGES_URL}/edits`,
      body: {
        ...{ model: DEFAULT_IMAGE_MODEL, n: 1, size: '1024x1536', background: 'transparent' },
        ...{ store: false, images: [{ image_url: 'data:image/webp;base64,AQI=' }] },
      },
    });
  });

  it('asks for a picture without references at the other door', async () => {
    const { sent, paint } = painter(200, { data: [{ b64_json: 'AQID' }], usage });
    await paint({ ...wanted, references: [] });
    expect(sent[0]?.url).toBe(`${IMAGES_URL}/generations`);
    expect(sent[0]?.body).not.toHaveProperty('images');
  });

  it('tells a refusal from a failure, and an unknown price from none', async () => {
    const refused = painter(400, { error: { code: 'moderation_blocked', message: 'no' } });
    expect(await refused.paint(wanted)).toEqual({
      ...{ kind: 'refused', micros: 0, why: '400 moderation_blocked' },
    });
    expect(await painter(401, { error: { code: 'invalid_api_key' } }).paint(wanted)).toEqual({
      ...{ kind: 'failed', micros: 0, why: '401 invalid_api_key' },
    });
    expect(await painter(502, {}).paint(wanted)).toEqual({
      ...{ kind: 'failed', micros: null, why: '502' },
    });
    expect(await painter(200, { data: [{ url: 'https://x' }] }).paint(wanted)).toEqual({
      ...{ kind: 'failed', micros: null, why: 'no picture' },
    });
    expect(priceOfImage(DEFAULT_IMAGE_MODEL, { output_tokens: 5 })).toBeNull();
    expect(priceOfImage('some-model', usage)).toBeNull();
  });
});

describe('what the studio is told', () => {
  const env = {
    ...{ STUDIO_ORIGINS: 'https://a.test, https://b.test', STUDIO_DATA: '/data' },
    ...{ STUDIO_BOOKS: 'https://a.test/packs', ANTHROPIC_API_KEY: 'a', OPENAI_API_KEY: 'b' },
  };
  it('has the owner’s limit, which an environment may only lower', () => {
    expect(readConfig(env)).toMatchObject({
      monthMicros: 50_000_000,
      origins: ['https://a.test', 'https://b.test'],
    });
    expect(readConfig({ ...env, STUDIO_MONTH_DOLLARS: '10' })).toMatchObject({
      monthMicros: 10_000_000,
    });
    expect(readConfig({ ...env, STUDIO_MONTH_DOLLARS: '51' })).toHaveProperty('problems');
  });
  it('is refused without keys, or with a model whose price nobody knows', () => {
    expect(readConfig({})).toHaveProperty('problems');
    expect(readConfig({ ...env, STUDIO_IMAGE_MODEL: 'other/model' })).toHaveProperty('problems');
  });
});
