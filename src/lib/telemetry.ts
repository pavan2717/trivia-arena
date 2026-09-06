import type { TelemetryEvent } from '../types'
import { asFiniteNumber, isRecord, readJSON, removeKey, writeJSON } from './storage'

const TELEMETRY_KEY = 'trivia-arena-telemetry'
const PENDING_KEY = 'trivia-arena-telemetry-pending'
const MAX_BATCHES = 25

export interface TelemetryBatch {
  flushedAt: number
  events: TelemetryEvent[]
}

function reviveEvent(value: unknown): TelemetryEvent | null {
  if (!isRecord(value)) return null
  if (value.type !== 'ANSWER_CLICKED') return null
  return {
    type: 'ANSWER_CLICKED',
    msElapsed: Math.max(0, Math.round(asFiniteNumber(value.msElapsed, 0))),
    isCorrect: value.isCorrect === true,
    timestamp: asFiniteNumber(value.timestamp, Date.now()),
  }
}

function reviveEvents(value: unknown): TelemetryEvent[] {
  if (!Array.isArray(value)) return []
  return value.map(reviveEvent).filter((event): event is TelemetryEvent => event !== null)
}

function reviveBatches(value: unknown): TelemetryBatch[] {
  if (!Array.isArray(value)) return []
  return value
    .map((entry) => {
      if (!isRecord(entry)) return null
      const events = reviveEvents(entry.events)
      if (events.length === 0) return null
      return { flushedAt: asFiniteNumber(entry.flushedAt, Date.now()), events }
    })
    .filter((batch): batch is TelemetryBatch => batch !== null)
}

export function loadTelemetryBatches(): TelemetryBatch[] {
  return readJSON(TELEMETRY_KEY, reviveBatches) ?? []
}

/**
 * Simulates a batch write to an analytics database: log the queue, then persist
 * it where only the Admin Forge reads it. The player surface never renders these.
 *
 * Telemetry is the most expendable thing we store, so if the write is refused
 * for quota we drop the oldest batches and retry rather than failing the flush.
 */
export function flushTelemetry(events: TelemetryEvent[]) {
  if (events.length === 0) return
  console.table(events)

  const batches = [...loadTelemetryBatches(), { flushedAt: Date.now(), events }]
  for (const keep of [MAX_BATCHES, 10, 3, 1]) {
    if (writeJSON(TELEMETRY_KEY, batches.slice(-keep))) break
  }
  clearPendingTelemetry()
}

export function clearTelemetry() {
  removeKey(TELEMETRY_KEY)
}

/**
 * The in-flight queue for the current match. Mirrored on every answer so a
 * refresh mid-match doesn't lose the events already collected — they get banked
 * into the next flush instead.
 */
export function loadPendingTelemetry(): TelemetryEvent[] {
  return readJSON(PENDING_KEY, reviveEvents) ?? []
}

export function savePendingTelemetry(events: TelemetryEvent[]) {
  if (events.length === 0) {
    clearPendingTelemetry()
    return
  }
  writeJSON(PENDING_KEY, events)
}

export function clearPendingTelemetry() {
  removeKey(PENDING_KEY)
}
