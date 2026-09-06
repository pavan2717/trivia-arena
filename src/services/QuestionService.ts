import { QUESTIONS_BY_CATEGORY } from '../data/mockData'
import { listCategories, listSubTopics } from '../lib/catalog'
import { loadImportedQuestions } from '../lib/csv'
import type { Category, MatchSelection, Question, SubTopic } from '../types'

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = copy[i]
    const swap = copy[j]
    if (current === undefined || swap === undefined) continue
    copy[i] = swap
    copy[j] = current
  }
  return copy
}

function uniqueById(questions: Question[]): Question[] {
  const map = new Map<string, Question>()
  for (const question of questions) {
    map.set(question.id, question)
  }
  return [...map.values()]
}

function poolForCategory(categoryId: string): Question[] {
  const base = QUESTIONS_BY_CATEGORY[categoryId] ?? QUESTIONS_BY_CATEGORY['silver-screen'] ?? []
  const imported = loadImportedQuestions().filter((question) => question.categoryId === categoryId)
  return uniqueById([...imported, ...base])
}

function scoreAgainstSelection(question: Question, selection?: MatchSelection): number {
  if (!selection) return 0
  let score = 0
  if (selection.medium) {
    if (question.medium === selection.medium) score += 4
    else if (question.medium && question.medium !== selection.medium) score -= 8
  }
  if (selection.subTopicId && question.subTopicId === selection.subTopicId) score += 6
  if (selection.season && question.season === selection.season) score += 3
  if (selection.episode && question.episode === selection.episode) score += 2
  return score
}

export async function fetchCategories(): Promise<Category[]> {
  await wait(140 + Math.random() * 160)
  return listCategories()
}

export async function fetchSubTopics(categoryId: string): Promise<SubTopic[]> {
  await wait(80 + Math.random() * 120)
  return listSubTopics(categoryId)
}

export async function fetchMatchQuestions(
  categoryId: string,
  selection?: MatchSelection,
): Promise<Question[]> {
  await wait(180 + Math.random() * 220)
  const pool = poolForCategory(categoryId)
  if (pool.length < 7) {
    throw new Error('Not enough questions to start a match.')
  }

  if (!selection) {
    return shuffle(pool).slice(0, 7)
  }

  const ranked = [...pool].sort(
    (a, b) => scoreAgainstSelection(b, selection) - scoreAgainstSelection(a, selection),
  )
  const preferred = ranked.filter((question) => scoreAgainstSelection(question, selection) > 0)
  const rest = ranked.filter((question) => scoreAgainstSelection(question, selection) <= 0)
  const combined = uniqueById([...shuffle(preferred), ...shuffle(rest)])
  if (combined.length < 7) {
    throw new Error('Not enough questions to start a match.')
  }
  return combined.slice(0, 7)
}
