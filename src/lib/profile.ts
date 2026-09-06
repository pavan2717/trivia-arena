import { STARTING_MMR, STARTING_XP } from './economy'

const PROFILE_KEY = 'trivia-arena-profile'

export interface PlayerProfile {
  playerXP: number
  playerMMR: number
  matchesPlayed: number
  registrationPromptSeen: boolean
}

const defaults: PlayerProfile = {
  playerXP: STARTING_XP,
  playerMMR: STARTING_MMR,
  matchesPlayed: 0,
  registrationPromptSeen: false,
}

export function loadProfile(): PlayerProfile {
  if (typeof window === 'undefined') return { ...defaults }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...defaults }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>
    return {
      playerXP: typeof parsed.playerXP === 'number' ? parsed.playerXP : defaults.playerXP,
      playerMMR: typeof parsed.playerMMR === 'number' ? parsed.playerMMR : defaults.playerMMR,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : defaults.matchesPlayed,
      registrationPromptSeen:
        typeof parsed.registrationPromptSeen === 'boolean'
          ? parsed.registrationPromptSeen
          : defaults.registrationPromptSeen,
    }
  } catch {
    return { ...defaults }
  }
}

export function saveProfile(profile: PlayerProfile) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}
