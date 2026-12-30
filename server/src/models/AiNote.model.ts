import mongoose, { Document, Model, Schema, Types } from 'mongoose'

export const AI_NOTE_SOURCE_TYPES = ['pdf', 'txt', 'paste', 'my_note'] as const
export type AiNoteSourceType = (typeof AI_NOTE_SOURCE_TYPES)[number]

export const AI_NOTE_CONTENT_TYPES = [
  'notes',
  'summary',
  'explanation',
  'quiz',
  'source',
] as const
export type AiNoteContentType = (typeof AI_NOTE_CONTENT_TYPES)[number]

export const AI_LANGUAGES = ['en', 'bn'] as const
export type AiLanguage = (typeof AI_LANGUAGES)[number]

export const AI_DETAIL_LEVELS = ['simple', 'detailed'] as const
export type AiDetailLevel = (typeof AI_DETAIL_LEVELS)[number]

export interface IAiNote {
  owner_id: Types.ObjectId
  title: string
  source_type: AiNoteSourceType
  source_resource_id?: Types.ObjectId
  content_type: AiNoteContentType
  language: AiLanguage
  detail_level: AiDetailLevel
  storage_key: string
  original_filename: string
  mime_type: string
  file_size: number
  source_hash?: string
  created_at: Date
  updated_at: Date
}

export interface IAiNoteDocument extends IAiNote, Document {}

/**
 * Separate private collection for AI-generated study PDFs and private AI notes.
 * Intentionally isolated from the existing Resource/Note model, library, and approval flow.
 */
const aiNoteSchema = new Schema<IAiNoteDocument>(
  {
    owner_id: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    source_type: {
      type: String,
      enum: AI_NOTE_SOURCE_TYPES,
      required: true,
    },
    source_resource_id: {
      type: Schema.Types.ObjectId,
      ref: 'Resource',
    },
    content_type: {
      type: String,
      enum: AI_NOTE_CONTENT_TYPES,
      default: 'notes',
      required: true,
    },
    language: {
      type: String,
      enum: AI_LANGUAGES,
      default: 'en',
      required: true,
    },
    detail_level: {
      type: String,
      enum: AI_DETAIL_LEVELS,
      default: 'simple',
      required: true,
    },
    storage_key: {
      type: String,
      required: true,
      select: false,
    },
    original_filename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    mime_type: {
      type: String,
      default: 'application/pdf',
      required: true,
    },
    file_size: {
      type: Number,
      required: true,
      min: 0,
    },
    source_hash: {
      type: String,
      trim: true,
    },
  },
  {
    collection: 'ainotes',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.storage_key
        delete ret.__v
        return ret
      },
    },
  },
)

aiNoteSchema.index({ owner_id: 1, created_at: -1 })

export const AiNote: Model<IAiNoteDocument> =
  mongoose.models.AiNote || mongoose.model<IAiNoteDocument>('AiNote', aiNoteSchema)
