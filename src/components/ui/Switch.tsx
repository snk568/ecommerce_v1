'use client';

import { cn } from '@/lib/utils';

type SwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * A real checkbox under the paint. Keyboard behaviour, form participation and
 * screen-reader semantics all come free, which a div with role="switch" only
 * approximates.
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  hint,
  disabled,
  className,
}: SwitchProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3',
        disabled && 'cursor-not-allowed opacity-60',
        className
      )}
    >
      <input
        checked={checked}
        className="peer sr-only"
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.target.checked)}
        type="checkbox"
      />
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full border border-border-strong bg-surface-sunken p-0.5 transition-colors',
          'peer-checked:border-ink peer-checked:bg-green',
          'peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus-ring'
        )}
      >
        <span
          className={cn(
            'size-4.5 rounded-full bg-surface shadow-sm transition-transform',
            checked && 'translate-x-5'
          )}
        />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-semibold text-ink">{label}</span>
        {hint ? <span className="text-xs text-ink-muted">{hint}</span> : null}
      </span>
    </label>
  );
}
