import { expect, test } from '@playwright/test'
import { logFirstSet, openInstalled, setButton, startFresh } from './app.ts'

test('a set is one tap, and survives losing signal and closing the app', async ({ page, context }) => {
  await startFresh(page)
  await logFirstSet(page, 'Bench press', '135')
  await expect(page.getByRole('timer')).toContainText('Rest')
  await setButton(page, 'Bench press', 2).click()
  await expect(setButton(page, 'Bench press', 2)).toHaveAccessibleName(/done$/)

  await page.goto('#/settings')
  await expect(page.getByText('Opens without signal.')).toBeVisible()
  await page.goto('#/log')
  await context.setOffline(true)
  await setButton(page, 'Bench press', 3).click()
  await expect(setButton(page, 'Bench press', 3)).toHaveAccessibleName(/6 reps, done$/)
  await page.close()

  const reopened = await context.newPage()
  await openInstalled(reopened)
  for (const set of [1, 2, 3]) await expect(setButton(reopened, 'Bench press', set)).toHaveAccessibleName(/, done$/)
  await expect(reopened.getByRole('timer')).toBeVisible()
  await reopened.getByRole('button', { name: 'Skip' }).click()
  await expect(reopened.getByRole('timer')).toHaveCount(0)
})

test('tapping the same set twice in a hurry logs it once and nothing pops up', async ({ page }) => {
  await startFresh(page)
  await logFirstSet(page, 'Bench press', '135')
  await setButton(page, 'Bench press', 2).dblclick()
  await expect(setButton(page, 'Bench press', 2)).toHaveAccessibleName(/, done$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a wrong set can be fixed, left alone or removed', async ({ page }) => {
  await startFresh(page)
  await logFirstSet(page, 'Bench press', '315')
  await page.waitForTimeout(600)
  const first = setButton(page, 'Bench press', 1)

  await first.click()
  await page.getByRole('button', { name: 'More reps' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(first).toHaveAccessibleName(/6 reps, done$/)

  await first.click()
  await page.getByRole('textbox', { name: 'weight' }).fill('135')
  await page.getByRole('button', { name: 'More weight' }).click()
  await expect(page.getByText('Each side: 45, 2.5')).toBeVisible()
  await page.getByRole('button', { name: 'Less reps' }).click()
  await page.getByRole('button', { name: 'Save 140 lb × 5' }).click()
  await expect(first).toHaveAccessibleName(/5 reps, done$/)

  await first.click()
  await page.getByRole('button', { name: 'Remove set' }).click()
  await expect(first).toHaveAccessibleName(/not done$/)
})

test('hitting the top of the range raises the weight next time', async ({ page }) => {
  await page.clock.install({ time: new Date('2030-01-07T18:00:00') })
  await startFresh(page)
  await setButton(page, 'Bench press', 1).click()
  await page.getByRole('textbox', { name: 'weight' }).fill('185')
  await page.getByRole('textbox', { name: 'reps' }).fill('8')
  await page.getByRole('button', { name: 'Save 185 lb × 8' }).click()
  await setButton(page, 'Bench press', 2).click()
  await setButton(page, 'Bench press', 3).click()
  await expect(page.getByRole('checkbox', { name: 'Move up to 190 lb next time' })).toBeChecked()

  await page.clock.fastForward(72 * 60 * 60 * 1000)
  await expect(page.getByRole('button', { name: 'Pull', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Push', exact: true }).click()
  await expect(page.getByRole('button', { name: /Bench press.*190.*up 5.*Last 185 × 8, 8, 8/ })).toBeVisible()
  await expect(setButton(page, 'Bench press', 1)).toHaveAccessibleName(/6 reps, not done$/)
})

test('swapping an exercise mid-workout keeps what was already logged', async ({ page }) => {
  await startFresh(page)
  await logFirstSet(page, 'Bench press', '135')
  await page.getByRole('button', { name: /^Bench press ?135/ }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('link', { name: 'Swap exercise' }).click()
  await page.getByLabel('Search exercises').fill('machine chest press')
  await page.getByRole('button', { name: /^Machine chest press/ }).click()
  await expect(page.getByText('Swapped to Machine chest press')).toBeVisible()
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(setButton(page, 'Machine chest press', 1)).toBeVisible()
  await expect(page.getByText('Bench press: 135 × 6')).toBeVisible()
})
