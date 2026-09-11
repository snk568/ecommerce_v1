'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel: string;
};

/**
 * Full-height drawer: edge to edge on a phone, a 30rem panel from the right on
 * anything wider. Radix owns the focus trap, scroll lock and Escape handling —
 * the parts that are easy to get subtly wrong by hand.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  closeLabel,
}: SheetProps) {
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[3px] data-[state=open]:animate-[fade-in_200ms_ease-out]" />
        <Dialog.Content
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-paper shadow-drawer',
            'sm:max-w-[30rem]',
            'data-[state=open]:animate-[fade-in_220ms_ease-out]'
          )}
        >
          <div className="flex items-center gap-3 bg-maroon px-5 py-4 text-maroon-foreground">
            {icon}
            <Dialog.Title className="flex-1 font-display text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close
              aria-label={closeLabel}
              className="-mr-1 grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-maroon-foreground/15"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>

          {description ? (
            <Dialog.Description className="sr-only">{description}</Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
            {children}
          </div>

          {footer ? (
            <div className="border-t border-border bg-surface px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  closeLabel: string;
  className?: string;
};

/** Centred dialog — used for the product quick view. */
export function Modal({ open, onOpenChange, title, children, closeLabel, className }: ModalProps) {
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[3px] data-[state=open]:animate-[fade-in_200ms_ease-out]" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl',
            '-translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain',
            'rounded-2xl bg-surface shadow-float',
            'data-[state=open]:animate-[fade-up_220ms_cubic-bezier(0.16,1,0.3,1)]',
            className
          )}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Description className="sr-only">{title}</Dialog.Description>
          <Dialog.Close
            aria-label={closeLabel}
            className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-card backdrop-blur transition-colors hover:bg-surface-sunken"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type ConfirmProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmProps) {
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-ink/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[60] w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface p-6 shadow-float">
          <Dialog.Title className="font-display text-xl font-bold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-ink-muted">{body}</Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild>
              <button
                className="h-10 rounded-full border border-border-strong px-4 text-sm font-semibold transition-colors hover:bg-surface-sunken"
                type="button"
              >
                {cancelLabel}
              </button>
            </Dialog.Close>
            <button
              className="h-10 rounded-full bg-maroon px-4 text-sm font-semibold text-maroon-foreground transition-colors hover:bg-maroon-hover"
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              type="button"
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
