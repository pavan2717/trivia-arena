import { AnimatePresence, motion } from 'framer-motion'
import { pageTransition, pageVariants } from '../lib/motion'
import { HomeScreen } from '../components/HomeScreen'
import { MatchArena } from '../components/MatchArena'
import { MatchmakingScreen } from '../components/MatchmakingScreen'
import { ResultsScreen } from '../components/ResultsScreen'
import { useGameStore } from '../store/useGameStore'

const screens = {
  idle: HomeScreen,
  matchmaking: MatchmakingScreen,
  playing: MatchArena,
  results: ResultsScreen,
} as const

/**
 * Player-facing surface at `/`. Nothing from `src/admin` may be imported here.
 */
export function ClientApp() {
  const phase = useGameStore((s) => s.phase)
  const Screen = screens[phase]

  return (
    <div className="relative min-h-svh overflow-x-hidden bg-[#050507] text-zinc-200">
      <div className="pointer-events-none absolute -left-32 top-[-8rem] h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-amber-500/8 blur-3xl" />
      <AnimatePresence mode="wait">
        <motion.div
          key={phase}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={pageTransition}
        >
          <Screen />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
