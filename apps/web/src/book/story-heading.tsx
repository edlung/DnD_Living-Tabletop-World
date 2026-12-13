import { useT } from '@ltw/ui';
import type { Ref } from 'react';

const SIZE_KEY = 'ltw.book-size';
export const rememberedSize = (): 'normal' | 'large' => {
  try {
    return window.localStorage.getItem(SIZE_KEY) === 'large' ? 'large' : 'normal';
  } catch {
    return 'normal';
  }
};

export function StoryHeading({
  headingRef,
  title,
  size,
  onSize,
}: {
  readonly headingRef: Ref<HTMLHeadingElement>;
  readonly title: string;
  readonly size: 'normal' | 'large';
  readonly onSize: (size: 'normal' | 'large') => void;
}) {
  const t = useT();
  function toggle() {
    const next = size === 'large' ? 'normal' : 'large';
    onSize(next);
    try {
      window.localStorage.setItem(SIZE_KEY, next);
    } catch {
      /* The choice still applies on this page. */
    }
  }
  return (
    <div className="dmb-head">
      <h3 ref={headingRef} className="dmb-title" tabIndex={-1}>
        {title}
      </h3>
      <button
        type="button"
        className="dmb-button dmb-size"
        aria-pressed={size === 'large'}
        aria-label={t('Larger text')}
        title={t('Larger text')}
        onClick={toggle}
      >
        {t('Aa')}
      </button>
    </div>
  );
}
