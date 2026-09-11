import { ORDER_STATUSES } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Category } from '@/lib/models/Category';
import { Order } from '@/lib/models/Order';
import { Product } from '@/lib/models/Product';
import { Settings } from '@/lib/models/Settings';
import { serializeAdminCategory, serializeAdminProduct, serializeOrder } from '@/lib/serialize';

import type { CategoryDoc } from '@/lib/models/Category';
import type { OrderDoc } from '@/lib/models/Order';
import type { AdminCategory, AdminOrder, AdminProduct } from '@/types/catalog';

export async function getAdminCategories(): Promise<AdminCategory[]> {
  await connectToDatabase();

  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, 'name.en': 1 }).lean<CategoryDoc[]>(),
    Product.aggregate<{ _id: unknown; count: number }>([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const byCategory = new Map(counts.map((entry) => [String(entry._id), entry.count]));

  return categories.map((category) =>
    serializeAdminCategory(category, byCategory.get(String(category._id)) ?? 0)
  );
}

export const ADMIN_PAGE_SIZE = 20;

/** A numbered pager needs a total on every page, unlike the infinite-scroll shop. */
export type AdminPage<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function clampPage(page: number | undefined, totalPages: number): number {
  if (!page || Number.isNaN(page)) return 1;
  return Math.min(Math.max(Math.floor(page), 1), Math.max(totalPages, 1));
}

export type AdminProductQuery = {
  page?: number;
  search?: string;
  categoryId?: string;
  /** `hidden` means not visible in the shop; `out-of-stock` means listed but unavailable. */
  status?: 'all' | 'hidden' | 'out-of-stock' | 'featured';
};

/**
 * One page of the admin product list.
 *
 * This previously read the entire collection on every visit. A shop with a few
 * hundred crackers meant a few hundred documents and image URLs rendered into
 * the HTML before the page appeared — and it grew with the catalogue, so it got
 * slower exactly as the shop got busier.
 */
export async function getAdminProductPage(
  query: AdminProductQuery = {}
): Promise<AdminPage<AdminProduct>> {
  await connectToDatabase();

  const filter: Record<string, unknown> = {};

  if (query.categoryId) filter.category = query.categoryId;
  if (query.status === 'hidden') filter.isActive = false;
  if (query.status === 'out-of-stock') filter.inStock = false;
  if (query.status === 'featured') filter.isFeatured = true;

  if (query.search?.trim()) {
    const pattern = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ 'name.en': pattern }, { 'name.ta': pattern }];
  }

  const total = await Product.countDocuments(filter);
  const totalPages = Math.max(Math.ceil(total / ADMIN_PAGE_SIZE), 1);
  const page = clampPage(query.page, totalPages);

  const products = await Product.find(filter)
    .sort({ sortOrder: 1, updatedAt: -1 })
    .skip((page - 1) * ADMIN_PAGE_SIZE)
    .limit(ADMIN_PAGE_SIZE)
    .populate<{ category: CategoryDoc }>('category', 'slug name')
    .lean();

  return {
    items: products.filter((product) => product.category).map(serializeAdminProduct),
    total,
    page,
    pageSize: ADMIN_PAGE_SIZE,
    totalPages,
  };
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  await connectToDatabase();

  const product = await Product.findById(id)
    .populate<{ category: CategoryDoc }>('category', 'slug name')
    .lean();

  return product?.category ? serializeAdminProduct(product) : null;
}

/**
 * One page of enquiries.
 *
 * This used to take the most recent 200 and stop, with nothing in the interface
 * to say so. A shop past its two-hundredth enquiry of the season simply could
 * not reach the older ones — they were not slow to load, they were invisible.
 */
export async function getAdminOrderPage(
  status?: string,
  page?: number
): Promise<AdminPage<AdminOrder>> {
  await connectToDatabase();

  // The status comes from a query string, so it is narrowed against the known
  // list rather than trusted — an unrecognised value simply shows everything.
  const known = ORDER_STATUSES.find((value) => value === status);
  const filter = known ? { status: known } : {};

  const total = await Order.countDocuments(filter);
  const totalPages = Math.max(Math.ceil(total / ADMIN_PAGE_SIZE), 1);
  const current = clampPage(page, totalPages);

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((current - 1) * ADMIN_PAGE_SIZE)
    .limit(ADMIN_PAGE_SIZE)
    .lean<OrderDoc[]>();

  return {
    items: orders.map(serializeOrder),
    total,
    page: current,
    pageSize: ADMIN_PAGE_SIZE,
    totalPages,
  };
}

export type DashboardStats = {
  products: number;
  categories: number;
  newOrders: number;
  totalOrders: number;
  hasWhatsapp: boolean;
  recentOrders: AdminOrder[];
};

export async function getDashboardStats(): Promise<DashboardStats> {
  await connectToDatabase();

  const [products, categories, newOrders, totalOrders, settings, recent] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    Order.countDocuments({ status: 'new' }),
    Order.countDocuments(),
    Settings.findById('settings').lean<{ whatsappNumber?: string } | null>(),
    Order.find().sort({ createdAt: -1 }).limit(5).lean<OrderDoc[]>(),
  ]);

  return {
    products,
    categories,
    newOrders,
    totalOrders,
    hasWhatsapp: Boolean(settings?.whatsappNumber),
    recentOrders: recent.map(serializeOrder),
  };
}
