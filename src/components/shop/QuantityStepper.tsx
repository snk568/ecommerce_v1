'use client';

import { Minus, Plus } from 'lucide-react';

import { cn } from '@/lib/utils';

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  quantityLabel: string;
  size?: 'sm' | 'md';
  min?: number;
  className?: string;
};

/**
 * The number is an editable input, not a read-out between two buttons —
 * ordering forty sparklers should not mean forty taps.
 */
export function QuantityStepper({
  value,
  onChange,
  decreaseLabel,
  increaseLabel,
  quantityLabel,
  size = 'md',
  min = 1,
  className,
}: QuantityStepperProps) {
  const button = cn(
    'grid shrink-0 place-items-center rounded-full text-ink-muted transition-colors',
    'hover:bg-surface-sunken hover:text-maroon disabled:pointer-events-none disabled:opacity-35',
    size === 'sm' ? 'size-8' : 'size-10'
  );

  return (
    <div
      className={cn(
        'inline-flex items-center justify-between rounded-full border border-border-strong bg-surface p-1',
        size === 'sm' ? 'gap-0.5' : 'gap-1',
        className
      )}
    >
      <button
        aria-label={decreaseLabel}
        className={button}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        type="button"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>

      <input
        aria-label={quantityLabel}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent text-center font-semibold tabular-nums outline-none',
          'focus-visible:rounded focus-visible:outline-2 focus-visible:outline-focus-ring',
          size === 'sm' ? 'w-7 text-sm' : 'w-9'
        )}
        inputMode="numeric"
        onChange={(event) => {
          const next = Number.parseInt(event.target.value.replace(/\D/g, ''), 10);
          onChange(Number.isNaN(next) ? min : Math.min(999, Math.max(min, next)));
        }}
        value={value}
      />

      <button
        aria-label={increaseLabel}
        className={button}
        disabled={value >= 999}
        onClick={() => onChange(value + 1)}
        type="button"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
