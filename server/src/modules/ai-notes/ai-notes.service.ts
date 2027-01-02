import crypto from 'crypto'
import { Types } from 'mongoose'
import { env } from '../../config/env'
import { deleteFile, openFile, putFile } from '../../lib/storage'
import { assertPdfSignature, safeFileName } from '../../middleware/upload'
import {
  AiCache,
  AiDetailLevel,
  AiLanguage,
  AiNote,
  AiUsage,
  Resource,
} from '../../models'
import { AppError, badRequest, forbidden, invalidState, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { extractPdfText } from '../ai/ai.indexing'
import { buildStudyPdf } from './ai-notes.pdf'
import {
  AI_USER_PROMPTS,
  buildLanguageDetailHint,
  cleanAiText,
  extractJsonCandidate,
  generateWithFallback,
} from './ai-notes.provider'
import {
  ExplainSectionInput,
  QuizInput,
  QuizQuestion,
  quizPayloadSchema,
  SaveAiNoteInput,
  StudyNotesInput,
  SummarizeInput,
} from './ai-notes.schemas'

const MAX_AI_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const MAX_SOURCE_CHARS = 50_000

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex')
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10)
}

function capSourceText(text: string): string {
  const clean = text.trim()
  if (clean.length <= MAX_SOURCE_CHARS) return clean
  return clean.slice(0, MAX_SOURCE_CHARS)
}

/**
 * Splits study material into logical sections so the user can explain one section per click.
 */
