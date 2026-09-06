export interface ArenaTheme {
  id: string
  label: string
  gradient: string
  glow: string
  ink: string
}

/**
 * Themes are declared as literal Tailwind classes so the compiler can see them.
 * Admin-authored arenas must pick a preset; free-form class strings coming out of
 * localStorage would never make it into the generated stylesheet.
 */
export const ARENA_THEMES: ArenaTheme[] = [
  {
    id: 'amber',
    label: 'Amber',
    gradient: 'from-amber-700/80 via-orange-950/85 to-zinc-950',
    glow: 'shadow-amber-500/25',
    ink: 'text-amber-200',
  },
  {
    id: 'rose',
    label: 'Rose',
    gradient: 'from-rose-800/80 via-red-950/80 to-zinc-950',
    glow: 'shadow-rose-500/25',
    ink: 'text-rose-200',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    gradient: 'from-emerald-700/80 via-teal-950/85 to-zinc-950',
    glow: 'shadow-emerald-500/25',
    ink: 'text-emerald-200',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    gradient: 'from-cyan-700/75 via-indigo-950/85 to-zinc-950',
    glow: 'shadow-cyan-500/25',
    ink: 'text-cyan-200',
  },
  {
    id: 'violet',
    label: 'Violet',
    gradient: 'from-violet-700/80 via-purple-950/85 to-zinc-950',
    glow: 'shadow-violet-500/25',
    ink: 'text-violet-200',
  },
  {
    id: 'slate',
    label: 'Slate',
    gradient: 'from-slate-600/70 via-slate-900/85 to-zinc-950',
    glow: 'shadow-slate-400/20',
    ink: 'text-slate-200',
  },
]

export const DEFAULT_THEME = ARENA_THEMES[0] as ArenaTheme

export function themeById(id: string): ArenaTheme {
  return ARENA_THEMES.find((theme) => theme.id === id) ?? DEFAULT_THEME
}

export function themeForGradient(gradient: string): ArenaTheme {
  return ARENA_THEMES.find((theme) => theme.gradient === gradient) ?? DEFAULT_THEME
}
