'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * True once the component has hydrated on the client, false during server
 * render.
 *
 * `useSyncExternalStore` gives this directly through its server snapshot, so
 * there is no `setState` in an effect and no extra render pass — which is both
 * cheaper and what the React lint rules are asking for.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
