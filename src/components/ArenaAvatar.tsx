import { motion } from 'framer-motion'
import { Bot, User } from 'lucide-react'
import { cn } from '../lib/cn'

interface ArenaAvatarProps {
  kind: 'player' | 'bot'
  locked: boolean
  result: boolean | null
  delta: number
}

export function ArenaAvatar({ kind, locked, result, delta }: ArenaAvatarProps) {
  const isPlayer = kind === 'player'
  return (
    <div className="flex w-24 flex-col items-center gap-2">
      <motion.div
        className={cn(
          'relative grid h-16 w-16 place-items-center rounded-2xl border bg-white/5 backdrop-blur-xl',
          result === true && 'border-emerald-400/70 shadow-[0_0_24px_rgba(52,211,153,0.35)]',
          result === false && 'border-rose-400/70 shadow-[0_0_24px_rgba(244,63,94,0.28)]',
          result === null && locked && 'border-cyan-300/50 shadow-[0_0_18px_rgba(34,211,238,0.25)]',
          result === null && !locked && 'border-white/10',
        )}
        animate={locked && result === null ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={{ duration: 0.9, repeat: locked && result === null ? Infinity : 0 }}
      >
        {isPlayer ? <User className="h-7 w-7 text-zinc-100" /> : <Bot className="h-7 w-7 text-zinc-100" />}
      </motion.div>
      <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        {isPlayer ? 'You' : 'Apex'}
      </p>
      {delta > 0 && (
        <motion.span
          key={`${kind}-${delta}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs font-semibold text-emerald-300"
        >
          +{delta}
        </motion.span>
      )}
    </div>
  )
}
