import type { ReactNode } from 'react';

/**
 * Passthrough root. The real document shell lives in `[locale]/layout.tsx`,
 * which is the first point at which the language — and therefore the `lang` and
 * `dir` attributes — is known.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
