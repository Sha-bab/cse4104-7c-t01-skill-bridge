import { z } from 'zod'
import { env } from '../config/env'
import { AppError } from '../utils/errors'
import { geminiPost } from './geminiHttp'

const RAG_TIMEOUT_MS = 20_000
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

async function callGeminiModel(
  model: string,
  system: string,
  user: string,
): Promise<string> {
  const data: any = await geminiPost(
    `models/${model}:generateContent`,
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    },
    { timeoutMs: RAG_TIMEOUT_MS, attempts: 1 },
  )
  const text = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: any) => p.text ?? '')
    .join('')
    .trim()
  if (!text) {
    throw new AppError(502, 'AI_UNAVAILABLE', 'The AI returned an empty answer. Try again.')
  }
  return text
}

async function callGroqFallback(system: string, user: string): Promise<string> {
  if (!env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured')
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), RAG_TIMEOUT_MS)
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.GROQ_CHAT_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: ctrl.signal,
    })
    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`)
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = data.choices?.[0]?.message?.content?.trim() ?? ''
    if (!text) throw new Error('Groq returned an empty response')
    return text
  } finally {
    clearTimeout(timer)
  }
}

async function generateText(system: string, user: string): Promise<string> {
  const modelsToTry = Array.from(
    new Set([env.GEMINI_CHAT_MODEL, env.AI_NOTES_GEMINI_MODEL].filter(Boolean)),
  )

  let lastErr: unknown
  for (const model of modelsToTry) {
    try {
      return await callGeminiModel(model, system, user)
    } catch (err) {
      lastErr = err
      console.warn(`[llm] Gemini model "${model}" failed, trying next fallback:`, err instanceof Error ? err.message : err)
    }
  }

  if (env.GROQ_API_KEY) {
    try {
      return await callGroqFallback(system, user)
    } catch (err) {
      lastErr = err
      console.error('[llm] Groq fallback failed:', err instanceof Error ? err.message : err)
    }
  }

  if (lastErr instanceof AppError) throw lastErr
  throw new AppError(503, 'AI_UNAVAILABLE', 'The AI service is temporarily unavailable. Please try again.')
}

const parseJson = (raw: string) =>
  JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))

// Calls the model, validates the JSON against a zod schema, retries once with a repair hint (10-ai spec §3.3).
export async function generateValidated<S extends z.ZodTypeAny>(
  system: string,
  user: string,
  schema: S,
): Promise<z.infer<S>> {
  let prompt = user
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await generateText(system, prompt)
    try {
      return schema.parse(parseJson(raw))
    } catch (err: any) {
      prompt = `${user}\n\nYour previous reply was invalid (${String(err?.message).slice(0, 300)}). Reply again with ONLY valid JSON in the required format.`
    }
  }
  throw new AppError(502, 'AI_UNAVAILABLE', 'The AI returned an unusable answer. Please try again.')
}
