import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

test('drag sections and matching blocks, reorder, preview and export the real PDF', async ({ page }) => {
  await page.goto('/')
  const button = (name) => page.getByRole('button', { name, exact: true })
  for (const text of ['First line', 'Second line']) {
    await page.getByLabel('Summary text').fill(text)
    await button('Save block').click()
  }
  await button('CV Builder').click()
  await page.getByLabel('Full name').fill('Alex Morgan')
  async function drag(from, to) {
    await button(from).scrollIntoViewIfNeeded()
    await to.scrollIntoViewIfNeeded()
    const a = await button(from).boundingBox()
    const b = await to.boundingBox()
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 })
    await page.mouse.up()
    // dnd-kit suppresses clicks for 50 ms after a pointer drag.
    await page.waitForTimeout(60)
  }
  await drag('Drag Summary', page.getByLabel('CV sections'))
  await button('Add Education').click()
  await drag('Drag First line', page.getByLabel('Drop Education blocks'))
  await expect(button('Add First line')).toBeEnabled()
  await drag('Drag First line', page.getByLabel('Drop Summary blocks'))
  await button('Add Second line').click()
  await drag('Move Second line', button('Move First line'))
  await drag('Move Education', button('Move Summary'))
  await expect(page.getByLabel('CV sections').getByRole('heading').first()).toHaveText('Education')
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('/cv/pdf')) requests.push(r.postDataJSON())
  })
  await button('Preview').click()
  await expect(page.locator('iframe')).toBeVisible()
  const download = page.waitForEvent('download')
  await button('Export PDF').click()
  const file = await download
  expect(file.suggestedFilename()).toBe('cv.pdf')
  expect(requests).toEqual([
    {
      header: { name: 'Alex Morgan' },
      sections: [{ type: 'summary', entries: [{ text: 'Second line' }, { text: 'First line' }] }],
    },
  ])
  const text = execFileSync('pdftotext', [await file.path(), '-'], { encoding: 'utf8' })
  expect(text).toMatch(/Alex Morgan[\s\S]*Second line[\s\S]*First line/)
  await page.reload()
  await button('CV Builder').click()
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan')
  await expect(button('Move First line')).toBeVisible()
  await page.setViewportSize({ width: 375, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('keyboard actions place a block, confirm deletion and export without preview', async ({ page }) => {
  await page.goto('/')
  const press = (name) => page.getByRole('button', { name, exact: true }).press('Enter')
  await page.getByLabel('Summary text').fill('Keyboard entry')
  await press('Save block')
  await press('CV Builder')
  await press('Add Keyboard entry')
  await expect(page.getByLabel('CV sections')).toContainText('Keyboard entry')
  await press('Blocks')
  page.once('dialog', (dialog) => dialog.dismiss())
  await press('Delete')
  await expect(page.getByRole('main')).toContainText('Keyboard entry')
  await press('CV Builder')
  await page.getByLabel('Full name').fill('Keyboard User')
  const download = page.waitForEvent('download')
  await press('Export PDF')
  expect((await download).suggestedFilename()).toBe('cv.pdf')
  await press('Blocks')
  page.once('dialog', (dialog) => dialog.accept())
  await press('Delete')
  await press('CV Builder')
  await expect(page.getByLabel('CV sections')).not.toContainText('Keyboard entry')
  await expect(page.locator('.preview').getByRole('status')).toContainText('out of date')
})

test('changes during an export prevent a stale download', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'CV Builder' }).click()
  const name = page.getByLabel('Full name')
  await name.fill('Before')
  const downloads = []
  page.on('download', (d) => downloads.push(d))
  await page.route('**/cv/pdf', async (route) => {
    await name.fill('After')
    await route.fulfill({ contentType: 'application/pdf', body: 'old' })
  })
  await page.getByRole('button', { name: 'Export PDF' }).click()
  await expect(name).toHaveValue('After')
  await expect(page.getByRole('button', { name: 'Preview' })).toBeEnabled()
  await expect(page.locator('.preview').getByRole('status')).toContainText('changed')
  expect(downloads).toHaveLength(0)
})
