import { z } from 'zod'
import { env } from '../config/env'
import { AppError } from '../utils/errors'
import { geminiPost } from './geminiHttp'

async function generateText(system: string, user: string): Promise<string> {
  const data: any = await geminiPost(
    `models/${env.GEMINI_CHAT_MODEL}:generateContent`,
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    },
    { timeoutMs: 45_000, attempts: 2 },
  )
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('')
  if (!text) throw new AppError(502, 'AI_UNAVAILABLE', 'The AI returned an empty answer. Try again.')
  return text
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
