import { Router } from 'express'
import { adminCoursesRouter } from '../courses/courses.routes'
import { adminResourcesRouter } from '../resources/resources.routes'
import { authenticate, requireRole } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { ok } from '../../utils/response'
import {
  listUsersQuery,
  listVerificationsQuery,
  rejectVerificationSchema,
  setStatusSchema,
} from './admin.schemas'
import {
  approveVerification,
  dashboard,
  getUser,
  listPendingVerifications,
  listUsers,
  rejectVerification,
  setAccountStatus,
} from './admin.service'

const router = Router()

// Every admin route: valid admin-panel token + admin role (deny by default)
router.use(authenticate, requireRole('admin'))

router.use('/courses', adminCoursesRouter)
router.use('/resources', adminResourcesRouter)

router.get('/dashboard', asyncHandler(async (_req, res) => ok(res, await dashboard())))

router.get(
  '/verifications',
  validate({ query: listVerificationsQuery }),
  asyncHandler(async (_req, res) => {
    const { items, meta } = await listPendingVerifications(res.locals.query)
    ok(res, items, meta)
  }),
)

// :userId is the id of the user being verified
router.post(
  '/verifications/:userId/approve',
  asyncHandler(async (req, res) => {
    await approveVerification(req.params.userId)
    ok(res, { message: 'Account verified.' })
  }),
)

router.post(
  '/verifications/:userId/reject',
  validate({ body: rejectVerificationSchema }),
  asyncHandler(async (req, res) => {
    await rejectVerification(req.params.userId, req.body.reason)
    ok(res, { message: 'Verification rejected.' })
  }),
)

router.get(
  '/users',
  validate({ query: listUsersQuery }),
  asyncHandler(async (_req, res) => {
    const { items, meta } = await listUsers(res.locals.query)
    ok(res, items, meta)
  }),
)

router.get('/users/:id', asyncHandler(async (req, res) => ok(res, await getUser(req.params.id))))

router.patch(
  '/users/:id/status',
  validate({ body: setStatusSchema }),
  asyncHandler(async (req, res) => {
    const user = await setAccountStatus(req.auth!.id, req.params.id, req.body.account_status, req.body.reason)
    ok(res, user)
  }),
)

export default router
