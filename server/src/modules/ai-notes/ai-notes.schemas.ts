import { z } from 'zod'
import { objectId } from '../../middleware/validate'
import {
  AI_DETAIL_LEVELS,
  AI_LANGUAGES,
  AI_NOTE_CONTENT_TYPES,
  AI_NOTE_SOURCE_TYPES,
} from '../../models'

const sourceTextSchema = z
  .string()
  .trim()
  .min(20, 'Please provide at least 20 characters of study material.')
  .max(60_000, 'Source text cannot exceed 60,000 characters.')

export const aiOptionsSchema = z.object({
  language: z.enum(AI_LANGUAGES).default('en'),
  detail_level: z.enum(AI_DETAIL_LEVELS).default('simple'),
})

export const extractSourceSchema = z.object({
  source_text: sourceTextSchema.optional(),
  source_resource_id: objectId.optional(),
  source_ai_note_id: objectId.optional(),
  title: z.string().trim().min(1).max(200).optional(),
})

export const studyNotesRequestSchema = aiOptionsSchema.extend({
  source_text: sourceTextSchema,
})

export const summarizeRequestSchema = aiOptionsSchema.extend({
  source_text: sourceTextSchema,
})

export const explainSectionRequestSchema = aiOptionsSchema.extend({
  section_title: z.string().trim().max(200).optional(),
  section_text: sourceTextSchema,
  section_index: z.number().int().min(0).default(0),
})

export const quizRequestSchema = aiOptionsSchema.extend({
  source_text: sourceTextSchema,
})

// Strict validation for quiz JSON returned by Gemini/Groq
export const quizQuestionSchema = z.object({
  question: z.string().trim().min(5),
  options: z.array(z.string().trim().min(1)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(5),
})

export const quizPayloadSchema = z.array(quizQuestionSchema).length(5)

export const saveAiNoteSchema = aiOptionsSchema.extend({
  title: z.string().trim().min(2).max(200),
  source_type: z.enum(AI_NOTE_SOURCE_TYPES).default('paste'),
  source_resource_id: objectId.optional(),
  content_type: z.enum(AI_NOTE_CONTENT_TYPES).default('notes'),
  content: z.string().trim().min(10).max(100_000),
  source_text: z.string().max(60_000).optional(),
})

export type StudyNotesInput = z.infer<typeof studyNotesRequestSchema>
export type SummarizeInput = z.infer<typeof summarizeRequestSchema>
export type ExplainSectionInput = z.infer<typeof explainSectionRequestSchema>
export type QuizInput = z.infer<typeof quizRequestSchema>
export type QuizQuestion = z.infer<typeof quizQuestionSchema>
export type SaveAiNoteInput = z.infer<typeof saveAiNoteSchema>
