import { expect, test } from 'vitest'
import example from '../../cv.json'
import { payload, reduce, load, save } from './cv'

const a = { id: 'a', type: 'summary', entry: { text: 'First' } }
const b = { ...a, id: 'b', entry: { text: 'Second' } }
const draft = {
  header: { name: 'Alex', email: '' },
  blocks: [a, b],
  sections: [
    { type: 'skills', blockIds: [] },
    { type: 'summary', blockIds: ['b', 'a'] },
  ],
}

test('serializes all nine sections exactly as the Rust fixture', () => {
  const blocks = []
  const sections = example.sections.map(({ type, entries }) => ({
    type,
    blockIds: entries.map((entry, i) => {
      const id = type + i
      blocks.push({ id, type, entry })
      return id
    }),
  }))
  expect(payload({ header: example.header, blocks, sections })).toEqual(example)
})

test('omits empty sections and contacts and follows placement order', () => {
  expect(payload(draft)).toEqual({
    header: { name: 'Alex' },
    sections: [{ type: 'summary', entries: [b.entry, a.entry] }],
  })
})

test('edits propagate and deleting a block removes its placement', () => {
  const edited = reduce(draft, { kind: 'save', block: { ...b, entry: { text: 'Updated' } } })
  const result = reduce(edited, { kind: 'delete', id: 'a' })
  expect(payload(result)?.sections).toEqual([{ type: 'summary', entries: [{ text: 'Updated' }] }])
  expect(result.blocks).toHaveLength(1)
})

test('only matching blocks can be placed once, then moved or removed', () => {
  for (const type of ['skills', 'summary']) {
    expect(reduce(draft, { kind: 'place', type, id: 'a' })).toEqual(draft)
  }
  let state = reduce(draft, { kind: 'move', type: 'summary', id: 'a', index: 0 })
  expect(state?.sections[1].blockIds).toEqual(['a', 'b'])
  state = reduce(state, { kind: 'remove', type: 'summary', id: 'a' })
  expect(state.blocks).toHaveLength(2)
  state = reduce(state, { kind: 'place', type: 'summary', id: 'a', index: 1 })
  expect(state).toEqual(draft)
})

test('section order changes without duplicating sections or losing saved blocks', () => {
  expect(reduce(draft, { kind: 'add', type: 'summary' })).toEqual(draft)
  let state = reduce(draft, { kind: 'move', type: 'summary', index: 0 })
  expect(state?.sections[0].type).toBe('summary')
  state = reduce(state, { kind: 'remove', type: 'summary' })
  expect(state.blocks).toEqual([a, b])
  expect(state.sections).toEqual([draft.sections[0]])
})

test('restores saved CV and refuses to overwrite malformed storage', () => {
  localStorage.clear()
  expect(save(draft)).toBe(true)
  expect(load()).toEqual(draft)
  const key = localStorage.key(0)
  localStorage.setItem(key, JSON.stringify({ ...draft, blocks: [{}] }))
  expect(load().storageError).toBe(true)
  expect(save(load())).toBe(false)
  expect(JSON.parse(localStorage.getItem(key)).blocks).toEqual([{}])
})
