import { CATEGORIES as SHIPPED_CATEGORIES, SUBTOPICS as SHIPPED_SUBTOPICS } from '../data/mockData'
import { themeForGradient } from './arenaThemes'
import { removeImportedQuestionsFor } from './csv'
import { asString, isRecord, readJSON, writeJSON } from './storage'
import type { Category, SubTopic } from '../types'

const CATALOG_KEY = 'trivia-arena-catalog'

export interface Catalog {
  categories: Category[]
  subTopics: SubTopic[]
}

function shipped(): Catalog {
  return {
    categories: SHIPPED_CATEGORIES.map((category) => ({ ...category })),
    subTopics: SHIPPED_SUBTOPICS.map((topic) => ({ ...topic })),
  }
}

function reviveCategory(value: unknown): Category | null {
  if (!isRecord(value)) return null
  const id = asString(value.id)
  const name = asString(value.name)
  if (!id || !name) return null
  // Snap the palette back onto a known preset so the Tailwind classes we emit
  // are guaranteed to exist in the compiled stylesheet.
  const theme = themeForGradient(asString(value.gradient) ?? '')
  return {
    id,
    name,
    emoji: asString(value.emoji) ?? '🏛️',
    tagline: typeof value.tagline === 'string' ? value.tagline : '',
    blurb: typeof value.blurb === 'string' ? value.blurb : '',
    gradient: theme.gradient,
    glow: theme.glow,
    ink: theme.ink,
  }
}

function reviveSubTopic(value: unknown): SubTopic | null {
  if (!isRecord(value)) return null
  const id = asString(value.id)
  const categoryId = asString(value.categoryId)
  const name = asString(value.name)
  if (!id || !categoryId || !name) return null
  const medium = value.medium === 'movies' || value.medium === 'series' ? value.medium : undefined
  return {
    id,
    categoryId,
    name,
    blurb: typeof value.blurb === 'string' ? value.blurb : '',
    ...(medium ? { medium } : {}),
  }
}

function dedupe<T extends { id: string }>(entries: T[]): T[] {
  return [...new Map(entries.map((entry) => [entry.id, entry])).values()]
}

/**
 * A single malformed entry drops that entry rather than the whole catalog, so a
 * partially corrupt write can never send the operator back to the shipped set.
 */
function reviveCatalog(value: unknown): Catalog | null {
  if (!isRecord(value)) return null
  if (!Array.isArray(value.categories) || !Array.isArray(value.subTopics)) return null
  return {
    categories: dedupe(
      value.categories.map(reviveCategory).filter((entry): entry is Category => entry !== null),
    ),
    subTopics: dedupe(
      value.subTopics.map(reviveSubTopic).filter((entry): entry is SubTopic => entry !== null),
    ),
  }
}

export function loadCatalog(): Catalog {
  return readJSON(CATALOG_KEY, reviveCatalog) ?? shipped()
}

function persist(catalog: Catalog): Catalog {
  writeJSON(CATALOG_KEY, catalog)
  return catalog
}

export function resetCatalog(): Catalog {
  return persist(shipped())
}

export function listCategories(): Category[] {
  return loadCatalog().categories
}

export function listSubTopics(categoryId?: string, medium?: SubTopic['medium']): SubTopic[] {
  return loadCatalog().subTopics.filter((topic) => {
    if (categoryId && topic.categoryId !== categoryId) return false
    if (medium && topic.medium !== medium) return false
    return true
  })
}

export function upsertCategory(category: Category): Catalog {
  const catalog = loadCatalog()
  const index = catalog.categories.findIndex((entry) => entry.id === category.id)
  if (index >= 0) {
    catalog.categories[index] = category
  } else {
    catalog.categories.push(category)
  }
  return persist(catalog)
}

export function moveCategory(id: string, direction: -1 | 1): Catalog {
  const catalog = loadCatalog()
  const index = catalog.categories.findIndex((entry) => entry.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= catalog.categories.length) return catalog
  const current = catalog.categories[index]
  const swap = catalog.categories[target]
  if (!current || !swap) return catalog
  catalog.categories[index] = swap
  catalog.categories[target] = current
  return persist(catalog)
}

/** Removes the arena, its sub-sections, and every imported question mapped to it. */
export function deleteCategory(id: string): Catalog {
  const catalog = loadCatalog()
  catalog.categories = catalog.categories.filter((entry) => entry.id !== id)
  catalog.subTopics = catalog.subTopics.filter((topic) => topic.categoryId !== id)
  removeImportedQuestionsFor(id)
  return persist(catalog)
}

export function upsertSubTopic(subTopic: SubTopic): Catalog {
  const catalog = loadCatalog()
  const index = catalog.subTopics.findIndex((entry) => entry.id === subTopic.id)
  if (index >= 0) {
    catalog.subTopics[index] = subTopic
  } else {
    catalog.subTopics.push(subTopic)
  }
  return persist(catalog)
}

export function deleteSubTopic(id: string): Catalog {
  const catalog = loadCatalog()
  catalog.subTopics = catalog.subTopics.filter((entry) => entry.id !== id)
  return persist(catalog)
}

export function moveSubTopic(id: string, direction: -1 | 1): Catalog {
  const catalog = loadCatalog()
  const index = catalog.subTopics.findIndex((entry) => entry.id === id)
  if (index < 0) return catalog
  const sibling = catalog.subTopics[index]
  if (!sibling) return catalog
  const scope = catalog.subTopics.filter(
    (topic) => topic.categoryId === sibling.categoryId && topic.medium === sibling.medium,
  )
  const scopedIndex = scope.findIndex((topic) => topic.id === id)
  const partner = scope[scopedIndex + direction]
  if (!partner) return catalog
  const partnerIndex = catalog.subTopics.findIndex((topic) => topic.id === partner.id)
  catalog.subTopics[index] = partner
  catalog.subTopics[partnerIndex] = sibling
  return persist(catalog)
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
