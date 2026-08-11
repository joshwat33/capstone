import { Schema, Types } from 'mongoose';

/** Fields shared by every model in the system */
export interface IBaseFields {
  tenantId: Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * baseFields — spread into every Schema definition.
 * tenantId acts as the multi-tenancy partition key.
 */
export const baseFields = {
  tenantId: {
    type: Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  isDeleted: {
    type: Boolean,
    default: false,
    index: true,
  },
};

/** Options applied to every Schema: auto-timestamps + clean JSON serialisation */
export const baseSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
};
