import { cva } from 'class-variance-authority';

import type { VariantProps } from 'class-variance-authority';

/**
 * Saffron is reserved for the one action that completes a journey — adding to
 * the selection and sending the enquiry. Gold marks an invitation to explore.
 * Maroon is structural. Keeping those roles separate is what stops every button
 * on the page shouting at once.
 */
export const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold',
    'whitespace-nowrap transition-all duration-200',
    'disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
    'active:scale-[0.97]',
  ],
  {
    variants: {
      variant: {
        saffron: 'bg-saffron text-saffron-foreground shadow-card hover:bg-saffron-hover hover:shadow-card-hover',
        gold: 'bg-gold text-gold-foreground shadow-card hover:bg-gold-hover hover:shadow-card-hover',
        maroon: 'bg-maroon text-maroon-foreground shadow-card hover:bg-maroon-hover hover:shadow-card-hover',
        green: 'bg-green text-green-foreground shadow-card hover:bg-green-hover',
        outline: 'border border-border-strong bg-surface text-ink hover:border-maroon hover:text-maroon',
        subtle: 'bg-maroon-subtle text-maroon hover:bg-maroon hover:text-maroon-foreground',
        ghost: 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
        danger: 'bg-maroon-subtle text-maroon hover:bg-maroon hover:text-maroon-foreground',
      },
      size: {
        xs: 'h-8 px-3 text-xs',
        sm: 'h-9 px-4 text-sm',
        // 44px — the smallest comfortable tap target on a phone.
        md: 'h-11 px-5 text-[0.9375rem]',
        lg: 'h-13 px-7 text-base',
        icon: 'size-11',
        iconSm: 'size-9',
      },
      block: {
        true: 'w-full',
      },
    },
    defaultVariants: { variant: 'saffron', size: 'md' },
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