export function splitIntoSections(
  text: string,
): Array<{ heading: string; content: string }> {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  if (!normalized) return []

  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b.length >= 3)

  const sections: Array<{ heading: string; content: string }> = []
  let buffer = ''
  let currentHeading = 'Section 1'

  for (const block of blocks) {
    const isHeading =
      /^#{1,3}\s+/.test(block) ||
      (/^[A-Z0-9][^\n]{2,80}$/.test(block) && !block.includes('. '))

    if (isHeading && buffer.length >= 40) {
      sections.push({ heading: currentHeading, content: buffer.trim() })
      currentHeading = block.replace(/^#{1,3}\s+/, '').trim()
      buffer = ''
      continue
    }

    if (isHeading && !buffer) {
      currentHeading = block.replace(/^#{1,3}\s+/, '').trim()
      continue
    }

    buffer = buffer ? `${buffer}\n\n${block}` : block
    if (buffer.length >= 1800) {
      sections.push({ heading: currentHeading, content: buffer.trim() })
      currentHeading = `Section ${sections.length + 1}`
      buffer = ''
    }
  }

  if (buffer.trim()) {
    sections.push({ heading: currentHeading, content: buffer.trim() })
  }

  return sections.slice(0, 30)
}

async function readStreamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const parts: Buffer[] = []
  for await (const chunk of stream) {
    parts.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(parts)
}

async function enforceAndIncrementDailyQuota(userId: string): Promise<{
  used: number
  limit: number
  remaining: number
}> {
  const day = todayUtc()
  const limit = env.AI_DAILY_LIMIT

  const existing = await AiUsage.findOne({ user_id: userId, day })
  if (existing && existing.count >= limit) {
    throw new AppError(
      429,
      'RATE_LIMITED',
      `Daily AI limit reached (${limit} requests/day). Cached results are still free; try again tomorrow.`,
    )
  }

  const updated = await AiUsage.findOneAndUpdate(
    { user_id: userId, day },
    { $inc: { count: 1 } },
    { new: true, upsert: true },
  )

  return {
    used: updated.count,
    limit,
    remaining: Math.max(0, limit - updated.count),
  }
}

export async function getDailyQuota(userId: string) {
  const day = todayUtc()
  const usage = await AiUsage.findOne({ user_id: userId, day }).lean()
  const used = usage?.count ?? 0
  return {
    day,
    used,
    limit: env.AI_DAILY_LIMIT,
    remaining: Math.max(0, env.AI_DAILY_LIMIT - used),
  }
}

async function readCache<T>(cacheKey: string): Promise<{
  data: T
  provider: string
  model: string
} | null> {
  const hit = await AiCache.findOne({
    cache_key: cacheKey,
    expires_at: { $gt: new Date() },
  }).lean()
  if (!hit) return null
  try {
    return {
      data: JSON.parse(hit.result_json) as T,
      provider: hit.provider,
      model: hit.model_name,
    }
  } catch {
    return null
  }
}

async function writeCache(params: {
  cacheKey: string
  action: 'notes' | 'summary' | 'explain' | 'quiz'
  language: AiLanguage
  detailLevel: AiDetailLevel
  provider: string
  model: string
  data: unknown
}): Promise<void> {
  await AiCache.findOneAndUpdate(
    { cache_key: params.cacheKey },
    {
      $set: {
        action: params.action,
        language: params.language,
        detail_level: params.detailLevel,
        provider: params.provider,
        model_name: params.model,
        result_json: JSON.stringify(params.data),
        expires_at: new Date(Date.now() + CACHE_TTL_MS),
      },
    },
    { upsert: true },
  )
}

/**
 * Extracts study text from an uploaded PDF/.txt (max 5 MB), pasted text,
 * or one of the authenticated user's own uploaded Resources (read-only).
 */
export async function extractSourceText(
  userId: string,
  input: {
    source_text?: string
    source_resource_id?: string
    source_ai_note_id?: string
    title?: string
  },
  file?: Express.Multer.File,
) {
  let text = ''
  let title = input.title?.trim() || 'Study Material'
  let sourceType: 'pdf' | 'txt' | 'paste' | 'my_note' = 'paste'
  let sourceResourceId: string | undefined

  if (file) {
    if (file.size > MAX_AI_UPLOAD_BYTES) {
      throw badRequest('File size must be 5 MB or less.')
    }
    const lowerName = file.originalname.toLowerCase()
    const isPdf =
      file.mimetype === 'application/pdf' || lowerName.endsWith('.pdf')
    const isTxt =
      file.mimetype === 'text/plain' || lowerName.endsWith('.txt')

    if (!isPdf && !isTxt) {
      throw badRequest('Only PDF and .txt files are allowed.')
    }

    title =
      input.title?.trim() ||
      file.originalname.replace(/\.(pdf|txt)$/i, '').slice(0, 200) ||
      'Uploaded Note'

    if (isPdf) {
      assertPdfSignature(file.buffer)
      sourceType = 'pdf'
      text = await extractPdfText(file.buffer)
      if (!text || text.trim().length < 20) {
        throw invalidState(
          'No readable text found in this PDF. Scanned/image-only PDFs without selectable text are not supported.',
        )
      }
    } else {
      sourceType = 'txt'
      text = file.buffer.toString('utf8').trim()
      if (text.length < 20) {
        throw badRequest('The uploaded .txt file is empty or too short.')
      }
    }
  } else if (input.source_resource_id) {
    assertId(input.source_resource_id, 'Note')
    const resource = await Resource.findOne({
      _id: input.source_resource_id,
      uploader_id: userId,
    }).lean()
    if (!resource) {
      throw notFound('Note not found or you do not own this note.')
    }
    if (!resource.storage_key) {
      throw invalidState('This note does not have a readable PDF file attached.')
    }
    sourceType = 'my_note'
    sourceResourceId = String(resource._id)
    title = resource.title
    const buffer = await readStreamToBuffer(openFile(resource.storage_key))
    text = await extractPdfText(buffer)
    if (!text || text.trim().length < 20) {
      throw invalidState(
        'No readable text found in this PDF. Scanned/image-only PDFs are not supported.',
      )
    }
  } else if (input.source_ai_note_id) {
    assertId(input.source_ai_note_id, 'AI note')
    const aiNote = await AiNote.findOne({
      _id: input.source_ai_note_id,
      owner_id: userId,
    })
      .select('+storage_key')
      .lean()
    if (!aiNote) {
      throw notFound('AI note not found or you do not own this note.')
    }
    if (!aiNote.storage_key) {
      throw invalidState('This AI note does not have a readable PDF attached.')
    }
    sourceType = 'my_note'
    title = aiNote.title
    const buffer = await readStreamToBuffer(openFile(aiNote.storage_key))
    text = await extractPdfText(buffer)
    if (!text || text.trim().length < 20) {
      throw invalidState(
        'No readable text found in this AI note PDF.',
      )
    }
  } else if (input.source_text) {
    text = input.source_text.trim()
    sourceType = 'paste'
  } else {
    throw badRequest(
      'Upload a PDF/.txt file (max 5 MB), paste text, or pick one of your own notes.',
    )
  }

  const capped = capSourceText(text)
  return {
    title,
    source_type: sourceType,
    source_resource_id: sourceResourceId,
    source_text: capped,
    source_hash: sha256(capped),
    char_count: capped.length,
    sections: splitIntoSections(capped),
  }
}

export async function generateStudyNotes(userId: string, input: StudyNotesInput) {
  const source = capSourceText(input.source_text)
  const cacheKey = sha256(`notes|${input.language}|${input.detail_level}|${source}`)
  const cached = await readCache<string>(cacheKey)
  if (cached) {
    return {
      result: cached.data,
      cached: true,
      provider: cached.provider,
      model: cached.model,
      quota: await getDailyQuota(userId),
    }
  }

  const quota = await enforceAndIncrementDailyQuota(userId)
  const prompt = `${AI_USER_PROMPTS.notes}\n${buildLanguageDetailHint(
    input.language,
    input.detail_level,
  )}\n\n<notes>\n${source}\n</notes>`

  const out = await generateWithFallback(prompt)
  const cleaned = cleanAiText(out.text)
  await writeCache({
    cacheKey,
    action: 'notes',
    language: input.language,
    detailLevel: input.detail_level,
    provider: out.provider,
    model: out.model,
    data: cleaned,
  })

  return {
    result: cleaned,
    cached: false,
    provider: out.provider,
    model: out.model,
    quota,
  }
}

export async function generateSummary(userId: string, input: SummarizeInput) {
  const source = capSourceText(input.source_text)
  const cacheKey = sha256(`summary|${input.language}|${input.detail_level}|${source}`)
  const cached = await readCache<string>(cacheKey)
  if (cached) {
    return {
      result: cached.data,
      cached: true,
      provider: cached.provider,
      model: cached.model,
      quota: await getDailyQuota(userId),
    }
  }

  const quota = await enforceAndIncrementDailyQuota(userId)
  const prompt = `${AI_USER_PROMPTS.summary}\n${buildLanguageDetailHint(
    input.language,
    input.detail_level,
  )}\n\n<notes>\n${source}\n</notes>`

  const out = await generateWithFallback(prompt)
  const cleaned = cleanAiText(out.text)
  await writeCache({
    cacheKey,
    action: 'summary',
    language: input.language,
    detailLevel: input.detail_level,
    provider: out.provider,
    model: out.model,
    data: cleaned,
  })

  return {
    result: cleaned,
    cached: false,
    provider: out.provider,
    model: out.model,
    quota,
  }
}

export async function explainSection(userId: string, input: ExplainSectionInput) {
  const section = capSourceText(input.section_text)
  const cacheKey = sha256(
    `explain|${input.language}|${input.detail_level}|${input.section_index}|${section}`,
  )
  const cached = await readCache<string>(cacheKey)
  if (cached) {
    return {
      result: cached.data,
      cached: true,
      provider: cached.provider,
      model: cached.model,
      quota: await getDailyQuota(userId),
    }
  }

  const quota = await enforceAndIncrementDailyQuota(userId)
  const titleLine = input.section_title ? `Section heading: ${input.section_title}\n` : ''
  const prompt = `${AI_USER_PROMPTS.explain}\n${buildLanguageDetailHint(
    input.language,
    input.detail_level,
  )}\n${titleLine}\n<notes>\n${section}\n</notes>`

  const out = await generateWithFallback(prompt)
  const cleaned = cleanAiText(out.text)
  await writeCache({
    cacheKey,
    action: 'explain',
    language: input.language,
    detailLevel: input.detail_level,
    provider: out.provider,
    model: out.model,
    data: cleaned,
  })

  return {
    result: cleaned,
    cached: false,
    provider: out.provider,
    model: out.model,
    quota,
  }
}

export async function generateQuiz(userId: string, input: QuizInput) {
  const source = capSourceText(input.source_text)
  const cacheKey = sha256(`quiz|${input.language}|${input.detail_level}|${source}`)
  const cached = await readCache<QuizQuestion[]>(cacheKey)
  if (cached) {
    return {
      questions: cached.data,
      cached: true,
      provider: cached.provider,
      model: cached.model,
      quota: await getDailyQuota(userId),
    }
  }

  const quota = await enforceAndIncrementDailyQuota(userId)
  const basePrompt = `${AI_USER_PROMPTS.quiz}\nReturn ONLY valid JSON array of 5 objects with keys: "question" (string), "options" (array of 4 strings), "answerIndex" (0-3 integer), "explanation" (string).\n${buildLanguageDetailHint(
    input.language,
    input.detail_level,
  )}\n\n<notes>\n${source}\n</notes>`

  let lastErr: unknown
  let lastProvider = 'unknown'
  let lastModel = 'unknown'

  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt =
      attempt === 0
        ? basePrompt
        : `${basePrompt}\n\nYour previous reply had invalid JSON format. Reply again with strictly 5 valid MCQ objects.`
    const out = await generateWithFallback(prompt, { jsonMode: true })
    lastProvider = out.provider
    lastModel = out.model
    try {
      const candidate = extractJsonCandidate(out.text)
      const questions = quizPayloadSchema.parse(candidate)
      await writeCache({
        cacheKey,
        action: 'quiz',
        language: input.language,
        detailLevel: input.detail_level,
        provider: out.provider,
        model: out.model,
        data: questions,
      })
      return {
        questions,
        cached: false,
        provider: out.provider,
        model: out.model,
        quota,
      }
    } catch (err) {
      lastErr = err
    }
  }

  console.error('[ai-notes] Quiz JSON validation failed:', lastErr, lastProvider, lastModel)
  throw new AppError(
    502,
    'AI_INVALID_RESPONSE',
    'The AI returned an invalid quiz format. Please click Retry.',
  )
}

