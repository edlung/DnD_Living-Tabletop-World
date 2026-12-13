import type { ManuscriptInput } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import type { WorldApi } from '../api/client.ts';
import { usePersonalPortrait } from '../character/use-personal-portrait.ts';
import { PlayerActionGlyph } from '../visual/glyph.tsx';
import { Field } from './builder-fields.tsx';
import type { HeroStudioDraft } from './use-hero-studio.ts';

export function HeroStudio({
  api,
  studio,
  identity,
  disabled,
}: {
  api: WorldApi;
  studio: HeroStudioDraft;
  identity: Pick<ManuscriptInput, 'name' | 'species' | 'vocation' | 'origin'>;
  disabled: boolean;
}) {
  const t = useT();
  const { edition, setEdition, status, messages, suggestion, portrait } = studio;
  const imageId = portrait ?? edition.portraitId ?? null;
  const image = usePersonalPortrait(api, imageId, 'draft');
  const input = { ...identity, appearance: studio.appearance, idea: studio.idea };
  const generate = (kind: 'portrait' | 'words') => {
    const label =
      messages[kind] === 'busy'
        ? kind === 'portrait'
          ? 'Painting…'
          : 'Writing…'
        : messages[kind] === 'retry'
          ? 'Retrieve result'
          : kind === 'portrait'
            ? 'Paint my portrait'
            : 'Draft my story';
    return (
      <button
        type="button"
        className="studio-generate"
        disabled={
          !status ||
          (kind === 'portrait' ? !status.portrait : status.words !== 'available') ||
          messages[kind] === 'busy'
        }
        onClick={() => {
          void studio.generate(kind, input);
        }}
      >
        <PlayerActionGlyph name={kind === 'portrait' ? 'generate' : 'chronicle'} />
        {t(label)}
      </button>
    );
  };
  const statusLine = (kind: 'portrait' | 'words') => {
    const msg = messages[kind];
    let text: string | null = null;
    if (msg === 'retry') text = 'The reply was interrupted. Retrieve the same request.';
    else if (msg === 'budget') text = 'The table’s image budget is exhausted.';
    else if (msg === 'failed' || msg === 'unavailable')
      text = 'The artist could not finish. Your draft is saved here.';
    else if (kind === 'portrait' && status && !status.portrait)
      text = 'OpenAI portraits are switched off on this table.';
    else if (kind === 'words' && status?.words === 'unconfigured')
      text = 'Sonnet is switched off on this table. You can write below.';
    else if (kind === 'words' && status?.words === 'no-session')
      text = 'The DM can open a play session to enable Sonnet.';
    return text && <small role="status">{t(text)}</small>;
  };
  return (
    <fieldset className="hero-studio" disabled={disabled}>
      <legend>{t('Portrait and story')}</legend>
      {studio.loadingFailed && (
        <button type="button" onClick={studio.reload}>
          <PlayerActionGlyph name="refresh" />
          {t('Check generators again')}
        </button>
      )}
      <div className="studio-portrait">
        {imageId && (
          <div className="studio-proof">
            {image ? (
              <img src={image} alt={t('Hero portrait')} />
            ) : (
              <span>{t('Loading portrait…')}</span>
            )}
          </div>
        )}
        <div className="studio-fields">
          <Field label={t('Appearance for the portrait')}>
            {(id) => (
              <textarea
                id={id}
                maxLength={1000}
                rows={2}
                value={studio.appearance}
                placeholder={t('Hair, features, clothing, a detail you love…')}
                onChange={(e) => {
                  studio.setAppearance(e.target.value);
                }}
              />
            )}
          </Field>
          {generate('portrait')}
          {statusLine('portrait')}
          {portrait && (
            <button
              type="button"
              disabled={!image}
              onClick={() => {
                setEdition((e) => ({ ...e, portraitId: portrait }));
                studio.setPortrait(null);
              }}
            >
              <PlayerActionGlyph name="approve" />
              {t('Choose this portrait')}
            </button>
          )}
          {!portrait && edition.portraitId && (
            <div className="studio-choices">
              <small role="status">{t('Portrait chosen for the character sheet.')}</small>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setEdition((e) => ({
                    creationId: e.creationId,
                    description: e.description,
                    backstory: e.backstory,
                  }));
                }}
              >
                <PlayerActionGlyph name="discard" />
                {t('Remove portrait')}
              </button>
            </div>
          )}
        </div>
      </div>
      <Field label={t('An idea for the story')}>
        {(id) => (
          <textarea
            id={id}
            rows={2}
            maxLength={1000}
            value={studio.idea}
            placeholder={t('Who is waiting for your hero at the harbour?')}
            onChange={(e) => {
              studio.setIdea(e.target.value);
            }}
          />
        )}
      </Field>
      {generate('words')}
      {statusLine('words')}
      {suggestion && (
        <div className="studio-proposal">
          <h4>{t('Suggested passage')}</h4>
          <p>{suggestion.description}</p>
          <p>{suggestion.backstory}</p>
          <div className="studio-choices">
            <button
              type="button"
              onClick={() => {
                setEdition((e) => ({ ...e, ...suggestion }));
                studio.setSuggestion(null);
              }}
            >
              <PlayerActionGlyph name="approve" />
              {t('Use this passage')}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                studio.setSuggestion(null);
              }}
            >
              <PlayerActionGlyph name="discard" />
              {t('Discard draft')}
            </button>
          </div>
        </div>
      )}
      <Field label={t('Visible description')}>
        {(id) => (
          <textarea
            id={id}
            rows={2}
            maxLength={1200}
            value={edition.description}
            onChange={(e) => {
              const description = e.target.value;
              setEdition((prev) => ({ ...prev, description }));
            }}
          />
        )}
      </Field>
      <Field label={t('Backstory for you and the DM')}>
        {(id) => (
          <textarea
            id={id}
            rows={3}
            maxLength={4000}
            value={edition.backstory}
            onChange={(e) => {
              const backstory = e.target.value;
              setEdition((prev) => ({ ...prev, backstory }));
            }}
          />
        )}
      </Field>
    </fieldset>
  );
}
