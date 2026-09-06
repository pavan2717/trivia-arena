import http from 'node:http'
import cors from 'cors'
import express from 'express'
import { Server } from 'socket.io'
import { config, databaseEnabled } from './config.js'
import { Matchmaker } from './lib/Matchmaker.js'
import { disciplines, subSections } from './lib/questions.js'
import { disconnect, saveTelemetry, warmUp } from './lib/persistence.js'
import { ROUND_SECONDS, TOTAL_ROUNDS } from './lib/rules.js'

const app = express()
app.use(cors({ origin: config.clientOrigins }))
app.use(express.json({ limit: '2mb' }))

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: config.clientOrigins, methods: ['GET', 'POST'] },
})
const matchmaker = new Matchmaker(io)

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    uptime: process.uptime(),
    database: databaseEnabled ? 'configured' : 'off',
    rules: { roundSeconds: ROUND_SECONDS, totalRounds: TOTAL_ROUNDS },
    ...matchmaker.stats(),
  })
})

app.get('/api/catalog', (_req, res) => {
  res.json({ disciplines, subSections })
})

/** Batch endpoint for the client's telemetryQueue when it flushes outside a match. */
app.post('/api/telemetry', async (req, res) => {
  const events = Array.isArray(req.body?.events) ? req.body.events : []
  await saveTelemetry(
    events.map((event) => ({
      type: event.type ?? 'ANSWER_CLICKED',
      userId: event.userId ?? null,
      matchId: event.matchId ?? null,
      questionId: event.questionId ?? null,
      round: event.round ?? null,
      msElapsed: event.msElapsed ?? null,
      isCorrect: event.isCorrect ?? null,
      timestamp: event.timestamp ? new Date(event.timestamp) : new Date(),
    })),
  )
  res.json({ received: events.length, persisted: databaseEnabled })
})

io.on('connection', (socket) => {
  socket.on('player:identify', (profile) => {
    const player = matchmaker.register(socket, profile ?? {})
    socket.emit('player:identified', {
      playerId: player.userId,
      username: player.username,
      xp: player.xp,
      mmr: player.mmr,
    })
  })

  socket.on('queue:join', (payload) => {
    void matchmaker.join(socket, payload ?? {})
  })

  socket.on('queue:leave', () => matchmaker.leave(socket))

  socket.on('answer:submit', (payload) => matchmaker.submitAnswer(socket, payload ?? {}))

  /** Lets a client correct for clock drift before a round starts. */
  socket.on('time:sync', (clientSentAt, ack) => {
    if (typeof ack === 'function') ack({ clientSentAt, serverTime: Date.now() })
  })

  socket.on('disconnect', () => matchmaker.handleDisconnect(socket))
})

async function shutdown(signal) {
  console.log(`\n[server] ${signal} received, closing`)
  io.close()
  server.close()
  await disconnect()
  process.exit(0)
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))

await warmUp()
server.listen(config.port, () => {
  console.log(`[server] arena online at http://localhost:${config.port}`)
  console.log(`[server] origins: ${config.clientOrigins.join(', ')}`)
  console.log(`[server] database: ${databaseEnabled ? 'configured' : 'off (in-memory only)'}`)
})
