import Anthropic from '@anthropic-ai/sdk';

/**
 * Claude writes (ADR 0126 §6): one structured answer, or a second one when the first broke a rule the
 * studio can name. The long part of a request comes first and is cached, so mending costs little.
 */
export const DEFAULT_TEXT_MODEL = 'claude-sonnet-5-5';
/** Dollars for a million tokens, which is millionths of a dollar for one. */
export const TEXT_MODELS: Readonly<
  Record<string, { readonly input: number; readonly output: number }>
> = {
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-sonnet-5-6': { input: 2, output: 10 },
  'claude-opus-5-6': { input: 4, output: 20 },
};
/** Against the input's price: written to the cache for five minutes; read from it (rounded up). */
const CACHE_WRITE = 1.25;
const CACHE_READ = 0.1;

export interface WriteAsk {
  readonly system: string;
  /** What stays the same for every hero of a book: it is cached. */
  readonly long: string;
  readonly task: string;
  readonly schema: Readonly<Record<string, unknown>>;
  readonly effort: 'medium' | 'high';
  readonly most: number;
  /** What is wrong with an answer, in words the writer understands; empty when it may be shown. */
  readonly check: (value: unknown) => readonly string[];
}
export type WriteAnswer =
  | { readonly kind: 'written'; readonly value: unknown; readonly micros: number }
  | {
      readonly kind: 'refused' | 'failed';
      readonly micros: number | null;
      /** What the last answer still broke: rules, never the player's words. */
      readonly problems?: readonly string[];
      /** For the log, when the trouble was the provider's: the kind of it, never its words. */
      readonly why?: string;
    };
export interface Writer {
  write(ask: WriteAsk): Promise<WriteAnswer>;
  /** The most a request may cost with its mending. */
  most(ask: WriteAsk): number;
}

type Usage = Pick<
  Anthropic.Usage,
  'input_tokens' | 'output_tokens' | 'cache_creation_input_tokens' | 'cache_read_input_tokens'
>;
export function priceOf(model: string, usage: Usage): number {
  const price = TEXT_MODELS[model];
  if (!price) throw new Error(`writer: no price for ${model}`);
  return Math.ceil(
    usage.input_tokens * price.input +
      (usage.cache_creation_input_tokens ?? 0) * price.input * CACHE_WRITE +
      (usage.cache_read_input_tokens ?? 0) * price.input * CACHE_READ +
      usage.output_tokens * price.output,
  );
}

export function claudeWriter(
  apiKey: string,
  model: string = DEFAULT_TEXT_MODEL,
  client: Pick<Anthropic, 'messages'> = new Anthropic({ apiKey, timeout: 300_000, maxRetries: 0 }),
  pause: (ms: number) => Promise<unknown> = (ms) => new Promise((done) => setTimeout(done, ms)),
): Writer {
  const price = TEXT_MODELS[model];
  if (!price) throw new Error(`writer: no price for ${model}`);

  const once = (ask: WriteAsk, messages: Anthropic.MessageParam[]): Promise<Anthropic.Message> =>
    client.messages
      .stream({
        model,
        max_tokens: ask.most,
        thinking: { type: 'adaptive' },
        output_config: {
          effort: ask.effort,
          format: { type: 'json_schema', schema: { ...ask.schema } },
        },
        system: [
          { type: 'text', text: ask.system },
          { type: 'text', text: ask.long, cache_control: { type: 'ephemeral' } },
        ],
        messages,
      })
      .finalMessage();

  return {
    most: (ask) => {
      // A Cyrillic letter is never more than two thirds of a token. Two answers, the second reads the first.
      const input = (ask.system.length + ask.long.length + ask.task.length) / 1.5;
      return Math.ceil(
        2 * input * price.input * CACHE_WRITE + ask.most * (price.input + 2 * price.output),
      );
    },
    write: async (ask) => {
      const messages: Anthropic.MessageParam[] = [{ role: 'user', content: ask.task }];
      let micros = 0;
      let problems: readonly string[] = [];
      for (let turn = 0; turn < 2; turn += 1) {
        let said: Anthropic.Message;
        try {
          // The client resends nothing by itself: a request whose answer was lost may have been paid for,
          // and one reservation covers one sending. Only a door that was shut is knocked at again.
          said = await once(ask, messages).catch(async (error: unknown) => {
            if (!turnedAway(error)) throw error;
            await pause(8_000);
            return once(ask, messages);
          });
        } catch (error) {
          // Refused before any work was done: only what came before is paid for.
          const free =
            error instanceof Anthropic.APIError &&
            typeof error.status === 'number' &&
            (error.status < 500 || turnedAway(error));
          return { kind: 'failed', micros: free ? micros : null, why: nameOf(error) };
        }
        micros += priceOf(model, said.usage);
        if (said.stop_reason === 'refusal') return { kind: 'refused', micros };
        if (said.stop_reason !== 'end_turn')
          return { kind: 'failed', micros, why: `stopped: ${String(said.stop_reason)}` };
        const text = said.content.flatMap((x) => (x.type === 'text' ? [x.text] : [])).join('');
        let value: unknown;
        try {
          value = JSON.parse(text);
        } catch {
          return { kind: 'failed', micros, why: 'not JSON' };
        }
        problems = ask.check(value);
        if (!problems.length) return { kind: 'written', value, micros };
        messages.push(
          // The whole turn goes back as it came: its thinking belongs to this conversation.
          { role: 'assistant', content: said.content },
          {
            role: 'user',
            content: `Редактор нашёл ошибки. Исправьте только их, остальное оставьте слово в слово, и верните весь ответ целиком:\n${problems.map((x) => `- ${x}`).join('\n')}`,
          },
        );
      }
      return { kind: 'failed', micros, problems };
    },
  };
}

/** Too many requests, or an API with no room for one: nothing was begun. */
const turnedAway = (error: unknown): boolean =>
  error instanceof Anthropic.APIError && (error.status === 429 || error.status === 529);

const nameOf = (error: unknown): string =>
  error instanceof Anthropic.APIError
    ? `${error.name} ${String(error.status ?? '')}`.trim()
    : 'connection';
