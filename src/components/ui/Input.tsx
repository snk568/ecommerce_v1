import { cn } from '@/lib/utils';

import type { ComponentProps } from 'react';

const field = [
  'w-full rounded-xl border border-border-strong bg-surface px-4 text-ink transition-colors',
  'placeholder:text-ink-subtle',
  'focus-visible:border-maroon focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring',
  'disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60',
  'aria-[invalid=true]:border-maroon aria-[invalid=true]:bg-maroon-subtle',
];

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(field, 'h-12', className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(field, 'resize-y py-3 leading-relaxed', className)} rows={rows} {...props} />;
}
