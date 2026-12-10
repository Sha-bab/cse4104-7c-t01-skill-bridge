import { z } from 'zod'
import { objectId } from '../../middleware/validate'

// multipart forms send empty strings for blank fields
const blankToUndef = (v: unknown) => (v === '' ? undefined : v)

export const createResourceSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.preprocess(blankToUndef, z.string().trim().max(2000).optional()),
  course_id: objectId,
  faculty_id: z.preprocess(blankToUndef, objectId.optional()), // the teacher (a faculty user linked to the course)
  section: z.preprocess(blankToUndef, z.string().trim().max(20).optional()),
})

export const listResourcesQuery = z.object({
  q: z.string().trim().max(100).optional(),
  course_id: objectId.optional(),
  course_code: z.string().trim().max(30).optional(),
  faculty_id: objectId.optional(),
  department_id: objectId.optional(),
  semester: z.string().trim().max(30).optional(),
  section: z.string().trim().max(20).optional(),
  sort: z.enum(['recent', 'rating']).optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
})

export const pagingQuery = z.object({ page: z.string().optional(), limit: z.string().optional() })

export const reviewSchema = z.object({
  star_value: z.number().int().min(1).max(5),
  review_text: z.string().trim().max(1000).optional(),
})

export const rejectResourceSchema = z.object({ reason: z.string().trim().min(3).max(500) })
