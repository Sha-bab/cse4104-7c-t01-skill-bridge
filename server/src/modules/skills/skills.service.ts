import { Skill, UserSkill } from '../../models'
import { badRequest } from '../../utils/errors'
import { escapeRegex } from '../../utils/search'
import mongoose from 'mongoose'

export const listSkills = (q?: string) =>
  Skill.find(q ? { skill_name: new RegExp(escapeRegex(q), 'i') } : {})
    .sort({ skill_name: 1 })
    .limit(50)

// Returns the existing skill if the name already exists (case-insensitive)
export async function createSkill(name: string, category?: string) {
  const existing = await Skill.findOne({ skill_name: new RegExp(`^${escapeRegex(name)}$`, 'i') })
  if (existing) return { skill: existing, created: false }
  const skill = await Skill.create({ skill_name: name, category: category ?? 'Other' })
  return { skill, created: true }
}

export async function getMySkills(userId: string) {
  const rows: any[] = await UserSkill.find({ user_id: userId }).populate('skill_id', 'skill_name category').lean()
  return rows
    .filter((r) => r.skill_id)
    .map((r) => ({
      skill_id: r.skill_id._id,
      skill_name: r.skill_id.skill_name,
      category: r.skill_id.category,
      skill_type: r.skill_type,
      proficiency_level: r.proficiency_level,
    }))
}

export async function setMySkills(
  userId: string,
  items: { skill_id: string; skill_type: 'offered' | 'wanted'; proficiency_level: string }[],
) {
  const keys = new Set(items.map((i) => `${i.skill_id}:${i.skill_type}`))
  if (keys.size !== items.length) throw badRequest('Duplicate skills in the list.')
  const ids = [...new Set(items.map((i) => i.skill_id))]
  if ((await Skill.countDocuments({ _id: { $in: ids } })) !== ids.length) throw badRequest('Unknown skill in the list.')

  const session = await mongoose.startSession()
  try {
    session.startTransaction()
    await UserSkill.deleteMany({ user_id: userId }, { session })
    if (items.length > 0) {
      await UserSkill.insertMany(items.map((i) => ({ ...i, user_id: userId })), { session })
    }
    await session.commitTransaction()
  } catch (err) {
    await session.abortTransaction()
    throw err
  } finally {
    session.endSession()
  }
  return getMySkills(userId)
}
