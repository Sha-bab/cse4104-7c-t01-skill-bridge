import type { Server } from 'socket.io'

// Kept separate from the gateway so services can push events without import cycles.
let io: Server | null = null

export const setIo = (server: Server) => {
  io = server
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload)
}
