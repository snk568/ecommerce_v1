'use client';

import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';

import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange enableSystem>
      {children}
      <Toaster
        closeButton
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast:
              'border border-border-strong bg-surface text-ink rounded-lg shadow-float font-sans',
            description: 'text-ink-muted',
          },
        }}
      />
    </ThemeProvider>
  );
}
