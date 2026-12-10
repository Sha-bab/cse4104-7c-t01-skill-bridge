import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { createSessionSchema, listSessionsQuery, reviewSchema, updateSessionSchema } from './sessions.schemas'
import {
  cancelSession,
  completeSession,
  createSession,
  getSession,
  listSessions,
  reviewSession,
  updateSession,
} from './sessions.service'

const router = Router()
router.use(authenticate, requireRole('student'), requireVerified)

router.post(
  '/',
  validate({ body: createSessionSchema }),
  asyncHandler(async (req, res) => created(res, await createSession(req.auth!.id, req.body))),
)

router.get(
  '/',
  validate({ query: listSessionsQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listSessions(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)

router.get('/:id', asyncHandler(async (req, res) => ok(res, await getSession(req.auth!.id, req.params.id))))

router.patch(
  '/:id',
  validate({ body: updateSessionSchema }),
  asyncHandler(async (req, res) => ok(res, await updateSession(req.auth!.id, req.params.id, req.body))),
)

router.post('/:id/complete', asyncHandler(async (req, res) => ok(res, await completeSession(req.auth!.id, req.params.id))))
router.post('/:id/cancel', asyncHandler(async (req, res) => ok(res, await cancelSession(req.auth!.id, req.params.id))))

router.post(
  '/:id/review',
  validate({ body: reviewSchema }),
  asyncHandler(async (req, res) => created(res, await reviewSession(req.auth!.id, req.params.id, req.body))),
)

export default router
