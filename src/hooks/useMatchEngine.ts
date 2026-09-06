import { useEffect } from 'react'
import { MATCHMAKING_MS, REVEAL_MS, ROUND_SECONDS, planBotAnswer } from '../lib/scoring'
import { useGameStore } from '../store/useGameStore'

export function useMatchmakingClock() {
  const phase = useGameStore((s) => s.phase)
  const questionsReady = useGameStore((s) => s.questions.length >= 7)
  const beginMatch = useGameStore((s) => s.beginMatch)

  useEffect(() => {
    if (phase !== 'matchmaking') return
    const started = Date.now()
    const id = window.setInterval(() => {
      const waited = Date.now() - started >= MATCHMAKING_MS
      const ready = useGameStore.getState().questions.length >= 7
      if (waited && ready) {
        beginMatch()
      }
    }, 40)
    return () => window.clearInterval(id)
  }, [phase, questionsReady, beginMatch])
}

export function useMatchEngine() {
  const phase = useGameStore((s) => s.phase)
  const roundPhase = useGameStore((s) => s.roundPhase)
  const roundNumber = useGameStore((s) => s.roundNumber)
  const roundStartedAt = useGameStore((s) => s.roundStartedAt)
  const question = useGameStore((s) => s.questions[s.roundNumber - 1])

  useEffect(() => {
    if (phase !== 'playing' || roundPhase !== 'answering' || !roundStartedAt) return
    let raf = 0
    const loop = () => {
      const store = useGameStore.getState()
      if (store.roundPhase !== 'answering') return
      const leftMs = Math.max(0, ROUND_SECONDS * 1000 - (Date.now() - roundStartedAt))
      store.setTimeRemaining(leftMs / 1000)
      if (leftMs <= 0) {
        store.timeoutRound()
        return
      }
      raf = window.requestAnimationFrame(loop)
    }
    raf = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(raf)
  }, [phase, roundPhase, roundNumber, roundStartedAt])

  useEffect(() => {
    if (phase !== 'playing' || !question || !roundStartedAt) return
    const { delayMs, choice } = planBotAnswer(question.correctIndex)
    const id = window.setTimeout(() => {
      useGameStore.getState().submitBotAnswer(choice)
    }, delayMs)
    return () => window.clearTimeout(id)
  }, [phase, roundNumber, roundStartedAt, question])

  useEffect(() => {
    if (roundPhase !== 'reveal') return
    const id = window.setTimeout(() => {
      useGameStore.getState().advanceRound()
    }, REVEAL_MS)
    return () => window.clearTimeout(id)
  }, [roundPhase, roundNumber])
}
