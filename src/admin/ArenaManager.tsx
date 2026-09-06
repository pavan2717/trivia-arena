import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { ARENA_THEMES, themeById, themeForGradient } from '../lib/arenaThemes'
import {
  deleteCategory,
  deleteSubTopic,
  listCategories,
  listSubTopics,
  moveCategory,
  moveSubTopic,
  resetCatalog,
  slugify,
  upsertCategory,
  upsertSubTopic,
} from '../lib/catalog'
import { cn } from '../lib/cn'
import type { Category, SilverMedium, SubTopic } from '../types'
import type { PreviewTarget } from './LivePreview'

interface ArenaManagerProps {
  onPreview: (target: PreviewTarget) => void
  onCatalogChange: () => void
}

const BLANK: Category = {
  id: '',
  name: '',
  emoji: '🏛️',
  tagline: '',
  blurb: '',
  gradient: ARENA_THEMES[0]?.gradient ?? '',
  glow: ARENA_THEMES[0]?.glow ?? '',
  ink: ARENA_THEMES[0]?.ink ?? '',
}

export function ArenaManager({ onPreview, onCatalogChange }: ArenaManagerProps) {
  const [categories, setCategories] = useState<Category[]>(() => listCategories())
  const [subTopics, setSubTopics] = useState<SubTopic[]>(() => listSubTopics())
  const [selectedId, setSelectedId] = useState<string | null>(() => listCategories()[0]?.id ?? null)
  const [draft, setDraft] = useState<Category>(() => listCategories()[0] ?? BLANK)
  const [isNew, setIsNew] = useState(false)

  const refresh = () => {
    setCategories(listCategories())
    setSubTopics(listSubTopics())
    onCatalogChange()
  }

  useEffect(() => {
    onPreview({ kind: 'arena', category: draft })
  }, [draft, onPreview])

  const selectArena = (category: Category) => {
    setSelectedId(category.id)
    setDraft(category)
    setIsNew(false)
  }

  const startNew = () => {
    setSelectedId(null)
    setDraft({ ...BLANK })
    setIsNew(true)
  }

  const patch = (changes: Partial<Category>) => setDraft((current) => ({ ...current, ...changes }))

  const save = () => {
    const id = draft.id || slugify(draft.name)
    if (!id || !draft.name.trim()) return
    upsertCategory({ ...draft, id })
    setSelectedId(id)
    setIsNew(false)
    setDraft({ ...draft, id })
    refresh()
  }

  const remove = (id: string) => {
    if (!window.confirm('Purge this arena, its sub-sections, and its imported questions?')) return
    deleteCategory(id)
    const next = listCategories()
    setSelectedId(next[0]?.id ?? null)
    setDraft(next[0] ?? { ...BLANK })
    refresh()
  }

  const restoreDefaults = () => {
    if (!window.confirm('Restore the shipped arenas and sub-sections? Custom edits are lost.')) return
    resetCatalog()
    const next = listCategories()
    setSelectedId(next[0]?.id ?? null)
    setDraft(next[0] ?? { ...BLANK })
    refresh()
  }

  const scopedSubTopics = useMemo(
    () => subTopics.filter((topic) => topic.categoryId === selectedId),
    [selectedId, subTopics],
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
      <section>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Arenas &amp; chronology</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={startNew}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-300/30 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/10"
            >
              <Plus className="h-3.5 w-3.5" /> New arena
            </button>
            <button
              type="button"
              onClick={restoreDefaults}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore defaults
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Order here is the exact left-to-right order on the player dashboard.
        </p>

        <ul className="mt-3 space-y-1.5">
          {categories.map((category, index) => (
            <li
              key={category.id}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3 py-2',
                selectedId === category.id ? 'border-cyan-300/40 bg-cyan-400/5' : 'border-white/10 bg-black/30',
              )}
            >
              <span className="w-5 shrink-0 font-mono text-xs text-zinc-600">{index + 1}</span>
              <button
                type="button"
                onClick={() => selectArena(category)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span>{category.emoji}</span>
                <span className="truncate text-sm text-zinc-100">{category.name}</span>
                <span className="truncate font-mono text-[10px] text-zinc-600">{category.id}</span>
              </button>
              <button
                type="button"
                aria-label={`Move ${category.name} earlier`}
                disabled={index === 0}
                onClick={() => {
                  moveCategory(category.id, -1)
                  refresh()
                }}
                className="rounded-lg border border-white/10 p-1 text-zinc-400 hover:text-white disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Move ${category.name} later`}
                disabled={index === categories.length - 1}
                onClick={() => {
                  moveCategory(category.id, 1)
                  refresh()
                }}
                className="rounded-lg border border-white/10 p-1 text-zinc-400 hover:text-white disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${category.name}`}
                onClick={() => remove(category.id)}
                className="rounded-lg border border-rose-400/25 p-1 text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-white/10 bg-black/30 p-4">
        <h3 className="text-sm font-semibold text-white">{isNew ? 'Create arena' : 'Edit arena'}</h3>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(event) => patch({ name: event.target.value })}
              className={inputClass}
              placeholder="Deep Space"
            />
          </Field>
          <Field label="Emoji">
            <input
              value={draft.emoji}
              onChange={(event) => patch({ emoji: event.target.value })}
              className={inputClass}
              maxLength={4}
            />
          </Field>
          <Field label="Tagline">
            <input
              value={draft.tagline}
              onChange={(event) => patch({ tagline: event.target.value })}
              className={inputClass}
              placeholder="Orbits, probes, and cold math."
            />
          </Field>
          <Field label="Slug">
            <input
              value={draft.id || slugify(draft.name)}
              onChange={(event) => patch({ id: slugify(event.target.value) })}
              disabled={!isNew}
              className={cn(inputClass, !isNew && 'opacity-50')}
            />
          </Field>
          <div className="col-span-2">
            <Field label="Blurb">
              <input
                value={draft.blurb}
                onChange={(event) => patch({ blurb: event.target.value })}
                className={inputClass}
                placeholder="What this discipline actually tests."
              />
            </Field>
          </div>
        </div>

        <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-zinc-500">Theme</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ARENA_THEMES.map((theme) => {
            const active = themeForGradient(draft.gradient).id === theme.id
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  const picked = themeById(theme.id)
                  patch({ gradient: picked.gradient, glow: picked.glow, ink: picked.ink })
                }}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs',
                  active ? 'border-white/40 text-white' : 'border-white/10 text-zinc-400',
                )}
              >
                <span className={cn('mr-1.5 inline-block h-2 w-2 rounded-full bg-gradient-to-br', theme.gradient)} />
                {theme.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={save}
          disabled={!draft.name.trim()}
          className="mt-4 w-full rounded-xl border border-cyan-300/30 bg-cyan-400/10 py-2.5 text-sm font-semibold text-cyan-100 disabled:opacity-40"
        >
          {isNew ? 'Create arena' : 'Save changes'}
        </button>
      </section>

      {selectedId && !isNew && (
        <SubSectionEditor
          categoryId={selectedId}
          subTopics={scopedSubTopics}
          onChanged={refresh}
        />
      )}
    </div>
  )
}

