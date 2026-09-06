import { CategoryCard } from '../components/CategoryCard'
import { QuestionCard } from '../components/QuestionCard'
import { RadialTimer } from '../components/RadialTimer'
import type { Category } from '../types'

export interface PreviewQuestion {
  prompt: string
  options: string[]
  correctIndex: number
  eyebrow: string
}

export type PreviewTarget =
  | { kind: 'arena'; category: Category }
  | { kind: 'question'; question: PreviewQuestion }
  | null

/**
 * Renders the actual player components against draft data. Admin may import from
 * `src/components`; the player app must never import from `src/admin`.
 */
export function LivePreview({ target }: { target: PreviewTarget }) {
  return (
    <aside className="flex min-h-0 flex-col rounded-2xl border border-white/10 bg-[#050507]">
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
        <p className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">Live preview</p>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
          {target?.kind === 'arena' ? 'Dashboard card' : target?.kind === 'question' ? 'Match arena' : 'Idle'}
        </span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto p-5">
        <div className="pointer-events-none absolute -left-16 top-0 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 top-24 h-48 w-48 rounded-full bg-violet-600/10 blur-3xl" />

        {!target && (
          <p className="relative text-sm text-zinc-500">
            Select a row or edit an arena to see exactly how it renders for players.
          </p>
        )}

        {target?.kind === 'arena' && (
          <div className="relative">
            <p className="mb-3 text-[11px] uppercase tracking-[0.28em] text-zinc-500">Arenas</p>
            <CategoryCard category={target.category} onSelect={() => {}} />
          </div>
        )}

        {target?.kind === 'question' && (
          <div className="relative">
            <div className="mb-5 flex items-center justify-center">
              <RadialTimer remaining={10} />
            </div>
            <QuestionCard
              eyebrow={target.question.eyebrow}
              prompt={target.question.prompt}
              options={target.question.options}
              correctIndex={target.question.correctIndex}
              disabled
            />
            <p className="mt-3 text-center text-[11px] text-zinc-500">
              Correct answer highlighted as {'ABCD'[target.question.correctIndex] ?? '—'}
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}
