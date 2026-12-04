import http from 'http'
import { Server } from 'socket.io'
import { env } from '../config/env'
import { User } from '../models'
import { sendMessage } from '../modules/chat/chat.service'
import { verifyAccessToken } from '../utils/tokens'
import { setIo } from './emitter'

// Client connects with: io(API_URL, { auth: { token: accessToken } })
// Server -> client events: "message:new", "notification:new". Client -> server: "message:send".
export function initSockets(server: http.Server) {
  const io = new Server(server, { cors: { origin: env.CLIENT_URL, credentials: true } })
  setIo(io)

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined
      if (!token) throw new Error('no token')
      const p = verifyAccessToken(token)
      const user = await User.findById(p.sub).select('role account_status')
      const blocked = ['suspended', 'blocked', 'deleted']
      if (!user || p.aud !== 'app' || (user.role !== 'student' && user.role !== 'faculty') || blocked.includes(user.account_status)) {
        throw new Error('not allowed')
      }
      socket.data.userId = user.id
      next()
    } catch {
      next(new Error('UNAUTHENTICATED'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string
    socket.join(`user:${userId}`) // every notification / message for this user goes to this room

    socket.on('message:send', async (payload: any, ack?: (r: unknown) => void) => {
      try {
        const message = await sendMessage(userId, String(payload?.conversation_id), String(payload?.message_text ?? ''))
        ack?.({ ok: true, message })
      } catch (err: any) {
        ack?.({ ok: false, error: err?.message ?? 'Could not send the message.' })
      }
    })
  })
  return io
}
