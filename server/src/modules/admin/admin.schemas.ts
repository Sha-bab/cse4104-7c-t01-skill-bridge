import { z } from 'zod'

const paging = { page: z.string().optional(), limit: z.string().optional() }

export const listVerificationsQuery = z.object({ ...paging })

export const rejectVerificationSchema = z.object({ reason: z.string().trim().min(3).max(500) })

export const listUsersQuery = z.object({
  ...paging,
  role: z.enum(['student', 'faculty']).optional(),
  account_status: z.enum(['active', 'restricted', 'suspended', 'blocked']).optional(),
  verification_status: z.enum(['pending', 'verified', 'rejected']).optional(),
  q: z.string().trim().max(100).optional(),
})

// reason is required when suspending or blocking (BR-A08 / FR-48)
export const setStatusSchema = z
  .object({
    account_status: z.enum(['active', 'suspended', 'blocked']),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .refine((v) => v.account_status === 'active' || !!v.reason, {
    message: 'A reason is required to suspend or block an account.',
    path: ['reason'],
  })
