import { CATEGORIES, QUESTIONS_BY_CATEGORY } from '../data/mockData'
import { clearImportedQuestions } from '../lib/csv'
import type { Question } from '../types'

interface BankPanelProps {
  imported: Question[]
  onCleared: () => void
}

export function BankPanel({ imported, onCleared }: BankPanelProps) {
  const clear = () => {
    clearImportedQuestions()
    onCleared()
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">
          {imported.length} imported override{imported.length === 1 ? '' : 's'} layered over the shipped bank.
        </p>
        <button
          type="button"
          onClick={clear}
          disabled={imported.length === 0}
          className="rounded-xl border border-rose-400/25 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
        >
          Clear imports
        </button>
      </div>

      <div className="mt-4 grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
        {CATEGORIES.map((category) => {
          const shipped = QUESTIONS_BY_CATEGORY[category.id]?.length ?? 0
          const extra = imported.filter((question) => question.categoryId === category.id).length
          return (
            <div key={category.id} className="rounded-2xl border border-white/10 bg-black/30 p-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">{category.emoji}</p>
              <p className="mt-1 truncate text-sm text-white">{category.name}</p>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {shipped} + {extra}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/40">
        {imported.length === 0 ? (
          <p className="p-6 text-sm text-zinc-500">
            No imported questions yet. Use the Importer tab to paste a CSV.
          </p>
        ) : (
          <ul>
            {imported.map((question) => (
              <li key={question.id} className="border-b border-white/5 p-3 last:border-b-0">
                <p className="font-mono text-[11px] text-zinc-500">
                  {question.id} · {question.categoryId}
                  {question.medium ? ` · ${question.medium}` : ''}
                  {question.season ? ` · S${question.season}` : ''}
                  {question.episode ? `E${question.episode}` : ''}
                </p>
                <p className="mt-1 text-sm text-zinc-200">{question.prompt}</p>
                <p className="mt-1 text-xs text-emerald-300">
                  Answer: {question.options[question.correctIndex]}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
