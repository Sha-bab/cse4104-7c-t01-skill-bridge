import http from 'http'
import app from './app'
import { env } from './config/env'
import { connectDB } from './config/db'
import { initSockets } from './sockets'

async function main() {
  await connectDB()

  const server = http.createServer(app)
  initSockets(server)
  server.listen(env.PORT, () => console.log(`API on http://localhost:${env.PORT}`))
}

main().catch((err) => {
  console.error('Failed to start:', err)
  process.exit(1)
})
