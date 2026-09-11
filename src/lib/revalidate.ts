import { revalidatePath } from 'next/cache';

/**
 * Catalogue pages are cached for an hour, but the shop owner must see an edit
 * the moment they save it — otherwise they assume it failed and save again.
 * Every admin write clears the public paths.
 */
export function revalidateCatalogue(): void {
  revalidatePath('/', 'layout');
}
