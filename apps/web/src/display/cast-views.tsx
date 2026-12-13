import type {
  CastResponse,
  EncounterResponse,
  EntityRef,
  ScenePresentationResponse,
} from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useRef, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { Board } from '../combat/board/board.tsx';
import { NARROW, WIDE, useMedia } from '../combat/board/board-view.ts';
import { InitiativeStrip } from '../combat/hud/initiative-strip.tsx';
import { useCombatantLabels } from '../combat/labels.ts';
import { marksReader, type ShownMark } from '../combat/use-marks.ts';
import { formatWorldTime } from '../dm/world-time.ts';
import { useApprovedImage } from '../visual/approved-images.ts';
import { Glyph } from '../visual/glyph.tsx';
import { phaseGlyph, weatherGlyph } from '../visual/glyph-map.ts';
import { textureUrl } from '../visual/ui-kit.ts';
import { useRereadOn } from '../world/use-world-data.ts';
import { battleFrame } from './battle-frame.ts';
import { PlaceCard } from './place-card.tsx';
import { campaignTheme } from '../visual/campaign-themes/index.ts';

/**
 * What the table's screen shows, by the DM's cast (docs/adr/0042-table-display.md §3): each view
 * reads the campaign's usual routes in the PARTY perspective, so anything the party does not know
 * shows nothing, and follows the live signal. Pictures are approved world images or the UI kit;
 * nothing is invented; no WebGL (a weak TV browser shows everything).
 */
interface Props {
  readonly api: WorldApi;
  readonly cast: CastResponse;
  readonly directory: readonly EntityRef[];
  readonly refresh: number;
  readonly campaignName: string;
}

export function CastView(props: Props) {
  const { cast } = props.cast;
  return cast.kind === 'battlefield' ? (
    <BattleCast {...props} zoom={cast.zoom} focus={cast.focus} />
  ) : (
    <SceneCast {...props} place={props.cast.place ?? null} />
  );
}

/**
 * A read of one route, kept fresh by the live signal; null until it answers. The loader names the
 * route's response type; the key names the read (a new key, a new read).
 */
function useRead<T>(
  props: Props,
  key: string,
  load: (api: WorldApi, signal: AbortSignal) => Promise<T>,
): T | null {
  const { api, refresh } = props;
  const latest = useRef(load);
  latest.current = load;
  const loader = useCallback((signal: AbortSignal) => latest.current(api, signal), [api]);
  const read = useResource(key, loader);
  useRereadOn(refresh, read.reread);
  return read.resource.status === 'ready' ? read.resource.value : null;
}

/** How much larger than 16 px the page's type is (styles/display-tv.css): the board's squares follow. */
const rootScale = () =>
  Math.max(1, Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1);

const nameIn = (directory: readonly EntityRef[], id: string | null) =>
  directory.find((entity) => entity.entityId === id)?.name ?? null;

function SceneCast(props: Props & { readonly place: string | null }) {
  const t = useT();
  const place = props.place ?? '';
  const scene = useRead(props, `scene:${place}`, (api, signal) =>
    place
      ? api.get<ScenePresentationResponse>(`locations/${encodeURIComponent(place)}/scene`, signal)
      : Promise.resolve(null),
  );
  const art = useApprovedImage(scene?.location.image ?? null);
  const name = nameIn(props.directory, props.place);
  if (props.place === null || !scene || name === null) {
    return <TitleCard title={props.campaignName} subtitle="" />;
  }
  const party = scene.present
    .filter((entity) => entity.kind === 'character')
    .map((entity) => nameIn(props.directory, entity.entityId))
    .filter((who): who is string => who !== null);
  // Without an approved picture, the neutral mist (it never stands in for the place), and once the
  // scene says it has none, the note the world screen shows too.
  return (
    <section className="display-scene" aria-label={name}>
      <img
        className="display-art"
        src={art ?? textureUrl('scene-fallback')}
        alt=""
        data-approved={art !== null}
      />
      <div className="display-scrim display-scrim--low" aria-hidden="true" />
      {!scene.location.image && <p className="display-note">{t('No approved image yet')}</p>}
      <header className="display-caption">
        <h1>{name}</h1>
        <p>
          <span>{formatWorldTime(scene.worldTime, t)}</span>
          <span>
            <Glyph name={phaseGlyph(scene.phase)} />
            {t(scene.phase)}
          </span>
          {scene.location.weather && (
            <span>
              <Glyph name={weatherGlyph(scene.location.weather)} />
              {t(scene.location.weather)}
            </span>
          )}
        </p>
        {party.length > 0 && <p className="display-party">{party.join(' · ')}</p>}
      </header>
      {/* A new place's title card, big over its picture for a moment (ADR 0059 §4). */}
      <PlaceCard
        key={props.place}
        name={name}
        when={formatWorldTime(scene.worldTime, t)}
        weather={scene.location.weather ? t(scene.location.weather) : null}
      />
    </section>
  );
}

