import { z } from 'zod'
import { objectId } from '../../middleware/validate'

const blankToUndef = (v: unknown) => (v === '' ? undefined : v)

const source = {
  source_type: z.enum(['approved_resource', 'private_upload']),
  resource_id: objectId.optional(),
  interaction_id: objectId.optional(),
}

function checkSource(
  v: { source_type: string; resource_id?: string; interaction_id?: string; needsResource?: boolean },
  ctx: z.RefinementCtx,
) {
  if (v.source_type === 'private_upload' && !v.interaction_id) {
    ctx.addIssue({ code: 'custom', path: ['interaction_id'], message: 'interaction_id is required for a private note.' })
  }
  if (v.source_type === 'approved_resource' && v.interaction_id) {
    ctx.addIssue({ code: 'custom', path: ['interaction_id'], message: 'Use resource_id for approved notes.' })
  }
}

export const askSchema = z
  .object({ question: z.string().trim().min(3).max(1000), ...source })
  .superRefine(checkSource)

export const generateSchema = z
  .object({
    interaction_type: z.enum(['summary', 'quiz']),
    ...source,
    options: z.object({ count: z.number().int().min(1).max(10).default(5) }).optional(),
  })
  .superRefine((v, ctx) => {
    checkSource(v, ctx)
    if (v.source_type === 'approved_resource' && !v.resource_id) {
      ctx.addIssue({ code: 'custom', path: ['resource_id'], message: 'resource_id is required for a summary or quiz.' })
    }
  })

export const privateNoteSchema = z.object({
  title: z.preprocess(blankToUndef, z.string().trim().min(1).max(200).optional()),
})

export const listInteractionsQuery = z.object({ page: z.string().optional(), limit: z.string().optional() })