const inputClass =
  'mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-sm text-white outline-none focus:border-cyan-300/40'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[11px] uppercase tracking-[0.16em] text-zinc-500">
      {label}
      {children}
    </label>
  )
}

function SubSectionEditor({
  categoryId,
  subTopics,
  onChanged,
}: {
  categoryId: string
  subTopics: SubTopic[]
  onChanged: () => void
}) {
  const [name, setName] = useState('')
  const [blurb, setBlurb] = useState('')
  const [medium, setMedium] = useState<SilverMedium | ''>('')

  const add = () => {
    if (!name.trim()) return
    upsertSubTopic({
      id: `${categoryId}-${slugify(name)}`,
      categoryId,
      name: name.trim(),
      blurb: blurb.trim() || 'Custom sub-section.',
      ...(medium ? { medium } : {}),
    })
    setName('')
    setBlurb('')
    onChanged()
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <h3 className="text-sm font-semibold text-white">Sub-sections</h3>
      <p className="mt-1 text-xs text-zinc-500">
        Tag a sub-section as Movies or Series to drive the medium toggle in the player drawer.
      </p>

      <ul className="mt-3 space-y-1.5">
        {subTopics.length === 0 && <li className="text-sm text-zinc-500">None yet.</li>}
        {subTopics.map((topic, index) => (
          <li
            key={topic.id}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-zinc-100">
                {topic.name}
                {topic.medium && (
                  <span className="ml-2 rounded-full border border-white/10 px-1.5 py-0.5 text-[10px] uppercase text-zinc-400">
                    {topic.medium}
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-zinc-500">{topic.blurb}</p>
            </div>
            <button
              type="button"
              aria-label={`Move ${topic.name} up`}
              disabled={index === 0}
              onClick={() => {
                moveSubTopic(topic.id, -1)
                onChanged()
              }}
              className="rounded-lg border border-white/10 p-1 text-zinc-400 hover:text-white disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Move ${topic.name} down`}
              onClick={() => {
                moveSubTopic(topic.id, 1)
                onChanged()
              }}
              className="rounded-lg border border-white/10 p-1 text-zinc-400 hover:text-white"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${topic.name}`}
              onClick={() => {
                deleteSubTopic(topic.id)
                onChanged()
              }}
              className="rounded-lg border border-rose-400/25 p-1 text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid grid-cols-[1fr_1fr_auto_auto] items-end gap-2">
        <Field label="New sub-section">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Heist Films" />
        </Field>
        <Field label="Blurb">
          <input value={blurb} onChange={(e) => setBlurb(e.target.value)} className={inputClass} placeholder="Crews, plans, betrayals." />
        </Field>
        <Field label="Medium">
          <select
            value={medium}
            onChange={(e) => setMedium(e.target.value as SilverMedium | '')}
            className={inputClass}
          >
            <option value="">none</option>
            <option value="movies">movies</option>
            <option value="series">series</option>
          </select>
        </Field>
        <button
          type="button"
          onClick={add}
          className="h-[34px] rounded-lg border border-cyan-300/30 px-3 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/10"
        >
          Add
        </button>
      </div>
    </section>
  )
}
