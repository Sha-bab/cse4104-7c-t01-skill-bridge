import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { uploadAvatar } from '../../middleware/upload'
import { asyncHandler } from '../../utils/asyncHandler'
import { ok } from '../../utils/response'
import { facultyPatchSchema, studentPatchSchema } from './users.schemas'
import { getAvatar, getMe, getMyDashboard, getPublicProfile, updateAvatar, updateMe } from './users.service'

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

router.put(
  '/me/avatar',
  requireVerified,
  uploadAvatar,
  asyncHandler(async (req, res) => ok(res, await updateAvatar(req.auth!.id, req.auth!.role, req.file))),
)

router.get(
  '/me/dashboard',
  requireVerified,
  asyncHandler(async (req, res) => ok(res, await getMyDashboard(req.auth!.id, req.auth!.role))),
)

router.get(
  '/:id/avatar',
  requireVerified,
  asyncHandler(async (req, res, next) => {
    const { stream } = await getAvatar(req.params.id)
    res.setHeader('Cache-Control', 'private, max-age=3600')
    stream.on('error', next)
    stream.pipe(res)
  }),
)

// Keep /:id after /me
router.get(
  '/:id',
  requireVerified,
  asyncHandler(async (req, res) => ok(res, await getPublicProfile(req.params.id))),
)

export default router
