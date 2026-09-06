import { useEffect, useState } from 'react'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Crown, Home, RotateCcw } from 'lucide-react'
import { XP_PER_LEVEL, displayLevel, xpIntoLevel } from '../lib/economy'
import { useGameStore } from '../store/useGameStore'
import { RegistrationModal } from './RegistrationModal'

export function ResultsScreen() {
  const lastMatch = useGameStore((s) => s.lastMatch)
  const livePlayer = useGameStore((s) => s.playerScore)
  const liveBot = useGameStore((s) => s.botScore)
  const liveLog = useGameStore((s) => s.roundLog)
  const goHome = useGameStore((s) => s.goHome)
  const rematch = useGameStore((s) => s.rematch)
  const showRegistrationModal = useGameStore((s) => s.showRegistrationModal)
  const matchesPlayed = useGameStore((s) => s.matchesPlayed)

  const [frozen] = useState(() => {
    if (lastMatch) return lastMatch
    const outcome = livePlayer > liveBot ? 'win' : livePlayer < liveBot ? 'loss' : 'draw'
    return {
      playerScore: livePlayer,
      botScore: liveBot,
      roundLog: liveLog,
      outcome,
      xpBefore: 0,
      xpGained: 0,
      mmrBefore: 1000,
      mmrDelta: 0,
    }
  })

  const playerScore = frozen.playerScore
  const botScore = frozen.botScore
  const outcome = frozen.outcome
  const xpAfter = frozen.xpBefore + frozen.xpGained
  const mmrAfter = Math.max(0, frozen.mmrBefore + frozen.mmrDelta)
  const headline =
    outcome === 'win' ? 'You take the arena.' : outcome === 'loss' ? 'Apex holds the line.' : 'Even minds.'

  const startFill = (xpIntoLevel(frozen.xpBefore) / XP_PER_LEVEL) * 100
  const endFillRaw = xpIntoLevel(xpAfter) / XP_PER_LEVEL
  const leveledUp = displayLevel(xpAfter, matchesPlayed) > displayLevel(frozen.xpBefore, Math.max(0, matchesPlayed - 1))
  const endFill = leveledUp ? 100 : endFillRaw * 100

  const [barWidth, setBarWidth] = useState(startFill)
  const [xpDisplay, setXpDisplay] = useState(0)
  const [mmrDisplay, setMmrDisplay] = useState(frozen.mmrBefore)

  useEffect(() => {
    const xpAnim = animate(0, frozen.xpGained, {
      duration: 1.05,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setXpDisplay(Math.round(value)),
    })
    const barAnim = animate(startFill, endFill, {
      duration: 1.2,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setBarWidth(value),
    })
    const mmrAnim = animate(frozen.mmrBefore, mmrAfter, {
      duration: 1.05,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setMmrDisplay(Math.round(value)),
    })
    return () => {
      xpAnim.stop()
      barAnim.stop()
      mmrAnim.stop()
    }
  }, [endFill, frozen.mmrBefore, frozen.xpGained, mmrAfter, startFill])

  const mmrUp = frozen.mmrDelta > 0
  const mmrDown = frozen.mmrDelta < 0

  return (
    <div className="mx-auto flex max-h-svh min-h-svh w-full max-w-2xl flex-col justify-center overflow-y-auto px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[32px] border border-white/10 bg-white/5 p-8 backdrop-blur-2xl"
      >
        <p className="text-[11px] uppercase tracking-[0.32em] text-zinc-500">Post-match</p>
        <h2 className="mt-2 flex items-center gap-3 font-display text-4xl text-white">
          <Crown className={outcome === 'win' ? 'text-amber-300' : 'text-zinc-500'} />
          {headline}
        </h2>

        <div className="mt-8 grid grid-cols-2 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="rounded-2xl border border-white/10 bg-black/30 p-4"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Match score</p>
            <p className="mt-1 text-4xl font-semibold text-white">{Math.round(playerScore)}</p>
            <p className="text-[11px] text-zinc-500">You</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="rounded-2xl border border-white/10 bg-black/30 p-4"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Opponent</p>
            <p className="mt-1 text-4xl font-semibold text-white">{Math.round(botScore)}</p>
            <p className="text-[11px] text-zinc-500">Apex</p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4"
        >
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">XP</p>
              <p className="mt-1 text-lg font-semibold text-emerald-300">+{xpDisplay}</p>
            </div>
            <p className="text-sm text-zinc-400">
              Level {displayLevel(xpAfter, matchesPlayed)}
              {leveledUp && <span className="ml-2 text-amber-200">Level up</span>}
            </p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300"
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            {xpIntoLevel(xpAfter)} / {XP_PER_LEVEL} to next rank
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="mt-3 flex items-center justify-between rounded-2xl border border-white/10 bg-black/25 px-4 py-3"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">MMR</p>
            <p className="mt-1 text-2xl font-semibold text-white">{mmrDisplay}</p>
          </div>
          <div
            className={
              mmrUp
                ? 'flex items-center gap-1 text-emerald-300'
                : mmrDown
                  ? 'flex items-center gap-1 text-rose-400'
                  : 'flex items-center gap-1 text-zinc-400'
            }
          >
            {mmrUp && <ArrowUpRight className="h-5 w-5" />}
            {mmrDown && <ArrowDownRight className="h-5 w-5" />}
            <span className="font-mono text-lg font-semibold">
              {frozen.mmrDelta > 0 ? `+${frozen.mmrDelta}` : frozen.mmrDelta}
            </span>
          </div>
        </motion.div>

        <ul className="mt-6 max-h-40 space-y-2 overflow-y-auto">
          {frozen.roundLog.map((row) => (
            <li
              key={row.round}
              className="flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-sm"
            >
              <span className="text-zinc-500">R{row.round}</span>
              <span className="min-w-0 flex-1 truncate text-zinc-300">{row.prompt}</span>
              <span className="shrink-0 font-mono text-zinc-200">
                {row.playerPoints}–{row.botPoints}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={rematch}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-cyan-300/30 bg-cyan-400/10 px-4 py-3 text-sm font-semibold text-cyan-100"
          >
            <RotateCcw className="h-4 w-4" /> Rematch
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={goHome}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-zinc-200"
          >
            <Home className="h-4 w-4" /> Dashboard
          </motion.button>
        </div>
      </motion.div>

      <AnimatePresence>{showRegistrationModal && <RegistrationModal />}</AnimatePresence>
    </div>
  )
}
