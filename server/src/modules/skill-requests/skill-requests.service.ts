import { Session, Skill, SkillRequest, User, Volunteer } from '../../models'
import { badRequest, duplicate, forbidden, invalidState, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { getPagination } from '../../utils/pagination'
import { escapeRegex } from '../../utils/search'
import { getOrCreateSkillConversation } from '../chat/chat.service'
import { notify } from '../notifications/notifications.service'
import { getPublicProfile } from '../users/users.service'

const POPULATE = [
  { path: 'skill_id', select: 'skill_name category' },
  { path: 'learner_id', select: 'name' },
  { path: 'selected_mentor_id', select: 'name' },
]

function present(r: any, extra: Record<string, unknown> = {}) {
  return {
    id: r.id,
    skill: r.skill_id ? { id: r.skill_id._id, skill_name: r.skill_id.skill_name, category: r.skill_id.category } : null,
    learner: r.learner_id ? { id: r.learner_id._id, name: r.learner_id.name } : null,
    selected_mentor: r.selected_mentor_id ? { id: r.selected_mentor_id._id, name: r.selected_mentor_id.name } : null,
    topic_description: r.topic_description,
    status: r.status,
    created_at: r.created_at,
    ...extra,
  }
}

// volunteer count + the current user's own volunteer status, per request
async function volunteerInfo(requestIds: unknown[], userId: string) {
  const rows = await Volunteer.find({ request_id: { $in: requestIds }, status: { $ne: 'withdrawn' } }).select(
    'request_id volunteer_id status',
  )
  const map = new Map<string, { count: number; mine?: string }>()
  for (const v of rows) {
    const k = String(v.request_id)
    const e = map.get(k) ?? { count: 0 }
    e.count++
    if (String(v.volunteer_id) === userId) e.mine = v.status
    map.set(k, e)
  }
  return map
}

async function presentMany(rows: any[], userId: string) {
  const info = await volunteerInfo(rows.map((r) => r._id), userId)
  return rows.map((r) =>
    present(r, { volunteer_count: info.get(String(r._id))?.count ?? 0, my_volunteer_status: info.get(String(r._id))?.mine }),
  )
}

// ---------- requests (UC-08) ----------
export async function createRequest(userId: string, body: { skill_id: string; topic_description: string }) {
  if (!(await Skill.exists({ _id: body.skill_id }))) throw badRequest('Unknown skill.')
  const r = await SkillRequest.create({
    learner_id: userId,
    skill_id: body.skill_id,
    request_type: 'public', // BR-S01: public only in MVP
    topic_description: body.topic_description,
    status: 'open',
  })
  await r.populate(POPULATE)
  return present(r, { volunteer_count: 0 })
}

// "Open requests" page: other students' open requests
export async function listOpen(userId: string, q: { skill_id?: string; q?: string; page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter: Record<string, unknown> = { request_type: 'public', status: 'open', learner_id: { $ne: userId } }
  if (q.skill_id) filter.skill_id = q.skill_id
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    const skillIds = await Skill.find({ skill_name: rx }).distinct('_id')
    filter.$or = [{ topic_description: rx }, { skill_id: { $in: skillIds } }]
  }
  const [rows, total] = await Promise.all([
    SkillRequest.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).populate(POPULATE),
    SkillRequest.countDocuments(filter),
  ])
  return { items: await presentMany(rows, userId), meta: { page, limit, total } }
}

export async function listMine(userId: string, q: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter = { learner_id: userId }
  const [rows, total] = await Promise.all([
    SkillRequest.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).populate(POPULATE),
    SkillRequest.countDocuments(filter),
  ])
  return { items: await presentMany(rows, userId), meta: { page, limit, total } }
}

export async function listVolunteered(userId: string, q: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter = { volunteer_id: userId, status: { $ne: 'withdrawn' } }
  const [vols, total] = await Promise.all([
    Volunteer.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
    Volunteer.countDocuments(filter),
  ])
  const requests = await SkillRequest.find({ _id: { $in: vols.map((v) => v.request_id) } }).populate(POPULATE)
  const byId = new Map(requests.map((r) => [String(r._id), r]))
  const items = vols
    .filter((v) => byId.has(String(v.request_id)))
    .map((v) => present(byId.get(String(v.request_id)), { my_volunteer_status: v.status }))
  return { items, meta: { page, limit, total } }
}

export async function getRequest(userId: string, id: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id).populate(POPULATE)
  if (!r) throw notFound('Request not found.')
  const isLearner = String((r.learner_id as any)._id) === userId
  const isMentor = !!r.selected_mentor_id && String((r.selected_mentor_id as any)._id) === userId
  const myVol = await Volunteer.findOne({ request_id: r._id, volunteer_id: userId })
  // visible to every student while open; afterwards only to people involved
  if (r.status !== 'open' && !isLearner && !isMentor && !myVol) throw notFound('Request not found.')

  const [info] = await presentMany([r], userId)
  const session =
    isLearner || isMentor ? await Session.findOne({ request_id: r._id }).sort({ created_at: -1 }) : null
  return { ...info, session }
}

