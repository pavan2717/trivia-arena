import type { MatchOutcome } from '../types'

export const XP_WIN = 100
export const XP_LOSS = 25
export const MMR_WIN = 25
export const MMR_LOSS = -15
export const XP_PER_LEVEL = 100
export const STARTING_MMR = 1000
export const STARTING_XP = 0

export function levelFromXP(xp: number): number {
  return 1 + Math.floor(Math.max(0, xp) / XP_PER_LEVEL)
}

export function displayLevel(xp: number, matchesPlayed: number): number {
  const fromXp = levelFromXP(xp)
  const fromMatches = 1 + Math.floor(Math.max(0, matchesPlayed) / 3)
  return Math.max(fromXp, fromMatches)
}

export function xpIntoLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL
}

export function rewardsForOutcome(outcome: MatchOutcome): { xp: number; mmr: number } {
  if (outcome === 'win') return { xp: XP_WIN, mmr: MMR_WIN }
  if (outcome === 'loss') return { xp: XP_LOSS, mmr: MMR_LOSS }
  return { xp: XP_LOSS, mmr: 0 }
}
