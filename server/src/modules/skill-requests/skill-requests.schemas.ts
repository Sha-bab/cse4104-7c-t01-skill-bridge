import { z } from 'zod'
import { objectId } from '../../middleware/validate'

export const createRequestSchema = z.object({
  skill_id: objectId,
  topic_description: z.string().trim().min(5).max(1000),
})

export const listRequestsQuery = z.object({
  skill_id: objectId.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
})

export const pagingQuery = z.object({ page: z.string().optional(), limit: z.string().optional() })

export const selectMentorSchema = z.object({ volunteer_id: objectId }) // the volunteer's user id
