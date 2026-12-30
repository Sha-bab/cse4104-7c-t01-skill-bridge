import mongoose, { Document, Model, Schema } from 'mongoose'

export interface IAiCache {
  cache_key: string
  action: 'notes' | 'summary' | 'explain' | 'quiz'
  language: 'en' | 'bn'
  detail_level: 'simple' | 'detailed'
  provider: string
  model_name: string
  result_json: string
  expires_at: Date
  created_at: Date
  updated_at: Date
}

export interface IAiCacheDocument extends IAiCache, Document {}

const aiCacheSchema = new Schema<IAiCacheDocument>(
  {
    cache_key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    action: {
      type: String,
      enum: ['notes', 'summary', 'explain', 'quiz'],
      required: true,
    },
    language: {
      type: String,
      enum: ['en', 'bn'],
      required: true,
    },
    detail_level: {
      type: String,
      enum: ['simple', 'detailed'],
      required: true,
    },
    provider: {
      type: String,
      required: true,
    },
    model_name: {
      type: String,
      required: true,
    },
    result_json: {
      type: String,
      required: true,
    },
    expires_at: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    collection: 'aicaches',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

export const AiCache: Model<IAiCacheDocument> =
  mongoose.models.AiCache || mongoose.model<IAiCacheDocument>('AiCache', aiCacheSchema)
