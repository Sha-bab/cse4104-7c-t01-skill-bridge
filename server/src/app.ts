import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { env } from './config/env'
import { errorHandler, notFoundHandler } from './middleware/errorHandler'
import adminRouter from './modules/admin/admin.routes'
import aiRouter from './modules/ai/ai.routes'
import aiNotesRouter from './modules/ai-notes/ai-notes.routes'
import authRouter from './modules/auth/auth.routes'
import chatRouter from './modules/chat/chat.routes'
import coursesRouter, { departmentsRouter } from './modules/courses/courses.routes'
import notificationsRouter from './modules/notifications/notifications.routes'
import resourcesRouter from './modules/resources/resources.routes'
import sessionsRouter from './modules/sessions/sessions.routes'
import skillRequestsRouter from './modules/skill-requests/skill-requests.routes'
import skillsRouter, { mySkillsRouter } from './modules/skills/skills.routes'
import usersRouter from './modules/users/users.routes'

const app = express()

app.set('trust proxy', 1) // needed behind Render/Railway so rate limits see the real IP
app.use(helmet())
app.use(cors({ origin: env.CLIENT_URL, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/api/v1/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } })
})

app.use('/api/v1/auth', authRouter)
app.use('/api/v1/admin', adminRouter)
app.use('/api/v1/departments', departmentsRouter)
app.use('/api/v1/courses', coursesRouter)
app.use('/api/v1/skills', skillsRouter)
app.use('/api/v1/users/me/skills', mySkillsRouter) // must come before /users
app.use('/api/v1/users', usersRouter)
app.use('/api/v1/resources', resourcesRouter)
app.use('/api/v1/notifications', notificationsRouter)
app.use('/api/v1/ai', aiRouter)
app.use('/api/v1/ai-notes', aiNotesRouter)
app.use('/api/v1/skill-requests', skillRequestsRouter)
app.use('/api/v1/sessions', sessionsRouter)
app.use('/api/v1/conversations', chatRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
