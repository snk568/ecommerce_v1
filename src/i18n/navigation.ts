import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

/**
 * Locale-aware replacements for next/link and the navigation hooks. Import
 * these everywhere instead of the ones from `next/navigation`, or Tamil
 * visitors get bounced back to English on the first click.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
