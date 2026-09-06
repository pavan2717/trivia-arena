import type { TelemetryEvent } from '../types'

const TELEMETRY_KEY = 'trivia-arena-telemetry'
const MAX_BATCHES = 25

export interface TelemetryBatch {
  flushedAt: number
  events: TelemetryEvent[]
}

export function loadTelemetryBatches(): TelemetryBatch[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(TELEMETRY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TelemetryBatch[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Simulates a batch write to a analytics database: log the queue, then persist it
 * where only the Admin Forge reads it. The player surface never renders these.
 */
export function flushTelemetry(events: TelemetryEvent[]) {
  if (events.length === 0) return
  console.table(events)
  if (typeof window === 'undefined') return
  const batches = [...loadTelemetryBatches(), { flushedAt: Date.now(), events }]
  window.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(batches.slice(-MAX_BATCHES)))
}

export function clearTelemetry() {
  window.localStorage.removeItem(TELEMETRY_KEY)
}
