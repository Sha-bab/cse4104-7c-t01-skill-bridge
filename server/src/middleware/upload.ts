import path from 'path'
import multer from 'multer'
import { env } from '../config/env'
import { badRequest } from '../utils/errors'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      cb(badRequest('Only PDF files are allowed.'))
      return
    }
    cb(null, true)
  },
})

export const uploadPdf = upload.single('file')

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg') {
      cb(badRequest('Only PNG and JPEG images are allowed.'))
      return
    }
    cb(null, true)
  },
})

export const uploadAvatar = avatarUpload.single('file')

export function assertPdfSignature(buffer: Buffer): void {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw badRequest('Invalid PDF file.')
  }
}

export function assertImageSignature(buffer: Buffer): 'image/png' | 'image/jpeg' {
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  if (isPng) return 'image/png'

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  if (isJpeg) return 'image/jpeg'

  throw badRequest('Invalid PNG or JPEG image.')
}

export function safeFileName(name: string): string {
  const base = path.basename(name || 'note.pdf').replace(/[^a-zA-Z0-9._-]/g, '_')
  return base || 'note.pdf'
}
