import { z } from 'zod'
import { objectId } from '../../middleware/validate'

// meeting_link holds a pasted link (online) or a location (in person) (DEC-06)
export function validateModeLink(mode: string, link?: string): string | null {
  if (!link) {
    return mode === 'online' ? 'A meeting link is required for online sessions.' : 'A location is required for in-person sessions.'
  }
  if (mode === 'online' && !/^https?:\/\/\S+$/i.test(link)) {
    return 'Enter a valid meeting link starting with http:// or https://'
  }
  return null
}

const mode = z.enum(['online', 'in_person'])
const futureDate = z
  .string()
  .datetime({ offset: true })
  .transform((s) => new Date(s))
  .refine((d) => d.getTime() > Date.now(), 'Choose a time in the future.')
const link = z.string().trim().min(3).max(1000)

export const createSessionSchema = z
  .object({ request_id: objectId, session_mode: mode, scheduled_at: futureDate, meeting_link: link })
  .superRefine((v, ctx) => {
    const err = validateModeLink(v.session_mode, v.meeting_link)
    if (err) ctx.addIssue({ code: 'custom', path: ['meeting_link'], message: err })
  })

export const updateSessionSchema = z
  .object({ session_mode: mode.optional(), scheduled_at: futureDate.optional(), meeting_link: link.optional() })
  .refine((o) => Object.keys(o).length > 0, 'Nothing to update.')

export const listSessionsQuery = z.object({
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
})

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  review_text: z.string().trim().max(1000).optional(),
})
