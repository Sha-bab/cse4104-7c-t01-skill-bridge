import { Types } from 'mongoose'
import { AccountStatus, FacultyProfile, Profile, Resource, User } from '../../models'
import { notify } from '../notifications/notifications.service'
import { forbidden, invalidState, notFound } from '../../utils/errors'
import { getPagination } from '../../utils/pagination'
import { escapeRegex } from '../../utils/search'

const REVIEWABLE_ROLES = ['student', 'faculty']
const DEPT_FIELDS = 'department_name department_code'

const assertId = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw notFound('User not found.')
}

// ---------- dashboard (FR-47) ----------
export async function dashboard() {
  const [pending, students, faculty, suspended, blocked, pendingNotes] = await Promise.all([
    User.countDocuments({ role: { $in: REVIEWABLE_ROLES }, is_email_verified: true, verification_status: 'pending' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'faculty' }),
    User.countDocuments({ account_status: 'suspended' }),
    User.countDocuments({ account_status: 'blocked' }),
    Resource.countDocuments({ approval_status: 'pending' }),
  ])
  return {
    pending_verifications: pending,
    pending_notes: pendingNotes,
    users: { students, faculty, suspended, blocked },
  }
}

// ---------- ID verification queue (FR-G01) ----------
export async function listPendingVerifications(query: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(query)
  const filter = { role: { $in: REVIEWABLE_ROLES }, is_email_verified: true, verification_status: 'pending' }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ created_at: 1 }).skip(skip).limit(limit).select('name email institutional_id role created_at'),
    User.countDocuments(filter),
  ])
  const ids = users.map((u) => u._id)
  const [profiles, facultyProfiles] = await Promise.all([
    Profile.find({ user_id: { $in: ids } }).populate('department_id', DEPT_FIELDS).lean(),
    FacultyProfile.find({ user_id: { $in: ids } }).populate('department_id', DEPT_FIELDS).lean(),
  ])
  const byUser = new Map<string, any>()
  for (const p of [...profiles, ...facultyProfiles] as any[]) byUser.set(String(p.user_id), p)

  const items = users.map((u) => {
    const p = byUser.get(u.id) ?? {}
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      institutional_id: u.institutional_id,
      role: u.role,
      submitted_at: u.created_at,
      department: p.department_id ?? null,
      semester: p.semester,
      section: p.section,
      expertise: p.expertise,
      achievements: p.achievements,
    }
  })
  return { items, meta: { page, limit, total } }
}

async function getReviewable(userId: string) {
  assertId(userId)
  const user = await User.findOne({ _id: userId, role: { $in: REVIEWABLE_ROLES } })
  if (!user) throw notFound('User not found.')
  // BR: email_verified -> verified | rejected (only from pending)
  if (!user.is_email_verified || user.verification_status !== 'pending') {
    throw invalidState('This account is not waiting for ID verification.')
  }
  return user
}

export async function approveVerification(userId: string) {
  const user = await getReviewable(userId)
  user.verification_status = 'verified'
  user.verification_reject_reason = undefined
  await user.save()
  await notify({
    recipient_id: user._id,
    related_id: user._id,
    related_type: 'system',
    notification_type: 'verification_approved',
    message: 'Your institutional ID was approved. You now have full access.',
  })
}

export async function rejectVerification(userId: string, reason: string) {
  const user = await getReviewable(userId)
  user.verification_status = 'rejected'
  user.verification_reject_reason = reason
  await user.save()
  await notify({
    recipient_id: user._id,
    related_id: user._id,
    related_type: 'system',
    notification_type: 'verification_rejected',
    message: `Your institutional ID verification was rejected: ${reason}`,
  })
}

// ---------- user management (FR-48) ----------
export async function listUsers(query: {
  page?: string
  limit?: string
  role?: string
  account_status?: string
  verification_status?: string
  q?: string
}) {
  const { page, limit, skip } = getPagination(query)
  const filter: Record<string, unknown> = { role: { $in: REVIEWABLE_ROLES } }
  if (query.role) filter.role = query.role
  if (query.account_status) filter.account_status = query.account_status
  if (query.verification_status) filter.verification_status = query.verification_status
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i')
    filter.$or = [{ name: rx }, { email: rx }, { institutional_id: rx }]
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ])
  return { items, meta: { page, limit, total } }
}

export async function getUser(userId: string) {
  assertId(userId)
  const user = await User.findById(userId)
  if (!user) throw notFound('User not found.')
  const profile =
    user.role === 'faculty'
      ? await FacultyProfile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS)
      : await Profile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS)
  return { user, profile }
}

// BR 8.2: active -> suspended|blocked, suspended -> active|blocked, blocked -> active
const ALLOWED: Record<string, string[]> = {
  active: ['suspended', 'blocked'],
  suspended: ['active', 'blocked'],
  blocked: ['active'],
}

export async function setAccountStatus(
  adminId: string,
  targetId: string,
  status: 'active' | 'suspended' | 'blocked',
  reason?: string,
) {
  assertId(targetId)
  if (targetId === adminId) throw forbidden('You cannot change your own account.')
  const user = await User.findById(targetId)
  if (!user) throw notFound('User not found.')
  if (user.role === 'admin') throw forbidden('Admin accounts cannot be changed here.')
  if (!ALLOWED[user.account_status]?.includes(status)) {
    throw invalidState(`Cannot change an account from ${user.account_status} to ${status}.`)
  }
  user.account_status = status as AccountStatus
  user.restriction_reason = status === 'active' ? undefined : reason
  await user.save()
  if (status !== 'active') {
    await User.updateOne({ _id: user._id }, { $unset: { refresh_token_hash: 1 } }) // end their session
  }
  await notify({
    recipient_id: user._id,
    sender_id: adminId,
    related_id: user._id,
    related_type: 'system',
    notification_type: 'account_status',
    message: status === 'active' ? 'Your account was reinstated.' : `Your account was ${status}: ${reason}`,
  })
  return user
}
