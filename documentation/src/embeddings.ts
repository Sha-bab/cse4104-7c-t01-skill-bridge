import { z } from 'zod'
import { env } from '../config/env'
import { AppError } from '../utils/errors'
import { geminiPost } from './geminiHttp'

const BATCH = 50

function normalize(v: number[]): number[] {
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1
  return v.map((x) => x / norm)
}

const responseSchema = z.object({ embeddings: z.array(z.object({ values: z.array(z.number()) })) })

// 'document' for note chunks, 'query' for the user's question.
export async function embedTexts(texts: string[], kind: 'document' | 'query'): Promise<number[][]> {
  const out: number[][] = []
  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH)
    const raw = await geminiPost<unknown>(
      `models/${env.GEMINI_EMBEDDING_MODEL}:batchEmbedContents`,
      {
        requests: batch.map((text) => ({
          model: `models/${env.GEMINI_EMBEDDING_MODEL}`,
          content: { parts: [{ text }] },
          taskType: kind === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT',
          outputDimensionality: env.EMBEDDING_DIM,
        })),
      },
      { timeoutMs: 60_000, attempts: 3 },
    )
    const parsed = responseSchema.safeParse(raw)
    if (!parsed.success || parsed.data.embeddings.length !== batch.length) {
      throw new AppError(502, 'AI_UNAVAILABLE', 'The AI service returned an unexpected embedding response.')
    }
    out.push(...parsed.data.embeddings.map((e) => normalize(e.values)))
  }
  return out
}
