import crypto from 'crypto'
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import { env } from '../config/env'
import { UserRole } from '../models'

// 'app' = student/faculty login, 'admin' = separate admin panel login
export type TokenAud = 'app' | 'admin'

const ADMIN_REFRESH_TTL = '1h' // admin session ends after 1h of inactivity (NFR-08)

export function signAccessToken(userId: string, role: UserRole, aud: TokenAud): string {
  return jwt.sign({ role }, env.JWT_SECRET, {
    subject: userId,
    audience: aud,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  })
}

export function signRefreshToken(userId: string, role: UserRole, aud: TokenAud): string {
  return jwt.sign({ role }, env.JWT_REFRESH_SECRET, {
    subject: userId,
    audience: aud,
    jwtid: crypto.randomUUID(), // makes every refresh token unique
    expiresIn: (aud === 'admin' ? ADMIN_REFRESH_TTL : env.JWT_REFRESH_EXPIRES_IN) as SignOptions['expiresIn'],
  })
}

function parse(p: JwtPayload) {
  return { sub: String(p.sub), role: p.role as UserRole, aud: p.aud as TokenAud }
}

export const verifyAccessToken = (token: string) => parse(jwt.verify(token, env.JWT_SECRET) as JwtPayload)
export const verifyRefreshToken = (token: string) =>
  parse(jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload)

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

export function tokenMaxAgeMs(token: string): number {
  const exp = (jwt.decode(token) as JwtPayload | null)?.exp ?? 0
  return Math.max(0, exp * 1000 - Date.now())
}
