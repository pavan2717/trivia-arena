import { randomUUID } from 'node:crypto'
import {
  COUNTDOWN_MS,
  LATE_ANSWER_GRACE_MS,
  REVEAL_MS,
  ROUND_SECONDS,
  TOTAL_ROUNDS,
  outcomeFor,
  rewardsForOutcome,
  scoreForElapsed,
} from './rules.js'

function publicPlayer(player) {
  return {
    playerId: player.userId,
    username: player.username,
    mmr: player.mmr,
    level: 1 + Math.floor(Math.max(0, player.xp) / 100),
  }
}

/**
 * One authoritative 1v1 match.
 *
 * The server owns the clock: every round carries a `deadline` in server time
 * plus the `serverTime` it was sent at, so both clients can render the same
 * 10-second countdown regardless of their own drift. Scores are computed here
 * from the server's own elapsed measurement — a client never reports its time.
 */
export class MatchRoom {
  constructor({ io, players, questions, disciplineId, selection, onFinished }) {
    this.id = randomUUID()
    this.io = io
    this.players = players
    this.questions = questions
    this.disciplineId = disciplineId
    this.selection = selection ?? null
    this.onFinished = onFinished

    this.room = `match:${this.id}`
    this.roundNumber = 0
    this.roundStartedAt = null
    this.deadline = null
    this.answers = new Map()
    this.scores = new Map(players.map((player) => [player.userId, 0]))
    this.roundLog = []
    this.telemetry = []
    this.startedAt = new Date()
    this.finished = false
    this.timer = null
  }

  opponentOf(player) {
    return this.players.find((entry) => entry.userId !== player.userId)
  }

  scoreboard() {
    return Object.fromEntries(this.scores)
  }

  start() {
    const startsAt = Date.now() + COUNTDOWN_MS
    for (const player of this.players) {
      player.socket.join(this.room)
      player.socket.emit('match:found', {
        matchId: this.id,
        you: publicPlayer(player),
        opponent: publicPlayer(this.opponentOf(player)),
        disciplineId: this.disciplineId,
        selection: this.selection,
        totalRounds: TOTAL_ROUNDS,
        roundSeconds: ROUND_SECONDS,
        serverTime: Date.now(),
        startsAt,
      })
    }
    this.timer = setTimeout(() => this.startRound(1), COUNTDOWN_MS)
  }

  startRound(round) {
    if (this.finished) return
    const question = this.questions[round - 1]
    if (!question) {
      this.finish('COMPLETED')
      return
    }

    this.roundNumber = round
    this.answers = new Map()
    this.roundStartedAt = Date.now()
    this.deadline = this.roundStartedAt + ROUND_SECONDS * 1000

    // correctIndex is deliberately withheld until the reveal.
    this.io.to(this.room).emit('round:start', {
      matchId: this.id,
      round,
      totalRounds: TOTAL_ROUNDS,
      question: { id: question.id, prompt: question.prompt, options: question.options },
      roundSeconds: ROUND_SECONDS,
      serverTime: this.roundStartedAt,
      deadline: this.deadline,
      scores: this.scoreboard(),
    })

    this.timer = setTimeout(
      () => this.endRound('timeout'),
      ROUND_SECONDS * 1000 + LATE_ANSWER_GRACE_MS,
    )
  }

  submitAnswer(player, { round, choice }) {
    if (this.finished || round !== this.roundNumber) return
    if (this.answers.has(player.userId)) return
    if (!Number.isInteger(choice) || choice < 0 || choice > 3) return

    const question = this.questions[this.roundNumber - 1]
    const elapsedMs = Math.min(
      ROUND_SECONDS * 1000,
      Math.max(0, Date.now() - this.roundStartedAt),
    )
    const isCorrect = choice === question.correctIndex
    const points = isCorrect ? scoreForElapsed(elapsedMs / 1000, this.roundNumber) : 0

    this.answers.set(player.userId, { choice, isCorrect, points, msElapsed: Math.round(elapsedMs) })
    this.scores.set(player.userId, this.scores.get(player.userId) + points)
    this.telemetry.push({
      type: 'ANSWER_CLICKED',
      userId: player.userId,
      matchId: this.id,
      questionId: question.id,
      round: this.roundNumber,
      msElapsed: Math.round(elapsedMs),
      isCorrect,
      timestamp: new Date(),
    })

    // Tell the room someone locked in, without leaking which option.
    this.io.to(this.room).emit('round:locked', { round: this.roundNumber, playerId: player.userId })

    if (this.answers.size === this.players.length) {
      this.endRound('both-answered')
    }
  }