function BattleCast(props: Props & { readonly zoom: number; readonly focus: string | null }) {
  const t = useT();
  const read = useRead(props, 'encounter', (api, signal) =>
    api.get<EncounterResponse>('encounter', signal),
  );
  // The fight's place, when the party knows it: its approved portraits, figures and battle map.
  const place = props.cast.place ?? null;
  const scene = useRead(props, `battle-scene:${place ?? ''}`, (api, signal) =>
    place === null
      ? Promise.resolve(null)
      : api.get<ScenePresentationResponse>(`locations/${encodeURIComponent(place)}/scene`, signal),
  );
  // The table's shared marks (ADR 0057 §5): a ping fades here as on every screen.
  const [readMarks] = useState(() => marksReader());
  const marks = useRead(props, 'marks', readMarks);
  const encounter = read?.encounter ?? null;
  if (!encounter) {
    return <TitleCard title={t('No fight right now')} subtitle={props.campaignName} />;
  }
  return (
    <Battle
      sideLabels={campaignTheme(props.campaignName)?.id === 'lighthouse'}
      encounter={encounter}
      zoom={props.zoom}
      focus={props.focus}
      scene={scene}
      marks={marks?.marks ?? []}
    />
  );
}

function Battle({
  sideLabels,
  encounter,
  zoom,
  focus,
  scene,
  marks,
}: {
  readonly sideLabels: boolean;
  readonly encounter: NonNullable<EncounterResponse['encounter']>;
  readonly zoom: number;
  readonly focus: string | null;
  readonly scene: ScenePresentationResponse | null;
  readonly marks: readonly ShownMark[];
}) {
  const t = useT();
  const labelOf = useCombatantLabels(encounter);
  // The Lighthouse frames the party from above and stands their public figures on the map.
  const wide = useMedia(WIDE);
  const narrow = useMedia(NARROW);
  const present = (id: string) => scene?.present.find((one) => one.entityId === id);
  const imageOf = (id: string) => present(id)?.image ?? null;
  const figureOf = (id: string) => present(id)?.figure ?? null;
  // The battle map while the place's presentation lists the combatants (ADR 0035 §4).
  const fought =
    scene?.present.some((one) =>
      encounter.combatants.some((entry) => entry.entity.entityId === one.entityId),
    ) ?? false;
  const framing = sideLabels && focus === null ? battleFrame(encounter) : null;
  const kept = focus ?? encounter.currentCombatantId;
  const centre = encounter.combatants.find((entry) => entry.entity.entityId === kept)?.position;
  return (
    <section className="display-battle" aria-label={t('The battlefield')}>
      <InitiativeStrip encounter={encounter} actorId={null} imageOf={imageOf} />
      {/* A picture of the fight: nothing on it is pressed. */}
      <div className="display-board" inert>
        <Board
          encounter={encounter}
          labelOf={labelOf}
          currentCombatantId={encounter.currentCombatantId}
          selfId={null}
          selected={null}
          path={[]}
          affected={new Set()}
          imageOf={imageOf}
          figureOf={figureOf}
          battleMap={fought && scene ? scene.location.battleMap : null}
          centreOn={framing?.centre ?? centre ?? null}
          marks={marks}
          view={{
            mode: wide && !sideLabels ? 'tilted' : 'flat',
            standingFigures: sideLabels,
            ...(framing && { frame: framing.grid, minCell: 1 }),
            sideLabels,
            zoom,
            narrow,
            choose: () => undefined,
            zoomIn: null,
            zoomOut: null,
            maxCell: Math.round(140 * rootScale()),
          }}
          onPick={() => undefined}
        />
      </div>
    </section>
  );
}

export function TitleCard({
  title,
  subtitle,
}: {
  readonly title: string;
  readonly subtitle: string;
}) {
  return (
    <section className="display-title" aria-label={title}>
      <img className="display-art" src={textureUrl('brand-keyart')} alt="" />
      <div className="display-scrim" aria-hidden="true" />
      <div className="display-title-text">
        <h1>{title}</h1>
        {subtitle !== '' && <p>{subtitle}</p>}
      </div>
    </section>
  );
}
