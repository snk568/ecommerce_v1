import { cva } from 'class-variance-authority';

import { cn } from '@/lib/utils';

import type { VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

const badgeVariants = cva(
  'inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full font-semibold leading-none',
  {
    variants: {
      tone: {
        neutral: 'bg-surface-sunken text-ink-muted',
        maroon: 'bg-maroon text-maroon-foreground',
        gold: 'bg-gold text-gold-foreground',
        green: 'bg-green-subtle text-green',
        saffron: 'bg-saffron text-saffron-foreground',
        outline: 'border border-border-strong bg-surface/90 text-ink backdrop-blur-sm',
      },
      size: {
        sm: 'px-2 py-1 text-[0.6875rem]',
        md: 'px-2.5 py-1.5 text-xs',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'sm' },
  }
);

type BadgeProps = VariantProps<typeof badgeVariants> & {
  children: ReactNode;
  className?: string;
};

export function Badge({ children, tone, size, className }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, size }), className)}>{children}</span>;
}
