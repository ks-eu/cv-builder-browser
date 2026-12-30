import { fields, entryError } from './blocks'

const key = 'cv-builder:v1'
const empty = { header: { name: '' }, blocks: [], sections: [] }

export function payload({ header, blocks, sections }) {
  return {
    header: Object.fromEntries(Object.entries(header).filter(([k, v]) => k === 'name' || v.trim())),
    sections: sections
      .filter((s) => s.blockIds.length)
      .map(({ type, blockIds }) => ({
        type,
        entries: blockIds.map((id) => blocks.find((b) => b.id === id).entry),
      })),
  }
}

export function reduce(state, { kind, type, block, id, index, header, font }) {
  const { blocks, sections } = state
  if (kind === 'header') return { ...state, header }
  if (kind === 'font') return { ...state, font }
  if (kind === 'save')
    return {
      ...state,
      blocks: blocks.some((b) => b.id === block.id)
        ? blocks.map((b) => (b.id === block.id ? block : b))
        : [...blocks, block],
    }
  if (kind === 'delete')
    return {
      ...state,
      blocks: blocks.filter((b) => b.id !== id),
      sections: sections.map((s) => ({ ...s, blockIds: s.blockIds.filter((i) => i !== id) })),
    }

  const section = sections.find((s) => s.type === type)
  if (kind === 'add' && section) return state
  if (id && (!section || !blocks.some((b) => b.id === id && b.type === type))) return state
  if (kind === 'place' && section.blockIds.includes(id)) return state
  const item = id ?? section ?? { type, blockIds: [] }
  const items = (id ? section.blockIds : sections).filter((i) => i !== item)
  if (kind !== 'remove') items.splice(index ?? items.length, 0, item)
  return {
    ...state,
    sections: id ? sections.map((s) => (s === section ? { ...s, blockIds: items } : s)) : items,
  }
}

function validDraft({ header, blocks, sections }) {
  return (
    typeof header.name === 'string' &&
    Object.entries(header).every(
      ([k, v]) => ['name', 'email', 'github', 'linkedin'].includes(k) && typeof v === 'string',
    ) &&
    Array.isArray(blocks) &&
    new Set(blocks.map((b) => b.id)).size === blocks.length &&
    blocks.every(
      ({ id, type, entry }) =>
        typeof id === 'string' &&
        id &&
        Object.hasOwn(fields, type) &&
        Object.keys(entry).length === fields[type].length &&
        fields[type].every((k) => Object.hasOwn(entry, k)) &&
        !entryError(entry),
    ) &&
    Array.isArray(sections) &&
    new Set(sections.map((s) => s.type)).size === sections.length &&
    sections.every(
      ({ type, blockIds }) =>
        Object.hasOwn(fields, type) &&
        Array.isArray(blockIds) &&
        new Set(blockIds).size === blockIds.length &&
        blockIds.every((id) => blocks.some((b) => b.type === type && b.id === id)),
    )
  )
}

export function load() {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return empty
    const draft = JSON.parse(raw)
    if (validDraft(draft)) return draft
  } catch {
    /* Preserve unreadable data. */
  }
  return { ...empty, storageError: true }
}

export function save(state) {
  if (state.storageError) return false
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
