// Run: npm run ai:check   (verifies Gemini key, models and the Atlas vector index)
import mongoose from 'mongoose'
import { z } from 'zod'
import { env } from '../config/env'
import { embedTexts } from '../lib/embeddings'
import { generateValidated } from '../lib/llm'
import { NoteChunk } from '../models'

async function main() {
  console.log(`Chat model:      ${env.GEMINI_CHAT_MODEL}`)
  console.log(`Embedding model: ${env.GEMINI_EMBEDDING_MODEL} (${env.EMBEDDING_DIM} dimensions)`)

  const [v] = await embedTexts(['hello world'], 'query')
  console.log(`Embedding OK. Vector length = ${v.length}`)

  const r = await generateValidated('Reply with JSON only.', 'Return {"ok": true}', z.object({ ok: z.boolean() }))
  console.log('Chat OK:', r)

  await mongoose.connect(env.MONGODB_URI)
  try {
    const indexes: any[] = await NoteChunk.collection.listSearchIndexes().toArray()
    const idx = indexes.find((i) => i.name === env.ATLAS_VECTOR_INDEX)
    if (!idx) {
      console.log(`\nVector index "${env.ATLAS_VECTOR_INDEX}" NOT FOUND on collection "${NoteChunk.collection.name}". Create it in Atlas (see the instructions).`)
    } else {
      const dims = idx.latestDefinition?.fields?.find((f: any) => f.type === 'vector')?.numDimensions
      console.log(`\nVector index found. status=${idx.status} queryable=${idx.queryable} numDimensions=${dims}`)
      if (dims !== env.EMBEDDING_DIM) console.log(`WARNING: index has ${dims} dimensions but EMBEDDING_DIM is ${env.EMBEDDING_DIM}.`)
    }
  } catch (err: any) {
    console.log('\nCould not list search indexes from code:', err?.message, '\nCheck the index in the Atlas UI instead.')
  }
  await mongoose.disconnect()
}

main().catch((err) => {
  console.error('\nCheck failed:', err?.message ?? err)
  process.exit(1)
})
