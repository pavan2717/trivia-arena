import { motion } from 'framer-motion'
import { cn } from '../lib/cn'

interface OptionButtonProps {
  index: number
  label: string
  disabled: boolean
  tone: 'idle' | 'correct' | 'wrong' | 'reveal-correct'
  botPicked: boolean
  onSelect: (index: number) => void
}

const LETTERS = ['A', 'B', 'C', 'D'] as const

export function OptionButton({ index, label, disabled, tone, botPicked, onSelect }: OptionButtonProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      whileHover={disabled ? undefined : { scale: 1.02, y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={cn(
        'relative min-h-[72px] rounded-2xl border px-4 py-3 text-left backdrop-blur-xl transition-colors',
        'bg-white/5 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
        tone === 'idle' && 'border-white/10 hover:border-white/25 hover:bg-white/10',
        tone === 'correct' && 'border-emerald-400/80 bg-emerald-500/20 shadow-[0_0_28px_rgba(16,185,129,0.28)]',
        tone === 'wrong' && 'border-rose-400/80 bg-rose-500/20 shadow-[0_0_24px_rgba(244,63,94,0.25)]',
        tone === 'reveal-correct' && 'border-emerald-400/70 bg-emerald-500/15',
        disabled && tone === 'idle' && 'opacity-60',
      )}
      data-tone={tone}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-black/30 text-xs font-semibold text-zinc-300">
          {LETTERS[index]}
        </span>
        <span className="text-sm font-medium leading-snug md:text-[15px]">{label}</span>
      </div>
      {botPicked && (
        <span className="absolute -top-2 right-3 rounded-full border border-cyan-300/40 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-100">
          Apex
        </span>
      )}
    </motion.button>
  )
}
