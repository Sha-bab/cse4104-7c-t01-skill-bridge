import mongoose from 'mongoose'
import { Readable } from 'stream'
import { env } from '../config/env'

let bucket: mongoose.mongo.GridFSBucket | null = null

function getBucket(): mongoose.mongo.GridFSBucket {
  const db = mongoose.connection.db
  if (!db) throw new Error('Database not connected')
  if (!bucket) {
    bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: env.STORAGE_BUCKET_NAME })
  }
  return bucket
}

export async function putFile(buffer: Buffer, filename: string, contentType: string): Promise<string> {
  const b = getBucket()
  return new Promise((resolve, reject) => {
    const upload = b.openUploadStream(filename, { contentType })
    upload.on('error', reject)
    upload.on('finish', () => resolve(upload.id.toString()))
    Readable.from(buffer).pipe(upload)
  })
}

export function openFile(key: string): NodeJS.ReadableStream {
  return getBucket().openDownloadStream(new mongoose.Types.ObjectId(key))
}

export async function deleteFile(key: string): Promise<void> {
  await getBucket().delete(new mongoose.Types.ObjectId(key))
}
