import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { within, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import example from '../../cv.json'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})
const click = (name) => userEvent.click(screen.getByRole('button', { name }))
const field = (name) => screen.getByLabelText(name)
const fill = (label, value) => fireEvent.change(field(label), { target: { value } })

test('tab toggle preserves unsaved text and saved blocks survive reload', async () => {
  render(<App />)
  fill('Summary text', 'Hello')
  await click('CV Builder')
  await click('Blocks')
  expect(field('Summary text').value).toBe('Hello')
  await click('Save block')
  cleanup()
  render(<App />)
  expect(within(screen.getByRole('main')).getByText('Hello')).toBeTruthy()
  await click('Edit')
  fill('Summary text', 'Changed')
  await click('Save block')
  expect(within(screen.getByRole('main')).getByText('Changed')).toBeTruthy()
  await click('Delete')
  expect(screen.queryByText('Changed')).toBeNull()
})

test.each(example.sections)('can save $type using every field', ({ type, entries }) => {
  render(<App />)
  fill('Block type', type)
  const form = screen.getByRole('form', { name: 'Block editor' })
  const change = (name, value) => fireEvent.change(form.elements.namedItem(name), { target: { value } })
  for (const [key, value] of Object.entries(entries[0])) {
    if (value === null) fireEvent.click(field('Present'))
    else if (['start', 'end', 'date'].includes(key)) {
      change(key + 'Year', value.slice(0, 4))
      change(key + 'Month', value.slice(5))
    } else change(key, Array.isArray(value) ? value[0] : value)
  }
  fireEvent.click(screen.getByText('Save block'))
  expect(screen.getByText('Edit')).toBeTruthy()
})

test('checks date range and allows Present with repeatable bullets', async () => {
  render(<App />)
  fill('Block type', 'education')
  fill('Institution', 'Uni')
  fill('Qualification', 'BSc')
  fill('Summary', 'Study')
  fill('Start month', '02')
  fill('Start year', '2025')
  fill('End month', '01')
  fill('End year', '2025')
  await click('Save block')
  expect(screen.getByRole('alert').textContent).toMatch(/end/i)
  await userEvent.click(field('Present'))
  await click('Add bullet')
  fill('Bullet 1', 'First')
  fill('Bullet 2', 'Next')
  await click('Save block')
  await click('Edit')
  expect(field('Present').checked).toBe(true)
  expect(field('Bullet 2').value).toBe('Next')
})

test('add and reorder without dragging, then update a placed block', async () => {
  render(<App />)
  for (const text of ['One', 'Two']) {
    fill('Summary text', text)
    await click('Save block')
  }
  await click('CV Builder')
  await click('Add Summary')
  await click('Add One')
  await click('Add Two')
  await click('Move Two up')
  const sections = field('CV sections')
  expect(sections.textContent).toMatch(/Two.*One/)
  await click('Blocks')
  await userEvent.click(screen.getAllByText('Edit')[0])
  fill('Summary text', 'Edited')
  await click('Save block')
  await click('CV Builder')
  expect(sections.textContent).toContain('Edited')
  await click('Remove Edited')
  expect(sections.textContent).not.toContain('Edited')
  expect(screen.getByRole('button', { name: 'Add Edited' })).toBeTruthy()
})

test('render only on request, validate contacts and invalidate stale preview', async () => {
  const request = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ error: 'renderer_busy', message: 'Busy' }, { status: 503 }))
    .mockResolvedValue(new Response('pdf', { headers: { 'Content-Type': 'application/pdf' } }))
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  render(<App />)
  await click('CV Builder')
  await click('Preview')
  expect(screen.getByRole('alert').textContent).toMatch(/name/i)
  fill('Full name', 'Alex')
  fill('Email', 'bad')
  await click('Preview')
  expect(screen.getByRole('alert').textContent).toMatch(/email/i)
  fill('Email', '')
  fill('LinkedIn', 'javascript:test')
  await click('Preview')
  expect(screen.getByRole('alert').textContent).toMatch(/http/i)
  fill('LinkedIn', '')
  expect(request).not.toHaveBeenCalled()
  await click('Preview')
  expect(screen.getByRole('alert').textContent).toMatch(/busy/i)
  await click('Preview')
  expect(screen.getByTitle('CV preview').src).toBe('blob:preview')
  fill('Full name', 'New name')
  expect(screen.getByText(/out of date/i)).toBeTruthy()
  expect(request).toHaveBeenCalledTimes(2)
})

test('shows a warning when the browser blocks storage writes', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  render(<App />)
  expect(screen.getByRole('alert').textContent).toMatch(/save/i)
})

test('rejects invalid project links before saving', async () => {
  render(<App />)
  fill('Block type', 'projects')
  fill('Name', 'Site')
  fill('Technology 1', 'React')
  fill('Summary', 'Portfolio')
  fill('GitHub URL', 'file:///private')
  await click('Save block')
  expect(screen.getByRole('alert').textContent).toMatch(/HTTPS/)
})

test('warns before replacing an unsaved block with another edit', async () => {
  render(<App />)
  fill('Summary text', 'Saved')
  await click('Save block')
  fill('Summary text', 'In progress')
  vi.spyOn(window, 'confirm').mockReturnValue(false)
  await click('Edit')
  expect(field('Summary text').value).toBe('In progress')
})
