import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';

import { verifySessionToken } from '@/lib/auth/session';
import { LOCALES, SESSION_COOKIE } from '@/lib/constants';
import { routing } from '@/i18n/routing';

import type { NextRequest } from 'next/server';

/**
 * Runs before every page request: resolves the locale and gates the admin area.
 *
 * Named `proxy.ts` because Next 16 renamed the `middleware` file convention.
 * It must live under `src/` — with a `src` directory Next looks nowhere else,
 * and a copy at the repository root silently never runs.
 */

const handleI18n = createMiddleware(routing);

const LOCALE_PREFIX = new RegExp(`^/(${LOCALES.join('|')})(?=/|$)`);

/** Strips any locale prefix so admin paths can be matched once, not per locale. */
function stripLocale(pathname: string): string {
  return pathname.replace(LOCALE_PREFIX, '') || '/';
}

export default async function proxy(request: NextRequest) {
  const path = stripLocale(request.nextUrl.pathname);

  if (path.startsWith('/admin')) {
    const isLoginPage = path === '/admin/login';
    // Signature check only. Mongoose cannot run on the Edge runtime, so the
    // definitive "is this admin still active" check happens in the route
    // handlers via requireAdmin().
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

    if (!session && !isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
      return NextResponse.redirect(url);
    }

    if (session && isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  return handleI18n(request);
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
