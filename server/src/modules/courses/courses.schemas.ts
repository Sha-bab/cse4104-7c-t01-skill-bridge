import { z } from 'zod'
import { objectId } from '../../middleware/validate'

export const listCoursesQuery = z.object({
  department_id: objectId.optional(),
  semester: z.string().trim().max(30).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
})

export const createCourseSchema = z.object({
  department_id: objectId,
  course_code: z.string().trim().min(2).max(30),
  course_name: z.string().trim().min(2).max(150),
  semester: z.string().trim().max(30).optional(),
})

export const updateCourseSchema = createCourseSchema
  .partial()
  .strict()
  .refine((o) => Object.keys(o).length > 0, 'Nothing to update.')

export const addTeacherSchema = z.object({ faculty_id: objectId })
