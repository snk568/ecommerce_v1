import { cn } from '@/lib/utils';

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span
        className={cn(
          'inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
          className
        )}
      />
      {label ? <span className="text-sm">{label}</span> : null}
      <span className="sr-only">{label ?? 'Loading'}</span>
    </span>
  );
}
