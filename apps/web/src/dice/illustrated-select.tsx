import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { Glyph } from '../visual/glyph.tsx';

export interface IllustratedOption {
  readonly value: string;
  readonly label: string;
  readonly icon: ReactNode;
}

interface IllustratedGroup {
  readonly label?: string;
  readonly options: readonly IllustratedOption[];
}

interface Props {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function IllustratedSelect({
  id,
  value,
  onChange,
  groups,
}: Props & {
  readonly groups: readonly IllustratedGroup[];
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const options = groups.flatMap((group) => group.options);
  const selected = options.find((option) => option.value === value);
  const listId = `${id}-list`;
  const optionId = (key: string) => `${id}-option-${key}`;
  const activeId = optionId(active);

  function positionList() {
    const control = trigger.current?.getBoundingClientRect();
    const list = popup.current;
    if (!control || !list) return;
    const above = control.top - 12;
    const below = window.innerHeight - control.bottom - 12;
    const opensUp = below < 230 && above > below;
    list.style.top = opensUp ? 'auto' : `${control.bottom + 4}px`;
    list.style.bottom = opensUp ? `${window.innerHeight - control.top + 4}px` : 'auto';
    list.style.left = `${control.left}px`;
    list.style.width = `${control.width}px`;
    list.style.maxHeight = `${Math.min(320, Math.max(0, opensUp ? above : below))}px`;
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event.target instanceof Node && popup.current?.contains(event.target)) return;
      popup.current?.hidePopover();
    };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !popup.current) return;
    const list = popup.current;
    const item = document.getElementById(activeId)?.getBoundingClientRect();
    if (!item) return;
    const frame = list.getBoundingClientRect();
    list.scrollTop += Math.min(0, item.top - frame.top) + Math.max(0, item.bottom - frame.bottom);
  }, [activeId, open]);

  function choose(key: string) {
    onChange(key);
    popup.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button
        type="button"
        role="combobox"
        ref={trigger}
        id={id}
        className="dice-illustrated-select"
        popoverTarget={listId}
        aria-labelledby={`${id}-label`}
        aria-controls={listId}
        aria-expanded={open}
        aria-activedescendant={open ? activeId : undefined}
        onClick={() => {
          if (!popup.current?.matches(':popover-open')) {
            positionList();
            setActive(value);
          }
        }}
        onKeyDown={(event) => {
          const list = popup.current;
          if (!list) return;
          const showing = list.matches(':popover-open');
          if (showing && (event.key === 'Tab' || event.key === 'Escape')) {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
            }
            list.hidePopover();
            return;
          }
          if (!showing) {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            trigger.current?.click();
            return;
          }
          const index = options.findIndex((option) => option.value === active);
          switch (event.key) {
            case ' ':
            case 'Enter':
              event.preventDefault();
              choose(active);
              break;
            case 'ArrowUp':
            case 'ArrowDown':
            case 'Home':
            case 'End': {
              event.preventDefault();
              const next =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? options.length - 1
                    : Math.max(
                        0,
                        Math.min(options.length - 1, index + (event.key === 'ArrowUp' ? -1 : 1)),
                      );
              const option = options[next];
              if (option) setActive(option.value);
              break;
            }
          }
        }}
      >
        {selected?.icon}
        <span>{selected?.label}</span>
        <Glyph name="chevron-down" />
      </button>
      <div
        id={listId}
        ref={popup}
        popover="auto"
        role="listbox"
        aria-labelledby={`${id}-label`}
        className="dice-illustrated-options"
        onToggle={(event) => {
          setOpen(event.currentTarget.matches(':popover-open'));
        }}
      >
        {open &&
          groups.map((group) => (
            <div key={group.label ?? ''} role="group" aria-label={group.label}>
              {group.label && (
                <div className="dice-option-heading" aria-hidden="true">
                  {group.label}
                </div>
              )}
              {group.options.map((option) => (
                <div
                  key={option.value}
                  id={optionId(option.value)}
                  role="option"
                  aria-selected={option.value === value}
                  data-active={option.value === active || undefined}
                  onClick={() => {
                    choose(option.value);
                  }}
                >
                  {option.icon}
                  <span>{option.label}</span>
                </div>
              ))}
            </div>
          ))}
      </div>
    </>
  );
}
