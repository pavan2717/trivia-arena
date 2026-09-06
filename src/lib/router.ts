import { useSyncExternalStore } from 'react'

export const ADMIN_ROUTE = '/admin'
export const CLIENT_ROUTE = '/'

const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('popstate', onChange)
  }
}

function getSnapshot() {
  return window.location.pathname
}

export function navigate(path: string) {
  if (window.location.pathname === path) return
  window.history.pushState({}, '', path)
  emit()
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, getSnapshot, () => CLIENT_ROUTE)
}

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_ROUTE || pathname.startsWith(`${ADMIN_ROUTE}/`)
}
