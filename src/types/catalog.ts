import type { Localized, StoredImage } from '@/lib/db/types';

/**
 * Plain, serialisable shapes crossing the server/client boundary.
 *
 * Mongoose documents carry ObjectIds and Dates that React cannot pass into a
 * client component, so every query is mapped through `lib/serialize.ts` before
 * it leaves a server component.
 */
export type CatalogCategory = {
  id: string;
  slug: string;
  name: Localized;
  description?: Localized;
  image?: StoredImage;
  productCount?: number;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: Localized;
  description?: Localized;
  content?: Localized;
  categoryId: string;
  categorySlug: string;
  categoryName: Localized;
  sellingPrice: number;
  factoryPrice: number | null;
  discountPercent: number | null;
  images: StoredImage[];
  inStock: boolean;
  isFeatured: boolean;
};

export type AdminProduct = CatalogProduct & {
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
};

export type AdminCategory = CatalogCategory & {
  sortOrder: number;
  isActive: boolean;
};

export type AdminOrder = {
  id: string;
  orderNumber: string;
  itemCount: number;
  subtotal: number;
  savings: number;
  status: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
    address?: string;
    notes?: string;
  };
  items: Array<{
    nameEn: string;
    nameTa: string;
    contentEn?: string;
    quantity: number;
    sellingPrice: number;
    factoryPrice: number | null;
    lineTotal: number;
  }>;
  emailSent: boolean;
  emailError?: string;
  whatsappSent: boolean;
  whatsappError?: string;
  telegramError?: string;
  createdAt: string;
};

export type ShopSettings = {
  shopName: Localized;
  tagline?: Localized;
  whatsappNumber: string;
  phone?: string;
  address?: Localized;
  city?: Localized;
  minOrderValue: number;
  announcement?: Localized;
  announcementActive: boolean;
  businessHours?: Localized;
  instagramUrl?: string;
  facebookUrl?: string;
  mapUrl?: string;
};

/**
 * One row of the price guide: the product, plus what its lot cost to buy and
 * bring in. Purchase figures live in their own collection and never appear in
 * a storefront payload.
 */
export type CostingSheetProduct = {
  id: string;
  name: Localized;
  content?: Localized;
  categoryName: Localized;
  /** Paise. The live catalogue price, for comparison against the suggestion. */
  sellingPrice: number;
  isActive: boolean;
  /** Paise paid for the whole lot. */
  purchaseCost: number;
  /** Paise of freight for that lot. */
  transportCost: number;
  units: number;
  /** Markup override; null follows the sheet default. */
  profitPercent: number | null;
};

/** The whole price guide: the shared overheads and every product under them. */
export type CostingSheet = {
  periodLabel: string;
  /** Paise. */
  shopLicence: number;
  /** Paise. */
  employeeSalary: number;
  /** Paise. */
  rent: number;
  /** Paise. */
  miscellaneous: number;
  defaultProfitPercent: number;
  wastagePercent: number;
  rounding: number;
  products: CostingSheetProduct[];
};
