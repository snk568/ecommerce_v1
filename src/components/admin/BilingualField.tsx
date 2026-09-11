'use client';

import { useTranslations } from 'next-intl';

import { Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

type BilingualFieldProps = {
  label: string;
  hint?: string;
  required?: boolean;
  multiline?: boolean;
  english: string;
  tamil: string;
  onEnglishChange: (value: string) => void;
  onTamilChange: (value: string) => void;
  errorEn?: string;
  errorTa?: string;
  className?: string;
};

/**
 * Two inputs under one label, side by side.
 *
 * Stacking English and Tamil as separate labelled fields made the product form
 * twice as long and let one language be forgotten. Pairing them makes a missing
 * translation visible at a glance.
 */
export function BilingualField({
  label,
  hint,
  required,
  multiline,
  english,
  tamil,
  onEnglishChange,
  onTamilChange,
  errorEn,
  errorTa,
  className,
}: BilingualFieldProps) {
  const t = useTranslations('admin');
  const Control = multiline ? Textarea : Input;

  return (
    <fieldset className={cn('flex flex-col gap-1.5', className)}>
      <legend className="text-sm font-semibold text-ink">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-maroon">
            *
          </span>
        ) : null}
      </legend>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted">{t('englishLabel')}</span>
          <Control
            aria-invalid={Boolean(errorEn)}
            onChange={(event) => onEnglishChange(event.target.value)}
            value={english}
          />
          {errorEn ? <span className="text-xs text-maroon">{errorEn}</span> : null}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted">{t('tamilLabel')}</span>
          <Control
            aria-invalid={Boolean(errorTa)}
            lang="ta"
            onChange={(event) => onTamilChange(event.target.value)}
            value={tamil}
          />
          {errorTa ? <span className="text-xs text-maroon">{errorTa}</span> : null}
        </label>
      </div>

      {hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
    </fieldset>
  );
}
