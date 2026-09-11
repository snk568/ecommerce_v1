import { Schema } from 'mongoose';

/**
 * Both languages are required wherever this is used. A half-translated
 * catalogue is worse than a single-language one: the Tamil visitor hits English
 * in the middle of a Tamil page with no explanation.
 */
export const localizedSchema = new Schema(
  {
    en: { type: String, required: true, trim: true, maxlength: 200 },
    ta: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false }
);

export const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true, maxlength: 2000 },
    ta: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { _id: false }
);

export const imageSchema = new Schema(
  {
    fileId: { type: String, required: true },
    filePath: { type: String, required: true },
    url: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  { _id: false }
);
