import { Types } from 'mongoose'
import { Course, CourseFaculty, Resource, ResourceReview } from '../../models'
import { deleteFile, openFile, putFile } from '../../lib/storage'
import { assertPdfSignature, safeFileName } from '../../middleware/upload'
import { badRequest, forbidden, invalidState, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { getPagination } from '../../utils/pagination'
import { escapeRegex } from '../../utils/search'
import { indexResource } from '../ai/ai.indexing'
import { notify } from '../notifications/notifications.service'

const POPULATE = [
  { path: 'course_id', select: 'course_code course_name semester' },
  { path: 'faculty_id', select: 'name' },
  { path: 'uploader_id', select: 'name role' },
]

// ---------- upload (UC-05) ----------
export async function createResource(
  uploaderId: string,
  file: Express.Multer.File | undefined,
  body: { title: string; description?: string; course_id: string; faculty_id?: string; section?: string },
) {
  if (!file) throw badRequest('A PDF file is required (field name: file).')
  assertPdfSignature(file.buffer)

  const course = await Course.findById(body.course_id)
  if (!course) throw badRequest('Unknown course.')
  if (body.faculty_id && !(await CourseFaculty.exists({ course_id: course._id, faculty_id: body.faculty_id }))) {
    throw badRequest('That teacher is not assigned to this course.')
  }

  const _id = new Types.ObjectId()
  const key = await putFile(file.buffer, safeFileName(file.originalname), 'application/pdf')
  try {
    return await Resource.create({
      _id,
      uploader_id: uploaderId,
      course_id: course._id,
      faculty_id: body.faculty_id,
      title: body.title,
      description: body.description,
      section: body.section,
      semester: course.semester,
      file_url: `/api/v1/resources/${_id}/download`,
      storage_key: key,
      original_name: safeFileName(file.originalname),
      resource_type: 'pdf',
      mime_type: 'application/pdf',
      file_size: file.size,
      approval_status: 'pending', // BR-R01
      index_status: 'not_indexed',
    })
  } catch (err) {
    await deleteFile(key)
    throw err
  }
}

// ---------- library (UC-07) ----------
export async function listApproved(q: Record<string, string | undefined>) {
  const { page, limit, skip } = getPagination(q)
  const filter: Record<string, unknown> = { approval_status: 'approved' } // BR-R02

  if (q.course_id || q.course_code || q.department_id) {
    const courseFilter: Record<string, unknown> = {}
    if (q.course_id) courseFilter._id = q.course_id
    if (q.course_code) courseFilter.course_code = q.course_code.toUpperCase()
    if (q.department_id) courseFilter.department_id = q.department_id
    filter.course_id = { $in: await Course.find(courseFilter).distinct('_id') }
  }
  if (q.faculty_id) filter.faculty_id = q.faculty_id
  if (q.semester) filter.semester = q.semester
  if (q.section) filter.section = q.section
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    filter.$or = [{ title: rx }, { description: rx }]
  }

  const sort: Record<string, 1 | -1> =
    q.sort === 'rating' ? { average_rating: -1, review_count: -1, created_at: -1 } : { created_at: -1 }

  const [items, total] = await Promise.all([
    Resource.find(filter).sort(sort).skip(skip).limit(limit).populate(POPULATE),
    Resource.countDocuments(filter),
  ])
  return { items, meta: { page, limit, total } }
}

export async function listMine(userId: string, q: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter = { uploader_id: userId }
  const [items, total] = await Promise.all([
    Resource.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).populate(POPULATE),
    Resource.countDocuments(filter),
  ])
  return { items, meta: { page, limit, total } } // includes pending/rejected + rejection_reason
}

// Approved notes are visible to every verified user; others only to their owner
export async function getVisible(id: string, userId: string) {
  assertId(id, 'Note')
  const r = await Resource.findById(id)
  if (!r || (r.approval_status !== 'approved' && String(r.uploader_id) !== userId)) throw notFound('Note not found.')
  await r.populate(POPULATE)
  return r
}

export async function getDownload(id: string, userId: string) {
  assertId(id, 'Note')
  const r = await Resource.findById(id)
  if (!r || !r.storage_key || (r.approval_status !== 'approved' && String(r.uploader_id) !== userId)) {
    throw notFound('Note not found.')
  }
  return { stream: openFile(r.storage_key), filename: r.original_name ?? 'note.pdf' }
}

