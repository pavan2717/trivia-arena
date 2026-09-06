import { motion } from 'framer-motion'
import { cn } from '../lib/cn'

interface RadialTimerProps {
  remaining: number
  total?: number
}

function timerColor(remaining: number, total: number) {
  const ratio = remaining / total
  if (ratio <= 0.3) return { stroke: '#f43f5e', glow: 'rgba(244, 63, 94, 0.55)', label: 'text-rose-300' }
  if (ratio <= 0.6) return { stroke: '#fbbf24', glow: 'rgba(251, 191, 36, 0.45)', label: 'text-amber-200' }
  return { stroke: '#34d399', glow: 'rgba(52, 211, 153, 0.4)', label: 'text-emerald-300' }
}

export function RadialTimer({ remaining, total = 10 }: RadialTimerProps) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const progress = Math.max(0, Math.min(1, remaining / total))
  const offset = circumference * (1 - progress)
  const pulsing = remaining > 0 && remaining <= 3
  const palette = timerColor(remaining, total)
  const display = remaining <= 0 ? '0.0' : remaining.toFixed(1)

  return (
    <motion.div
      className="relative grid place-items-center"
      animate={pulsing ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={pulsing ? { duration: 0.55, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
    >
      <svg width="148" height="148" viewBox="0 0 148 148" className="-rotate-90">
        <defs>
          <filter id="timer-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="74" cy="74" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="74"
          cy="74"
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          filter="url(#timer-glow)"
          style={{ filter: `drop-shadow(0 0 10px ${palette.glow})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className={cn('font-mono text-3xl font-semibold tracking-tight', palette.label)}>{display}</p>
          <p className="text-[10px] uppercase tracking-[0.28em] text-zinc-500">sec</p>
        </div>
      </div>
    </motion.div>
  )
}
