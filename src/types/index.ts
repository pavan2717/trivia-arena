export interface Category {
  id: string
  name: string
  emoji: string
  tagline: string
  blurb: string
  gradient: string
  glow: string
  ink: string
}

export type SilverMedium = 'movies' | 'series'

export interface SubTopic {
  id: string
  categoryId: string
  name: string
  blurb: string
  medium?: SilverMedium
}

export interface Question {
  id: string
  categoryId: string
  prompt: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  subTopicId?: string
  medium?: SilverMedium
  season?: number
  episode?: number
}

export interface MatchSelection {
  subTopicId?: string
  medium?: SilverMedium
  season?: number
  episode?: number
}

export type GamePhase = 'idle' | 'matchmaking' | 'playing' | 'results'
export type RoundPhase = 'answering' | 'reveal'
export type MatchOutcome = 'win' | 'loss' | 'draw'

export interface RoundRecord {
  round: number
  playerPoints: number
  botPoints: number
  prompt: string
}

export interface TelemetryEvent {
  type: 'ANSWER_CLICKED'
  msElapsed: number
  isCorrect: boolean
  timestamp: number
}

export interface LastMatchSummary {
  playerScore: number
  botScore: number
  roundLog: RoundRecord[]
  outcome: MatchOutcome
  xpBefore: number
  xpGained: number
  mmrBefore: number
  mmrDelta: number
}
