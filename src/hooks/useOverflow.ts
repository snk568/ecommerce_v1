'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Overflow = { start: boolean; end: boolean };

/**
 * Reports whether a horizontally scrolling element has content hidden off
 * either edge, so the fade that hints "there is more this way" only appears
 * when there actually is. A permanent fade over a row of three chips reads as a
 * rendering bug.
 */
export function useOverflow<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [overflow, setOverflow] = useState<Overflow>({ start: false, end: false });

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;

    const { scrollLeft, scrollWidth, clientWidth } = node;
    setOverflow({
      start: scrollLeft > 4,
      // A pixel of slack: sub-pixel layout can leave scrollLeft a fraction short.
      end: scrollLeft + clientWidth < scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    for (const child of Array.from(node.children)) observer.observe(child);

    node.addEventListener('scroll', measure, { passive: true });

    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', measure);
    };
  }, [measure]);

  return { ref, overflow, measure };
}
