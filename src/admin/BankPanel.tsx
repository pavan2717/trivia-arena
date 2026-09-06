import { QUESTIONS_BY_CATEGORY } from '../data/mockData'
import { listCategories } from '../lib/catalog'
import { clearImportedQuestions, removeImportedQuestionsFor } from '../lib/csv'
import type { Question } from '../types'
import type { PreviewTarget } from './LivePreview'

interface BankPanelProps {
  imported: Question[]
  onCleared: () => void
  onPreview: (target: PreviewTarget) => void
}

export function BankPanel({ imported, onCleared, onPreview }: BankPanelProps) {
  const categories = listCategories()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">
          {imported.length} imported override{imported.length === 1 ? '' : 's'} layered over the shipped bank.
        </p>
        <button
          type="button"
          onClick={() => {
            if (!window.confirm('Purge every imported question?')) return
            clearImportedQuestions()
            onCleared()
          }}
          disabled={imported.length === 0}
          className="rounded-xl border border-rose-400/25 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
        >
          Purge all imports
        </button>
      </div>

      <div className="mt-4 grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3">
        {categories.map((category) => {
          const shipped = QUESTIONS_BY_CATEGORY[category.id]?.length ?? 0
          const extra = imported.filter((question) => question.categoryId === category.id).length
          return (
            <div key={category.id} className="rounded-2xl border border-white/10 bg-black/30 p-3">
              <p className="truncate text-sm text-white">
                {category.emoji} {category.name}
              </p>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {shipped} shipped + {extra} imported
              </p>
              <button
                type="button"
                disabled={extra === 0}
                onClick={() => {
                  if (!window.confirm(`Purge imported questions for ${category.name}?`)) return
                  removeImportedQuestionsFor(category.id)
                  onCleared()
                }}
                className="mt-2 w-full rounded-lg border border-rose-400/20 py-1 text-[11px] font-semibold text-rose-300 disabled:opacity-30"
              >
                Purge set
              </button>
            </div>
          )
        })}
      </div>

      <div className="mt-4 min-h-[140px] flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/40">
        {imported.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">
            No imported questions yet. Use the Importer tab to paste or upload a CSV.
          </p>
        ) : (
          <ul>
            {imported.map((question) => (
              <li key={question.id}>
                <button
                  type="button"
                  onClick={() =>
                    onPreview({
                      kind: 'question',
                      question: {
                        eyebrow: question.subTopicId ?? question.categoryId,
                        prompt: question.prompt,
                        options: question.options,
                        correctIndex: question.correctIndex,
                      },
                    })
                  }
                  className="w-full border-b border-white/5 p-3 text-left hover:bg-white/5"
                >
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
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