// ---------- volunteers (UC-09) ----------
export async function volunteer(userId: string, id: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id).populate('skill_id', 'skill_name')
  if (!r) throw notFound('Request not found.')
  if (String(r.learner_id) === userId) throw forbidden('You cannot volunteer on your own request.')
  if (r.status !== 'open') throw invalidState('This request is no longer open.')

  const existing = await Volunteer.findOne({ request_id: r._id, volunteer_id: userId })
  if (existing && existing.status !== 'withdrawn') throw duplicate('You already volunteered for this request.')
  if (existing) {
    existing.status = 'pending'
    await existing.save()
  } else {
    await Volunteer.create({ request_id: r._id, volunteer_id: userId, status: 'pending' })
  }

  const me = await User.findById(userId).select('name')
  await notify({
    recipient_id: r.learner_id,
    sender_id: userId,
    related_id: r._id,
    related_type: 'skill_request',
    notification_type: 'volunteer_added',
    message: `${me?.name ?? 'A student'} volunteered to help you with ${(r.skill_id as any)?.skill_name ?? 'your request'}.`,
  })
}

export async function withdraw(userId: string, id: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id)
  if (!r) throw notFound('Request not found.')
  if (r.status !== 'open') throw invalidState('Too late to withdraw: a mentor has been selected or the request is closed.')
  const v = await Volunteer.findOneAndUpdate(
    { request_id: r._id, volunteer_id: userId, status: 'pending' },
    { status: 'withdrawn' },
  )
  if (!v) throw notFound('You have not volunteered for this request.')
}

// Learner sees volunteers' public profiles (no email / ID)
export async function listVolunteers(userId: string, id: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id)
  if (!r || String(r.learner_id) !== userId) throw notFound('Request not found.')
  const vols = await Volunteer.find({ request_id: r._id, status: { $in: ['pending', 'selected'] } }).sort({ created_at: 1 })
  const results = await Promise.allSettled(vols.map((v) => getPublicProfile(String(v.volunteer_id))))
  return vols
    .map((v, i) => ({
      volunteer_id: v.volunteer_id,
      status: v.status,
      volunteered_at: v.created_at,
      profile: results[i].status === 'fulfilled' ? (results[i] as PromiseFulfilledResult<unknown>).value : null,
    }))
    .filter((x) => x.profile) // skip volunteers whose account is no longer active
}

// BR-S03: the learner selects exactly one mentor; a chat opens (BR-S08)
export async function selectMentor(userId: string, id: string, volunteerId: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id).populate('skill_id', 'skill_name')
  if (!r || String(r.learner_id) !== userId) throw notFound('Request not found.')
  if (r.status !== 'open') throw invalidState('A mentor was already selected, or the request is closed.')
  const vol = await Volunteer.findOne({ request_id: r._id, volunteer_id: volunteerId, status: 'pending' })
  if (!vol) throw badRequest('That student has not volunteered for this request.')

  // claim atomically so two clicks cannot select two mentors
  const claimed = await SkillRequest.findOneAndUpdate(
    { _id: r._id, status: 'open' },
    { status: 'mentor_selected', selected_mentor_id: vol.volunteer_id },
    { new: true },
  )
  if (!claimed) throw invalidState('A mentor was already selected, or the request is closed.')

  await Volunteer.updateOne({ _id: vol._id }, { status: 'selected' })
  await Volunteer.updateMany({ request_id: r._id, _id: { $ne: vol._id }, status: 'pending' }, { status: 'declined' })
  const conv = await getOrCreateSkillConversation(userId, String(vol.volunteer_id))

  const learner = await User.findById(userId).select('name')
  await notify({
    recipient_id: vol.volunteer_id,
    sender_id: userId,
    related_id: r._id,
    related_type: 'skill_request',
    notification_type: 'mentor_selected',
    message: `${learner?.name ?? 'A student'} chose you as their mentor for ${(r.skill_id as any)?.skill_name ?? 'a skill'}.`,
  })
  return { request_id: r.id, mentor_id: vol.volunteer_id, conversation_id: conv.id }
}

export async function cancelRequest(userId: string, id: string) {
  assertId(id, 'Request')
  const r = await SkillRequest.findById(id)
  if (!r || String(r.learner_id) !== userId) throw notFound('Request not found.')
  if (r.status !== 'open' && r.status !== 'mentor_selected') throw invalidState('This request can no longer be cancelled.')
  const mentorId = r.selected_mentor_id
  r.status = 'cancelled'
  await r.save()
  await Session.updateMany({ request_id: r._id, status: 'scheduled' }, { status: 'cancelled' })
  if (mentorId) {
    await notify({
      recipient_id: mentorId,
      sender_id: userId,
      related_id: r._id,
      related_type: 'skill_request',
      notification_type: 'request_cancelled',
      message: 'The learner cancelled the skill request.',
    })
  }
}
