import type { WorldMapResponse } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { WorldApi } from '../api/client.ts';
import { Glyph } from '../visual/glyph.tsx';
import { MapCanvas } from './map-canvas.tsx';

type Region = WorldMapResponse['regions'][number];

/** One coordinate space contains the chart, pins and routes at every zoom and aspect ratio. */
export function AtlasChart({
  api,
  region,
  map,
  zoom = 1,
  onPlace,
}: {
  readonly api: WorldApi;
  readonly region: Region;
  readonly map: WorldMapResponse;
  readonly zoom?: number;
  readonly onPlace?: ((placeId: string) => void) | undefined;
}) {
  const view = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const t = useT();
  return (
    <div
      className="atlas-viewport"
      ref={view}
      aria-label={t('World map')}
      role="region"
      tabIndex={onPlace ? 0 : undefined}
      onPointerDown={(e) => {
        if (
          !onPlace ||
          e.pointerType !== 'mouse' ||
          e.button !== 0 ||
          (e.target instanceof Element && e.target.closest('button'))
        )
          return;
        const el = e.currentTarget;
        if (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) return;
        drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
        el.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const start = drag.current;
        if (start)
          e.currentTarget.scrollTo(
            start.left + start.x - e.clientX,
            start.top + start.y - e.clientY,
          );
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <div className="atlas-paper" style={{ '--map-zoom': zoom } as CSSProperties}>
        <MapCanvas
          api={api}
          regionId={region.region.entityId}
          pins={region.pins}
          hereId={map.hereId}
          routes={map.routes}
          onPlace={onPlace}
          exactArt
        />
      </div>
    </div>
  );
}

export interface AtlasOptions {
  readonly onClose: () => void;
  readonly places: ReactNode;
}

export function AtlasSheet({
  api,
  map,
  region,
  selector,
  tools,
  options,
  onPlace,
}: {
  readonly api: WorldApi;
  readonly map: WorldMapResponse;
  readonly region: Region | null;
  readonly selector: ReactNode;
  readonly tools: ReactNode;
  readonly options: AtlasOptions;
  readonly isDm: boolean;
  readonly onPlace: (id: string) => void;
}) {
  const t = useT();
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="atlas-table">
      <header className="atlas-tools">
        <button
          type="button"
          className="atlas-back sheet-close"
          onClick={options.onClose}
          title={t('Back to book')}
          aria-label={t('Back to book')}
        >
          <Glyph name="chevron-left" />
          <span>{t('Book')}</span>
        </button>
        <h3>{t('World map')}</h3>
        {selector}
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="atlas-register"
          aria-label={t('Places and routes')}
          title={t('Places and routes')}
          onClick={() => {
            setExpanded(!expanded);
          }}
        >
          <Glyph name="journal" />
          <span>{t('Places and routes')}</span>
        </button>
      </header>
      {region ? (
        <AtlasChart api={api} region={region} map={map} zoom={zoom} onPlace={onPlace} />
      ) : (
        <p className="atlas-empty">{t('No map of these lands yet.')}</p>
      )}
      {region && (
        <div className="atlas-scale" role="group" aria-label={t('Map scale')}>
          <button
            aria-label={t('Zoom out')}
            title={t('Zoom out')}
            disabled={zoom <= 1}
            onClick={() => {
              setZoom(Math.max(1, zoom - 0.5));
            }}
          >
            <Glyph name="zoom-out" />
          </button>
          <output>{Math.round(zoom * 100)}%</output>
          <button
            aria-label={t('Zoom in')}
            title={t('Zoom in')}
            disabled={zoom >= 4}
            onClick={() => {
              setZoom(Math.min(4, zoom + 0.5));
            }}
          >
            <Glyph name="zoom-in" />
          </button>
        </div>
      )}
      <div className="atlas-register" id="atlas-register" hidden={!expanded}>
        {options.places}
        {tools}
      </div>
    </div>
  );
}
