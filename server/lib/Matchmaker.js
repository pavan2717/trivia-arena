import { MatchRoom } from './MatchRoom.js'
import { buildMatchQuestions } from './questions.js'
import { STARTING_MMR, STARTING_XP } from './rules.js'
import { saveMatch, saveTelemetry, upsertPlayer } from './persistence.js'

/**
 * In-memory matchmaking. Tickets are bucketed per discipline and paired
 * first-come-first-served; two players who asked for the same sub-section keep
 * it, otherwise the match widens to the whole discipline so nobody waits
 * forever on a niche lane.
 */
export class Matchmaker {
  constructor(io) {
    this.io = io
    this.queues = new Map()
    this.rooms = new Map()
    this.playerBySocket = new Map()
    this.roomBySocket = new Map()
  }

  register(socket, profile = {}) {
    const player = {
      socket,
      userId: profile.userId || `guest_${socket.id}`,
      username: profile.username || `Challenger-${socket.id.slice(0, 4)}`,
      xp: Number.isFinite(profile.xp) ? profile.xp : STARTING_XP,
      mmr: Number.isFinite(profile.mmr) ? profile.mmr : STARTING_MMR,
    }
    this.playerBySocket.set(socket.id, player)
    void upsertPlayer(player)
    return player
  }

  playerFor(socket) {
    return this.playerBySocket.get(socket.id) ?? this.register(socket)
  }

  async join(socket, payload = {}) {
    const disciplineId = payload.disciplineId
    if (!disciplineId) {
      socket.emit('queue:error', { message: 'A disciplineId is required to queue.' })
      return
    }

    const player = this.playerFor(socket)
    if (this.roomBySocket.has(socket.id)) {
      socket.emit('queue:error', { message: 'Already in a match.' })
      return
    }

    this.leave(socket, { silent: true })

    const bucket = this.queues.get(disciplineId) ?? []
    const waiting = bucket.shift()

    if (!waiting) {
      bucket.push({ player, selection: payload.selection ?? null, queuedAt: Date.now() })
      this.queues.set(disciplineId, bucket)
      socket.emit('queue:waiting', { disciplineId, position: bucket.length })
      return
    }

    this.queues.set(disciplineId, bucket)
    const selection = mergeSelections(waiting.selection, payload.selection)

    let questions
    try {
      questions = await buildMatchQuestions(disciplineId, selection)
    } catch (error) {
      for (const target of [waiting.player.socket, socket]) {
        target.emit('queue:error', { message: error.message })
      }
      return
    }

    // A player can vanish while questions load.
    if (!waiting.player.socket.connected || !socket.connected) {
      const survivor = waiting.player.socket.connected ? waiting.player : player
      if (survivor.socket.connected) void this.join(survivor.socket, { disciplineId, selection })
      return
    }

    const room = new MatchRoom({
      io: this.io,
      players: [waiting.player, player],
      questions,
      disciplineId,
      selection,
      onFinished: (record) => this.settle(record),
    })

    this.rooms.set(room.id, room)
    for (const entry of room.players) {
      this.roomBySocket.set(entry.socket.id, room)
    }
    room.start()
  }

  leave(socket, { silent = false } = {}) {
    let removed = false
    for (const [disciplineId, bucket] of this.queues) {
      const next = bucket.filter((ticket) => ticket.player.socket.id !== socket.id)
      if (next.length !== bucket.length) removed = true
      if (next.length === 0) this.queues.delete(disciplineId)
      else this.queues.set(disciplineId, next)
    }
    if (removed && !silent) socket.emit('queue:left', {})
  }

  submitAnswer(socket, payload = {}) {
    const room = this.roomBySocket.get(socket.id)
    if (!room) return
    room.submitAnswer(this.playerFor(socket), payload)
  }

  handleDisconnect(socket) {
    this.leave(socket, { silent: true })
    const room = this.roomBySocket.get(socket.id)
    if (room) room.handleDisconnect(this.playerFor(socket))
    this.playerBySocket.delete(socket.id)
    this.roomBySocket.delete(socket.id)
  }

  async settle(record) {
    const room = record.room
    for (const entry of room.players) {
      this.roomBySocket.delete(entry.socket.id)
    }
    this.rooms.delete(room.id)
    room.dispose()

    await saveMatch({ match: record.match, playerUpdates: record.playerUpdates })
    await saveTelemetry(record.telemetry)

    if (record.telemetry.length > 0) {
      console.log(
        `[match] ${room.id} ${record.endReason} · ${record.telemetry.length} telemetry events`,
      )
    }
  }

  stats() {
    return {
      activeMatches: this.rooms.size,
      connectedPlayers: this.playerBySocket.size,
      queues: Object.fromEntries(
        [...this.queues].map(([disciplineId, bucket]) => [disciplineId, bucket.length]),
      ),
    }
  }
}

function mergeSelections(a, b) {
  if (!a || !b) return a ?? b ?? null
  const merged = {}
  for (const key of ['subTopicId', 'medium', 'season', 'episode']) {
    if (a[key] && a[key] === b[key]) merged[key] = a[key]
  }
  return Object.keys(merged).length > 0 ? merged : null
}
