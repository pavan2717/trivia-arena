import { asString, isRecord, readJSON, removeKey, writeJSON } from './storage'
import type { Category, Question, SubTopic } from '../types'

const BANK_KEY = 'trivia-arena-imported-questions'

export const CSV_COLUMNS = [
  'id',
  'categoryId',
  'prompt',
  'a',
  'b',
  'c',
  'd',
  'correctIndex',
  'subTopicId',
  'medium',
  'season',
  'episode',
] as const

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  const pushRow = () => {
    if (row.some((value) => value.length > 0)) rows.push(row)
    row = []
  }

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] ?? ''
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',' || ch === '\t' || ch === ';') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(cell.trim())
      cell = ''
      pushRow()
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  pushRow()
  return rows
}

function asCorrectIndex(value: string): 0 | 1 | 2 | 3 | null {
  const trimmed = value.trim().toUpperCase()
  const letter = { A: 0, B: 1, C: 2, D: 3 }[trimmed]
  if (letter !== undefined) return letter as 0 | 1 | 2 | 3
  const n = Number(trimmed)
  if (n === 0 || n === 1 || n === 2 || n === 3) return n
  return null
}

function asMedium(value: string | undefined): Question['medium'] {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'movies' || normalized === 'movie' || normalized === 'film') return 'movies'
  if (normalized === 'series' || normalized === 'tv' || normalized === 'show') return 'series'
  return undefined
}

function asNumber(value: string | undefined): number | undefined {
  if (!value) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

export interface ParsedRow {
  line: number
  question: Question | null
  error: string | null
  categoryName: string | null
  subTopicName: string | null
}

export interface CsvAnalysis {
  rows: ParsedRow[]
  valid: Question[]
  errorCount: number
  hasHeader: boolean
}

/**
 * Resolves each row against the live catalog so `categoryId` and `subTopicId`
 * can be given as either a slug or the human-readable name.
 */
export function analyzeCsv(
  csv: string,
  categories: Category[],
  subTopics: SubTopic[],
): CsvAnalysis {
  const grid = parseCsv(csv)
  if (grid.length === 0) {
    return { rows: [], valid: [], errorCount: 0, hasHeader: false }
  }

  const header = grid[0]?.map((cell) => cell.toLowerCase()) ?? []
  const hasHeader = header.includes('prompt') || header.includes('categoryid')
  const dataRows = hasHeader ? grid.slice(1) : grid

  const categoryByKey = new Map<string, Category>()
  for (const category of categories) {
    categoryByKey.set(category.id.toLowerCase(), category)
    categoryByKey.set(category.name.toLowerCase(), category)
  }
  const subTopicByKey = new Map<string, SubTopic>()
  for (const topic of subTopics) {
    subTopicByKey.set(`${topic.categoryId}::${topic.id.toLowerCase()}`, topic)
    subTopicByKey.set(`${topic.categoryId}::${topic.name.toLowerCase()}`, topic)
  }

  const rows: ParsedRow[] = dataRows.map((cols, index) => {
    const line = index + (hasHeader ? 2 : 1)
    const fail = (error: string): ParsedRow => ({
      line,
      question: null,
      error,
      categoryName: null,
      subTopicName: null,
    })

    const id = cols[0]
    const categoryKey = (cols[1] ?? '').toLowerCase()
    const prompt = cols[2]
    const a = cols[3]
    const b = cols[4]
    const c = cols[5]
    const d = cols[6]
    const correctIndex = asCorrectIndex(cols[7] ?? '')

    if (!id) return fail('Missing id.')
    if (!prompt) return fail('Missing prompt.')
    if (!a || !b || !c || !d) return fail('Needs four answer options.')
    if (correctIndex === null) return fail('correctIndex must be 0–3 or A–D.')

    const category = categoryByKey.get(categoryKey)
    if (!category) return fail(`Unknown discipline "${cols[1] ?? ''}".`)

    const rawSubTopic = (cols[8] ?? '').trim()
    const subTopic = rawSubTopic
      ? subTopicByKey.get(`${category.id}::${rawSubTopic.toLowerCase()}`)
      : undefined
    if (rawSubTopic && !subTopic) {
      return fail(`Unknown sub-section "${rawSubTopic}" for ${category.name}.`)
    }

    const medium = asMedium(cols[9]) ?? subTopic?.medium

    return {
      line,
      error: null,
      categoryName: category.name,
      subTopicName: subTopic?.name ?? null,
      question: {
        id,
        categoryId: category.id,
        prompt,
        options: [a, b, c, d],
        correctIndex,
        subTopicId: subTopic?.id,
        medium,
        season: asNumber(cols[10]),
        episode: asNumber(cols[11]),
      },
    }
  })

  const valid = rows.map((row) => row.question).filter((q): q is Question => q !== null)
  return { rows, valid, errorCount: rows.length - valid.length, hasHeader }
}

/** Rejects rows that would crash the arena: bad option count, out-of-range answer. */
function reviveQuestion(value: unknown): Question | null {
  if (!isRecord(value)) return null
  const id = asString(value.id)
  const categoryId = asString(value.categoryId)
  const prompt = asString(value.prompt)
  if (!id || !categoryId || !prompt) return null

  if (!Array.isArray(value.options) || value.options.length !== 4) return null
  const [a, b, c, d] = value.options.map((option) => asString(option))
  if (!a || !b || !c || !d) return null

  const correctIndex = value.correctIndex
  if (correctIndex !== 0 && correctIndex !== 1 && correctIndex !== 2 && correctIndex !== 3) {
    return null
  }

  const medium = value.medium === 'movies' || value.medium === 'series' ? value.medium : undefined
  const season = typeof value.season === 'number' && Number.isFinite(value.season) ? value.season : undefined
  const episode =
    typeof value.episode === 'number' && Number.isFinite(value.episode) ? value.episode : undefined

  return {
    id,
    categoryId,
    prompt,
    options: [a, b, c, d],
    correctIndex,
    subTopicId: asString(value.subTopicId) ?? undefined,
    medium,
    season,
    episode,
  }
}

export function loadImportedQuestions(): Question[] {
  return (
    readJSON(BANK_KEY, (value) =>
      Array.isArray(value)
        ? value.map(reviveQuestion).filter((entry): entry is Question => entry !== null)
        : null,
    ) ?? []
  )
}

export function clearImportedQuestions() {
  removeKey(BANK_KEY)
}

export function removeImportedQuestionsFor(categoryId: string) {
  const remaining = loadImportedQuestions().filter((question) => question.categoryId !== categoryId)
  writeJSON(BANK_KEY, remaining)
}

/** Returns false when the browser refused the write (quota or blocked storage). */
export function saveImportedQuestions(questions: Question[]): boolean {
  const byId = new Map(loadImportedQuestions().map((q) => [q.id, q]))
  for (const question of questions) {
    byId.set(question.id, question)
  }
  return writeJSON(BANK_KEY, [...byId.values()])
}

export const CSV_TEMPLATE = `id,categoryId,prompt,a,b,c,d,correctIndex,subTopicId,medium,season,episode
ss-csv-1,silver-screen,Who directed Inception?,Christopher Nolan,David Fincher,Denis Villeneuve,Quentin Tarantino,0,ss-auteurs,movies,,
ss-csv-2,The Silver Screen,"In The Last of Us, which actor plays Joel?",Pedro Pascal,Andrew Lincoln,Benedict Cumberbatch,Oscar Isaac,A,Prestige Drama,series,1,1
si-csv-1,silicon-systems,What does DNS resolve?,Domain names to IP addresses,Packets to frames,Files to blocks,Ports to sockets,0,si-net,,,`
