import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { asyncHandler } from '../../utils/asyncHandler'
import { ok } from '../../utils/response'
import { facultyPatchSchema, studentPatchSchema } from './users.schemas'
import { getMe, getPublicProfile, updateMe } from './users.service'

const router = Router()

router.use(authenticate, requireRole('student', 'faculty'))

// Allowed for unverified accounts too (DEC-22): they need it for the "ID check pending" page
router.get('/me', asyncHandler(async (req, res) => ok(res, await getMe(req.auth!.id))))

router.patch(
  '/me',
  asyncHandler(async (req, res) => {
    const a = req.auth!
    const schema = a.role === 'faculty' ? facultyPatchSchema : studentPatchSchema
    const body = schema.parse(req.body)
    ok(res, await updateMe(a.id, a.role, body))
  }),
)

// Keep /:id after /me
router.get(
  '/:id',
  requireVerified,
  asyncHandler(async (req, res) => ok(res, await getPublicProfile(req.params.id))),
)

export default router
