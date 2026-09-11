import type { CategoryDoc } from '@/lib/models/Category';
import type { OrderDoc } from '@/lib/models/Order';
import type { ProductDoc } from '@/lib/models/Product';
import type {
  AdminCategory,
  AdminOrder,
  AdminProduct,
  CatalogCategory,
  CatalogProduct,
} from '@/types/catalog';

type WithCategory = Omit<ProductDoc, 'category'> & {
  category: Pick<CategoryDoc, '_id' | 'slug' | 'name'> | CategoryDoc;
};

export function serializeCategory(doc: CategoryDoc, productCount?: number): CatalogCategory {
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: { en: doc.name.en, ta: doc.name.ta },
    description: doc.description ? { en: doc.description.en, ta: doc.description.ta } : undefined,
    image: doc.image ?? undefined,
    productCount,
  };
}

export function serializeAdminCategory(doc: CategoryDoc, productCount?: number): AdminCategory {
  return {
    ...serializeCategory(doc, productCount),
    sortOrder: doc.sortOrder,
    isActive: doc.isActive,
  };
}

export function serializeProduct(doc: WithCategory): CatalogProduct {
  const category = doc.category;

  return {
    id: String(doc._id),
    slug: doc.slug,
    name: { en: doc.name.en, ta: doc.name.ta },
    description: doc.description ? { en: doc.description.en, ta: doc.description.ta } : undefined,
    content: doc.content ? { en: doc.content.en, ta: doc.content.ta } : undefined,
    categoryId: String(category._id),
    categorySlug: category.slug,
    categoryName: { en: category.name.en, ta: category.name.ta },
    sellingPrice: doc.sellingPrice,
    factoryPrice: doc.factoryPrice ?? null,
    discountPercent: doc.discountPercent ?? null,
    images: doc.images.map((image) => ({
      fileId: image.fileId,
      filePath: image.filePath,
      url: image.url,
      width: image.width,
      height: image.height,
    })),
    inStock: doc.inStock,
    isFeatured: doc.isFeatured,
  };
}

export function serializeAdminProduct(doc: WithCategory): AdminProduct {
  return {
    ...serializeProduct(doc),
    sortOrder: doc.sortOrder,
    isActive: doc.isActive,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeOrder(doc: OrderDoc): AdminOrder {
  return {
    id: String(doc._id),
    orderNumber: doc.orderNumber,
    itemCount: doc.itemCount,
    subtotal: doc.subtotal,
    savings: doc.savings,
    status: doc.status,
    customer: {
      name: doc.customer.name,
      phone: doc.customer.phone,
      email: doc.customer.email,
      city: doc.customer.city,
      address: doc.customer.address,
      notes: doc.customer.notes,
    },
    items: doc.items.map((item) => ({
      nameEn: item.nameEn,
      nameTa: item.nameTa,
      contentEn: item.contentEn,
      quantity: item.quantity,
      sellingPrice: item.sellingPrice,
      factoryPrice: item.factoryPrice ?? null,
      lineTotal: item.lineTotal,
    })),
    emailSent: doc.emailSent,
    emailError: doc.emailError,
    whatsappSent: doc.whatsappSent,
    whatsappError: doc.whatsappError,
    telegramError: doc.telegramError,
    createdAt: doc.createdAt.toISOString(),
  };
}