  endRound(reason) {
    if (this.finished) return
    clearTimeout(this.timer)
    const question = this.questions[this.roundNumber - 1]

    const results = this.players.map((player) => {
      const answer = this.answers.get(player.userId)
      return {
        playerId: player.userId,
        choice: answer?.choice ?? null,
        isCorrect: answer?.isCorrect ?? false,
        points: answer?.points ?? 0,
        msElapsed: answer?.msElapsed ?? null,
        totalScore: this.scores.get(player.userId),
      }
    })

    this.roundLog.push({ round: this.roundNumber, prompt: question.prompt, results })

    const nextAt = Date.now() + REVEAL_MS
    this.io.to(this.room).emit('round:reveal', {
      matchId: this.id,
      round: this.roundNumber,
      reason,
      correctIndex: question.correctIndex,
      results,
      scores: this.scoreboard(),
      serverTime: Date.now(),
      nextAt,
    })

    this.timer = setTimeout(() => {
      if (this.roundNumber >= TOTAL_ROUNDS) this.finish('COMPLETED')
      else this.startRound(this.roundNumber + 1)
    }, REVEAL_MS)
  }

  finish(endReason, forfeitedBy = null) {
    if (this.finished) return
    this.finished = true
    clearTimeout(this.timer)

    const summaries = this.players.map((player) => {
      const opponent = this.opponentOf(player)
      const myScore = this.scores.get(player.userId)
      const theirScore = this.scores.get(opponent.userId)
      const outcome =
        forfeitedBy === null
          ? outcomeFor(myScore, theirScore)
          : forfeitedBy === player.userId
            ? 'loss'
            : 'win'
      const rewards = rewardsForOutcome(outcome)
      return { player, opponent, myScore, theirScore, outcome, rewards }
    })

    for (const summary of summaries) {
      // Mirrors the client's LastMatchSummary so the results screen can bind directly.
      summary.player.socket.emit('match:end', {
        matchId: this.id,
        endReason,
        outcome: summary.outcome,
        playerScore: summary.myScore,
        opponentScore: summary.theirScore,
        opponent: publicPlayer(summary.opponent),
        xpBefore: summary.player.xp,
        xpGained: summary.rewards.xp,
        mmrBefore: summary.player.mmr,
        mmrDelta: summary.rewards.mmr,
        roundLog: this.roundLog,
      })
      summary.player.socket.leave(this.room)
    }

    // Keep the in-memory session current so a rematch reports the right "before" values.
    for (const summary of summaries) {
      summary.player.xp += summary.rewards.xp
      summary.player.mmr = Math.max(0, summary.player.mmr + summary.rewards.mmr)
    }

    const winner = summaries.find((summary) => summary.outcome === 'win')
    const [first, second] = summaries

    this.onFinished?.({
      room: this,
      endReason,
      telemetry: this.telemetry,
      match: {
        id: this.id,
        player1Id: first.player.userId,
        player2Id: second.player.userId,
        winnerId: winner ? winner.player.userId : null,
        player1Score: first.myScore,
        player2Score: second.myScore,
        disciplineId: this.disciplineId,
        subSectionId: this.selection?.subTopicId ?? null,
        endReason,
        rounds: this.roundLog,
        startedAt: this.startedAt,
        endedAt: new Date(),
      },
      playerUpdates: summaries.map((summary) => ({
        userId: summary.player.userId,
        xpGained: summary.rewards.xp,
        mmrDelta: summary.rewards.mmr,
      })),
    })
  }

  handleDisconnect(player) {
    if (this.finished) return
    const opponent = this.opponentOf(player)
    opponent?.socket.emit('match:opponent-left', { matchId: this.id })
    this.finish('FORFEIT', player.userId)
  }

  dispose() {
    clearTimeout(this.timer)
  }
}