// ---------- Signed expiring links (private GridFS PDFs) ----------
function signPdfAccessToken(noteId: string, ownerId: string, expires: number): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`ai-note:${noteId}:${ownerId}:${expires}`)
    .digest('hex')
}

export function verifyPdfAccessToken(
  noteId: string,
  ownerId: string,
  expiresStr: string,
  token: string,
): boolean {
  const expires = Number(expiresStr)
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) {
    return false
  }
  const expected = signPdfAccessToken(noteId, ownerId, expires)
  const a = Buffer.from(expected, 'hex')
  const b = Buffer.from(token, 'hex')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export async function saveAiNotePdf(userId: string, input: SaveAiNoteInput) {
  const pdfBuffer = await buildStudyPdf({
    title: input.title,
    content: input.content,
    contentType: input.content_type,
    language: input.language,
    detailLevel: input.detail_level,
  })

  const filename = safeFileName(`${input.title}.pdf`)
  const storageKey = await putFile(pdfBuffer, filename, 'application/pdf')

  try {
    const doc = await AiNote.create({
      owner_id: new Types.ObjectId(userId),
      title: input.title,
      source_type: input.source_type,
      source_resource_id: input.source_resource_id
        ? new Types.ObjectId(input.source_resource_id)
        : undefined,
      content_type: input.content_type,
      language: input.language,
      detail_level: input.detail_level,
      storage_key: storageKey,
      original_filename: filename,
      mime_type: 'application/pdf',
      file_size: pdfBuffer.length,
      source_hash: input.source_text ? sha256(input.source_text) : undefined,
    })
    return doc.toJSON()
  } catch (err) {
    await deleteFile(storageKey).catch(() => {})
    throw err
  }
}

