import { motion, useAnimation } from 'framer-motion'
import { useEffect } from 'react'
import { CATEGORIES } from '../data/mockData'
import { fireConfetti } from '../lib/confetti'
import { TOTAL_ROUNDS } from '../lib/scoring'
import { useMatchEngine } from '../hooks/useMatchEngine'
import { useGameStore } from '../store/useGameStore'
import { ArenaAvatar } from './ArenaAvatar'
import { OptionButton } from './OptionButton'
import { RadialTimer } from './RadialTimer'

function optionTone(
  index: number,
  correctIndex: number,
  playerChoice: number | null,
  playerCorrect: boolean | null,
  revealing: boolean,
): 'idle' | 'correct' | 'wrong' | 'reveal-correct' {
  if (playerChoice === index && playerCorrect === true) return 'correct'
  if (playerChoice === index && playerCorrect === false) return 'wrong'
  if ((playerCorrect === false || (revealing && playerChoice === null)) && index === correctIndex) {
    return 'reveal-correct'
  }
  return 'idle'
}

export function MatchArena() {
  useMatchEngine()
  const categoryId = useGameStore((s) => s.categoryId)
  const roundNumber = useGameStore((s) => s.roundNumber)
  const roundPhase = useGameStore((s) => s.roundPhase)
  const question = useGameStore((s) => s.questions[s.roundNumber - 1])
  const playerScore = useGameStore((s) => s.playerScore)
  const botScore = useGameStore((s) => s.botScore)
  const timeRemaining = useGameStore((s) => s.timeRemaining)
  const playerChoice = useGameStore((s) => s.playerChoice)
  const botChoice = useGameStore((s) => s.botChoice)
  const playerCorrect = useGameStore((s) => s.playerCorrect)
  const botCorrect = useGameStore((s) => s.botCorrect)
  const playerPointsThisRound = useGameStore((s) => s.playerPointsThisRound)
  const botPointsThisRound = useGameStore((s) => s.botPointsThisRound)
  const shakeToken = useGameStore((s) => s.shakeToken)
  const submitPlayerAnswer = useGameStore((s) => s.submitPlayerAnswer)
  const controls = useAnimation()
  const category = CATEGORIES.find((c) => c.id === categoryId)
  const revealing = roundPhase === 'reveal'
  const locked = playerChoice !== null || revealing

  useEffect(() => {
    if (playerCorrect === true) fireConfetti()
  }, [playerCorrect, roundNumber])

  useEffect(() => {
    if (shakeToken === 0) return
    void controls.start({
      x: [0, -14, 12, -10, 8, -4, 0],
      transition: { duration: 0.48 },
    })
  }, [shakeToken, controls])

  if (!question) {
    return (
      <div className="grid min-h-svh place-items-center text-zinc-400">
        Loading arena…
      </div>
    )
  }

  return (
    <div className="relative mx-auto flex min-h-svh w-full max-w-3xl flex-col px-4 py-6 md:py-8">
      <header className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl">
        <p className="text-sm text-zinc-300">
          Player: <span className="font-semibold text-white">{Math.round(playerScore)}</span>
        </p>
        <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
          {category?.emoji} {category?.name ?? 'Match'} · {roundNumber}/{TOTAL_ROUNDS}
        </p>
        <p className="text-sm text-zinc-300">
          Bot: <span className="font-semibold text-white">{Math.round(botScore)}</span>
        </p>
      </header>

      <div className="mt-8 flex items-center justify-center gap-4 md:gap-10">
        <ArenaAvatar
          kind="player"
          locked={playerChoice !== null}
          result={playerCorrect}
          delta={playerPointsThisRound}
        />
        <RadialTimer remaining={timeRemaining} />
        <ArenaAvatar
          kind="bot"
          locked={botChoice !== null}
          result={botCorrect}
          delta={botPointsThisRound}
        />
      </div>

      {roundNumber === TOTAL_ROUNDS && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: [0.7, 1, 0.7], scale: [0.98, 1.04, 0.98] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="mt-5 text-center"
        >
          <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-4 py-1 text-xs font-bold uppercase tracking-[0.32em] text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.25)]">
            Double points!
          </span>
        </motion.div>
      )}

      <motion.div animate={controls} className="mt-6 flex flex-1 flex-col">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-2xl md:p-7">
          <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">Round {roundNumber}</p>
          <h2 className="mt-2 font-display text-2xl leading-snug text-white md:text-[32px]">
            {question.prompt}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {question.options.map((option, index) => (
              <OptionButton
                key={`${question.id}-${index}`}
                index={index}
                label={option}
                disabled={locked}
                tone={optionTone(index, question.correctIndex, playerChoice, playerCorrect, revealing)}
                botPicked={botChoice === index}
                onSelect={submitPlayerAnswer}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
