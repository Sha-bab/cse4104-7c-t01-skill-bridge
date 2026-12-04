import { Conversation, Message, Notification, User } from '../../models'
import { emitToUser } from '../../sockets/emitter'
import { badRequest, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { notify } from '../notifications/notifications.service'

// One skill-exchange conversation per pair of students; created when a mentor is selected (BR-S08)
export async function getOrCreateSkillConversation(a: string, b: string) {
  const existing = await Conversation.findOne({
    conversation_type: 'skill_exchange',
    participants: { $all: [a, b], $size: 2 },
  })
  if (existing) return existing
  return Conversation.create({ participants: [a, b], conversation_type: 'skill_exchange' })
}

// Only participants may read or write (NFR-10); anyone else gets 404
async function getParticipantConversation(userId: string, conversationId: string) {
  assertId(conversationId, 'Conversation')
  const conv = await Conversation.findOne({ _id: conversationId, participants: userId })
  if (!conv) throw notFound('Conversation not found.')
  return conv
}

export async function listConversations(userId: string) {
  const convs = await Conversation.find({ participants: userId })
    .sort({ last_message_at: -1, created_at: -1 })
    .populate('participants', 'name')
  return Promise.all(
    convs.map(async (c) => {
      const last = await Message.findOne({ conversation_id: c._id }).sort({ created_at: -1 })
      const other: any = (c.participants as any[]).find((p) => String(p._id) !== userId)
      return {
        id: c.id,
        other_user: other ? { id: other._id, name: other.name } : null,
        last_message_at: c.last_message_at,
        last_message: last
          ? { message_text: last.message_text, sender_id: last.sender_id, created_at: last.created_at }
          : null,
      }
    }),
  )
}

export async function getMessages(userId: string, conversationId: string, q: { before?: string; limit?: string }) {
  const conv = await getParticipantConversation(userId, conversationId)
  const limit = Math.min(100, Math.max(1, Number(q.limit) || 30))
  const filter: Record<string, unknown> = { conversation_id: conv._id }
  if (q.before) filter.created_at = { $lt: new Date(q.before) }
  const rows = await Message.find(filter).sort({ created_at: -1 }).limit(limit + 1)
  const items = rows.slice(0, limit).reverse() // oldest first for display
  return { items, meta: { limit, has_more: rows.length > limit } }
}

// Persist first, then push (03-architecture §7). Used by REST and by the socket gateway.
export async function sendMessage(userId: string, conversationId: string, text: string) {
  const message_text = text.trim()
  if (message_text.length < 1 || message_text.length > 4000) throw badRequest('Message must be 1-4000 characters.')
  const conv = await getParticipantConversation(userId, conversationId)

  const saved = await Message.create({ conversation_id: conv._id, sender_id: userId, message_text })
  await Conversation.updateOne({ _id: conv._id }, { last_message_at: saved.created_at })

  const payload = {
    id: saved.id,
    conversation_id: conv.id,
    sender_id: userId,
    message_text: saved.message_text,
    created_at: saved.created_at,
  }
  const recipientId = String(conv.participants.find((p) => String(p) !== userId))
  emitToUser(userId, 'message:new', payload) // other tabs of the sender
  emitToUser(recipientId, 'message:new', payload)

  // One unread "new message" notification per conversation, not one per message
  const pending = await Notification.exists({
    recipient_id: recipientId,
    related_id: conv._id,
    notification_type: 'new_message',
    is_read: false,
  })
  if (!pending) {
    const sender = await User.findById(userId).select('name')
    await notify({
      recipient_id: recipientId,
      sender_id: userId,
      related_id: conv._id,
      related_type: 'conversation',
      notification_type: 'new_message',
      message: `New message from ${sender?.name ?? 'a classmate'}.`,
    })
  }
  return payload
}
