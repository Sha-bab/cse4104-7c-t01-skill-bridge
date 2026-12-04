import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { uploadPdf } from '../../middleware/upload'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import {
  createResourceSchema,
  listResourcesQuery,
  pagingQuery,
  rejectResourceSchema,
  reviewSchema,
} from './resources.schemas'
import {
  approveResource,
  createResource,
  getAnyFile,
  getDownload,
  getVisible,
  listApproved,
  listMine,
  listPending,
  listReviews,
  rejectResource,
  reindexAll,
  reindexResource,
  upsertReview,
} from './resources.service'
import { Response } from 'express'

function sendPdf(res: Response, next: (e?: unknown) => void, file: { stream: NodeJS.ReadableStream; filename: string }) {
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`)
  file.stream.on('error', next)
  file.stream.pipe(res)
}

// /resources (student/faculty, verified)
const router = Router()
router.use(authenticate, requireRole('student', 'faculty'), requireVerified)

router.post(
  '/',
  uploadPdf, // multipart first, so req.body is filled before validation
  validate({ body: createResourceSchema }),
  asyncHandler(async (req, res) => created(res, await createResource(req.auth!.id, req.file, req.body))),
)

router.get(
  '/',
  validate({ query: listResourcesQuery }),
  asyncHandler(async (_req, res) => {
    const { items, meta } = await listApproved(res.locals.query)
    ok(res, items, meta)
  }),
)

router.get(
  '/mine',
  validate({ query: pagingQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listMine(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)

router.get('/:id', asyncHandler(async (req, res) => ok(res, await getVisible(req.params.id, req.auth!.id))))

router.get(
  '/:id/download',
  asyncHandler(async (req, res, next) => sendPdf(res, next, await getDownload(req.params.id, req.auth!.id))),
)

router.get(
  '/:id/reviews',
  validate({ query: pagingQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listReviews(req.params.id, res.locals.query)
    ok(res, items, meta)
  }),
)

router.put(
  '/:id/reviews',
  validate({ body: reviewSchema }),
  asyncHandler(async (req, res) => ok(res, await upsertReview(req.auth!.id, req.params.id, req.body))),
)

// /admin/resources (mounted inside the admin router, which already checks the admin token)
export const adminResourcesRouter = Router()

adminResourcesRouter.get(
  '/pending',
  validate({ query: pagingQuery }),
  asyncHandler(async (_req, res) => {
    const { items, meta } = await listPending(res.locals.query)
    ok(res, items, meta)
  }),
)
adminResourcesRouter.get(
  '/:id/file',
  asyncHandler(async (req, res, next) => sendPdf(res, next, await getAnyFile(req.params.id))),
)
adminResourcesRouter.post(
  '/:id/approve',
  asyncHandler(async (req, res) => ok(res, await approveResource(req.auth!.id, req.params.id))),
)
adminResourcesRouter.post(
  '/:id/reject',
  validate({ body: rejectResourceSchema }),
  asyncHandler(async (req, res) => ok(res, await rejectResource(req.auth!.id, req.params.id, req.body.reason))),
)

adminResourcesRouter.post('/reindex-all', asyncHandler(async (_req, res) => ok(res, await reindexAll())))
adminResourcesRouter.post(
  '/:id/reindex',
  asyncHandler(async (req, res) => ok(res, await reindexResource(req.params.id))),
)

export default router
