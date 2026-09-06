/**
 * Authoritative copy of the match rules. These values must stay in sync with
 * `src/lib/scoring.ts` and `src/lib/economy.ts` on the client — the client is
 * only ever a renderer, the server decides what actually happened.
 */

export const ROUND_SECONDS = 10
export const TOTAL_ROUNDS = 7
export const REVEAL_MS = 2000
export const COUNTDOWN_MS = 2000

/** Answers arriving this long after the deadline are still scored, to absorb RTT. */
export const LATE_ANSWER_GRACE_MS = 400

export const STARTING_XP = 0
export const STARTING_MMR = 1000

export const XP_WIN = 100
export const XP_LOSS = 25
export const MMR_WIN = 25
export const MMR_LOSS = -15

/**
 * Linear decay over the 10.0s clock.
 * Rounds 1–6: 20 pts at t=0 → 10 pts at t=10 (1 pt/sec).
 * Round 7:    40 pts at t=0 → 20 pts at t=10 (2 pts/sec).
 */
export function scoreForElapsed(elapsedSeconds, roundNumber) {
  const t = Math.min(ROUND_SECONDS, Math.max(0, elapsedSeconds))
  const raw = roundNumber === TOTAL_ROUNDS ? 40 - 2 * t : 20 - t
  return Math.round(raw)
}

export function outcomeFor(myScore, theirScore) {
  if (myScore > theirScore) return 'win'
  if (myScore < theirScore) return 'loss'
  return 'draw'
}

export function rewardsForOutcome(outcome) {
  if (outcome === 'win') return { xp: XP_WIN, mmr: MMR_WIN }
  if (outcome === 'loss') return { xp: XP_LOSS, mmr: MMR_LOSS }
  return { xp: XP_LOSS, mmr: 0 }
}
