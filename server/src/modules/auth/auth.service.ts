import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { Department, FacultyProfile, IUserDocument, Profile, User, Verification } from '../../models'
import { allowedEmailDomains, env } from '../../config/env'
import { sendMail } from '../../lib/mailer'
import { AppError, badRequest, duplicate, unauthenticated } from '../../utils/errors'
import {
  hashToken,
  safeEqual,
  signAccessToken,
  signRefreshToken,
  TokenAud,
  verifyRefreshToken,
} from '../../utils/tokens'

const BCRYPT_ROUNDS = 10
const OTP_MAX_ATTEMPTS = 5
const OTP_RESEND_SECONDS = 60
const DUMMY_HASH = bcrypt.hashSync('dummy-password', BCRYPT_ROUNDS) // equalises timing for unknown users

// ---------- helpers ----------

function emailDomainAllowed(email: string): boolean {
  if (allowedEmailDomains.length === 0) return true // dev only: set ALLOWED_EMAIL_DOMAINS in production
  const domain = email.split('@')[1] ?? ''
  return allowedEmailDomains.some((d) => domain === d || domain.endsWith('.' + d))
}

const hashOtp = (userId: string, otp: string) =>
  crypto.createHmac('sha256', env.JWT_SECRET).update(`${userId}:${otp}`).digest('hex')

export function publicUser(u: IUserDocument) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    is_email_verified: u.is_email_verified,
    verification_status: u.verification_status,
    account_status: u.account_status,
  }
}

// BR-A08: suspended/blocked accounts cannot log in; the reason is returned.
export function assertAccountActive(u: { account_status: string; restriction_reason?: string }) {
  if (u.account_status === 'suspended') {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'Your account is suspended.', { reason: u.restriction_reason })
  }
  if (u.account_status === 'blocked') {
    throw new AppError(403, 'ACCOUNT_BLOCKED', 'Your account is blocked.', { reason: u.restriction_reason })
  }
}

async function sendOtp(user: IUserDocument) {
  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
  await Verification.updateMany(
    { user_id: user._id, verification_type: 'email_otp', status: 'pending' },
    { status: 'expired' },
  )
  await Verification.create({
    user_id: user._id,
    verification_type: 'email_otp',
    otp_hash: hashOtp(user.id, otp),
    expires_at: new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000),
  })
  await sendMail({
    to: user.email,
    subject: 'Your Skill Bridge verification code',
    text: `Your verification code is ${otp}. It expires in ${env.OTP_EXPIRES_MINUTES} minutes.`,
  })
}

async function startSession(user: IUserDocument, aud: TokenAud) {
  const accessToken = signAccessToken(user.id, user.role, aud)
  const refreshToken = signRefreshToken(user.id, user.role, aud)
  await User.updateOne({ _id: user._id }, { refresh_token_hash: hashToken(refreshToken) })
  return { accessToken, refreshToken, user: publicUser(user) }
}

// ---------- registration ----------

async function assertCanRegister(email: string, institutionalId: string | undefined, departmentId: string) {
  if (!emailDomainAllowed(email)) throw badRequest('Use your university email address.')
  if (!(await Department.exists({ _id: departmentId }))) throw badRequest('Unknown department.')
  const clash = await User.findOne({
    $or: [{ email }, ...(institutionalId ? [{ institutional_id: institutionalId }] : [])],
  }).select('_id')
  if (clash) throw duplicate('Email or institutional ID is already registered.')
}

export async function registerStudent(input: {
  name: string
  email: string
  institutional_id: string
  password: string
  department_id: string
  semester: string
  section?: string
}) {
  await assertCanRegister(input.email, input.institutional_id, input.department_id)
  const user = await User.create({
    name: input.name,
    email: input.email,
    institutional_id: input.institutional_id,
    password_hash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    role: 'student',
  })
  try {
    await Profile.create({
      user_id: user._id,
      department_id: input.department_id,
      semester: input.semester,
      section: input.section,
    })
    await sendOtp(user)
  } catch (err) {
    await Profile.deleteOne({ user_id: user._id })
    await User.deleteOne({ _id: user._id })
    throw err
  }
  return { email: user.email }
}

