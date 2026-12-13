import { usePersonalPortrait } from '../character/use-personal-portrait.ts';
import { effectiveMaximum } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import type { WorldApi } from '../api/client.ts';
import { useHeroSheet } from '../character/use-hero-sheet.ts';
import { classLine, signed } from '../character/words.ts';
import { temporaryWords, loweredWords } from '../combat/hit-point-words.ts';
import { useApprovedImage } from '../visual/approved-images.ts';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import { usePortrait } from './use-portrait.ts';

export function LighthouseProfile({
  hidden,
  api,
  actorId,
  revision,
  name,
  campaignName,
  place,
  onCreate,
}: {
  readonly hidden: boolean;
  readonly api: WorldApi;
  readonly actorId: string;
  readonly revision: number;
  readonly name: string;
  readonly campaignName: string;
  readonly place: string | undefined;
  readonly onCreate: () => void;
}) {
  const t = useT();
  const read = useHeroSheet(api, actorId, revision);
  const value = read.resource.status === 'ready' ? read.resource.value : null;
  const approved = useApprovedImage(usePortrait(api, actorId));
  const personal = usePersonalPortrait(api, value?.hasPersonalPortrait ? actorId : null, 'hero');
  const portrait = personal ?? approved;
  const hp = value?.sheet.hitPoints;
  const effects = hp ? [temporaryWords(t, hp), loweredWords(t, hp)].filter(Boolean) : [];
  return (
    <section className="folio-portrait-page" hidden={hidden}>
      <header className="folio-frontispiece">
        <p className="family-running-title">{campaignName}</p>
        <h2>{name}</h2>
      </header>
      <div className="folio-portrait">
        {portrait ? <img src={portrait} alt="" /> : <Glyph name="character" />}
      </div>
      <div className="folio-nameplate">
        {value && <p className="folio-class">{classLine(t, value.sheet.classes)}</p>}
        {place && (
          <p className="folio-place">
            <Glyph name="place" />
            {place}
          </p>
        )}
      </div>
      {value && hp && (
        <dl className="folio-vitals">
          <div>
            <dt>
              <Glyph name="hit-points" />
              {t('Hit points')}
            </dt>
            <dd>
              {hp.current} / {effectiveMaximum(hp)}
            </dd>
          </div>
          <div>
            <dt>
              <Glyph name="armor-class" />
              {t('Armor class')}
            </dt>
            <dd>{value.derived?.wildShape?.current?.armorClass ?? value.sheet.armorClass}</dd>
          </div>
          {value.derived && (
            <div>
              <dt>
                <Glyph name="initiative" />
                {t('Initiative')}
              </dt>
              <dd>{signed(value.derived.initiative)}</dd>
            </div>
          )}
        </dl>
      )}
      {effects.length > 0 && <p className="folio-health-note">{effects.join(' · ')}</p>}
      {read.resource.status === 'error' && (
        <button type="button" onClick={read.retry}>
          <PlayerActionGlyph name="refresh" />
          {t('Retry character statistics')}
        </button>
      )}
      <div className="folio-hero-tools">
        <button type="button" className="folio-make" onClick={onCreate}>
          <Glyph name="add-character" />
          {t('Create your own hero')}
        </button>
      </div>
    </section>
  );
}
