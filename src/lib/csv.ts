import type { Question } from '../types'

const BANK_KEY = 'trivia-arena-imported-questions'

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
    } else if (ch === ',') {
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
  const n = Number(value)
  if (n === 0 || n === 1 || n === 2 || n === 3) return n
  return null
}

function asMedium(value: string | undefined): Question['medium'] {
  if (value === 'movies' || value === 'series') return value
  return undefined
}

export function questionsFromCsv(csv: string): { questions: Question[]; errors: string[] } {
  const rows = parseCsv(csv)
  const errors: string[] = []
  const questions: Question[] = []
  if (rows.length === 0) {
    return { questions, errors: ['CSV is empty.'] }
  }

  const header = rows[0]?.map((cell) => cell.toLowerCase()) ?? []
  const hasHeader = header.includes('prompt') || header.includes('id')
  const dataRows = hasHeader ? rows.slice(1) : rows

  dataRows.forEach((cols, index) => {
    const line = index + (hasHeader ? 2 : 1)
    const id = cols[0]
    const categoryId = cols[1]
    const prompt = cols[2]
    const a = cols[3]
    const b = cols[4]
    const c = cols[5]
    const d = cols[6]
    const correctIndex = asCorrectIndex(cols[7] ?? '')
    if (!id || !categoryId || !prompt || !a || !b || !c || !d || correctIndex === null) {
      errors.push(`Line ${line}: expected id,categoryId,prompt,a,b,c,d,correctIndex (0-3).`)
      return
    }
    const seasonRaw = cols[10]
    const episodeRaw = cols[11]
    const season = seasonRaw ? Number(seasonRaw) : undefined
    const episode = episodeRaw ? Number(episodeRaw) : undefined
    questions.push({
      id,
      categoryId,
      prompt,
      options: [a, b, c, d],
      correctIndex,
      subTopicId: cols[8] || undefined,
      medium: asMedium(cols[9]),
      season: Number.isFinite(season) ? season : undefined,
      episode: Number.isFinite(episode) ? episode : undefined,
    })
  })

  return { questions, errors }
}

export function loadImportedQuestions(): Question[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(BANK_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Question[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function clearImportedQuestions() {
  window.localStorage.removeItem(BANK_KEY)
}

export function saveImportedQuestions(questions: Question[]) {
  const existing = loadImportedQuestions()
  const byId = new Map(existing.map((q) => [q.id, q]))
  for (const question of questions) {
    byId.set(question.id, question)
  }
  window.localStorage.setItem(BANK_KEY, JSON.stringify([...byId.values()]))
}

export const CSV_TEMPLATE = `id,categoryId,prompt,a,b,c,d,correctIndex,subTopicId,medium,season,episode
ss-csv-1,silver-screen,Who directed Inception?,Christopher Nolan,David Fincher,Denis Villeneuve,Quentin Tarantino,0,ss-auteurs,movies,,
ss-csv-2,silver-screen,"In The Last of Us, which actor plays Joel?",Pedro Pascal,Andrew Lincoln,Benedict Cumberbatch,Oscar Isaac,0,ss-prestige-tv,series,1,1`
