/**
 * Slug generation.
 *
 * Slugs are always derived from the English name. Tamil script would produce
 * percent-encoded URLs that are unreadable when pasted into WhatsApp, which is
 * where most of this shop's links will actually travel.
 */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Appends a numeric suffix until the slug is unused. `isTaken` is injected so
 * this stays a pure function and can be tested without a database.
 */
export async function uniqueSlug(
  base: string,
  isTaken: (candidate: string) => Promise<boolean>
): Promise<string> {
  const root = slugify(base) || 'item';
  if (!(await isTaken(root))) return root;

  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${root}-${suffix}`;
    if (!(await isTaken(candidate))) return candidate;
  }

  return `${root}-${Date.now()}`;
}
