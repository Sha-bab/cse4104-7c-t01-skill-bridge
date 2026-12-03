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

export function assertPdfSignature(buffer: Buffer): void {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw badRequest('Invalid PDF file.')
  }
}

export function safeFileName(name: string): string {
  const base = path.basename(name || 'note.pdf').replace(/[^a-zA-Z0-9._-]/g, '_')
  return base || 'note.pdf'
}
