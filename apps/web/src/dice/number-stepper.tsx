import type { ReactNode } from 'react';

interface Step {
  readonly label: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
}

export function DiceNumberStepper({
  decrease,
  increase,
  children,
}: {
  readonly decrease: Step;
  readonly increase: Step;
  readonly children: ReactNode;
}) {
  return (
    <div className="dice-number-stepper">
      <button
        type="button"
        aria-label={decrease.label}
        disabled={decrease.disabled}
        onClick={decrease.onClick}
      >
        <span className="dice-step-mark" aria-hidden="true" />
      </button>
      {children}
      <button
        type="button"
        aria-label={increase.label}
        disabled={increase.disabled}
        onClick={increase.onClick}
      >
        <span className="dice-step-mark dice-step-mark--plus" aria-hidden="true" />
      </button>
    </div>
  );
}
