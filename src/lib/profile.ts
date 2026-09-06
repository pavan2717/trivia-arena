import { STARTING_MMR, STARTING_XP } from './economy'
import { asFiniteNumber, isRecord, readJSON, writeJSON } from './storage'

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

/** Keeps a hand-edited or half-written profile from producing NaN in the UI. */
function revive(value: unknown): PlayerProfile | null {
  if (!isRecord(value)) return null
  return {
    playerXP: Math.max(0, Math.round(asFiniteNumber(value.playerXP, defaults.playerXP))),
    playerMMR: Math.max(0, Math.round(asFiniteNumber(value.playerMMR, defaults.playerMMR))),
    matchesPlayed: Math.max(0, Math.round(asFiniteNumber(value.matchesPlayed, defaults.matchesPlayed))),
    registrationPromptSeen: value.registrationPromptSeen === true,
  }
}

export function loadProfile(): PlayerProfile {
  return readJSON(PROFILE_KEY, revive) ?? { ...defaults }
}

export function saveProfile(profile: PlayerProfile): boolean {
  return writeJSON(PROFILE_KEY, profile)
}
