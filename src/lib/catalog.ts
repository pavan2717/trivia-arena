import { CATEGORIES as SHIPPED_CATEGORIES, SUBTOPICS as SHIPPED_SUBTOPICS } from '../data/mockData'
import { removeImportedQuestionsFor } from './csv'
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

export function loadCatalog(): Catalog {
  if (typeof window === 'undefined') return shipped()
  try {
    const raw = window.localStorage.getItem(CATALOG_KEY)
    if (!raw) return shipped()
    const parsed = JSON.parse(raw) as Partial<Catalog>
    if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.subTopics)) return shipped()
    return { categories: parsed.categories, subTopics: parsed.subTopics }
  } catch {
    return shipped()
  }
}

function persist(catalog: Catalog): Catalog {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog))
  }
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
