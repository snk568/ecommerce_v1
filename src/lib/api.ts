import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { UnauthorizedError } from '@/lib/auth/guard';

/**
 * Error bodies carry a translation KEY, never a sentence. The client looks it
 * up in the visitor's own language, so an API error is never the one English
 * string on an otherwise Tamil page.
 */
export function fail(key: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: key, ...extra }, { status });
}

export function ok<T extends Record<string, unknown>>(body: T, status = 200) {
  return NextResponse.json(body, { status });
}

/**
 * Wraps a route handler so every thrown error becomes a sensible response.
 * Unexpected errors are logged in full server-side but reported to the client
 * as a generic key, so an internal message never reaches a customer.
 */
export function handler<Args extends unknown[]>(
  fn: (...args: Args) => Promise<NextResponse>
): (...args: Args) => Promise<NextResponse> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return fail('unauthorized', 401);
      }

      if (error instanceof ZodError) {
        const first = error.issues[0];
        return fail(first?.message ?? 'generic', 422, {
          field: first?.path.join('.'),
        });
      }

      if (isDuplicateKeyError(error)) {
        return fail('duplicate', 409);
      }

      console.error('[api] unhandled error', error);
      return fail('generic', 500);
    }
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 11000
  );
}

/** Reads and parses a JSON body, treating a malformed one as empty. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
