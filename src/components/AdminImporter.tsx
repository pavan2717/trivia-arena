import { useState } from 'react'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { CSV_TEMPLATE, questionsFromCsv, saveImportedQuestions } from '../lib/csv'
import { useGameStore } from '../store/useGameStore'

interface AdminImporterProps {
  onClose: () => void
}

export function AdminImporter({ onClose }: AdminImporterProps) {
  const bumpQuestionBank = useGameStore((s) => s.bumpQuestionBank)
  const [csv, setCsv] = useState(CSV_TEMPLATE)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const importCsv = () => {
    const { questions, errors } = questionsFromCsv(csv)
    if (questions.length === 0) {
      setError(errors[0] ?? 'No valid rows found.')
      setStatus(null)
      return
    }
    saveImportedQuestions(questions)
    bumpQuestionBank()
    setError(errors.length ? errors.join(' ') : null)
    setStatus(`Imported ${questions.length} question${questions.length === 1 ? '' : 's'} into localStorage.`)
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-stretch md:justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label="Question importer"
        initial={{ x: 40, y: 40, opacity: 0 }}
        animate={{ x: 0, y: 0, opacity: 1 }}
        exit={{ x: 24, opacity: 0 }}
        onClick={(event) => event.stopPropagation()}
        className="flex h-[78svh] w-full max-w-lg flex-col rounded-t-[28px] border border-white/10 bg-zinc-950 p-5 md:h-full md:rounded-none md:rounded-l-[28px]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">Hidden admin</p>
            <h3 className="mt-1 font-display text-2xl text-white">Question importer</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-zinc-400"
            aria-label="Close importer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm text-zinc-400">
          Paste CSV: id, categoryId, prompt, a, b, c, d, correctIndex (0–3). Optional: subTopicId, medium, season,
          episode.
        </p>
        <textarea
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
          className="mt-4 min-h-0 flex-1 resize-none rounded-2xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-zinc-200 outline-none focus:border-cyan-300/40"
        />
        {status && <p className="mt-3 text-sm text-emerald-300">{status}</p>}
        {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
        <button
          type="button"
          onClick={importCsv}
          className="mt-4 rounded-2xl border border-cyan-300/30 bg-cyan-400/10 py-3 text-sm font-semibold text-cyan-100"
        >
          Parse into localStorage
        </button>
      </motion.aside>
    </motion.div>
  )
}
