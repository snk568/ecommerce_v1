import { Schema, model, models } from 'mongoose';

import { localizedSchema } from './shared';

import type { Localized } from '@/lib/db/types';
import type { Model } from 'mongoose';

/**
 * A single document, always with `_id: 'settings'`.
 *
 * Everything here is content the shop owner may need to change on a busy
 * evening — a phone number, a banner, a minimum order value. None of it should
 * require a developer or a redeploy.
 */
export type SettingsDoc = {
  _id: string;
  shopName: Localized;
  tagline?: Localized;
  whatsappNumber: string;
  phone?: string;
  adminEmails: string[];
  address?: Localized;
  city?: Localized;
  minOrderValue: number;
  announcement?: Localized;
  announcementActive: boolean;
  businessHours?: Localized;
  instagramUrl?: string;
  facebookUrl?: string;
  mapUrl?: string;
  updatedAt: Date;
};

const settingsSchema = new Schema<SettingsDoc>(
  {
    _id: { type: String, default: 'settings' },
    shopName: { type: localizedSchema, required: true },
    tagline: { type: localizedSchema },
    /** Digits only, country code included, e.g. `919876543210`. */
    whatsappNumber: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    adminEmails: { type: [String], default: [] },
    address: { type: localizedSchema },
    city: { type: localizedSchema },
    /** Paise. Zero means no minimum. */
    minOrderValue: { type: Number, default: 0 },
    announcement: { type: localizedSchema },
    announcementActive: { type: Boolean, default: false },
    businessHours: { type: localizedSchema },
    instagramUrl: { type: String, trim: true },
    facebookUrl: { type: String, trim: true },
    mapUrl: { type: String, trim: true },
  },
  { timestamps: { createdAt: false, updatedAt: true }, strict: true, _id: false }
);

export const Settings: Model<SettingsDoc> =
  (models.Settings as Model<SettingsDoc>) ?? model<SettingsDoc>('Settings', settingsSchema);
