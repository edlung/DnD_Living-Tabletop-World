import { useT } from '@ltw/ui';
import { useEffect, useRef, useState, type RefObject } from 'react';

import { useSignInKind } from '../session/sign-in-kind.ts';
import type { Shell } from '../shell/use-shell.ts';
import { Glyph } from '../visual/glyph.tsx';

function releaseScreen(owner: RefObject<Element | null>) {
  const element = owner.current;
  owner.current = null;
  if (element && document.fullscreenElement === element)
    void document.exitFullscreen().catch(() => {});
}

/** Local to the viewer. The session root stays available to the director, dialogs and reactions. */
export function FieldFocus({
  home,
  openSheet,
  canDirect,
}: {
  readonly home: 'book' | 'player-book' | null;
  readonly openSheet: Shell['openSheet'];
  readonly canDirect: boolean;
}) {
  const t = useT();
  const signedIn = useSignInKind() === 'session';
  const [focused, setFocused] = useState(false);
  const owner = useRef<Element | null>(null);
  useEffect(() => {
    const changed = () => {
      if (owner.current && document.fullscreenElement !== owner.current) {
        owner.current = null;
        setFocused(false);
      }
    };
    document.addEventListener('fullscreenchange', changed);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      releaseScreen(owner);
    };
  }, []);
  useEffect(() => {
    if (!focused) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open], .sheet:not([hidden])')) {
        releaseScreen(owner);
        setFocused(false);
      }
    };
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
    };
  }, [focused]);
  const toggle = () => {
    setFocused(!focused);
    const root = document.documentElement;
    if (focused) {
      releaseScreen(owner);
    } else if (document.fullscreenEnabled && !document.fullscreenElement) {
      owner.current = root;
      void root
        .requestFullscreen()
        .then(() => {
          if (owner.current !== root && document.fullscreenElement === root)
            void document.exitFullscreen().catch(() => {});
        })
        .catch(() => {
          owner.current = null;
        });
    }
  };
  const label = t(focused ? 'Leave full screen' : 'Full screen');
  return (
    <div className="field-camera-corner">
      {home && (
        <button
          type="button"
          className="field-to-book"
          aria-label={t('Back to book')}
          title={t('Back to book')}
          onClick={() => {
            openSheet(home);
          }}
        >
          <Glyph name="chapter" />
          <span>{t('Book')}</span>
        </button>
      )}
      <button
        type="button"
        className="field-dice"
        title={t('Dice')}
        aria-label={t('Dice')}
        onClick={() => {
          openSheet('dice');
        }}
      >
        <Glyph name="roll" />
        <span>{t('Dice')}</span>
      </button>
      <button
        type="button"
        className="field-focus"
        aria-pressed={focused}
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <span className="field-focus-mark" aria-hidden="true" />
        <span>{label}</span>
      </button>
      {signedIn && canDirect && (
        <button
          type="button"
          className="field-director"
          aria-label={t('Table screen')}
          title={t('Table screen')}
          onClick={() => {
            openSheet('screen');
          }}
        >
          <Glyph name="live" />
          <span>{t('Table screen')}</span>
        </button>
      )}
    </div>
  );
}
