import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clapperboard, Minus, Plus, Tv, X } from 'lucide-react'
import { fetchSubTopics } from '../services/QuestionService'
import { cn } from '../lib/cn'
import type { Category, SilverMedium, SubTopic } from '../types'

interface SubTopicDrawerProps {
  category: Category
  onClose: () => void
  onPlay: (payload: {
    subTopicId: string
    medium?: SilverMedium
    season?: number
    episode?: number
  }) => void
}

export function SubTopicDrawer({ category, onClose, onPlay }: SubTopicDrawerProps) {
  const [allTopics, setAllTopics] = useState<SubTopic[]>([])
  const [medium, setMedium] = useState<SilverMedium>('movies')
  const [season, setSeason] = useState(1)
  const [episode, setEpisode] = useState(1)

  useEffect(() => {
    let alive = true
    void fetchSubTopics(category.id).then((data) => {
      if (alive) setAllTopics(data)
    })
    return () => {
      alive = false
    }
  }, [category.id])

  const hasMediumSplit = useMemo(
    () => allTopics.some((topic) => topic.medium === 'series'),
    [allTopics],
  )
  const topics = useMemo(() => {
    if (!hasMediumSplit) return allTopics
    return allTopics.filter((topic) => topic.medium === medium)
  }, [allTopics, hasMediumSplit, medium])
  const isSilver = hasMediumSplit

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${category.name} sub-topics`}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[82svh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border border-white/10 bg-zinc-950 px-5 pb-8 pt-4 shadow-[0_-20px_80px_rgba(0,0,0,0.45)]"
      >
        <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-white/20" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              {category.emoji} Choose a lane
            </p>
            <h3 className="mt-1 font-display text-3xl text-white">{category.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-zinc-400 hover:text-white"
            aria-label="Close sub-topics"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isSilver && (
          <div className="mt-5">
            <div className="grid grid-cols-2 rounded-2xl border border-white/10 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setMedium('movies')}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold',
                  medium === 'movies' ? 'bg-rose-500/25 text-rose-100' : 'text-zinc-400',
                )}
              >
                <Clapperboard className="h-4 w-4" /> Movies
              </button>
              <button
                type="button"
                onClick={() => setMedium('series')}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold',
                  medium === 'series' ? 'bg-cyan-500/20 text-cyan-100' : 'text-zinc-400',
                )}
              >
                <Tv className="h-4 w-4" /> Series
              </button>
            </div>
            <AnimatePresence initial={false}>
              {medium === 'series' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Stepper label="Season" value={season} min={1} max={8} onChange={setSeason} />
                    <Stepper label="Episode" value={episode} min={1} max={12} onChange={setEpisode} />
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500">
                    S{season} · E{episode} biases episode-tagged questions when the bank has them.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <ul className="mt-5 space-y-2">
          {topics.length === 0 && (
            <li className="rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-zinc-400">
              No sub-sections here yet.
            </li>
          )}
          {topics.map((topic) => (
            <li key={topic.id}>
              <button
                type="button"
                onClick={() =>
                  onPlay({
                    subTopicId: topic.id,
                    medium: isSilver ? medium : undefined,
                    season: isSilver && medium === 'series' ? season : undefined,
                    episode: isSilver && medium === 'series' ? episode : undefined,
                  })
                }
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:border-white/25 hover:bg-white/10"
              >
                <p className="font-medium text-white">{topic.name}</p>
                <p className="mt-1 text-sm text-zinc-400">{topic.blurb}</p>
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </motion.div>
  )
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">{label}</p>
      <div className="mt-1 flex items-center justify-between">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-zinc-300"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-lg text-white">{value}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-zinc-300"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
