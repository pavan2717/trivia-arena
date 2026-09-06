import { useState } from 'react'
import { ArrowLeft, Database, FileSpreadsheet, Activity } from 'lucide-react'
import { BankPanel } from '../admin/BankPanel'
import { QuestionImporter } from '../admin/QuestionImporter'
import { TelemetryPanel } from '../admin/TelemetryPanel'
import { cn } from '../lib/cn'
import { loadImportedQuestions } from '../lib/csv'
import { CLIENT_ROUTE, navigate } from '../lib/router'

type Tab = 'importer' | 'telemetry' | 'bank'

const TABS: { id: Tab; label: string; icon: typeof Database }[] = [
  { id: 'importer', label: 'Importer', icon: FileSpreadsheet },
  { id: 'bank', label: 'Question bank', icon: Database },
  { id: 'telemetry', label: 'Telemetry', icon: Activity },
]

/**
 * Operator surface at `/admin`. Deliberately unstyled like the arena so it can
 * never be mistaken for the player app, and never mounted inside it.
 */
export function AdminForge() {
  const [tab, setTab] = useState<Tab>('importer')
  const [imported, setImported] = useState(() => loadImportedQuestions())

  return (
    <div className="flex min-h-svh flex-col bg-zinc-950 text-zinc-200">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-300/80">Admin forge</p>
          <h1 className="mt-0.5 text-xl font-semibold text-white">Question &amp; telemetry console</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate(CLIENT_ROUTE)}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5"
        >
          <ArrowLeft className="h-4 w-4" /> Back to arena
        </button>
      </header>

      <nav className="flex shrink-0 gap-1 border-b border-white/10 px-5 py-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
              tab === id ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200',
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </nav>

      <main className="flex min-h-0 flex-1 flex-col p-5">
        {tab === 'importer' && (
          <QuestionImporter onImported={() => setImported(loadImportedQuestions())} />
        )}
        {tab === 'bank' && (
          <BankPanel imported={imported} onCleared={() => setImported(loadImportedQuestions())} />
        )}
        {tab === 'telemetry' && <TelemetryPanel />}
      </main>
    </div>
  )
}
