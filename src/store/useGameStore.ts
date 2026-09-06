import { create } from 'zustand'
import { fetchMatchQuestions } from '../services/QuestionService'
import { rewardsForOutcome } from '../lib/economy'
import { loadProfile, saveProfile } from '../lib/profile'
import { ROUND_SECONDS, TOTAL_ROUNDS, scoreForElapsed } from '../lib/scoring'
import { flushTelemetry, loadPendingTelemetry, savePendingTelemetry } from '../lib/telemetry'
import type {
  GamePhase,
  LastMatchSummary,
  MatchOutcome,
  MatchSelection,
  Question,
  RoundPhase,
  RoundRecord,
  TelemetryEvent,
} from '../types'

interface GameState {
  phase: GamePhase
  roundPhase: RoundPhase
  categoryId: string | null
  matchSelection: MatchSelection | null
  questions: Question[]
  roundNumber: number
  playerScore: number
  botScore: number
  timeRemaining: number
  roundStartedAt: number | null
  playerChoice: number | null
  botChoice: number | null
  playerCorrect: boolean | null
  botCorrect: boolean | null
  playerPointsThisRound: number
  botPointsThisRound: number
  shakeToken: number
  roundLog: RoundRecord[]
  matchNonce: number
  error: string | null
  playerXP: number
  playerMMR: number
  matchesPlayed: number
  registrationPromptSeen: boolean
  showRegistrationModal: boolean
  telemetryQueue: TelemetryEvent[]
  lastMatch: LastMatchSummary | null
  economyApplied: boolean
}

interface GameActions {
  queueMatch: (categoryId: string, selection?: MatchSelection) => Promise<void>
  beginMatch: () => boolean
  setTimeRemaining: (seconds: number) => void
  submitPlayerAnswer: (index: number) => void
  submitBotAnswer: (index: number) => void
  timeoutRound: () => void
  advanceRound: () => void
  goHome: () => void
  rematch: () => void
  dismissRegistrationModal: () => void
}

type GameStore = GameState & GameActions

const playDefaults: Pick<
  GameState,
  | 'roundPhase'
  | 'roundNumber'
  | 'playerScore'
  | 'botScore'
  | 'timeRemaining'
  | 'roundStartedAt'
  | 'playerChoice'
  | 'botChoice'
  | 'playerCorrect'
  | 'botCorrect'
  | 'playerPointsThisRound'
  | 'botPointsThisRound'
  | 'shakeToken'
  | 'roundLog'
  | 'economyApplied'
> = {
  roundPhase: 'answering',
  roundNumber: 1,
  playerScore: 0,
  botScore: 0,
  timeRemaining: ROUND_SECONDS,
  roundStartedAt: null,
  playerChoice: null,
  botChoice: null,
  playerCorrect: null,
  botCorrect: null,
  playerPointsThisRound: 0,
  botPointsThisRound: 0,
  shakeToken: 0,
  roundLog: [],
  economyApplied: false,
}

function currentQuestion(state: GameState): Question | undefined {
  return state.questions[state.roundNumber - 1]
}

function elapsedSeconds(state: GameState): number {
  if (!state.roundStartedAt) return 0
  return Math.min(ROUND_SECONDS, Math.max(0, (Date.now() - state.roundStartedAt) / 1000))
}

function appendLog(state: GameState): RoundRecord[] {
  if (state.roundLog.some((row) => row.round === state.roundNumber)) {
    return state.roundLog
  }
  const question = currentQuestion(state)
  return [
    ...state.roundLog,
    {
      round: state.roundNumber,
      playerPoints: state.playerPointsThisRound,
      botPoints: state.botPointsThisRound,
      prompt: question?.prompt ?? `Round ${state.roundNumber}`,
    },
  ]
}

