import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TOTAL_ROUNDS } from './rules.js'
import { loadQuestionPool } from './persistence.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const seed = JSON.parse(readFileSync(path.resolve(here, '../data/seed.json'), 'utf8'))

export const disciplines = seed.disciplines
export const subSections = seed.subSections

function fromSeed(disciplineId) {
  return seed.questions.filter((question) => question.categoryId === disciplineId)
}

/** Normalises a DB row into the shape the match loop expects. */
function fromRow(row) {
  return {
    id: row.id,
    categoryId: row.disciplineId,
    prompt: row.text,
    options: row.options,
    correctIndex: row.correctAnswer,
    subTopicId: row.subSectionId ?? undefined,
    medium: row.medium ?? undefined,
    season: row.season ?? undefined,
    episode: row.episode ?? undefined,
  }
}

function affinity(question, selection) {
  if (!selection) return 0
  let score = 0
  if (selection.subTopicId && question.subTopicId === selection.subTopicId) score += 4
  if (selection.medium && question.medium === selection.medium) score += 2
  if (selection.season && question.season === selection.season) score += 1
  if (selection.episode && question.episode === selection.episode) score += 1
  return score
}

function shuffle(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Builds the shared 7-question set for a match. Questions matching the players'
 * sub-section come first; the rest of the discipline backfills so a niche
 * selection can never starve a match.
 */
export async function buildMatchQuestions(disciplineId, selection) {
  const rows = await loadQuestionPool(disciplineId)
  const pool = rows && rows.length > 0 ? rows.map(fromRow) : fromSeed(disciplineId)

  if (pool.length < TOTAL_ROUNDS) {
    throw new Error(`Discipline "${disciplineId}" has only ${pool.length} questions.`)
  }

  const preferred = shuffle(pool.filter((question) => affinity(question, selection) > 0)).sort(
    (a, b) => affinity(b, selection) - affinity(a, selection),
  )
  const rest = shuffle(pool.filter((question) => affinity(question, selection) === 0))
  return [...preferred, ...rest].slice(0, TOTAL_ROUNDS)
}
