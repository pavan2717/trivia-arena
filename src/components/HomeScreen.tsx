import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Settings, Swords, Zap } from 'lucide-react'
import { fetchCategories } from '../services/QuestionService'
import { displayLevel } from '../lib/economy'
import { useGameStore } from '../store/useGameStore'
import type { Category } from '../types'
import { AdminImporter } from './AdminImporter'
import { CategoryCard } from './CategoryCard'
import { SubTopicDrawer } from './SubTopicDrawer'

export function HomeScreen() {
  const queueMatch = useGameStore((s) => s.queueMatch)
  const error = useGameStore((s) => s.error)
  const playerXP = useGameStore((s) => s.playerXP)
  const playerMMR = useGameStore((s) => s.playerMMR)
  const questionBankEpoch = useGameStore((s) => s.questionBankEpoch)
  const matchesPlayed = useGameStore((s) => s.matchesPlayed)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [drawerCategory, setDrawerCategory] = useState<Category | null>(null)
  const [adminOpen, setAdminOpen] = useState(false)
  const level = displayLevel(playerXP, matchesPlayed)

  useEffect(() => {
    let alive = true
    void fetchCategories()
      .then((data) => {
        if (alive) setCategories(data)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [questionBankEpoch])

  const startQuickMatch = () => {
    const pool = categories.length > 0 ? categories : null
    const pick = pool
      ? pool[Math.floor(Math.random() * pool.length)]
      : { id: 'silver-screen' }
    if (pick) void queueMatch(pick.id)
  }

  return (
    <div className="relative mx-auto flex h-svh w-full max-w-6xl flex-col px-5 py-6 md:py-8">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.38em] text-zinc-500">Cognitive arena</p>
          <h1 className="mt-1 font-display text-4xl text-white md:text-6xl">Trivia Arena</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 backdrop-blur">
            Level {level}
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 backdrop-blur">
            MMR {playerMMR}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col justify-center py-4">
        <motion.button
          type="button"
          onClick={startQuickMatch}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="group relative mx-auto w-full max-w-xl overflow-hidden rounded-[32px] border border-cyan-300/30 bg-gradient-to-br from-cyan-400/20 via-violet-500/10 to-black px-8 py-8 text-center shadow-[0_0_80px_rgba(34,211,238,0.22)] md:py-10"
        >
          <motion.span
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.18),transparent_55%)]"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.4, repeat: Infinity }}
          />
          <span className="relative flex items-center justify-center gap-3">
            <Swords className="h-8 w-8 text-cyan-200" />
            <span className="font-display text-4xl text-white md:text-6xl">Quick Match</span>
            <Zap className="h-8 w-8 text-amber-200" />
          </span>
          <p className="relative mt-3 text-sm text-zinc-300">Drop into a duel instantly. No lobby. No mercy.</p>
        </motion.button>
        {error && (
          <p className="mt-4 text-center text-sm text-rose-300">{error}</p>
        )}
      </div>

      <section className="mt-2 min-h-0 shrink-0 pb-1">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">Choose a discipline</p>
            <h2 className="font-display text-2xl text-white">Arenas</h2>
          </div>
        </div>
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3">
          {loading &&
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[220px] w-[200px] shrink-0 animate-pulse rounded-3xl border border-white/10 bg-white/5 md:h-[280px] md:w-[240px]"
              />
            ))}
          {categories.map((category) => (
            <div key={category.id} className="snap-start">
              <CategoryCard category={category} onSelect={() => setDrawerCategory(category)} />
            </div>
          ))}
        </div>
      </section>

      <footer className="flex shrink-0 items-center justify-between pt-1">
        <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-600">Arena OS · local bank</p>
        <button
          type="button"
          onClick={() => setAdminOpen(true)}
          className="rounded-full border border-white/5 p-2 text-zinc-600 transition hover:border-white/15 hover:text-zinc-300"
          aria-label="Open question importer"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
      </footer>

      <AnimatePresence>
        {drawerCategory && (
          <SubTopicDrawer
            category={drawerCategory}
            onClose={() => setDrawerCategory(null)}
            onPlay={(selection) => {
              const id = drawerCategory.id
              setDrawerCategory(null)
              void queueMatch(id, selection)
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {adminOpen && <AdminImporter onClose={() => setAdminOpen(false)} />}
      </AnimatePresence>
    </div>
  )
}
