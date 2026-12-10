import { env } from '../config/env'
import { AppError } from '../utils/errors'

const BASE = 'https://generativelanguage.googleapis.com/v1beta'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// Plain-HTTP call to the Gemini API with timeout and retry (429 / 5xx / network).
export async function geminiPost<T>(
  path: string,
  body: unknown,
  opts: { timeoutMs: number; attempts: number },
): Promise<T> {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, 'AI_UNAVAILABLE', 'AI is not configured (GEMINI_API_KEY is missing).')
  }
  for (let attempt = 1; attempt <= opts.attempts; attempt++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs)
    try {
      const res = await fetch(`${BASE}/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
      if (res.ok) return (await res.json()) as T

      if ((res.status === 429 || res.status >= 500) && attempt < opts.attempts) {
        await sleep(1000 * 2 ** (attempt - 1))
        continue
      }
      console.error(`[gemini] ${path} -> HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`)
      if (res.status === 404) {
        throw new AppError(
          502,
          'AI_UNAVAILABLE',
          'AI model not found. Check GEMINI_CHAT_MODEL / GEMINI_EMBEDDING_MODEL in .env (run: npm run ai:check).',
        )
      }
      if (res.status === 429) {
        throw new AppError(429, 'RATE_LIMITED', 'The AI service quota was reached. Try again in a minute.')
      }
      throw new AppError(502, 'AI_UNAVAILABLE', 'The AI service could not process the request.')
    } catch (err) {
      if (err instanceof AppError) throw err
      if (attempt >= opts.attempts) {
        throw new AppError(503, 'AI_UNAVAILABLE', 'The AI service is unreachable or timed out. Try again.')
      }
      await sleep(1000 * 2 ** (attempt - 1))
    } finally {
      clearTimeout(timer)
    }
  }
  throw new AppError(503, 'AI_UNAVAILABLE', 'The AI service is unavailable.')
}
