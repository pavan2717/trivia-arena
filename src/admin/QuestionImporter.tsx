import { useState } from 'react'
import { CSV_TEMPLATE, questionsFromCsv, saveImportedQuestions } from '../lib/csv'

interface QuestionImporterProps {
  onImported: () => void
}

export function QuestionImporter({ onImported }: QuestionImporterProps) {
  const [csv, setCsv] = useState(CSV_TEMPLATE)
  const [status, setStatus] = useState<string | null>(null)
  const [errors, setErrors] = useState<string[]>([])

  const importCsv = () => {
    const parsed = questionsFromCsv(csv)
    if (parsed.questions.length === 0) {
      setErrors(parsed.errors.length ? parsed.errors : ['No valid rows found.'])
      setStatus(null)
      return
    }
    saveImportedQuestions(parsed.questions)
    onImported()
    setErrors(parsed.errors)
    setStatus(
      `Imported ${parsed.questions.length} question${parsed.questions.length === 1 ? '' : 's'} into localStorage.`,
    )
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <p className="text-sm text-zinc-400">
        Columns: <code className="text-zinc-300">id, categoryId, prompt, a, b, c, d, correctIndex (0–3)</code>.
        Optional: <code className="text-zinc-300">subTopicId, medium, season, episode</code>. Wrap any value
        containing a comma in double quotes.
      </p>
      <textarea
        value={csv}
        onChange={(event) => setCsv(event.target.value)}
        spellCheck={false}
        aria-label="Question CSV"
        className="mt-4 min-h-[220px] flex-1 resize-none rounded-2xl border border-white/10 bg-black/50 p-3 font-mono text-xs text-zinc-200 outline-none focus:border-cyan-300/40"
      />
      {status && <p className="mt-3 text-sm text-emerald-300">{status}</p>}
      {errors.length > 0 && (
        <ul className="mt-2 space-y-1">
          {errors.map((message) => (
            <li key={message} className="text-sm text-rose-300">
              {message}
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={importCsv}
        className="mt-4 shrink-0 rounded-2xl border border-cyan-300/30 bg-cyan-400/10 py-3 text-sm font-semibold text-cyan-100 hover:bg-cyan-400/20"
      >
        Parse into localStorage
      </button>
    </section>
  )
}
