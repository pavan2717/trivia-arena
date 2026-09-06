export const ROUND_SECONDS = 10
export const TOTAL_ROUNDS = 7
export const MATCHMAKING_MS = 2000
export const REVEAL_MS = 2000
export const BOT_ACCURACY = 0.8
export const BOT_MIN_DELAY_MS = 1500
export const BOT_MAX_DELAY_MS = 6000

/**
 * Linear decay over a 10.0s clock.
 * Rounds 1–6: 20 pts at t=0 → 10 pts at t=10 (1 pt/sec).
 * Round 7:    40 pts at t=0 → 20 pts at t=10 (2 pts/sec).
 * Wrong answers and timeouts award 0 (handled by callers).
 */
export function scoreForElapsed(elapsedSeconds: number, roundNumber: number): number {
  const t = Math.min(ROUND_SECONDS, Math.max(0, elapsedSeconds))
  const raw = roundNumber === TOTAL_ROUNDS ? 40 - 2 * t : 20 - t
  return Math.round(raw)
}

export function planBotAnswer(correctIndex: number): { delayMs: number; choice: number } {
  const delayMs =
    BOT_MIN_DELAY_MS + Math.random() * (BOT_MAX_DELAY_MS - BOT_MIN_DELAY_MS)
  const accurate = Math.random() < BOT_ACCURACY
  if (accurate) {
    return { delayMs, choice: correctIndex }
  }
  const others = [0, 1, 2, 3].filter((i) => i !== correctIndex)
  const choice = others[Math.floor(Math.random() * others.length)] ?? 0
  return { delayMs, choice }
}