// ---------- reviews (BR-R10, DEC-01) ----------
export async function listReviews(resourceId: string, q: { page?: string; limit?: string }) {
  assertId(resourceId, 'Note')
  const r = await Resource.findOne({ _id: resourceId, approval_status: 'approved' })
  if (!r) throw notFound('Note not found.')
  const { page, limit, skip } = getPagination(q)
  const [items, total] = await Promise.all([
    ResourceReview.find({ resource_id: r._id })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reviewer_id', 'name'),
    ResourceReview.countDocuments({ resource_id: r._id }),
  ])
  return { items, meta: { page, limit, total, average_rating: r.average_rating, review_count: r.review_count } }
}

export async function upsertReview(
  userId: string,
  resourceId: string,
  body: { star_value: number; review_text?: string },
) {
  assertId(resourceId, 'Note')
  const r = await Resource.findById(resourceId)
  if (!r) throw notFound('Note not found.')
  if (r.approval_status !== 'approved') throw invalidState('Only approved notes can be reviewed.')
  if (String(r.uploader_id) === userId) throw forbidden('You cannot review your own note.')

  const review = await ResourceReview.findOneAndUpdate(
    { resource_id: r._id, reviewer_id: userId },
    { $set: { star_value: body.star_value, review_text: body.review_text ?? '' } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  )

  const [agg] = await ResourceReview.aggregate([
    { $match: { resource_id: r._id } },
    { $group: { _id: null, avg: { $avg: '$star_value' }, count: { $sum: 1 } } },
  ])
  r.average_rating = Math.round((agg?.avg ?? 0) * 10) / 10
  r.review_count = agg?.count ?? 0
  await r.save()
  return { review, average_rating: r.average_rating, review_count: r.review_count }
}

// ---------- admin approval (UC-06) ----------
export async function listPending(q: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter = { approval_status: 'pending' }
  const [items, total] = await Promise.all([
    Resource.find(filter).sort({ created_at: 1 }).skip(skip).limit(limit).populate(POPULATE),
    Resource.countDocuments(filter),
  ])
  return { items, meta: { page, limit, total } }
}

export async function getAnyFile(id: string) {
  assertId(id, 'Note')
  const r = await Resource.findById(id)
  if (!r || !r.storage_key) throw notFound('Note not found.')
  return { stream: openFile(r.storage_key), filename: r.original_name ?? 'note.pdf' }
}

async function getPending(id: string) {
  assertId(id, 'Note')
  const r = await Resource.findById(id)
  if (!r) throw notFound('Note not found.')
  if (r.approval_status !== 'pending') throw invalidState('This note has already been reviewed.')
  return r
}

export async function approveResource(adminId: string, id: string) {
  const r = await getPending(id)
  r.approval_status = 'approved'
  r.rejection_reason = undefined
  r.reviewed_by = adminId as any
  r.reviewed_at = new Date()
  r.index_status = 'pending'
  await r.save()
  indexResource(String(r._id)).catch(console.error) // background: extract -> chunk -> embed (BR-R02, UC-06)
  await notify({
    recipient_id: r.uploader_id,
    sender_id: adminId,
    related_id: r._id,
    related_type: 'resource',
    notification_type: 'resource_approved',
    message: `Your note "${r.title}" was approved and is now in the library.`,
  })
  return r
}

export async function rejectResource(adminId: string, id: string, reason: string) {
  const r = await getPending(id)
  r.approval_status = 'rejected'
  r.rejection_reason = reason
  r.reviewed_by = adminId as any
  r.reviewed_at = new Date()
  await r.save()
  await notify({
    recipient_id: r.uploader_id,
    sender_id: adminId,
    related_id: r._id,
    related_type: 'resource',
    notification_type: 'resource_rejected',
    message: `Your note "${r.title}" was rejected: ${reason}`,
  })
  return r
}

// Re-run indexing for one approved note (e.g. after fixing the Gemini key)
export async function reindexResource(id: string) {
  assertId(id, 'Note')
  const r = await Resource.findById(id)
  if (!r) throw notFound('Note not found.')
  if (r.approval_status !== 'approved') throw invalidState('Only approved notes can be indexed.')
  await Resource.updateOne({ _id: r._id }, { index_status: 'pending', $unset: { index_error: 1 } })
  indexResource(String(r._id)).catch(console.error)
  return { message: 'Indexing started.' }
}

// Re-run indexing for every approved note that is not indexed yet (one at a time, in the background)
export async function reindexAll() {
  const ids = await Resource.find({ approval_status: 'approved', index_status: { $in: ['not_indexed', 'failed'] } }).distinct('_id')
  ;(async () => {
    for (const id of ids) await indexResource(String(id))
  })().catch(console.error)
  return { message: `Indexing started for ${ids.length} note(s).` }
}
