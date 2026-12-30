import { Types } from 'mongoose'
import { FacultyProfile, Notification, Profile, Resource, Session, SessionReview, SkillRequest, User, UserSkill } from '../../models'
import { deleteFile, openFile, putFile } from '../../lib/storage'
import { assertImageSignature, safeFileName } from '../../middleware/upload'
import { publicUser } from '../auth/auth.service'
import { badRequest, notFound, unauthenticated } from '../../utils/errors'

const DEPT_FIELDS = 'department_name department_code'

// Own account: may include email / institutional ID (it is the user's own data)
export async function getMe(userId: string) {
  const user = await User.findById(userId)
  if (!user) throw unauthenticated()
  const profile =
    user.role === 'faculty'
      ? await FacultyProfile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS)
      : await Profile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS)
  return {
    user: {
      ...publicUser(user),
      institutional_id: user.institutional_id,
      verification_reject_reason: user.verification_status === 'rejected' ? user.verification_reject_reason : undefined,
    },
    profile,
  }
}

export async function updateMe(userId: string, role: string, body: Record<string, any>) {
  const { name, ...rest } = body
  if (name) await User.updateOne({ _id: userId }, { name })
  if (Object.keys(rest).length > 0) {
    if (role === 'faculty') await FacultyProfile.updateOne({ user_id: userId }, { $set: rest })
    else await Profile.updateOne({ user_id: userId }, { $set: rest })
  }
  return getMe(userId)
}

// Public profile: explicit whitelist so email / institutional ID can never leak (NFR-18, BR-P01)
export async function getPublicProfile(id: string) {
  if (!Types.ObjectId.isValid(id)) throw notFound('User not found.')
  const user = await User.findOne({
    _id: id,
    role: { $in: ['student', 'faculty'] },
    verification_status: 'verified',
    account_status: 'active',
  }).select('name role')
  if (!user) throw notFound('User not found.')

  const p: any =
    user.role === 'faculty'
      ? await FacultyProfile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS).lean()
      : await Profile.findOne({ user_id: user._id }).populate('department_id', DEPT_FIELDS).lean()

  const skillRows: any[] = await UserSkill.find({ user_id: user._id }).populate('skill_id', 'skill_name category').lean()
  const skills = skillRows
    .filter((s) => s.skill_id)
    .map((s) => ({
      skill_id: s.skill_id._id,
      skill_name: s.skill_id.skill_name,
      category: s.skill_id.category,
      skill_type: s.skill_type,
      proficiency_level: s.proficiency_level,
    }))

  // BR-S10: mentor rating = average and count of session reviews (computed, not stored)
  const [agg] = await SessionReview.aggregate([
    { $match: { mentor_id: user._id } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ])
  const mentor_rating = { average: agg ? Math.round(agg.avg * 10) / 10 : null, count: agg?.count ?? 0 }

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    department: p?.department_id ?? null,
    profile_picture: p?.profile_picture,
    bio: p?.bio,
    semester: p?.semester,
    section: p?.section,
    expertise: p?.expertise,
    achievements: p?.achievements,
    skills,
    mentor_rating,
  }
}

function extractAvatarKey(url?: string): string | null {
  const match = url?.match(/[?&]v=([a-f0-9]{24})/i)
  return match ? match[1] : null
}

export async function updateAvatar(userId: string, role: string, file: Express.Multer.File | undefined) {
  if (!file) throw badRequest('An image file is required (field name: file).')
  const mime = assertImageSignature(file.buffer)
  const key = await putFile(file.buffer, safeFileName(file.originalname), mime)
  const url = `/api/v1/users/${userId}/avatar?v=${key}`

  const existing =
    role === 'faculty'
      ? await FacultyProfile.findOne({ user_id: userId }).select('profile_picture')
      : await Profile.findOne({ user_id: userId }).select('profile_picture')
  const oldKey = extractAvatarKey(existing?.profile_picture)

  if (role === 'faculty') {
    await FacultyProfile.updateOne({ user_id: userId }, { $set: { profile_picture: url } })
  } else {
    await Profile.updateOne({ user_id: userId }, { $set: { profile_picture: url } })
  }
  if (oldKey && oldKey !== key) {
    deleteFile(oldKey).catch(() => {})
  }
  return { profile_picture: url }
}

export async function getAvatar(id: string) {
  if (!Types.ObjectId.isValid(id)) throw notFound('Avatar not found.')
  const user = await User.findById(id).select('role')
  if (!user) throw notFound('Avatar not found.')
  const p =
    user.role === 'faculty'
      ? await FacultyProfile.findOne({ user_id: user._id }).select('profile_picture').lean()
      : await Profile.findOne({ user_id: user._id }).select('profile_picture').lean()
  const key = extractAvatarKey(p?.profile_picture)
  if (!key) throw notFound('Avatar not found.')
  return { stream: openFile(key) }
}

export async function getMyDashboard(userId: string, role: string) {
  const [totalNotes, approvedNotes, pendingNotes, rejectedNotes, recentNotes, unreadCount, recentNotifs] =
    await Promise.all([
      Resource.countDocuments({ uploader_id: userId }),
      Resource.countDocuments({ uploader_id: userId, approval_status: 'approved' }),
      Resource.countDocuments({ uploader_id: userId, approval_status: 'pending' }),
      Resource.countDocuments({ uploader_id: userId, approval_status: 'rejected' }),
      Resource.find({ uploader_id: userId })
        .sort({ created_at: -1 })
        .limit(5)
        .select('title approval_status rejection_reason index_status created_at'),
      Notification.countDocuments({ recipient_id: userId, is_read: false }),
      Notification.find({ recipient_id: userId }).sort({ created_at: -1 }).limit(5),
    ])

  let skill_requests = undefined
  let upcoming_sessions = undefined
  if (role === 'student') {
    const [openReqs, activeReqs, completedReqs, recentReqs, sessions] = await Promise.all([
      SkillRequest.countDocuments({ learner_id: userId, status: 'open' }),
      SkillRequest.countDocuments({ learner_id: userId, status: 'mentor_selected' }),
      SkillRequest.countDocuments({ learner_id: userId, status: 'completed' }),
      SkillRequest.find({ learner_id: userId })
        .sort({ created_at: -1 })
        .limit(5)
        .populate('skill_id', 'skill_name')
        .select('skill_id topic_description status created_at'),
      Session.find({ $or: [{ learner_id: userId }, { mentor_id: userId }], status: 'scheduled' })
        .sort({ scheduled_at: 1 })
        .limit(5)
        .populate('learner_id', 'name')
        .populate('mentor_id', 'name'),
    ])
    skill_requests = { open: openReqs, mentor_selected: activeReqs, completed: completedReqs, recent: recentReqs }
    upcoming_sessions = sessions
  }

  return {
    resources: {
      total: totalNotes,
      approved: approvedNotes,
      pending: pendingNotes,
      rejected: rejectedNotes,
      recent: recentNotes,
    },
    ...(skill_requests ? { skill_requests, upcoming_sessions } : {}),
    notifications: { unread_count: unreadCount, recent: recentNotifs },
  }
}
