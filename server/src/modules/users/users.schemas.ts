import { z } from 'zod'
import { objectId } from '../../middleware/validate'

const notEmpty = (o: object) => Object.keys(o).length > 0

// Students may edit these only (04-roles-and-permissions)
export const studentPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    bio: z.string().trim().max(1000),
    semester: z.string().trim().min(1).max(30),
    section: z.string().trim().max(20),
  })
  .partial()
  .strict()
  .refine(notEmpty, 'Nothing to update.')

export const facultyPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    department_id: objectId,
    expertise: z.string().trim().max(1000),
    achievements: z.string().trim().max(2000),
  })
  .partial()
  .strict()
  .refine(notEmpty, 'Nothing to update.')
