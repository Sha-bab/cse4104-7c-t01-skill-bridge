import { NoteChunk, Resource } from '../../models'
import { embedTexts } from '../../lib/embeddings'
import { openFile } from '../../lib/storage'
import mongoose from 'mongoose'

// pdf-parse's index file runs a debug routine in some setups, so load the library file directly.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse: (b: Buffer) => Promise<{ text: string }> = require('pdf-parse/lib/pdf-parse.js')

const CHUNK_SIZE = 2500 // characters (about 600 tokens)
const OVERLAP = 300
const MAX_CHUNKS = 300 // caps cost for very long documents

export async function extractPdfText(buf: Buffer): Promise<string> {
  const { text } = await pdfParse(buf)
  return text ?? ''
}

export function chunkText(text: string): string[] {
  const clean = text
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  const chunks: string[] = []
  let start = 0
  while (start < clean.length && chunks.length < MAX_CHUNKS) {
    let end = Math.min(start + CHUNK_SIZE, clean.length)
    if (end < clean.length) {
      const win = clean.slice(start, end)
      const cut = Math.max(win.lastIndexOf('\n\n'), win.lastIndexOf('. '), win.lastIndexOf('\n'))
      if (cut > CHUNK_SIZE * 0.5) end = start + cut + 1
    }
    const piece = clean.slice(start, end).trim()
    if (piece.length >= 20) chunks.push(piece)
    if (end >= clean.length) break
    start = Math.max(end - OVERLAP, start + 1)
  }
  return chunks
}

async function readAll(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const parts: Buffer[] = []
  for await (const c of stream) parts.push(Buffer.isBuffer(c) ? c : Buffer.from(c))
  return Buffer.concat(parts)
}

// Background job for an approved note: extract -> chunk -> embed -> store (BR-R02, UC-34).
// Never throws; the result is written to resource.index_status.
export async function indexResource(resourceId: string): Promise<void> {
  const r = await Resource.findById(resourceId)
  if (!r || r.approval_status !== 'approved' || !r.storage_key) return
  try {
    await Resource.updateOne({ _id: r._id }, { index_status: 'pending', $unset: { index_error: 1 } })
    const text = await extractPdfText(await readAll(openFile(r.storage_key)))
    const pieces = chunkText(text)
    if (pieces.length === 0) throw new Error('No readable text found (scanned PDFs are not supported).')
    const vectors = await embedTexts(pieces, 'document')

    const tx = await mongoose.startSession()
    try {
      tx.startTransaction()
      await NoteChunk.deleteMany({ visibility: 'public_approved', resource_id: r._id }, { session: tx })
      await NoteChunk.insertMany(
        pieces.map((content, i) => ({
          owner_id: r.uploader_id,
          resource_id: r._id,
          visibility: 'public_approved',
          source_title: r.title,
          chunk_index: i,
          content,
          embedding: vectors[i],
        })),
        { session: tx },
      )
      await Resource.updateOne({ _id: r._id }, { index_status: 'indexed' }, { session: tx })
      await tx.commitTransaction()
    } catch (txErr) {
      await tx.abortTransaction()
      throw txErr
    } finally {
      tx.endSession()
    }
  } catch (err: any) {
    console.error(`[ai] indexing failed for resource ${resourceId}:`, err?.message ?? err)
    await Resource.updateOne(
      { _id: r._id },
      { index_status: 'failed', index_error: String(err?.message ?? err).slice(0, 500) },
    )
  }
}
