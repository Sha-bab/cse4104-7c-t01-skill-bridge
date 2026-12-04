import { Types } from 'mongoose'
import { FacultyProfile, Profile, SessionReview, User, UserSkill } from '../../models'
import { publicUser } from '../auth/auth.service'
import { notFound, unauthenticated } from '../../utils/errors'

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
