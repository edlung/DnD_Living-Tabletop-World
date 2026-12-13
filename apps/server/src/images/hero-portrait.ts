import { randomUUID } from 'node:crypto';
import type { ManuscriptInput } from '@ltw/contracts';
import type { Secret } from '../platform/config/config.ts';
import type { ImageLedger, ImageChargeOutcome } from './ledger.ts';
import { readBoundedImageResponse } from './read-response.ts';
import { reencodeImage } from './reencode.ts';

export const HERO_IMAGE_MODEL = 'gpt-image-2.5-flare';
type PortraitResult = { bytes: Uint8Array } | 'budget' | 'failed';
export type PortraitArtist = (
  campaign: string,
  request: string,
  input: ManuscriptInput,
) => Promise<PortraitResult>;
export function openAiPortrait(
  key: Secret,
  ledger: ImageLedger,
  transport: typeof fetch = fetch,
): PortraitArtist {
  return async (campaign, request, input) => {
    const chargeId = randomUUID();
    const reserved = await ledger.reserve({
      chargeId,
      requestId: request,
      campaignId: campaign,
      provider: 'openai',
      model: HERO_IMAGE_MODEL,
      reserveMicros: 1_000_000n,
    });
    if (reserved !== 'reserved') return 'budget';
    const timeout = AbortSignal.timeout(150_000);
    let outcome: ImageChargeOutcome = 'failed';
    let providerRequestId: string | null = null;
    try {
      const response = await transport('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        redirect: 'error',
        signal: timeout,
        headers: { Authorization: 'Bearer ' + key.reveal(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: HERO_IMAGE_MODEL,
          n: 1,
          size: '1024x1024',
          quality: 'medium',
          output_format: 'webp',
          prompt:
            'Paint a fine illuminated fantasy character portrait for a nautical adventure book. Oil and gouache, atmospheric blue-green shadows, warm lighthouse amber, natural proportions. Square bust with shoulders and the entire head comfortably inside the central 65 percent for a round medallion. No frame, lettering or symbols around the face. Character details: ' +
            JSON.stringify({
              species: input.species,
              vocation: input.vocation,
              appearance: input.appearance,
            }),
        }),
      });
      const returned = response.headers.get('x-request-id');
      if (returned && /^[a-zA-Z0-9_-]{1,128}$/.test(returned)) providerRequestId = returned;
      if (!response.ok) {
        await response.body?.cancel();
        return 'failed';
      }
      const body = JSON.parse(
        Buffer.from(await readBoundedImageResponse(response, 16 * 1024 * 1024)).toString('utf8'),
      ) as { data?: { b64_json?: unknown }[] };
      const encoded = body.data?.[0]?.b64_json;
      if (
        typeof encoded !== 'string' ||
        !encoded.length ||
        encoded.length % 4 ||
        !/^[A-Za-z0-9+/]+=*$/.test(encoded)
      )
        return 'failed';
      const bytes = await reencodeImage(Buffer.from(encoded, 'base64'), 'image');
      outcome = 'generated';
      return { bytes };
    } catch {
      outcome = timeout.aborted ? 'timeout' : 'failed';
      return 'failed';
    } finally {
      await ledger.settle(chargeId, {
        outcome,
        costMicros: null,
        returnedModel: null,
        providerRequestId,
      });
    }
  };
}
