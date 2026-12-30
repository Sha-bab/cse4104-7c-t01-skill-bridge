import { Router } from 'express'
import multer from 'multer'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { aiLimiter } from '../../middleware/rateLimit'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { badRequest } from '../../utils/errors'
import { created, ok } from '../../utils/response'
import {
  explainSectionRequestSchema,
  extractSourceSchema,
  quizRequestSchema,
  saveAiNoteSchema,
  studyNotesRequestSchema,
  summarizeRequestSchema,
} from './ai-notes.schemas'
import {
  createExpiringLink,
  deleteMyAiNote,
  explainSection,
  extractSourceText,
  generateQuiz,
  generateStudyNotes,
  generateSummary,
  getDailyQuota,
  getMySourceNotes,
  getOwnedAiNote,
  listMyAiNotes,
  openAiNoteStreamByToken,
  saveAiNotePdf,
} from './ai-notes.service'

const router = Router()

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB limit for AI source uploads

const uploadAiSource = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase()
    const okMime =
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'text/plain' ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.txt')
    if (!okMime) {
      cb(badRequest('Only PDF and .txt files (max 5 MB) are allowed.'))
      return
    }
    cb(null, true)
  },
}).single('file')

// Signed expiring link endpoint (verified via HMAC token + expiry timestamp)
router.get(
  '/:id/file',
  asyncHandler(async (req, res, next) => {
    const expires = String(req.query.expires ?? '')
    const token = String(req.query.token ?? '')
    const mode = req.query.mode === 'attachment' ? 'attachment' : 'inline'
    const file = await openAiNoteStreamByToken(req.params.id, expires, token)
    res.setHeader('Content-Type', file.mime_type)
    res.setHeader('Content-Disposition', `${mode}; filename="${file.filename}"`)
    res.setHeader('Cache-Control', 'private, no-store')
    file.stream.on('error', next)
    file.stream.pipe(res)
  }),
)

// All other endpoints require verified student/faculty login + owner checks inside service
router.use(authenticate, requireRole('student', 'faculty'), requireVerified)

router.get(
  '/quota',
  asyncHandler(async (req, res) => ok(res, await getDailyQuota(req.auth!.id))),
)

router.get(
  '/my-sources',
  asyncHandler(async (req, res) => ok(res, await getMySourceNotes(req.auth!.id))),
)

router.post(
  '/extract',
  aiLimiter,
  uploadAiSource,
  validate({ body: extractSourceSchema }),
  asyncHandler(async (req, res) =>
    ok(res, await extractSourceText(req.auth!.id, req.body, req.file)),
  ),
)

router.post(
  '/study-notes',
  aiLimiter,
  validate({ body: studyNotesRequestSchema }),
  asyncHandler(async (req, res) =>
    ok(res, await generateStudyNotes(req.auth!.id, req.body)),
  ),
)

router.post(
  '/summarize',
  aiLimiter,
  validate({ body: summarizeRequestSchema }),
  asyncHandler(async (req, res) =>
    ok(res, await generateSummary(req.auth!.id, req.body)),
  ),
)

router.post(
  '/explain',
  aiLimiter,
  validate({ body: explainSectionRequestSchema }),
  asyncHandler(async (req, res) =>
    ok(res, await explainSection(req.auth!.id, req.body)),
  ),
)

router.post(
  '/quiz',
  aiLimiter,
  validate({ body: quizRequestSchema }),
  asyncHandler(async (req, res) =>
    ok(res, await generateQuiz(req.auth!.id, req.body)),
  ),
)

// Private AiNote PDF CRUD ("My notes" -> "AI notes" section)
router.post(
  '/',
  aiLimiter,
  validate({ body: saveAiNoteSchema }),
  asyncHandler(async (req, res) =>
    created(res, await saveAiNotePdf(req.auth!.id, req.body)),
  ),
)

router.get(
  '/',
  asyncHandler(async (req, res) => ok(res, await listMyAiNotes(req.auth!.id))),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) =>
    ok(res, await getOwnedAiNote(req.auth!.id, req.params.id)),
  ),
)

router.get(
  '/:id/link',
  asyncHandler(async (req, res) => {
    const mode = req.query.mode === 'attachment' ? 'attachment' : 'inline'
    ok(res, await createExpiringLink(req.auth!.id, req.params.id, mode))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await deleteMyAiNote(req.auth!.id, req.params.id)
    ok(res, { message: 'AI note deleted.' })
  }),
)

export default router
