/**
 * Plays one full 1v1 match against a running server and asserts the protocol.
 *
 *   npm start          # in one shell
 *   npm run smoke      # in another
 */
import assert from 'node:assert/strict'
import { io } from 'socket.io-client'

const URL = process.env.SMOKE_URL ?? 'http://localhost:4000'
const DISCIPLINE = process.env.SMOKE_DISCIPLINE ?? 'silver-screen'

function connect(name, answerDelayMs) {
  const socket = io(URL, { transports: ['websocket'] })
  const seen = { rounds: [], reveals: [], deadlines: [], end: null, leakedAnswer: false }

  socket.on('connect', () => socket.emit('player:identify', { username: name }))
  socket.on('round:start', (payload) => {
    seen.rounds.push(payload.round)
    seen.deadlines.push(payload.deadline)
    if ('correctIndex' in payload.question) seen.leakedAnswer = true
    setTimeout(() => {
      socket.emit('answer:submit', { round: payload.round, choice: payload.round % 4 })
    }, answerDelayMs)
  })
  socket.on('round:reveal', (payload) => seen.reveals.push(payload))
  socket.on('queue:error', (payload) => console.error(`[${name}] queue error`, payload))

  const finished = new Promise((resolve) => {
    socket.on('match:end', (payload) => {
      seen.end = payload
      resolve(payload)
    })
  })

  return { name, socket, seen, finished }
}

const alpha = connect('Alpha', 150)
const bravo = connect('Bravo', 900)

for (const client of [alpha, bravo]) {
  await new Promise((resolve) => client.socket.on('player:identified', resolve))
  client.socket.emit('queue:join', { disciplineId: DISCIPLINE })
}

const timeout = setTimeout(() => {
  console.error('✗ match did not finish within 40s')
  process.exit(1)
}, 40_000)

const [endA, endB] = await Promise.all([alpha.finished, bravo.finished])
clearTimeout(timeout)

assert.equal(alpha.seen.rounds.length, 7, 'Alpha should see 7 rounds')
assert.equal(bravo.seen.rounds.length, 7, 'Bravo should see 7 rounds')
assert.ok(!alpha.seen.leakedAnswer, 'round:start must not leak correctIndex')
assert.deepEqual(alpha.seen.deadlines, bravo.seen.deadlines, 'both clients share one clock')
assert.equal(endA.playerScore, endB.opponentScore, 'scores must agree across clients')
assert.equal(endA.endReason, 'COMPLETED')
assert.ok(endA.roundLog.length === 7, 'round log should carry every round')
assert.equal(endA.outcome === 'win' ? endB.outcome : 'ok', endA.outcome === 'win' ? 'loss' : 'ok')

const fastest = alpha.seen.reveals[0].results.find((r) => r.playerId === endA.opponent.playerId)
console.log('\n✓ full match completed')
console.log(`  clock aligned across both clients on all ${alpha.seen.deadlines.length} rounds`)
console.log(`  Alpha ${endA.playerScore} — ${endB.playerScore} Bravo  (${endA.outcome} / ${endB.outcome})`)
console.log(`  Alpha xp +${endA.xpGained}, mmr ${endA.mmrDelta >= 0 ? '+' : ''}${endA.mmrDelta}`)
console.log(`  round 1 opponent latency: ${fastest?.msElapsed}ms`)

alpha.socket.close()
bravo.socket.close()
process.exit(0)
