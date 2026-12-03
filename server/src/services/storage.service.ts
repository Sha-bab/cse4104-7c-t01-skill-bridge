import crypto from 'crypto'
import fs from 'fs'
import fsp from 'fs/promises'
import path from 'path'
import { Readable } from 'stream'
import mongoose from 'mongoose'
import { env } from '../config/env'
import type { StorageProvider } from '../types/storage'
import { AppError } from '../utils/AppError'

const LOCAL_ROOT = path.resolve(process.cwd(), 'uploads')

export interface StoredFile {
  key: string
  provider: StorageProvider
  size: number
  contentType?: string
  originalName?: string
}

export interface StoredFileStream {
  stream: Readable
  contentType?: string
  contentLength?: number
}

const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    '.pptx',
  'application/vnd.ms-powerpoint': '.ppt',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'text/plain': '.txt',
  'text/markdown': '.md',
}

const extensionFor = (originalName: string, contentType?: string): string => {
  const fromName = path.extname(originalName).toLowerCase()
  if (fromName) {
    return fromName
  }
  return contentType ? (MIME_EXTENSIONS[contentType] ?? '') : ''
}

const buildKey = (
  folder: string,
  originalName: string,
  contentType?: string,
): string => {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'files'
  return `${safeFolder}/${crypto.randomUUID()}${extensionFor(originalName, contentType)}`
}

const safeLocalPath = (key: string): string => {
  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '')
  const absolute = path.resolve(LOCAL_ROOT, normalized)
  const rootWithSeparator = LOCAL_ROOT.endsWith(path.sep)
    ? LOCAL_ROOT
    : `${LOCAL_ROOT}${path.sep}`

  if (absolute !== LOCAL_ROOT && !absolute.startsWith(rootWithSeparator)) {
    throw new AppError('Invalid storage key', 400)
  }

  return absolute
}

const getGridFsBucket = (): mongoose.mongo.GridFSBucket => {
  const db = mongoose.connection.db
  if (mongoose.connection.readyState !== 1 || !db) {
    throw new AppError('File storage is unavailable', 503)
  }
  return new mongoose.mongo.GridFSBucket(db, {
    bucketName: env.STORAGE_BUCKET_NAME,
  })
}

/**
 * Persists a buffer using the configured storage provider.
 * `gridfs` stores the file in MongoDB so it survives redeploys; `local` is
 * intended for development and writes under server/uploads.
 */
export const storeBuffer = async (
  buffer: Buffer,
  originalName: string,
  contentType: string | undefined,
  folder = 'resources',
): Promise<StoredFile> => {
  const key = buildKey(folder, originalName, contentType)

  if (env.STORAGE_PROVIDER === 'gridfs') {
    const bucket = getGridFsBucket()
    await new Promise<void>((resolve, reject) => {
      const upload = bucket.openUploadStream(key, {
        contentType,
        metadata: { originalName },
      })
      upload.once('error', reject)
      upload.once('finish', resolve)
      upload.end(buffer)
    })

    return {
      key,
      provider: 'gridfs',
      size: buffer.length,
      contentType,
      originalName,
    }
  }

  const absolutePath = safeLocalPath(key)
  await fsp.mkdir(path.dirname(absolutePath), { recursive: true })
  await fsp.writeFile(absolutePath, buffer)

  return {
    key,
    provider: 'local',
    size: buffer.length,
    contentType,
    originalName,
  }
}

/**
 * Opens a readable stream for a stored file.
 */
export const openStoredFile = async (
  key: string,
  provider: StorageProvider = env.STORAGE_PROVIDER,
): Promise<StoredFileStream> => {
  if (provider === 'gridfs') {
    const bucket = getGridFsBucket()
    const files = await bucket.find({ filename: key }).limit(1).toArray()
    if (files.length === 0) {
      throw new AppError('Stored file not found', 404)
    }

    const file = files[0]
    return {
      stream: bucket.openDownloadStreamByName(key),
      contentType: file.contentType,
      contentLength: file.length,
    }
  }

  const absolutePath = safeLocalPath(key)
  const stat = await fsp.stat(absolutePath).catch(() => null)
  if (!stat) {
    throw new AppError('Stored file not found', 404)
  }

  return {
    stream: fs.createReadStream(absolutePath),
    contentLength: stat.size,
  }
}

/**
 * Reads a stored file fully into memory. Used by RAG text extraction.
 */
export const readStoredFile = async (
  key: string,
  provider: StorageProvider = env.STORAGE_PROVIDER,
): Promise<Buffer> => {
  const { stream } = await openStoredFile(key, provider)
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

export const deleteStoredFile = async (
  key: string,
  provider: StorageProvider = env.STORAGE_PROVIDER,
): Promise<void> => {
  if (provider === 'gridfs') {
    const bucket = getGridFsBucket()
    const files = await bucket.find({ filename: key }).toArray()
    await Promise.all(files.map((file) => bucket.delete(file._id)))
    return
  }

  await fsp.unlink(safeLocalPath(key)).catch(() => undefined)
}

/**
 * Converts a legacy `/uploads/...` URL into a local storage key.
 */
export const legacyLocalKey = (fileUrl: string): string | null => {
  if (!fileUrl.startsWith('/uploads/')) {
    return null
  }
  return fileUrl.slice('/uploads/'.length)
}
