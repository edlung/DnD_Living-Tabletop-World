import { useT } from '@ltw/ui';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import type { WorldApi } from '../api/client.ts';
import { platesFor, type Leaf } from './model.ts';
import { PlateFigure } from './plate.tsx';

/** A private book plate has no world entity, disclosure or screen action.
 * Switching to the familiar location shows its own, separate controls. */
function IllustratedLeaf({
  api,
  leaf,
  title,
  children,
}: {
  readonly api: WorldApi;
  readonly leaf: string;
  readonly title: string;
  readonly children: ReactNode;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<string | null>();
  const [place, setPlace] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void api
      .get<{ image: string | null }>(
        'dm/book/illustration/' + encodeURIComponent(leaf),
        controller.signal,
        false,
      )
      .then(({ image }) => {
        if (!controller.signal.aborted)
          setPicture(image?.startsWith('data:image/webp;base64,') ? image : null);
      })
      .catch(() => {
        // Books from an earlier library still have the regular place picture.
        if (!controller.signal.aborted) setPicture(null);
      });
    return () => {
      controller.abort();
    };
  }, [api, leaf]);
  if (picture === undefined && children)
    return (
      <div className="dmb-plate">
        <p className="dmb-plate-none">{t('The picture is loading…')}</p>
      </div>
    );
  if (!picture) return children;
  const zoom = (
    <dialog ref={dialog} className="dmb-zoom" data-private-plate aria-label={title}>
      <img src={picture} alt={title} />
      <div className="dmb-zoom-foot">
        <p>{title}</p>
        <button type="button" className="primary-button" onClick={() => dialog.current?.close()}>
          {t('Close')}
        </button>
      </div>
    </dialog>
  );
  // The Lighthouse edition keeps the full right page for guidance. Open its
  // book picture from the list of moments without moving the screen controls.
  if (!children)
    return (
      <>
        <button
          type="button"
          className="dmb-button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          {t('Book illustration')}
        </button>
        {zoom}
      </>
    );
  return (
    <>
      {place ? (
        children
      ) : (
        <figure className="dmb-plate" data-exactness="moment" data-private-plate>
          <button
            type="button"
            className="dmb-plate-frame"
            aria-label={t('Enlarge the picture: {name}', { name: title })}
            onClick={() => dialog.current?.showModal()}
          >
            <img src={picture} alt={title} />
          </button>
          <figcaption>
            {t('Behind the screen')} · {title}
          </figcaption>
          {zoom}
        </figure>
      )}
      <button
        type="button"
        className="dmb-button"
        onClick={() => {
          setPlace(!place);
        }}
      >
        {place ? t('Book illustration') : t('This place')}
      </button>
    </>
  );
}

export function LeafPicture({
  leaf,
  subject,
  family,
  ...props
}: Omit<ComponentProps<typeof PlateFigure>, 'plates'> & {
  readonly leaf: Leaf;
  readonly subject: string | null;
  readonly family: boolean;
}) {
  const world = <PlateFigure {...props} plates={platesFor(leaf, subject)} />;
  if (props.open) return world;
  return (
    <IllustratedLeaf api={props.api} leaf={leaf.key} title={leaf.page?.title ?? leaf.chapter.title}>
      {!family && world}
    </IllustratedLeaf>
  );
}
