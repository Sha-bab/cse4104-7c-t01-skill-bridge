import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { createRequestSchema, listRequestsQuery, pagingQuery, selectMentorSchema } from './skill-requests.schemas'
import {
  cancelRequest,
  createRequest,
  getRequest,
  listMine,
  listOpen,
  listVolunteered,
  listVolunteers,
  selectMentor,
  volunteer,
  withdraw,
} from './skill-requests.service'

const router = Router()
router.use(authenticate, requireRole('student'), requireVerified) // students only (MVP)

router.post(
  '/',
  validate({ body: createRequestSchema }),
  asyncHandler(async (req, res) => created(res, await createRequest(req.auth!.id, req.body))),
)

router.get(
  '/',
  validate({ query: listRequestsQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listOpen(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)

// keep /mine and /volunteered before /:id
router.get(
  '/mine',
  validate({ query: pagingQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listMine(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)
router.get(
  '/volunteered',
  validate({ query: pagingQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listVolunteered(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)

router.get('/:id', asyncHandler(async (req, res) => ok(res, await getRequest(req.auth!.id, req.params.id))))

router.post(
  '/:id/volunteer',
  asyncHandler(async (req, res) => {
    await volunteer(req.auth!.id, req.params.id)
    created(res, { message: 'You volunteered. The learner has been notified.' })
  }),
)
router.delete(
  '/:id/volunteer',
  asyncHandler(async (req, res) => {
    await withdraw(req.auth!.id, req.params.id)
    ok(res, { message: 'You withdrew your offer.' })
  }),
)

router.get('/:id/volunteers', asyncHandler(async (req, res) => ok(res, await listVolunteers(req.auth!.id, req.params.id))))

router.post(
  '/:id/select-mentor',
  validate({ body: selectMentorSchema }),
  asyncHandler(async (req, res) => ok(res, await selectMentor(req.auth!.id, req.params.id, req.body.volunteer_id))),
)

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    await cancelRequest(req.auth!.id, req.params.id)
    ok(res, { message: 'Request cancelled.' })
  }),
)

export default router
