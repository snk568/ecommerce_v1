import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import type { ClassValue } from 'clsx';

/**
 * Tailwind-merge extended with this project's custom shadow scale so that
 * `shadow-press` and `shadow-lift` conflict with one another correctly.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [{ shadow: ['press', 'press-sm', 'press-ink', 'lift'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
