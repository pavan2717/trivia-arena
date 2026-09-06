import { motion } from 'framer-motion'
import { Radar } from 'lucide-react'
import { useMatchmakingClock } from '../hooks/useMatchEngine'

export function MatchmakingScreen() {
  useMatchmakingClock()

  return (
    <div className="grid min-h-svh place-items-center px-6">
      <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/10 bg-white/5 px-8 py-14 text-center backdrop-blur-2xl">
        <motion.div
          className="mx-auto grid h-28 w-28 place-items-center rounded-full border border-cyan-300/30 bg-cyan-400/10"
          animate={{ scale: [1, 1.08, 1], boxShadow: ['0 0 0 0 rgba(34,211,238,0.35)', '0 0 0 22px rgba(34,211,238,0)', '0 0 0 0 rgba(34,211,238,0.35)'] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          <Radar className="h-10 w-10 text-cyan-200" />
        </motion.div>
        <h2 className="mt-8 font-display text-3xl text-white">Searching for Opponent...</h2>
        <p className="mt-2 text-sm text-zinc-400">Calibrating a worthy mind. Hold still.</p>
        <div className="mt-8 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-cyan-300"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
