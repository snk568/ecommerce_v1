import { cache } from 'react';

import { connectToDatabase } from '@/lib/db/mongoose';
import { Category } from '@/lib/models/Category';
import { Product } from '@/lib/models/Product';
import { Settings } from '@/lib/models/Settings';
import { serializeCategory, serializeProduct } from '@/lib/serialize';

import type { CategoryDoc } from '@/lib/models/Category';
import type { ProductDoc } from '@/lib/models/Product';
import type { CatalogCategory, CatalogProduct, ShopSettings } from '@/types/catalog';

/**
 * Used until the shop owner saves settings for the first time. The site has to
 * render on the very first visit after deployment, when every collection is
 * still empty.
 */
export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: { en: 'Kavi Thuraiyur Crackers', ta: 'கவி துறையூர் பட்டாசு' },
  tagline: {
    en: 'Sivakasi crackers at net rate, straight from Thuraiyur',
    ta: 'துறையூரிலிருந்து நேரடி விலையில் சிவகாசி பட்டாசுகள்',
  },
  whatsappNumber: process.env.NEXT_PUBLIC_FALLBACK_WHATSAPP ?? '',
  minOrderValue: 0,
  announcementActive: false,
};

/**
 * Wrapped in React's `cache` so the layout, the header, the footer and the page
 * below them share one query per request instead of issuing four.
 */
export const getSettings = cache(async function getSettings(): Promise<ShopSettings> {
  await connectToDatabase();
  const doc = await Settings.findById('settings').lean<ShopSettings | null>();
  if (!doc) return DEFAULT_SETTINGS;

  return {
    ...DEFAULT_SETTINGS,
    ...doc,
    shopName: doc.shopName ?? DEFAULT_SETTINGS.shopName,
  };
});

/** Active categories in display order, each with a count of live products. */
export const getCategories = cache(async function getCategories(): Promise<CatalogCategory[]> {
  await connectToDatabase();

  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, 'name.en': 1 })
    .lean<CategoryDoc[]>();

  const counts = await Product.aggregate<{ _id: unknown; count: number }>([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countByCategory = new Map(counts.map((entry) => [String(entry._id), entry.count]));

  return categories.map((category) =>
    serializeCategory(category, countByCategory.get(String(category._id)) ?? 0)
  );
});

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'name';

export const PAGE_SIZE = 12;
/** A page number beyond this would make Mongo walk a pointless `skip`. */
export const MAX_PAGE = 500;

const SORT_ORDERS: Record<ProductSort, Record<string, 1 | -1>> = {
  featured: { isFeatured: -1, sortOrder: 1, 'name.en': 1 },
  'price-asc': { sellingPrice: 1 },
  'price-desc': { sellingPrice: -1 },
  name: { 'name.en': 1 },
};

export type ProductQuery = {
  categorySlug?: string;
  search?: string;
  sort?: ProductSort;
  inStockOnly?: boolean;
  page?: number;
  pageSize?: number;
};

export type ProductPage = {
  products: CatalogProduct[];
  /**
   * Only present on the first page. The count is needed once, for the "showing
   * N items" line; recomputing it on every infinite-scroll request would double
   * the queries for a number that has not changed.
   */
  total?: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
};

/** Escapes a user's search term so regex characters are matched literally. */
function searchPattern(term: string): RegExp {
  return new RegExp(term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

function clampPage(page: number | undefined): number {
  if (!page || Number.isNaN(page)) return 1;
  return Math.min(Math.max(Math.floor(page), 1), MAX_PAGE);
}

/**
 * One page of the catalogue.
 *
 * Paged rather than fetched whole: a shop with several hundred items would
 * otherwise ship every card and every image URL on first load, which is exactly
 * the weight that makes a catalogue feel slow on a phone.
 *
 * `hasMore` comes from asking for one row more than the page size rather than
 * from comparing against a total. That stays correct when a product is added or
 * hidden between two requests, which a cached total does not.
 */
export async function getProductPage(query: ProductQuery = {}): Promise<ProductPage> {
  await connectToDatabase();

  const pageSize = Math.min(Math.max(query.pageSize ?? PAGE_SIZE, 1), 48);
  const page = clampPage(query.page);

  const filter: Record<string, unknown> = { isActive: true };

  if (query.categorySlug) {
    const category = await Category.findOne({ slug: query.categorySlug, isActive: true })
      .select('_id')
      .lean<{ _id: unknown } | null>();

    // An unknown slug must return nothing rather than the whole catalogue.
    if (!category) {
      return { products: [], total: 0, page, pageSize, hasMore: false };
    }
    filter.category = category._id;
  }

  if (query.inStockOnly) filter.inStock = true;

  if (query.search?.trim()) {
    const pattern = searchPattern(query.search);
    filter.$or = [{ 'name.en': pattern }, { 'name.ta': pattern }];
  }

  const [documents, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_ORDERS[query.sort ?? 'featured'])
      .skip((page - 1) * pageSize)
      .limit(pageSize + 1)
      .populate<{ category: CategoryDoc }>('category', 'slug name')
      .lean(),
    page === 1 ? Product.countDocuments(filter) : Promise.resolve(undefined),
  ]);

  const hasMore = documents.length > pageSize;

  // A product whose category was deleted would break its card, so drop it.
  const products = documents
    .slice(0, pageSize)
    .filter((product) => product.category)
    .map(serializeProduct);

  return { products, total, page, pageSize, hasMore };
}

export async function getProductBySlug(slug: string): Promise<CatalogProduct | null> {
  await connectToDatabase();

  const product = await Product.findOne({ slug, isActive: true })
    .populate<{ category: CategoryDoc }>('category', 'slug name')
    .lean();

  return product?.category ? serializeProduct(product) : null;
}

export async function getRelatedProducts(
  categoryId: string,
  excludeId: string,
  limit = 4
): Promise<CatalogProduct[]> {
  await connectToDatabase();

  const products = await Product.find({
    isActive: true,
    category: categoryId,
    _id: { $ne: excludeId },
  })
    .sort({ sortOrder: 1 })
    .limit(limit)
    .populate<{ category: CategoryDoc }>('category', 'slug name')
    .lean();

  return products.filter((product) => product.category).map(serializeProduct);
}

/**
 * Slugs for the sitemap. Capped: search engines accept 50,000 URLs per sitemap
 * file, and an uncapped read would load the whole collection into memory to
 * build a list a shop this size will never reach.
 */
export async function getAllProductSlugs(limit = 5000): Promise<string[]> {
  await connectToDatabase();

  const products = await Product.find({ isActive: true })
    .select('slug')
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean<Array<Pick<ProductDoc, 'slug'>>>();

  return products.map((product) => product.slug);
}
