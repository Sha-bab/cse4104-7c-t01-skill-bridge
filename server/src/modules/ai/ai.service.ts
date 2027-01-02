import { Types } from 'mongoose'
import {
  AIInteraction,
  AIOutput,
  IAIInteractionDocument,
  IResourceDocument,
  NoteChunk,
  Resource,
} from '../../models'
import { env } from '../../config/env'
import { embedTexts } from '../../lib/embeddings'
import { generateValidated } from '../../lib/llm'
import { deleteFile, putFile } from '../../lib/storage'
import { assertPdfSignature, safeFileName } from '../../middleware/upload'
import { AppError, badRequest, invalidState, notFound } from '../../utils/errors'
import { assertId } from '../../utils/ids'
import { getPagination } from '../../utils/pagination'
import { chunkText, extractPdfText } from './ai.indexing'
import { buildQaPrompt, generationTools, QA_SYSTEM, qaSchema } from './ai.tools'

const TOP_K = 6
const MAX_CONTEXT_CHARS = 80_000
const MAX_PRIVATE_NOTES = 20
const NOT_FOUND_MESSAGE = "I couldn't find this in the selected notes."

interface SourceInput {
  source_type: 'approved_resource' | 'private_upload'
  resource_id?: string
  interaction_id?: string
}

interface Source {
  kind: 'approved' | 'private'
  resource?: IResourceDocument
  interaction?: IAIInteractionDocument
  vectorFilter: Record<string, unknown> // $vectorSearch needs real ObjectIds
  queryFilter: Record<string, unknown> // normal find()
  title: string
}

// Decides which chunks may be read. Private chunks are always scoped to owner AND thread (NFR-20, BR-AI03).
async function resolveSource(userId: string, input: SourceInput, needsResource: boolean): Promise<Source> {
  if (input.source_type === 'private_upload') {
    assertId(input.interaction_id ?? '', 'Private note')
    const inter = await AIInteraction.findOne({
      _id: input.interaction_id,
      user_id: userId,
      source_type: 'private_upload',
    })
    if (!inter) throw notFound('Private note not found.')
    const f = { visibility: 'private', owner_id: new Types.ObjectId(userId), interaction_id: inter._id }
    return {
      kind: 'private',
      interaction: inter,
      vectorFilter: f,
      queryFilter: f,
      title: inter.private_source_title ?? 'Private note',
    }
  }

  if (input.resource_id) {
    assertId(input.resource_id, 'Note')
    const r = await Resource.findOne({ _id: input.resource_id, approval_status: 'approved' })
    if (!r) throw notFound('Note not found.')
    if (r.index_status !== 'indexed') {
      throw invalidState(
        r.index_status === 'pending'
          ? 'This note is still being indexed. Try again in a minute.'
          : 'This note is not searchable yet. Ask an admin to re-run indexing.',
      )
    }
    const f = { visibility: 'public_approved', resource_id: r._id }
    return { kind: 'approved', resource: r, vectorFilter: f, queryFilter: f, title: r.title }
  }

  if (needsResource) throw badRequest('resource_id is required.')
  const f = { visibility: 'public_approved' }
  return { kind: 'approved', vectorFilter: f, queryFilter: f, title: 'All approved notes' }
}

async function retrieve(question: string, filter: Record<string, unknown>) {
  const [queryVector] = await embedTexts([question], 'query')
  let rows: any[]
  try {
    rows = await NoteChunk.aggregate([
      {
        $vectorSearch: {
          index: env.ATLAS_VECTOR_INDEX,
          path: 'embedding',
          queryVector,
          numCandidates: 100,
          limit: TOP_K,
          filter,
        },
      },
      {
        $project: { content: 1, source_title: 1, resource_id: 1, chunk_index: 1, score: { $meta: 'vectorSearchScore' } },
      },
    ])
  } catch (err) {
    console.error('[ai] vector search failed:', err)
    throw new AppError(503, 'AI_UNAVAILABLE', 'Note search is not ready. Check the Atlas vector index (npm run ai:check).')
  }
  if (env.NODE_ENV === 'development') {
    console.log('[ai] scores:', rows.map((r) => r.score.toFixed(3)).join(', ') || '(none)', `min=${env.AI_MIN_SCORE}`)
  }
  return rows.filter((r) => r.score >= env.AI_MIN_SCORE)
}

