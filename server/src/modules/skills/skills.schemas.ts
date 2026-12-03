import { z } from 'zod'
import { objectId } from '../../middleware/validate'

export const listSkillsQuery = z.object({ q: z.string().trim().max(80).optional() })

export const createSkillSchema = z.object({
  skill_name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(60).optional(),
})

// Replaces the whole set of the user's skills
export const putMySkillsSchema = z.object({
  skills: z
    .array(
      z.object({
        skill_id: objectId,
        skill_type: z.enum(['offered', 'wanted']),
        proficiency_level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
      }),
    )
    .max(50),
})
