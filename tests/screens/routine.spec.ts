import { expect, test } from '@playwright/test'
import { setButton, startFresh } from './app.ts'

test('a routine can be changed: rename, add your own, reorder, remove, undo', async ({ page }) => {
  await startFresh(page)
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Day name').fill('Chest day')
  await expect(page.getByRole('link', { name: 'Chest day' })).toBeVisible()

  await page.getByRole('link', { name: 'Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('Garage chest thing')
  await page.getByRole('button', { name: 'Create "Garage chest thing"' }).click()
  await page.getByRole('button', { name: 'Dumbbells' }).click()
  await page.getByRole('group', { name: 'Main muscle' }).getByRole('button', { name: 'Chest' }).click()
  await page.getByRole('button', { name: 'Create exercise' }).click()
  await page.getByRole('link', { name: 'Back to Chest day' }).click()

  const rows = page.getByRole('main').getByRole('listitem')
  await expect(rows).toHaveCount(7)
  const handle = page.getByRole('button', { name: /^Move Garage chest thing/ })
  const from = (await handle.boundingBox())!
  await page.mouse.move(from.x + 20, from.y + 30)
  await page.mouse.down()
  await page.mouse.move(from.x + 20, from.y - 30, { steps: 4 })
  await page.mouse.move(from.x + 20, from.y - 90, { steps: 4 })
  await page.mouse.up()
  await expect(rows.nth(4)).toContainText('Garage chest thing')

  await page.getByRole('button', { name: 'Remove Bench press' }).click()
  await expect(rows).toHaveCount(6)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(rows.first()).toContainText('Bench press')

  await rows.first().getByRole('link').click()
  await page.getByRole('button', { name: 'Sets: more' }).click()
  await page.getByLabel('Note').fill('Pin 4')
  await page.goto('#/log')
  await expect(setButton(page, 'Bench press', 4)).toBeVisible()
  await expect(page.getByText('Pin 4')).toBeVisible()
})

test('a deleted day comes back on screen with undo', async ({ page }) => {
  await startFresh(page)
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByRole('link', { name: 'Pull' }).click()
  await page.getByRole('button', { name: 'Delete day' }).click()
  await expect(page.getByLabel('Day name')).toHaveValue('Push')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Day name')).toHaveValue('Pull')
})

test('deleting every day still leaves a way back', async ({ page }) => {
  await startFresh(page)
  await page.getByRole('link', { name: 'Edit' }).click()
  for (const name of ['Push', 'Pull', 'Legs']) {
    await page.getByRole('button', { name: 'Delete day' }).click()
    await expect(page.getByText(`${name} deleted`)).toBeVisible()
  }
  await page.goto('#/log')
  await expect(page.getByText('No training days')).toBeVisible()
  await page.getByRole('link', { name: 'Edit routine' }).click()
  await page.getByRole('button', { name: 'Add a day' }).click()
  await expect(page.getByLabel('Day name')).toHaveValue('Day 1')
})
