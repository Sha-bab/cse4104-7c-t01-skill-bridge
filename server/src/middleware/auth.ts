import { NextFunction, Request, Response } from 'express'
import { User, UserRole, VerificationStatus } from '../models'
import { assertAccountActive } from '../modules/auth/auth.service'
import { asyncHandler } from '../utils/asyncHandler'
import { forbidden, notVerified, unauthenticated } from '../utils/errors'
import { TokenAud, verifyAccessToken } from '../utils/tokens'

export interface AuthContext {
  id: string
  role: UserRole
  aud: TokenAud
  verification_status: VerificationStatus
  is_email_verified: boolean
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext
    }
  }
}

// Verifies the access token, then re-reads the user so suspended/blocked accounts are cut off immediately.
export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw unauthenticated()

  let payload
  try {
    payload = verifyAccessToken(header.slice(7))
  } catch {
    throw unauthenticated('Session expired.')
  }

  const user = await User.findById(payload.sub).select(
    'role account_status restriction_reason verification_status is_email_verified',
  )
  if (!user || user.account_status === 'deleted') throw unauthenticated()
  assertAccountActive(user)

  req.auth = {
    id: user.id,
    role: user.role,
    aud: payload.aud,
    verification_status: user.verification_status,
    is_email_verified: user.is_email_verified,
  }
  next()
})

// Deny by default: the role must match AND the token must come from the right login page.
export const requireRole =
  (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const a = req.auth
    if (!a) return next(unauthenticated())
    const audOk = a.role === 'admin' ? a.aud === 'admin' : a.aud === 'app'
    if (!roles.includes(a.role) || !audOk) return next(forbidden())
    next()
  }

// Student/faculty routes that need an admin-approved ID (DEC-22). Do not use on admin routes.
export const requireVerified = (req: Request, _res: Response, next: NextFunction) => {
  if (req.auth?.verification_status !== 'verified') return next(notVerified())
  next()
}
