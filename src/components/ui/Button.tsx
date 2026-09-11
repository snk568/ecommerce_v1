import { Slot } from '@radix-ui/react-slot';

import { cn } from '@/lib/utils';

import { buttonVariants } from './buttonVariants';

import type { ButtonVariants } from './buttonVariants';
import type { ComponentProps } from 'react';

type ButtonProps = ComponentProps<'button'> &
  ButtonVariants & {
    /** Render as the child element — used to style a Link as a button. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : 'button';

  return (
    <Component
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...(asChild ? {} : { type })}
      {...props}
    />
  );
}
