/**
 * The OpenAI image model through OpenRouter's Images API (ADR 0126 §6). One call, one picture; the price is the
 * one the answer reports. Nothing of a request or an answer is logged.
 */
export const IMAGES_URL = 'https://openrouter.ai/api/v1/images';
/** The models the studio may be set to, with the most one picture of ours may cost, in millionths. */
export const IMAGE_MODELS: Readonly<Record<string, number>> = {
  'openai/gpt-image-2.6-sunburst': 400_000,
  'openai/gpt-image-2.6-flare': 400_000,
  'openai/gpt-image-2.5-sunburst': 400_000,
};
export const DEFAULT_IMAGE_MODEL = 'openai/gpt-image-2.6-sunburst';

export interface ImageAsk {
  readonly prompt: string;
  readonly references: readonly Uint8Array[];
  readonly shape: '2:3' | '1:1';
  readonly transparent: boolean;
}
/** `micros` null: nobody knows what it cost, and it counts as the most it may have. */
export type ImageAnswer =
  | { readonly kind: 'image'; readonly bytes: Uint8Array; readonly micros: number | null }
  | { readonly kind: 'refused' | 'failed'; readonly micros: number | null };
export type Painter = (ask: ImageAsk) => Promise<ImageAnswer>;

const MOST_BYTES = 40 * 1024 * 1024;
const MODERATION = /moderation|content[ _-]?policy|content[ _-]?filter|safety|flagged/i;

export function microsOf(cost: unknown): number | null {
  if (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0 || cost > 1000) return null;
  // Billionths first: the noise of a float must not round a whole millionth up.
  return Math.ceil(Math.round(cost * 1e9) / 1e3);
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

export function openRouterPainter(
  key: string,
  model: string,
  send: typeof fetch = fetch,
  timeoutMs = 240_000,
): Painter {
  return async ({ prompt, references, shape, transparent }) => {
    const body = JSON.stringify({
      ...{ model, prompt, n: 1, aspect_ratio: shape, quality: 'high' },
      background: transparent ? 'transparent' : 'opaque',
      ...{ output_format: 'png', response_format: 'b64_json' },
      input_references: references.map((bytes) => ({
        type: 'image_url',
        image_url: { url: `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}` },
      })),
    });
    let answer: Response;
    try {
      answer = await send(IMAGES_URL, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body,
      });
    } catch {
      return { kind: 'failed', micros: null };
    }
    const said = (await readAll(answer).catch(() => null)) as {
      data?: { b64_json?: unknown }[];
      usage?: { cost?: unknown };
      error?: unknown;
    } | null;
    if (!answer.ok)
      // A failed generation is not billed: the documentation says so for every status but success.
      return {
        kind: MODERATION.test(JSON.stringify(said?.error ?? '')) ? 'refused' : 'failed',
        micros: 0,
      };
    const micros = microsOf(said?.usage?.cost);
    const encoded = said?.data?.[0]?.b64_json;
    if (typeof encoded !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(encoded))
      return { kind: 'failed', micros };
    return { kind: 'image', bytes: new Uint8Array(Buffer.from(encoded, 'base64')), micros };
  };
}
