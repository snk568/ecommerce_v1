import { handler, ok } from '@/lib/api';
import { getProductPage } from '@/lib/queries';

import type { ProductSort } from '@/lib/queries';

export const runtime = 'nodejs';

const SORTS: ProductSort[] = ['featured', 'price-asc', 'price-desc', 'name'];

/**
 * Public, read-only catalogue paging.
 *
 * The first page is server-rendered with the document so the catalogue is in
 * the HTML for search engines and for anyone on a slow connection; this handler
 * serves every page after that, and every filter change, without a navigation.
 */
export const GET = handler(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const sort = params.get('sort');

  const result = await getProductPage({
    categorySlug: params.get('category') ?? undefined,
    search: params.get('q') ?? undefined,
    sort: SORTS.includes(sort as ProductSort) ? (sort as ProductSort) : 'featured',
    inStockOnly: params.get('inStock') === '1',
    page: Number.parseInt(params.get('page') ?? '1', 10) || 1,
  });

  return ok({ ...result });
});
