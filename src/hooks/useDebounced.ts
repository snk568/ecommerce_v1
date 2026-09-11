'use client';

import { useEffect, useState } from 'react';

/**
 * Delays a fast-changing value. Typing in the search box would otherwise fire a
 * request per keystroke; 300ms is long enough to coalesce a word and short
 * enough that results feel immediate.
 */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
