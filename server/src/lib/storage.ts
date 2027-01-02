import crypto from 'crypto'
import mongoose from 'mongoose'
import { PassThrough, Readable } from 'stream'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { env } from '../config/env'

const S3_KEY_PREFIX = 's3:'

let bucket: mongoose.mongo.GridFSBucket | null = null
let s3Client: S3Client | null = null

function getGridFsBucket(): mongoose.mongo.GridFSBucket {
  const db = mongoose.connection.db
  if (!db) throw new Error('Database not connected')
  if (!bucket) {
    bucket = new mongoose.mongo.GridFSBucket(db, {
      bucketName: env.STORAGE_BUCKET_NAME,
    })
  }
  return bucket
}

function getS3Config() {
  if (
    !env.S3_BUCKET ||
    !env.S3_ACCESS_KEY_ID ||
    !env.S3_SECRET_ACCESS_KEY
  ) {
    throw new Error(
      'S3 storage is selected but S3_BUCKET, S3_ACCESS_KEY_ID, or S3_SECRET_ACCESS_KEY is missing in server/.env',
    )
  }
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.S3_REGION || 'auto',
      endpoint: env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
      // Needed by some S3-compatible providers such as Backblaze B2 / MinIO
      forcePathStyle: Boolean(env.S3_ENDPOINT),
    })
  }
  return { client: s3Client, bucket: env.S3_BUCKET }
}

function isS3Key(key: string): boolean {
  return key.startsWith(S3_KEY_PREFIX)
}

function stripS3Prefix(key: string): string {
  return key.slice(S3_KEY_PREFIX.length)
}

export async function putFile(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<string> {
  if (env.STORAGE_PROVIDER === 's3') {
    const { client, bucket: s3Bucket } = getS3Config()
    const objectKey = `${crypto.randomUUID()}-${filename}`
    await client.send(
      new PutObjectCommand({
        Bucket: s3Bucket,
        Key: objectKey,
        Body: buffer,
        ContentType: contentType,
      }),
    )
    return `${S3_KEY_PREFIX}${objectKey}`
  }

  const b = getGridFsBucket()
  return new Promise((resolve, reject) => {
    const upload = b.openUploadStream(filename, { contentType })
    upload.on('error', reject)
    upload.on('finish', () => resolve(upload.id.toString()))
    Readable.from(buffer).pipe(upload)
  })
}

export function openFile(key: string): NodeJS.ReadableStream {
  if (isS3Key(key)) {
    const { client, bucket: s3Bucket } = getS3Config()
    const passthrough = new PassThrough()
    client
      .send(
        new GetObjectCommand({
          Bucket: s3Bucket,
          Key: stripS3Prefix(key),
        }),
      )
      .then((res) => {
        if (!res.Body) {
          passthrough.destroy(new Error('Stored object body is empty'))
          return
        }
        const bodyStream = res.Body as NodeJS.ReadableStream
        bodyStream.on('error', (err) => passthrough.destroy(err))
        bodyStream.pipe(passthrough)
      })
      .catch((err) => passthrough.destroy(err))
    return passthrough
  }

  // Backward-compatible read for existing GridFS files (24-hex ObjectId keys)
  return getGridFsBucket().openDownloadStream(new mongoose.Types.ObjectId(key))
}

export async function deleteFile(key: string): Promise<void> {
  if (isS3Key(key)) {
    const { client, bucket: s3Bucket } = getS3Config()
    await client.send(
      new DeleteObjectCommand({
        Bucket: s3Bucket,
        Key: stripS3Prefix(key),
      }),
    )
    return
  }

  await getGridFsBucket().delete(new mongoose.Types.ObjectId(key))
}