function persistSlice(state: Pick<GameState, 'playerXP' | 'playerMMR' | 'matchesPlayed' | 'registrationPromptSeen'>) {
  saveProfile({
    playerXP: state.playerXP,
    playerMMR: state.playerMMR,
    matchesPlayed: state.matchesPlayed,
    registrationPromptSeen: state.registrationPromptSeen,
  })
}

function outcomeOf(playerScore: number, botScore: number): MatchOutcome {
  if (playerScore > botScore) return 'win'
  if (playerScore < botScore) return 'loss'
  return 'draw'
}

const profile = loadProfile()

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'idle',
  categoryId: null,
  matchSelection: null,
  questions: [],
  matchNonce: 0,
  error: null,
  playerXP: profile.playerXP,
  playerMMR: profile.playerMMR,
  matchesPlayed: profile.matchesPlayed,
  registrationPromptSeen: profile.registrationPromptSeen,
  showRegistrationModal: false,
  telemetryQueue: loadPendingTelemetry(),
  lastMatch: null,
  ...playDefaults,

  queueMatch: async (categoryId: string, selection?: MatchSelection) => {
    const nonce = get().matchNonce + 1
    set({
      phase: 'matchmaking',
      categoryId,
      matchSelection: selection ?? null,
      questions: [],
      matchNonce: nonce,
      error: null,
      ...playDefaults,
    })
    try {
      const questions = await fetchMatchQuestions(categoryId, selection)
      if (get().matchNonce !== nonce) return
      set({ questions })
    } catch {
      if (get().matchNonce !== nonce) return
      set({
        phase: 'idle',
        error: 'The arena could not load this match. Try again.',
        questions: [],
      })
    }
  },

  beginMatch: () => {
    const state = get()
    if (state.phase !== 'matchmaking' || state.questions.length < TOTAL_ROUNDS) {
      return false
    }
    // Bank anything left over from a match the player refreshed out of.
    flushTelemetry(state.telemetryQueue)
    set({
      phase: 'playing',
      roundPhase: 'answering',
      roundNumber: 1,
      roundStartedAt: Date.now(),
      timeRemaining: ROUND_SECONDS,
      playerChoice: null,
      botChoice: null,
      playerCorrect: null,
      botCorrect: null,
      playerPointsThisRound: 0,
      botPointsThisRound: 0,
      telemetryQueue: [],
    })
    return true
  },

  setTimeRemaining: (seconds: number) => {
    set({ timeRemaining: seconds })
  },

  submitPlayerAnswer: (index: number) => {
    const state = get()
    if (state.phase !== 'playing' || state.roundPhase !== 'answering' || state.playerChoice !== null) {
      return
    }
    const question = currentQuestion(state)
    if (!question) return
    const elapsed = elapsedSeconds(state)
    const correct = index === question.correctIndex
    const points = correct ? scoreForElapsed(elapsed, state.roundNumber) : 0
    const event: TelemetryEvent = {
      type: 'ANSWER_CLICKED',
      msElapsed: Math.round(elapsed * 1000),
      isCorrect: correct,
      timestamp: Date.now(),
    }
    const telemetryQueue = [...state.telemetryQueue, event]
    savePendingTelemetry(telemetryQueue)
    set({
      playerChoice: index,
      playerCorrect: correct,
      playerPointsThisRound: points,
      playerScore: state.playerScore + points,
      shakeToken: correct ? state.shakeToken : state.shakeToken + 1,
      telemetryQueue,
    })
    const merged = { ...get() }
    if (merged.botChoice !== null) {
      set({ roundPhase: 'reveal', roundLog: appendLog(merged) })
    }
  },

  submitBotAnswer: (index: number) => {
    const state = get()
    if (state.phase !== 'playing' || state.roundPhase !== 'answering' || state.botChoice !== null) {
      return
    }
    const question = currentQuestion(state)
    if (!question) return
    const correct = index === question.correctIndex
    const points = correct ? scoreForElapsed(elapsedSeconds(state), state.roundNumber) : 0
    set({
      botChoice: index,
      botCorrect: correct,
      botPointsThisRound: points,
      botScore: state.botScore + points,
    })
    const merged = { ...get() }
    if (merged.playerChoice !== null) {
      set({ roundPhase: 'reveal', roundLog: appendLog(merged) })
    }
  },

  timeoutRound: () => {
    const state = get()
    if (state.phase !== 'playing' || state.roundPhase !== 'answering') return
    const question = currentQuestion(state)
    if (!question) return

    let playerChoice = state.playerChoice
    let playerCorrect = state.playerCorrect
    let playerPointsThisRound = state.playerPointsThisRound
    let playerScore = state.playerScore
    let botChoice = state.botChoice
    let botCorrect = state.botCorrect
    let botPointsThisRound = state.botPointsThisRound
    let botScore = state.botScore
    let shakeToken = state.shakeToken

    if (playerChoice === null) {
      playerCorrect = false
      playerPointsThisRound = 0
      shakeToken += 1
    }
    if (botChoice === null) {
      botCorrect = false
      botPointsThisRound = 0
    }

    const next: GameState = {
      ...state,
      playerChoice,
      playerCorrect,
      playerPointsThisRound,
      playerScore,
      botChoice,
      botCorrect,
      botPointsThisRound,
      botScore,
      shakeToken,
      timeRemaining: 0,
      roundPhase: 'reveal',
    }
    set({
      ...next,
      roundLog: appendLog(next),
    })
  },

  advanceRound: () => {
    const state = get()
    if (state.roundPhase !== 'reveal') return
    if (state.roundNumber < TOTAL_ROUNDS) {
      set({
        roundNumber: state.roundNumber + 1,
        roundPhase: 'answering',
        roundStartedAt: Date.now(),
        timeRemaining: ROUND_SECONDS,
        playerChoice: null,
        botChoice: null,
        playerCorrect: null,
        botCorrect: null,
        playerPointsThisRound: 0,
        botPointsThisRound: 0,
      })
      return
    }

    if (state.economyApplied) {
      set({ phase: 'results', roundStartedAt: null })
      return
    }

    const outcome = outcomeOf(state.playerScore, state.botScore)
    const rewards = rewardsForOutcome(outcome)
    const playerXP = state.playerXP + rewards.xp
    const playerMMR = Math.max(0, state.playerMMR + rewards.mmr)
    const matchesPlayed = state.matchesPlayed + 1
    const lastMatch: LastMatchSummary = {
      playerScore: state.playerScore,
      botScore: state.botScore,
      roundLog: state.roundLog,
      outcome,
      xpBefore: state.playerXP,
      xpGained: rewards.xp,
      mmrBefore: state.playerMMR,
      mmrDelta: rewards.mmr,
    }

    flushTelemetry(state.telemetryQueue)

    const nextSlice = {
      playerXP,
      playerMMR,
      matchesPlayed,
      registrationPromptSeen: state.registrationPromptSeen,
    }
    persistSlice(nextSlice)

    set({
      phase: 'results',
      roundStartedAt: null,
      playerXP,
      playerMMR,
      matchesPlayed,
      lastMatch,
      economyApplied: true,
      telemetryQueue: [],
      showRegistrationModal: matchesPlayed === 3 && !state.registrationPromptSeen,
    })
  },

  goHome: () => {
    set({
      phase: 'idle',
      categoryId: null,
      matchSelection: null,
      questions: [],
      error: null,
      showRegistrationModal: false,
      ...playDefaults,
    })
  },

  rematch: () => {
    const { categoryId, matchSelection } = get()
    if (!categoryId) {
      get().goHome()
      return
    }
    void get().queueMatch(categoryId, matchSelection ?? undefined)
  },

  dismissRegistrationModal: () => {
    set({ showRegistrationModal: false, registrationPromptSeen: true })
    persistSlice(get())
  },
}))
