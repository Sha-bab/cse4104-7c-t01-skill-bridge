import { Router } from 'express'
import { z } from 'zod'
import { authenticate, requireRole } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { ok } from '../../utils/response'
import { listNotifications, markAllRead, markRead } from './notifications.service'

const router = Router()

// Unverified users can read these too (e.g. "your ID was rejected")
router.use(authenticate, requireRole('student', 'faculty'))

const listQuery = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  is_read: z.enum(['true', 'false']).optional(),
})

router.get(
  '/',
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listNotifications(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    await markAllRead(req.auth!.id)
    ok(res, { message: 'All notifications marked as read.' })
  }),
)

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => ok(res, await markRead(req.auth!.id, req.params.id))),
)

export default router
