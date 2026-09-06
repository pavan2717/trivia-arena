import { useMemo, useRef, useState, type DragEvent } from 'react'
import { Check, FileUp, TriangleAlert } from 'lucide-react'
import { CSV_TEMPLATE, analyzeCsv, saveImportedQuestions } from '../lib/csv'
import { listCategories, listSubTopics } from '../lib/catalog'
import { cn } from '../lib/cn'
import type { PreviewTarget } from './LivePreview'

interface QuestionImporterProps {
  onImported: () => void
  onPreview: (target: PreviewTarget) => void
}

export function QuestionImporter({ onImported, onPreview }: QuestionImporterProps) {
  const [csv, setCsv] = useState(CSV_TEMPLATE)
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [selectedLine, setSelectedLine] = useState<number | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const analysis = useMemo(
    () => analyzeCsv(csv, listCategories(), listSubTopics()),
    [csv],
  )

  const previewRow = (line: number) => {
    const row = analysis.rows.find((entry) => entry.line === line)
    setSelectedLine(line)
    if (!row?.question) {
      onPreview(null)
      return
    }
    onPreview({
      kind: 'question',
      question: {
        eyebrow: `${row.categoryName ?? 'Arena'}${row.subTopicName ? ` · ${row.subTopicName}` : ''}`,
        prompt: row.question.prompt,
        options: row.question.options,
        correctIndex: row.question.correctIndex,
      },
    })
  }

  const readFile = async (file: File) => {
    const text = await file.text()
    setCsv(text)
    setStatus({ tone: 'ok', text: `Loaded ${file.name} (${(file.size / 1024).toFixed(1)} KB).` })
    setSelectedLine(null)
    onPreview(null)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void readFile(file)
  }

  const commit = () => {
    if (analysis.valid.length === 0) {
      setStatus(null)
      return
    }
    const saved = saveImportedQuestions(analysis.valid)
    onImported()
    setStatus(
      saved
        ? {
            tone: 'ok',
            text: `Committed ${analysis.valid.length} question${analysis.valid.length === 1 ? '' : 's'} to the live bank.`,
          }
        : {
            tone: 'error',
            text: 'Browser storage refused the write — the batch is too large or site data is blocked. Import in smaller batches.',
          },
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3',
          dragging ? 'border-cyan-300/60 bg-cyan-400/5' : 'border-white/15',
        )}
      >
        <div className="min-w-0">
          <p className="text-sm text-zinc-200">Drop a .csv export here, or paste below.</p>
          <p className="truncate text-xs text-zinc-500">
            id, categoryId, prompt, a, b, c, d, correctIndex · optional subTopicId, medium, season, episode
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/5"
        >
          <FileUp className="h-4 w-4" /> Choose file
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,.tsv,.txt,text/csv"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void readFile(file)
          }}
        />
      </div>

      <textarea
        value={csv}
        onChange={(event) => {
          setCsv(event.target.value)
          setSelectedLine(null)
        }}
        spellCheck={false}
        aria-label="Question CSV"
        className="h-40 shrink-0 resize-none rounded-2xl border border-white/10 bg-black/50 p-3 font-mono text-xs text-zinc-200 outline-none focus:border-cyan-300/40"
      />

      <div className="flex shrink-0 items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">
          <span className="text-emerald-300">{analysis.valid.length} ready</span>
          {analysis.errorCount > 0 && (
            <span className="text-rose-300"> · {analysis.errorCount} rejected</span>
          )}
        </p>
        <button
          type="button"
          onClick={commit}
          disabled={analysis.valid.length === 0}
          className="rounded-xl border border-cyan-300/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-100 disabled:opacity-40"
        >
          Import {analysis.valid.length} question{analysis.valid.length === 1 ? '' : 's'}
        </button>
      </div>

      {status && (
        <p
          className={cn(
            'shrink-0 text-sm',
            status.tone === 'ok' ? 'text-emerald-300' : 'text-rose-300',
          )}
        >
          {status.text}
        </p>
      )}

      <div className="min-h-[160px] flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/40">
        {analysis.rows.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">Nothing parsed yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-zinc-950">
              <tr className="text-zinc-500">
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Prompt</th>
                <th className="px-3 py-2 font-medium">Maps to</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map((row) => (
                <tr
                  key={row.line}
                  onClick={() => previewRow(row.line)}
                  className={cn(
                    'cursor-pointer border-t border-white/5 hover:bg-white/5',
                    selectedLine === row.line && 'bg-cyan-400/5',
                  )}
                >
                  <td className="px-3 py-2 font-mono text-zinc-600">{row.line}</td>
                  <td className="max-w-[220px] truncate px-3 py-2 text-zinc-200">
                    {row.question?.prompt ?? '—'}
                  </td>
                  <td className="px-3 py-2 text-zinc-400">
                    {row.categoryName ?? '—'}
                    {row.subTopicName && <span className="text-zinc-600"> · {row.subTopicName}</span>}
                  </td>
                  <td className="px-3 py-2">
                    {row.error ? (
                      <span className="flex items-center gap-1 text-rose-300">
                        <TriangleAlert className="h-3.5 w-3.5" /> {row.error}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> ready
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
