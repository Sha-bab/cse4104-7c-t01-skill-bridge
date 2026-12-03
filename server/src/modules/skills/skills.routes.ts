import { Router } from 'express'
import { authenticate, requireRole } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { createSkillSchema, listSkillsQuery, putMySkillsSchema } from './skills.schemas'
import { createSkill, getMySkills, listSkills, setMySkills } from './skills.service'

// /skills  (catalogue). Not gated by requireVerified so a pending student can fill in their profile.
const skillsRouter = Router()
skillsRouter.use(authenticate, requireRole('student', 'faculty'))

skillsRouter.get(
  '/',
  validate({ query: listSkillsQuery }),
  asyncHandler(async (_req, res) => ok(res, await listSkills(res.locals.query.q))),
)

skillsRouter.post(
  '/',
  requireRole('student'),
  validate({ body: createSkillSchema }),
  asyncHandler(async (req, res) => {
    const { skill, created: isNew } = await createSkill(req.body.skill_name, req.body.category)
    isNew ? created(res, skill) : ok(res, skill)
  }),
)

// /users/me/skills  (students only). Mounted before /users in app.ts.
export const mySkillsRouter = Router()
mySkillsRouter.use(authenticate, requireRole('student'))

mySkillsRouter.get('/', asyncHandler(async (req, res) => ok(res, await getMySkills(req.auth!.id))))
mySkillsRouter.put(
  '/',
  validate({ body: putMySkillsSchema }),
  asyncHandler(async (req, res) => ok(res, await setMySkills(req.auth!.id, req.body.skills))),
)

export default skillsRouter
