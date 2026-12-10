import { Session, SessionReview, SkillRequest, User } from '../../models'
import { badRequest, duplicate, forbidden, invalidState, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { getPagination } from '../../utils/pagination'
import { notify } from '../notifications/notifications.service'
import { validateModeLink } from './sessions.schemas'

const POPULATE = [
  { path: 'learner_id', select: 'name' },
  { path: 'mentor_id', select: 'name' },
]

function present(s: any, extra: Record<string, unknown> = {}) {
  return {
    id: s.id,
    request_id: s.request_id,
    learner: { id: s.learner_id._id, name: s.learner_id.name },
    mentor: { id: s.mentor_id._id, name: s.mentor_id.name },
    session_mode: s.session_mode,
    scheduled_at: s.scheduled_at,
    meeting_link: s.meeting_link, // link (online) or location (in person)
    status: s.status,
    created_at: s.created_at,
    ...extra,
  }
}

// Participants only; everyone else gets 404
async function getParticipantSession(userId: string, id: string) {
  assertId(id, 'Session')
  const s = await Session.findById(id).populate(POPULATE)
  if (!s) throw notFound('Session not found.')
  const learnerId = String((s.learner_id as any)._id)
  const mentorId = String((s.mentor_id as any)._id)
  if (userId !== learnerId && userId !== mentorId) throw notFound('Session not found.')
  return { s, isLearner: userId === learnerId, otherId: userId === learnerId ? mentorId : learnerId }
}

async function tell(otherId: string, userId: string, sessionId: unknown, verb: string) {
  const me = await User.findById(userId).select('name')
  await notify({
    recipient_id: otherId,
    sender_id: userId,
    related_id: sessionId as any,
    related_type: 'session',
    notification_type: 'session_update',
    message: `${me?.name ?? 'Your partner'} ${verb}`,
  })
}

// ---------- arrange (UC-10, FR-24) ----------
export async function createSession(
  userId: string,
  body: { request_id: string; session_mode: 'online' | 'in_person'; scheduled_at: Date; meeting_link: string },
) {
  assertId(body.request_id, 'Request')
  const r = await SkillRequest.findById(body.request_id)
  if (!r) throw notFound('Request not found.')
  const isLearner = String(r.learner_id) === userId
  const isMentor = !!r.selected_mentor_id && String(r.selected_mentor_id) === userId
  if (!isLearner && !isMentor) throw notFound('Request not found.')
  if (r.status !== 'mentor_selected') throw invalidState('A session can only be arranged after a mentor is selected.')
  if (!r.selected_mentor_id) throw invalidState('A session can only be arranged after a mentor is selected.')
  if (await Session.exists({ request_id: r._id, status: 'scheduled' })) {
    throw duplicate('This request already has a scheduled session. Edit or cancel it first.')
  }

  const s = await Session.create({
    request_id: r._id,
    learner_id: r.learner_id,
    mentor_id: r.selected_mentor_id,
    session_mode: body.session_mode,
    scheduled_at: body.scheduled_at,
    meeting_link: body.meeting_link,
    status: 'scheduled',
  })
  const otherId = String(isLearner ? r.selected_mentor_id : r.learner_id)
  await tell(otherId, userId, s._id, `scheduled a session for ${body.scheduled_at.toISOString()}.`)
  await s.populate(POPULATE)
  return present(s)
}

export async function listSessions(userId: string, q: { status?: string; page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter: Record<string, unknown> = { $or: [{ learner_id: userId }, { mentor_id: userId }] }
  if (q.status) filter.status = q.status
  const [rows, total] = await Promise.all([
    Session.find(filter).sort({ scheduled_at: -1 }).skip(skip).limit(limit).populate(POPULATE),
    Session.countDocuments(filter),
  ])
  return { items: rows.map((s) => present(s)), meta: { page, limit, total } }
}

export async function getSession(userId: string, id: string) {
  const { s } = await getParticipantSession(userId, id)
  const review = await SessionReview.findOne({ session_id: s._id })
  return present(s, { review })
}

export async function updateSession(
  userId: string,
  id: string,
  body: { session_mode?: 'online' | 'in_person'; scheduled_at?: Date; meeting_link?: string },
) {
  const { s, otherId } = await getParticipantSession(userId, id)
  if (s.status !== 'scheduled') throw invalidState('Only a scheduled session can be changed.')

  const mode = body.session_mode ?? s.session_mode
  const link = body.meeting_link ?? s.meeting_link
  const err = validateModeLink(mode, link)
  if (err) throw badRequest(err)

  s.session_mode = mode
  s.meeting_link = link
  if (body.scheduled_at) s.scheduled_at = body.scheduled_at
  await s.save()
  await tell(otherId, userId, s._id, `changed the session details (now ${s.scheduled_at.toISOString()}).`)
  return present(s)
}

// DEC-23: either participant may mark a scheduled session completed
export async function completeSession(userId: string, id: string) {
  const { s, otherId } = await getParticipantSession(userId, id)
  if (s.status !== 'scheduled') throw invalidState('Only a scheduled session can be completed.')
  s.status = 'completed'
  await s.save()
  await SkillRequest.updateOne({ _id: s.request_id, status: 'mentor_selected' }, { status: 'completed' })
  await tell(otherId, userId, s._id, 'marked the session as completed.')
  return present(s)
}

export async function cancelSession(userId: string, id: string) {
  const { s, otherId } = await getParticipantSession(userId, id)
  if (s.status !== 'scheduled') throw invalidState('Only a scheduled session can be cancelled.')
  s.status = 'cancelled'
  await s.save() // the request stays "mentor_selected" so a new session can be arranged
  await tell(otherId, userId, s._id, 'cancelled the session.')
  return present(s)
}

// BR-S09: only the learner, only after completion, once per session
export async function reviewSession(userId: string, id: string, body: { rating: number; review_text?: string }) {
  const { s, isLearner } = await getParticipantSession(userId, id)
  if (!isLearner) throw forbidden('Only the learner can review the mentor.')
  if (s.status !== 'completed') throw invalidState('You can review a session only after it is completed.')
  if (await SessionReview.exists({ session_id: s._id, reviewer_id: userId })) {
    throw duplicate('You already reviewed this session.')
  }
  return SessionReview.create({
    session_id: s._id,
    reviewer_id: userId,
    mentor_id: (s.mentor_id as any)._id,
    rating: body.rating,
    review_text: body.review_text,
  })
}
