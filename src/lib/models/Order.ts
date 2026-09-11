import { Schema, model, models } from 'mongoose';

import { ORDER_STATUSES } from '@/lib/constants';

import type { OrderStatus } from '@/lib/constants';
import type { Model, Types } from 'mongoose';

export type OrderItem = {
  product: Types.ObjectId;
  nameEn: string;
  nameTa: string;
  contentEn?: string;
  contentTa?: string;
  sellingPrice: number;
  factoryPrice?: number | null;
  discountPercent?: number | null;
  quantity: number;
  lineTotal: number;
};

export type OrderDoc = {
  _id: Types.ObjectId;
  orderNumber: string;
  /**
   * Unguessable key for the public confirmation page. Order numbers are short
   * enough to read over the phone, which also makes them short enough to guess
   * — and the page beside them shows a customer's name and mobile number.
   */
  accessToken: string;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  savings: number;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
    address?: string;
    notes?: string;
  };
  status: OrderStatus;
  emailSent: boolean;
  /** Why the notification email did not go out, for the admin panel. */
  emailError?: string;
  whatsappSent: boolean;
  /** Why the automatic WhatsApp did not go out, for the admin panel. */
  whatsappError?: string;
  telegramSent: boolean;
  telegramError?: string;
  locale: string;
  ipHash?: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Items are stored as snapshots rather than references alone. When the shop
 * re-prices a product next season, last season's enquiries must still show what
 * was actually quoted.
 */
const orderItemSchema = new Schema<OrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    nameEn: { type: String, required: true },
    nameTa: { type: String, required: true },
    contentEn: { type: String },
    contentTa: { type: String },
    sellingPrice: { type: Number, required: true, min: 0 },
    factoryPrice: { type: Number, min: 0, default: null },
    discountPercent: { type: Number, min: 0, max: 100, default: null },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDoc>(
  {
    orderNumber: { type: String, required: true, unique: true },
    accessToken: { type: String, required: true, select: false },
    items: { type: [orderItemSchema], required: true },
    itemCount: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    savings: { type: Number, default: 0 },
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      email: { type: String, trim: true, lowercase: true, maxlength: 160 },
      city: { type: String, trim: true, maxlength: 120 },
      address: { type: String, trim: true, maxlength: 500 },
      notes: { type: String, trim: true, maxlength: 1000 },
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'new' },
    emailSent: { type: Boolean, default: false },
    emailError: { type: String },
    whatsappSent: { type: Boolean, default: false },
    whatsappError: { type: String },
    telegramSent: { type: Boolean, default: false },
    telegramError: { type: String },
    locale: { type: String, default: 'en' },
    // Hashed, never raw: the shop has no reason to hold customer IP addresses.
    ipHash: { type: String },
  },
  { timestamps: true, strict: true }
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

export const Order: Model<OrderDoc> =
  (models.Order as Model<OrderDoc>) ?? model<OrderDoc>('Order', orderSchema);
