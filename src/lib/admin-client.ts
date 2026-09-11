'use client';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; count?: number };

/**
 * Thin fetch wrapper for the admin panel. Errors always come back as a
 * translation key so the caller can show them in the admin's own language.
 */
export async function apiRequest<T>(
  url: string,
  options: { method: string; body?: unknown } = { method: 'GET' }
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method: options.method,
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;

    if (!response.ok) {
      return {
        ok: false,
        error: typeof body.error === 'string' ? body.error : 'generic',
        count: typeof body.count === 'number' ? body.count : undefined,
      };
    }

    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: 'networkError' };
  }
}
