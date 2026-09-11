import { cn } from '@/lib/utils';

/**
 * The same 12-point burst the shop has always used, recoloured for the festive
 * palette: a deep maroon plate with the burst struck in gold.
 */
const BURST =
  'M 32 7 L 35.49 18.96 L 44.5 10.35 L 41.55 22.45 L 53.65 19.5 L 45.04 28.51 L 57 32 ' +
  'L 45.04 35.49 L 53.65 44.5 L 41.55 41.55 L 44.5 53.65 L 35.49 45.04 L 32 57 ' +
  'L 28.51 45.04 L 19.5 53.65 L 22.45 41.55 L 10.35 44.5 L 18.96 35.49 L 7 32 ' +
  'L 18.96 28.51 L 10.35 19.5 L 22.45 22.45 L 19.5 10.35 L 28.51 18.96 Z';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn('shrink-0', className)}
      fill="none"
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="var(--maroon)" height="64" rx="16" width="64" />
      <path d={BURST} fill="var(--gold)" />
      <circle cx="32" cy="32" fill="var(--maroon)" r="9" />
      <circle cx="32" cy="32" fill="var(--gold)" r="3.5" />
    </svg>
  );
}

type LogoProps = {
  className?: string;
  shopName?: string;
  tagline?: string;
  /** Drops the tagline and shrinks the mark for tight spaces. */
  compact?: boolean;
};

export function Logo({ className, shopName = 'Kavi Thuraiyur Crackers', tagline, compact }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoMark className={compact ? 'size-9' : 'size-11'} />
      <span className="flex min-w-0 flex-col">
        <span
          className={cn(
            'truncate font-display font-bold leading-tight text-maroon',
            compact ? 'text-base' : 'text-lg sm:text-xl'
          )}
        >
          {shopName}
        </span>
        {tagline && !compact ? (
          <span className="hidden truncate text-xs text-ink-muted sm:block">{tagline}</span>
        ) : null}
      </span>
    </span>
  );
}
