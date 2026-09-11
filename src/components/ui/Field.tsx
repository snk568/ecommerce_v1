import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

type FieldProps = {
  label: string;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
};

/**
 * Wraps a control with its label, hint and error, wiring up the aria
 * relationships so screen readers announce the error with the field rather than
 * leaving it stranded elsewhere in the form.
 */
export function Field({ label, children, error, hint, required, className }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label className="text-sm font-semibold text-ink" htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-maroon">
            *
          </span>
        ) : null}
      </label>

      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': Boolean(error) })}

      {hint && !error ? (
        <p className="text-xs text-ink-muted" id={hintId}>
          {hint}
        </p>
      ) : null}

      {error ? (
        <p className="text-xs font-medium text-maroon" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
