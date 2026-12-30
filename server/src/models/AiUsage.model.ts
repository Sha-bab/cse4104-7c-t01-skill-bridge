import mongoose, { Document, Model, Schema, Types } from 'mongoose'

export interface IAiUsage {
  user_id: Types.ObjectId
  day: string // YYYY-MM-DD (UTC)
  count: number
  created_at: Date
  updated_at: Date
}

export interface IAiUsageDocument extends IAiUsage, Document {}

const aiUsageSchema = new Schema<IAiUsageDocument>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    day: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
  },
  {
    collection: 'aiusages',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

aiUsageSchema.index({ user_id: 1, day: 1 }, { unique: true })

export const AiUsage: Model<IAiUsageDocument> =
  mongoose.models.AiUsage || mongoose.model<IAiUsageDocument>('AiUsage', aiUsageSchema)
