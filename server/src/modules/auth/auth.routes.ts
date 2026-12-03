import { CookieOptions, Response, Router } from 'express'
import { authenticate } from '../../middleware/auth'
import { loginLimiter, otpLimiter, registerLimiter } from '../../middleware/rateLimit'
import { validate } from '../../middleware/validate'
import { asyncHandler } from '../../utils/asyncHandler'
import { created, ok } from '../../utils/response'
import { tokenMaxAgeMs } from '../../utils/tokens'
import { env } from '../../config/env'
import {
  changePasswordSchema,
  loginSchema,
  registerFacultySchema,
  registerStudentSchema,
  resendOtpSchema,
  verifyEmailSchema,
} from './auth.schemas'
import {
  changePassword,
  login,
  logout,
  refresh,
  registerFaculty,
  registerStudent,
  resendOtp,
  verifyEmail,
} from './auth.service'

const router = Router()

const REFRESH_COOKIE = 'refresh_token'
const prod = env.NODE_ENV === 'production'
// Frontend and backend are on different hosts in production, so the cookie must be SameSite=None; Secure.
const cookieBase: CookieOptions = {
  httpOnly: true,
  secure: prod,
  sameSite: prod ? 'none' : 'lax',
  path: '/api/v1/auth',
}

function sendSession(res: Response, s: { accessToken: string; refreshToken: string; user: unknown }) {
  res.cookie(REFRESH_COOKIE, s.refreshToken, { ...cookieBase, maxAge: tokenMaxAgeMs(s.refreshToken) })
  ok(res, { access_token: s.accessToken, user: s.user })
}

router.post(
  '/register/student',
  registerLimiter,
  validate({ body: registerStudentSchema }),
  asyncHandler(async (req, res) => {
    created(res, { ...(await registerStudent(req.body)), message: 'Check your email for the verification code.' })
  }),
)

router.post(
  '/register/faculty',
  registerLimiter,
  validate({ body: registerFacultySchema }),
  asyncHandler(async (req, res) => {
    created(res, { ...(await registerFaculty(req.body)), message: 'Check your email for the verification code.' })
  }),
)

router.post(
  '/verify-email',
  otpLimiter,
  validate({ body: verifyEmailSchema }),
  asyncHandler(async (req, res) => {
    await verifyEmail(req.body.email, req.body.otp)
    ok(res, { message: 'Email verified. Your institutional ID is pending admin approval.' })
  }),
)

router.post(
  '/resend-otp',
  otpLimiter,
  validate({ body: resendOtpSchema }),
  asyncHandler(async (req, res) => {
    await resendOtp(req.body.email)
    ok(res, { message: 'If the account exists, a new code was sent.' })
  }),
)

router.post(
  '/login',
  loginLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    sendSession(res, await login(req.body.identifier, req.body.password, 'app'))
  }),
)

router.post(
  '/admin/login',
  loginLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    sendSession(res, await login(req.body.identifier, req.body.password, 'admin'))
  }),
)

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    sendSession(res, await refresh(req.cookies?.[REFRESH_COOKIE]))
  }),
)

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    await logout(req.cookies?.[REFRESH_COOKIE])
    res.clearCookie(REFRESH_COOKIE, cookieBase)
    ok(res, { message: 'Logged out.' })
  }),
)

router.post(
  '/change-password',
  authenticate, // allowed for unverified accounts too (DEC-22)
  validate({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    const a = req.auth!
    sendSession(res, await changePassword(a.id, req.body.current_password, req.body.new_password, a.aud))
  }),
)

export default router
