import { Router } from 'express'
import { authenticate, requireRole, requireVerified } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { addTeacherSchema, createCourseSchema, listCoursesQuery, updateCourseSchema } from './courses.schemas'
import {
  addTeacher,
  createCourse,
  getCourse,
  listCourses,
  listDepartments,
  removeTeacher,
  updateCourse,
} from './courses.service'

// GET /departments is public: the registration form needs it
export const departmentsRouter = Router()
departmentsRouter.get('/', asyncHandler(async (_req, res) => ok(res, await listDepartments())))

// /courses (student/faculty/admin, verified)
const router = Router()
router.use(authenticate, requireRole('student', 'faculty', 'admin'), requireVerified)

router.get(
  '/',
  validate({ query: listCoursesQuery }),
  asyncHandler(async (_req, res) => {
    const { items, meta } = await listCourses(res.locals.query)
    ok(res, items, meta)
  }),
)
router.get('/:id', asyncHandler(async (req, res) => ok(res, await getCourse(req.params.id))))

// /admin/courses (mounted inside the admin router, which already checks the admin token)
export const adminCoursesRouter = Router()

adminCoursesRouter.post(
  '/',
  validate({ body: createCourseSchema }),
  asyncHandler(async (req, res) => created(res, await createCourse(req.body))),
)
adminCoursesRouter.patch(
  '/:id',
  validate({ body: updateCourseSchema }),
  asyncHandler(async (req, res) => ok(res, await updateCourse(req.params.id, req.body))),
)
adminCoursesRouter.post(
  '/:id/teachers',
  validate({ body: addTeacherSchema }),
  asyncHandler(async (req, res) => created(res, await addTeacher(req.params.id, req.body.faculty_id))),
)
adminCoursesRouter.delete(
  '/:id/teachers/:facultyId',
  asyncHandler(async (req, res) => {
    await removeTeacher(req.params.id, req.params.facultyId)
    ok(res, { message: 'Teacher removed from course.' })
  }),
)

export default router
