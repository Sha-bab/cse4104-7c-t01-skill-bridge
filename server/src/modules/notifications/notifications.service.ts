import { Types } from 'mongoose'
import { Notification, NotificationRelatedType } from '../../models'
import { emitToUser } from '../../sockets/emitter'
import { notFound } from '../../utils/errors'
import { getPagination } from '../../utils/pagination'
import { assertId } from '../../utils/ids'

// Other modules call this. A failed notification must never break the main action.
export async function notify(input: {
  recipient_id: Types.ObjectId | string
  sender_id?: Types.ObjectId | string
  related_id?: Types.ObjectId | string
  related_type: NotificationRelatedType
  notification_type: string
  message: string
}) {
  try {
    const n = await Notification.create(input)
    emitToUser(String(input.recipient_id), 'notification:new', n)
  } catch (err) {
    console.error('notify failed:', err)
  }
}

export async function listNotifications(userId: string, q: { page?: string; limit?: string; is_read?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter: Record<string, unknown> = { recipient_id: userId }
  if (q.is_read) filter.is_read = q.is_read === 'true'
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient_id: userId, is_read: false }),
  ])
  return { items, meta: { page, limit, total, unread_count: unread } }
}

export async function markRead(userId: string, id: string) {
  assertId(id, 'Notification')
  const n = await Notification.findOneAndUpdate({ _id: id, recipient_id: userId }, { is_read: true }, { new: true })
  if (!n) throw notFound('Notification not found.')
  return n
}

export const markAllRead = (userId: string) =>
  Notification.updateMany({ recipient_id: userId, is_read: false }, { is_read: true })
