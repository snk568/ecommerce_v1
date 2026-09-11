import { Schema, model, models } from 'mongoose';

import type { Model, Types } from 'mongoose';

export type AdminDoc = {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

const adminSchema = new Schema<AdminDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // `select: false` keeps the hash out of every incidental query.
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, strict: true }
);

export const Admin: Model<AdminDoc> =
  (models.Admin as Model<AdminDoc>) ?? model<AdminDoc>('Admin', adminSchema);