export async function listMyAiNotes(userId: string) {
  return AiNote.find({ owner_id: userId }).sort({ created_at: -1 }).limit(100)
}

export async function getOwnedAiNote(userId: string, noteId: string) {
  assertId(noteId, 'AI note')
  const note = await AiNote.findOne({ _id: noteId, owner_id: userId })
  if (!note) throw notFound('AI note not found.')
  return note
}

export async function getMySourceNotes(userId: string) {
  // Read-only list of BOTH the user's own uploaded course PDFs and their private saved AI note PDFs
  const [resources, aiNotes] = await Promise.all([
    Resource.find({ uploader_id: userId })
      .select('title course_id approval_status created_at')
      .sort({ created_at: -1 })
      .limit(50)
      .lean(),
    AiNote.find({ owner_id: userId })
      .select('title content_type language created_at')
      .sort({ created_at: -1 })
      .limit(50)
      .lean(),
  ])

  return [
    ...resources.map((r) => ({
      id: String(r._id),
      kind: 'resource' as const,
      title: r.title,
      approval_status: r.approval_status,
      created_at: r.created_at,
    })),
    ...aiNotes.map((n) => ({
      id: String(n._id),
      kind: 'ai_note' as const,
      title: n.title,
      approval_status: `ai ${n.content_type}`,
      created_at: n.created_at,
    })),
  ]
}

export async function createExpiringLink(
  userId: string,
  noteId: string,
  mode: 'inline' | 'attachment' = 'inline',
) {
  const note = await getOwnedAiNote(userId, noteId)
  const expires = Math.floor(Date.now() / 1000) + env.AI_SIGNED_URL_TTL_SECONDS
  const token = signPdfAccessToken(note.id, userId, expires)
  const url = `/api/v1/ai-notes/${note.id}/file?expires=${expires}&token=${token}&mode=${mode}`
  return {
    url,
    expires_at: new Date(expires * 1000).toISOString(),
    ttl_seconds: env.AI_SIGNED_URL_TTL_SECONDS,
    filename: note.original_filename,
  }
}

export async function openAiNoteStreamByToken(
  noteId: string,
  expiresStr: string,
  token: string,
) {
  assertId(noteId, 'AI note')
  if (!expiresStr || !token) throw forbidden('Invalid or missing access link.')

  const note = await AiNote.findById(noteId).select('+storage_key')
  if (!note) throw notFound('AI note not found.')

  const valid = verifyPdfAccessToken(
    note.id,
    note.owner_id.toString(),
    expiresStr,
    token,
  )
  if (!valid) throw forbidden('This link has expired or is invalid.')

  return {
    stream: openFile(note.storage_key),
    filename: note.original_filename,
    mime_type: note.mime_type,
  }
}

export async function deleteMyAiNote(userId: string, noteId: string) {
  assertId(noteId, 'AI note')
  const note = await AiNote.findOne({ _id: noteId, owner_id: userId }).select(
    '+storage_key',
  )
  if (!note) throw notFound('AI note not found.')

  await AiNote.deleteOne({ _id: note._id })
  await deleteFile(note.storage_key).catch(() => {})
}
