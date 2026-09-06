import { useState } from 'react'
import { clearTelemetry, loadTelemetryBatches } from '../lib/telemetry'

export function TelemetryPanel() {
  const [batches, setBatches] = useState(() => loadTelemetryBatches())

  const refresh = () => setBatches(loadTelemetryBatches())
  const clear = () => {
    clearTelemetry()
    setBatches([])
  }

  const totalEvents = batches.reduce((sum, batch) => sum + batch.events.length, 0)

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">
          {batches.length} flushed batch{batches.length === 1 ? '' : 'es'} · {totalEvents} event
          {totalEvents === 1 ? '' : 's'}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={refresh}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/5"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={clear}
            className="rounded-xl border border-rose-400/25 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/40">
        {batches.length === 0 ? (
          <p className="p-6 text-sm text-zinc-500">
            No batches yet. Finish a match on the arena route to flush the telemetry queue.
          </p>
        ) : (
          [...batches].reverse().map((batch) => (
            <div key={batch.flushedAt} className="border-b border-white/5 p-4 last:border-b-0">
              <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                {new Date(batch.flushedAt).toLocaleString()} · {batch.events.length} events
              </p>
              <table className="mt-2 w-full text-left font-mono text-xs">
                <thead>
                  <tr className="text-zinc-500">
                    <th className="py-1 pr-3 font-medium">type</th>
                    <th className="py-1 pr-3 font-medium">msElapsed</th>
                    <th className="py-1 pr-3 font-medium">isCorrect</th>
                    <th className="py-1 font-medium">timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.events.map((event, index) => (
                    <tr key={`${batch.flushedAt}-${index}`} className="text-zinc-300">
                      <td className="py-1 pr-3">{event.type}</td>
                      <td className="py-1 pr-3">{event.msElapsed}</td>
                      <td className={event.isCorrect ? 'py-1 pr-3 text-emerald-300' : 'py-1 pr-3 text-rose-300'}>
                        {String(event.isCorrect)}
                      </td>
                      <td className="py-1">{event.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