export async function registerFaculty(input: {
  name: string
  email: string
  institutional_id?: string
  password: string
  department_id: string
  expertise?: string
  achievements?: string
}) {
  await assertCanRegister(input.email, input.institutional_id, input.department_id)
  const user = await User.create({
    name: input.name,
    email: input.email,
    institutional_id: input.institutional_id || undefined,
    password_hash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    role: 'faculty',
  })
  try {
    await FacultyProfile.create({
      user_id: user._id,
      department_id: input.department_id,
      expertise: input.expertise,
      achievements: input.achievements,
    })
    await sendOtp(user)
  } catch (err) {
    await FacultyProfile.deleteOne({ user_id: user._id })
    await User.deleteOne({ _id: user._id })
    throw err
  }
  return { email: user.email }
}

// ---------- email OTP ----------

export async function verifyEmail(email: string, otp: string) {
  const invalid = () => badRequest('Invalid or expired code.')
  const user = await User.findOne({ email })
  if (!user) throw invalid()
  if (user.is_email_verified) return

  const rec = await Verification.findOne({
    user_id: user._id,
    verification_type: 'email_otp',
    status: 'pending',
  })
    .sort({ created_at: -1 })
    .select('+otp_hash')
  if (!rec) throw invalid()

  if (rec.expires_at < new Date()) {
    rec.status = 'expired'
    await rec.save()
    throw badRequest('Code expired. Request a new one.')
  }
  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    rec.status = 'failed'
    await rec.save()
    throw new AppError(429, 'RATE_LIMITED', 'Too many attempts. Request a new code.')
  }

  rec.attempts += 1
  if (!safeEqual(rec.otp_hash, hashOtp(user.id, otp))) {
    await rec.save()
    throw invalid()
  }
  rec.status = 'verified'
  await rec.save()
  user.is_email_verified = true // admin ID check (verification_status) stays 'pending'
  await user.save()
}

export async function resendOtp(email: string) {
  const user = await User.findOne({ email })
  if (!user || user.is_email_verified) return // never reveal whether the email exists
  const last = await Verification.findOne({ user_id: user._id, verification_type: 'email_otp' }).sort({
    created_at: -1,
  })
  if (last && Date.now() - last.created_at.getTime() < OTP_RESEND_SECONDS * 1000) {
    throw new AppError(429, 'RATE_LIMITED', 'Wait a minute before requesting another code.')
  }
  await sendOtp(user)
}

// ---------- login / session ----------

export async function login(identifier: string, password: string, mode: 'app' | 'admin') {
  const user = await User.findOne(
    identifier.includes('@') ? { email: identifier.toLowerCase() } : { institutional_id: identifier },
  ).select('+password_hash')

  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH)
  if (!user || !passwordOk || user.account_status === 'deleted') throw unauthenticated('Invalid credentials.')

  // student/faculty use the normal login; admin uses the separate admin login only (BR-A07)
  const roleOk = mode === 'admin' ? user.role === 'admin' : user.role === 'student' || user.role === 'faculty'
  if (!roleOk) throw unauthenticated('Invalid credentials.')

  assertAccountActive(user)
  if (mode === 'app' && !user.is_email_verified) {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email first.')
  }
  return startSession(user, mode)
}

export async function refresh(token: string | undefined) {
  if (!token) throw unauthenticated()
  let payload
  try {
    payload = verifyRefreshToken(token)
  } catch {
    throw unauthenticated('Session expired.')
  }
  const user = await User.findById(payload.sub).select('+refresh_token_hash')
  if (!user || !user.refresh_token_hash || !safeEqual(user.refresh_token_hash, hashToken(token))) {
    throw unauthenticated('Session expired.')
  }
  if (user.account_status === 'deleted' || (payload.aud === 'admin' && user.role !== 'admin')) {
    throw unauthenticated('Session expired.')
  }
  assertAccountActive(user)
  return startSession(user, payload.aud) // rotates the refresh token
}

export async function logout(token: string | undefined) {
  if (!token) return
  try {
    const payload = verifyRefreshToken(token)
    await User.updateOne({ _id: payload.sub }, { $unset: { refresh_token_hash: 1 } })
  } catch {
    /* invalid token: nothing to revoke */
  }
}

export async function changePassword(userId: string, current: string, next: string, aud: TokenAud) {
  const user = await User.findById(userId).select('+password_hash')
  if (!user) throw unauthenticated()
  if (!(await bcrypt.compare(current, user.password_hash))) throw badRequest('Current password is incorrect.')
  user.password_hash = await bcrypt.hash(next, BCRYPT_ROUNDS)
  await user.save()
  return startSession(user, aud) // new refresh token; old sessions stop working
}