const toCitation = (h: any) => ({
  chunk_id: String(h._id),
  resource_id: h.resource_id ? String(h.resource_id) : null,
  title: h.source_title as string,
  section: (h.chunk_index as number) + 1,
  snippet: (h.content as string).slice(0, 200),
})

// Approved-note requests create a new thread; private-note requests add to the upload's thread.
async function ensureInteraction(userId: string, src: Source, type: 'qa' | 'summary' | 'quiz') {
  if (src.interaction) return src.interaction.id as string
  const created = await AIInteraction.create({
    user_id: userId,
    resource_id: src.resource?._id,
    interaction_type: type,
    source_type: 'approved_resource',
  })
  return created.id as string
}

// ---------- private upload (FR-27) ----------
export async function createPrivateNote(
  userId: string,
  file: Express.Multer.File | undefined,
  title: string | undefined,
) {
  if (!file) throw badRequest('A PDF file is required (field name: file).')
  assertPdfSignature(file.buffer)
  if ((await AIInteraction.countDocuments({ user_id: userId, source_type: 'private_upload' })) >= MAX_PRIVATE_NOTES) {
    throw new AppError(429, 'RATE_LIMITED', `You can keep up to ${MAX_PRIVATE_NOTES} private notes. Delete one first.`)
  }

  const pieces = chunkText(await extractPdfText(file.buffer))
  if (pieces.length === 0) {
    throw invalidState('No readable text found in this PDF (scanned PDFs are not supported).')
  }
  const vectors = await embedTexts(pieces, 'document') // before storing anything, so a failure leaves no junk

  const noteTitle = (title ?? file.originalname.replace(/\.pdf$/i, '')).slice(0, 200)
  const key = await putFile(file.buffer, safeFileName(file.originalname), 'application/pdf')
  const interaction = await AIInteraction.create({
    user_id: userId,
    interaction_type: 'qa',
    source_type: 'private_upload',
    private_file_url: key, // storage key, never returned to clients
    private_source_title: noteTitle,
  })
  try {
    await NoteChunk.insertMany(
      pieces.map((content, i) => ({
        owner_id: userId,
        interaction_id: interaction._id,
        visibility: 'private',
        source_title: noteTitle,
        chunk_index: i,
        content,
        embedding: vectors[i],
      })),
    )
  } catch (err) {
    await AIInteraction.deleteOne({ _id: interaction._id })
    await deleteFile(key)
    throw err
  }
  return { interaction_id: interaction.id, title: noteTitle, chunk_count: pieces.length }
}

// ---------- Q&A with citations (FR-G13, BR-AI01/02) ----------
export async function ask(userId: string, input: SourceInput & { question: string }) {
  const src = await resolveSource(userId, input, false)
  const hits = await retrieve(input.question, src.vectorFilter)

  let payload: {
    answer: string
    grounded: boolean
    takeaway?: string
    follow_ups?: string[]
    citations: ReturnType<typeof toCitation>[]
  }
  if (hits.length === 0) {
    payload = { answer: NOT_FOUND_MESSAGE, grounded: false, citations: [], follow_ups: [] } // no LLM call (BR-AI02)
  } else {
    const r = await generateValidated(QA_SYSTEM, buildQaPrompt(input.question, hits), qaSchema)
    if (!r.found) {
      payload = { answer: NOT_FOUND_MESSAGE, grounded: false, citations: [], follow_ups: [] }
    } else {
      const used = [...new Set(r.sources)].filter((n) => n >= 1 && n <= hits.length).map((n) => hits[n - 1])
      payload = {
        answer: r.answer,
        grounded: true,
        takeaway: r.takeaway?.trim() || undefined,
        follow_ups: (r.follow_ups ?? []).filter((f) => f.trim().length > 0).slice(0, 3),
        citations: (used.length ? used : hits).map(toCitation),
      }
    }
  }

  const interactionId = await ensureInteraction(userId, src, 'qa')
  await AIOutput.create({
    interaction_id: interactionId,
    prompt: input.question,
    generated_response: JSON.stringify({
      answer: payload.answer,
      grounded: payload.grounded,
      ...(payload.takeaway ? { takeaway: payload.takeaway } : {}),
      ...(payload.follow_ups?.length ? { follow_ups: payload.follow_ups } : {}),
    }),
    output_type: 'qa',
    citations: payload.citations.map((c) => JSON.stringify(c)),
  })
  return { interaction_id: interactionId, ...payload }
}

