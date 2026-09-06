import { motion } from 'framer-motion'
import { cn } from '../lib/cn'
import type { Category } from '../types'

interface CategoryCardProps {
  category: Category
  onSelect: (id: string) => void
}

export function CategoryCard({ category, onSelect }: CategoryCardProps) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(category.id)}
      whileHover={{ y: -8, scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        'relative h-[240px] w-[220px] shrink-0 overflow-hidden rounded-3xl border border-white/10 text-left md:h-[300px] md:w-[240px]',
        'bg-gradient-to-b shadow-[0_24px_60px_rgba(0,0,0,0.45)]',
        category.gradient,
        category.glow,
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_42%)]" />
      <div className="absolute inset-0 bg-black/20" />
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="text-5xl drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]">{category.emoji}</span>
        <div>
          <p className={cn('text-[11px] uppercase tracking-[0.24em]', category.ink)}>{category.tagline}</p>
          <h3 className="mt-1 font-display text-2xl leading-tight text-white">{category.name}</h3>
          <p className="mt-2 text-sm leading-snug text-zinc-300/90">{category.blurb}</p>
        </div>
      </div>
    </motion.button>
  )
}
