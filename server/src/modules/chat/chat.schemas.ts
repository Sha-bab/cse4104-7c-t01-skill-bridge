import { z } from 'zod'

export const sendMessageSchema = z.object({ message_text: z.string().trim().min(1).max(4000) })

export const messagesQuery = z.object({
  before: z.string().datetime({ offset: true }).optional(), // load messages older than this time
  limit: z.string().optional(),
})
