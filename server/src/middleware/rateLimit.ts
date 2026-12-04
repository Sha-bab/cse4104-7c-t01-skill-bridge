import rateLimit from 'express-rate-limit'
import { AppError } from '../utils/errors'

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: unknown, _res: unknown, next: (e?: unknown) => void) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Try again later.')),
}

export const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, ...base })
export const otpLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, ...base })
export const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, ...base })

// AI calls cost money: limit per signed-in user (use after authenticate)
export const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  keyGenerator: (req: any) => req.auth?.id ?? 'anonymous',
  ...base,
})
