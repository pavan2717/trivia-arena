/**
 * Every localStorage access in the app goes through here.
 *
 * Browsers throw on `localStorage` in more situations than people expect:
 * Safari private mode, disabled site data, iframe partitioning, and a full
 * quota. A throw during module init would blank the whole app, so reads and
 * writes degrade to an in-memory map instead — the session keeps working and
 * only cross-refresh durability is lost.
 */

/** Keys whose last write to real storage failed; read those back from memory. */
const degraded = new Set<string>()
const memory = new Map<string, string>()

let usable: boolean | null = null

function backend(): Storage | null {
  if (typeof window === 'undefined') return null
  if (usable === true) return window.localStorage
  if (usable === false) return null
  try {
    const probe = '__arena_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    usable = true
    return window.localStorage
  } catch {
    usable = false
    return null
  }
}

export function storageAvailable(): boolean {
  return backend() !== null
}

export function readRaw(key: string): string | null {
  const store = backend()
  if (store && !degraded.has(key)) {
    try {
      return store.getItem(key)
    } catch {
      // Fall through to the memory mirror.
    }
  }
  return memory.get(key) ?? null
}

export function writeRaw(key: string, value: string): boolean {
  memory.set(key, value)
  const store = backend()
  if (!store) return false
  try {
    store.setItem(key, value)
    degraded.delete(key)
    return true
  } catch {
    degraded.add(key)
    return false
  }
}

export function removeKey(key: string) {
  memory.delete(key)
  degraded.delete(key)
  try {
    backend()?.removeItem(key)
  } catch {
    // Nothing to do; the memory mirror is already clear.
  }
}

/**
 * Reads and revives a value. `revive` receives whatever `JSON.parse` produced —
 * which may be any shape at all, since the string could have been written by an
 * older build or edited by hand — and returns `null` to reject it.
 */
export function readJSON<T>(key: string, revive: (value: unknown) => T | null): T | null {
  const raw = readRaw(key)
  if (raw === null || raw === '') return null
  try {
    return revive(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    return writeRaw(key, JSON.stringify(value))
  } catch {
    // Circular structure or a BigInt somewhere in the payload.
    return false
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}
