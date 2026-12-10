import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { messagesQuery, sendMessageSchema } from './chat.schemas'
import { getMessages, listConversations, sendMessage } from './chat.service'

const router = Router()
router.use(authenticate, requireRole('student'), requireVerified) // faculty do not take part (MVP)

router.get('/', asyncHandler(async (req, res) => ok(res, await listConversations(req.auth!.id))))

router.get(
  '/:id/messages',
  validate({ query: messagesQuery }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await getMessages(req.auth!.id, req.params.id, res.locals.query)
    ok(res, items, meta)
  }),
)

// REST fallback; the socket event "message:send" does the same thing
router.post(
  '/:id/messages',
  validate({ body: sendMessageSchema }),
  asyncHandler(async (req, res) => created(res, await sendMessage(req.auth!.id, req.params.id, req.body.message_text))),
)

export default router
