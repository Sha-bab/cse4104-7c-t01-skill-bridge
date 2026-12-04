import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { aiLimiter } from '../../middleware/rateLimit'
import { uploadPdf } from '../../middleware/upload'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { askSchema, generateSchema, listInteractionsQuery, privateNoteSchema } from './ai.schemas'
import { ask, createPrivateNote, deleteInteraction, generate, getInteraction, listInteractions } from './ai.service'

const router = Router()
router.use(authenticate, requireRole('student', 'faculty'), requireVerified)

router.post(
  '/private-notes',
  aiLimiter,
  uploadPdf, // multipart first
  validate({ body: privateNoteSchema }),
  asyncHandler(async (req, res) => created(res, await createPrivateNote(req.auth!.id, req.file, req.body.title))),
)

router.post(
  '/ask',
  aiLimiter,
  validate({ body: askSchema }),
  asyncHandler(async (req, res) => ok(res, await ask(req.auth!.id, req.body))),
)

router.post(
  '/interactions',
  aiLimiter,
  validate({ body: generateSchema }),
  asyncHandler(async (req, res) => ok(res, await generate(req.auth!.id, req.body))),
)

router.get(
  '/interactions',
  validate({ query: listInteractionsQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listInteractions(req.auth!.id, res.locals.query)
    ok(res, items, meta)
  }),
)
router.get('/interactions/:id', asyncHandler(async (req, res) => ok(res, await getInteraction(req.auth!.id, req.params.id))))
router.delete(
  '/interactions/:id',
  asyncHandler(async (req, res) => {
    await deleteInteraction(req.auth!.id, req.params.id)
    ok(res, { message: 'Deleted.' })
  }),
)

export default router
