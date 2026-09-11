'use client';

import { useState } from 'react';

/**
 * Open/closed state for a menu that must shut whenever the route changes.
 *
 * Adjusts during render rather than in an effect: React discards the in-flight
 * render and restarts with the new state before committing, so the menu never
 * paints over the page it just navigated to. An effect would close it one
 * frame later, after the user has already seen the overlay.
 */
export function useCloseOnNavigate(pathname: string) {
  const [open, setOpen] = useState(false);
  const [seenPathname, setSeenPathname] = useState(pathname);

  if (seenPathname !== pathname) {
    setSeenPathname(pathname);
    setOpen(false);
  }

  return [open, setOpen] as const;
}
