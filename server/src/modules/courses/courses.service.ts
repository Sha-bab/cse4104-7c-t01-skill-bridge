import { Course, CourseFaculty, Department, User } from '../../models'
import { badRequest, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { getPagination } from '../../utils/pagination'
import { escapeRegex } from '../../utils/search'

const DEPT = 'department_name department_code'

export const listDepartments = () => Department.find().sort({ department_code: 1 })

export async function listCourses(q: {
  department_id?: string
  semester?: string
  q?: string
  page?: string
  limit?: string
}) {
  const { page, limit, skip } = getPagination(q)
  const filter: Record<string, unknown> = {}
  if (q.department_id) filter.department_id = q.department_id
  if (q.semester) filter.semester = q.semester
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    filter.$or = [{ course_code: rx }, { course_name: rx }]
  }
  const [items, total] = await Promise.all([
    Course.find(filter).sort({ course_code: 1 }).skip(skip).limit(limit).populate('department_id', DEPT),
    Course.countDocuments(filter),
  ])
  return { items, meta: { page, limit, total } }
}

export async function getCourse(id: string) {
  assertId(id, 'Course')
  const course = await Course.findById(id).populate('department_id', DEPT)
  if (!course) throw notFound('Course not found.')
  const links = await CourseFaculty.find({ course_id: course._id }).populate('faculty_id', 'name')
  const teachers = links
    .filter((l) => l.faculty_id)
    .map((l) => ({ id: (l.faculty_id as any)._id, name: (l.faculty_id as any).name }))
  return { course, teachers }
}

// ---------- admin ----------
export async function createCourse(data: {
  department_id: string
  course_code: string
  course_name: string
  semester?: string
}) {
  if (!(await Department.exists({ _id: data.department_id }))) throw badRequest('Unknown department.')
  return Course.create(data) // duplicate course_code -> 409 via error handler
}

export async function updateCourse(id: string, data: Record<string, unknown>) {
  assertId(id, 'Course')
  if (data.department_id && !(await Department.exists({ _id: data.department_id }))) {
    throw badRequest('Unknown department.')
  }
  const course = await Course.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true })
  if (!course) throw notFound('Course not found.')
  return course
}

// A "teacher" is a verified faculty account linked to the course.
export async function addTeacher(courseId: string, facultyId: string) {
  assertId(courseId, 'Course')
  if (!(await Course.exists({ _id: courseId }))) throw notFound('Course not found.')
  const faculty = await User.exists({ _id: facultyId, role: 'faculty', verification_status: 'verified' })
  if (!faculty) throw badRequest('Faculty member not found or not verified yet.')
  return CourseFaculty.create({ course_id: courseId, faculty_id: facultyId }) // duplicate -> 409
}

export async function removeTeacher(courseId: string, facultyId: string) {
  assertId(courseId, 'Course')
  assertId(facultyId, 'Teacher')
  const r = await CourseFaculty.deleteOne({ course_id: courseId, faculty_id: facultyId })
  if (r.deletedCount === 0) throw notFound('That teacher is not assigned to this course.')
}