// ---------- summary / quiz (FR-28, FR-29) ----------
function capText(parts: string[]): string {
  const total = parts.reduce((s, p) => s + p.length, 0)
  if (total <= MAX_CONTEXT_CHARS) return parts.join('\n\n')
  const every = Math.ceil(total / MAX_CONTEXT_CHARS) // very long note: keep evenly spaced chunks
  return parts.filter((_, i) => i % every === 0).join('\n\n')
}

export async function generate(
  userId: string,
  input: SourceInput & { interaction_type: 'summary' | 'quiz'; options?: { count: number } },
) {
  const src = await resolveSource(userId, input, true)
  const tool = generationTools[input.interaction_type]
  const opts = { count: input.options?.count ?? 5 }

  const chunks = await NoteChunk.find(src.queryFilter).sort({ chunk_index: 1 }).select('content')
  if (chunks.length === 0) throw invalidState('No indexed text found for this note.')

  let result = await generateValidated(tool.system, tool.user(capText(chunks.map((c) => c.content)), opts), tool.schema)
  if (tool.finalize) result = tool.finalize(result, opts)

  const interactionId = await ensureInteraction(userId, src, input.interaction_type)
  await AIOutput.create({
    interaction_id: interactionId,
    prompt: tool.label(opts),
    generated_response: JSON.stringify(result),
    output_type: input.interaction_type,
    citations: [],
  })
  return { interaction_id: interactionId, interaction_type: input.interaction_type, source_title: src.title, result }
}

// ---------- history (BR-AI05: owner only) ----------
export async function listInteractions(userId: string, q: { page?: string; limit?: string }) {
  const { page, limit, skip } = getPagination(q)
  const filter = { user_id: userId }
  const [rows, total] = await Promise.all([
    AIInteraction.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).populate('resource_id', 'title'),
    AIInteraction.countDocuments(filter),
  ])
  const items = rows.map((i) => ({
    id: i.id,
    interaction_type: i.interaction_type,
    source_type: i.source_type,
    title: (i.resource_id as any)?.title ?? i.private_source_title ?? 'Approved notes',
    created_at: i.created_at,
  }))
  return { items, meta: { page, limit, total } }
}

async function getOwned(userId: string, id: string) {
  assertId(id, 'Interaction')
  const inter = await AIInteraction.findOne({ _id: id, user_id: userId })
  if (!inter) throw notFound('Interaction not found.')
  return inter
}

export async function getInteraction(userId: string, id: string) {
  const inter = await getOwned(userId, id)
  const outputs = await AIOutput.find({ interaction_id: inter._id }).sort({ created_at: 1 })
  return {
    id: inter.id,
    interaction_type: inter.interaction_type,
    source_type: inter.source_type,
    resource_id: inter.resource_id,
    title: inter.private_source_title,
    created_at: inter.created_at,
    outputs: outputs.map((o) => ({
      id: o.id,
      output_type: o.output_type,
      prompt: o.prompt,
      response: JSON.parse(o.generated_response),
      citations: o.citations.map((c) => JSON.parse(c)),
      created_at: o.created_at,
    })),
  }
}

// Deleting a private-note thread also deletes its chunks and stored file (NFR-20)
export async function deleteInteraction(userId: string, id: string) {
  const inter = await getOwned(userId, id)
  await NoteChunk.deleteMany({ interaction_id: inter._id })
  if (inter.private_file_url) await deleteFile(inter.private_file_url)
  await AIOutput.deleteMany({ interaction_id: inter._id })
  await AIInteraction.deleteOne({ _id: inter._id })
}
