/**
 * The OpenAI image model, asked directly (ADR 0126 §6). One call, one picture; the answer names its tokens, and
 * the price is worked out from them. Nothing of a request or an answer is logged.
 */
export const IMAGES_URL = 'https://api.openai.com/v1/images';
/** Dollars for a million tokens, which is millionths of a dollar for one. */
interface Price {
  readonly text: number;
  readonly image: number;
  readonly output: number;
}
const PRICE: Price = { text: 5, image: 8, output: 30 };
/** The models the studio may be set to: their prices, and the most one picture of ours may cost, in millionths. */
export const IMAGE_MODELS: Readonly<Record<string, Price & { readonly most: number }>> = {
  'gpt-image-2.6-sunburst': { ...PRICE, most: 400_000 },
  'gpt-image-2.6-flare': { ...PRICE, most: 400_000 },
  'gpt-image-2.5-sunburst': { ...PRICE, most: 400_000 },
};
export const DEFAULT_IMAGE_MODEL = 'gpt-image-2.6-sunburst';

export interface ImageAsk {
  readonly prompt: string;
  readonly references: readonly Uint8Array[];
  readonly shape: '2:3' | '1:1';
  readonly transparent: boolean;
}
/** `micros` null: nobody knows what it cost, and it counts as the most it may have. */
export type ImageAnswer =
  | { readonly kind: 'image'; readonly bytes: Uint8Array; readonly micros: number | null }
  | {
      readonly kind: 'refused' | 'failed';
      readonly micros: number | null;
      /** For the log: the status and the provider's own code of the trouble, never its words. */
      readonly why?: string;
    };
export type Painter = (ask: ImageAsk) => Promise<ImageAnswer>;

const MOST_BYTES = 40 * 1024 * 1024;
const SIZE: Readonly<Record<ImageAsk['shape'], string>> = {
  '2:3': '1024x1536',
  '1:1': '1024x1024',
};

const count = (x: unknown): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : null;

/** What an answer's tokens cost; null when it does not say all of them. */
export function priceOf(model: string, usage: unknown): number | null {
  const price = IMAGE_MODELS[model];
  if (!price || typeof usage !== 'object' || usage === null) return null;
  const { input_tokens_details: input, output_tokens } = usage as Record<string, unknown>;
  if (typeof input !== 'object' || input === null) return null;
  const { text_tokens, image_tokens } = input as Record<string, unknown>;
  const [text, image, output] = [count(text_tokens), count(image_tokens), count(output_tokens)];
  if (text === null || image === null || output === null) return null;
  return Math.ceil(text * price.text + image * price.image + output * price.output);
}

async function readAll(answer: Response): Promise<unknown> {
  const parts: Uint8Array[] = [];
  let size = 0;
  if (answer.body)
    for await (const part of answer.body as unknown as AsyncIterable<Uint8Array>) {
      size += part.byteLength;
      if (size > MOST_BYTES) throw new Error('images: the answer is too large');
      parts.push(part);
    }
  return JSON.parse(Buffer.concat(parts).toString('utf8')) as unknown;
}

const dataUrl = (bytes: Uint8Array): string =>
  `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;

export function openAiPainter(
  key: string,
  model: string,
  send: typeof fetch = fetch,
  timeoutMs = 240_000,
): Painter {
  return async ({ prompt, references, shape, transparent }) => {
    const body = JSON.stringify({
      ...{ model, prompt, n: 1, size: SIZE[shape], quality: 'high', output_format: 'png' },
      background: transparent ? 'transparent' : 'opaque',
      // An edit is kept at the provider for thirty days unless it is told not to.
      ...(references.length
        ? { images: references.map((bytes) => ({ image_url: dataUrl(bytes) })), store: false }
        : {}),
    });
    let answer: Response;
    try {
      answer = await send(`${IMAGES_URL}/${references.length ? 'edits' : 'generations'}`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body,
      });
    } catch {
      return { kind: 'failed', micros: null, why: 'no answer' };
    }
    const said = (await readAll(answer).catch(() => null)) as {
      data?: { b64_json?: unknown }[];
      usage?: unknown;
      error?: { code?: unknown } | null;
    } | null;
    if (!answer.ok) {
      const code = said?.error?.code;
      const named = typeof code === 'string' && /^[a-z0-9_.-]{1,60}$/i.test(code) ? ` ${code}` : '';
      // Turned away before any work; of a fault inside the provider nobody can say so.
      return {
        kind: code === 'moderation_blocked' ? 'refused' : 'failed',
        micros: answer.status < 500 ? 0 : null,
        why: `${String(answer.status)}${named}`,
      };
    }
    const micros = priceOf(model, said?.usage);
    const encoded = said?.data?.[0]?.b64_json;
    if (typeof encoded !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(encoded))
      return { kind: 'failed', micros, why: 'no picture' };
    return { kind: 'image', bytes: new Uint8Array(Buffer.from(encoded, 'base64')), micros };
  };
}
