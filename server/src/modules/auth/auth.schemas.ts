import { z } from 'zod'
import { objectId } from '../../middleware/validate'

const email = z.string().trim().toLowerCase().email()
const password = z.string().min(8, 'At least 8 characters').max(72)

export const registerStudentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  institutional_id: z.string().trim().min(1).max(50),
  password,
  department_id: objectId,
  semester: z.string().trim().min(1).max(30),
  section: z.string().trim().max(20).optional(),
})

export const registerFacultySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  institutional_id: z.string().trim().max(50).optional(),
  password,
  department_id: objectId,
  expertise: z.string().trim().max(1000).optional(),
  achievements: z.string().trim().max(2000).optional(),
})

export const verifyEmailSchema = z.object({ email, otp: z.string().regex(/^\d{6}$/, 'Code is 6 digits') })
export const resendOtpSchema = z.object({ email })
export const loginSchema = z.object({ identifier: z.string().trim().min(1), password: z.string().min(1) })
export const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: password,
})
