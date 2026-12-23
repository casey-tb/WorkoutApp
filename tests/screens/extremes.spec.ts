import { devices, expect, type Page, test } from '@playwright/test'
import { openInstalled } from './app.ts'

// The smallest iPhone the app supports, with the longest and biggest of everything.
test.use({ ...devices['iPhone SE'] })

const saved = (id: string) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null })
const exercise = {
  ...saved('c1'), name: 'Seated single arm machine shoulder press, left side then right', muscle: 'Shoulders', helpers: ['Triceps'],
  equipment: 'Barbell', kind: 'weight', perHand: true, step: null, custom: true,
  note: 'Safety bars on 6, bench two notches from the back, wide stance, slow on the way down',
}
const slot = (id: string, sets: number, repMax: number) => ({
  id, exerciseId: 'c1', sets, repMin: 1, repMax, restSeconds: 600, chosenWeight: { value: 1007.5, unit: 'kg', at: 1 },
})
const backup = {
  app: 'third-set', format: 1, exportedAt: 1, exercises: [exercise], workouts: [],
  settings: { setUpAt: 1, unit: 'kg', restSeconds: 600, keepAwake: true, lastBackupAt: null, backupReminderSnoozedUntil: null },
  days: Array.from({ length: 12 }, (_, i) => ({
    ...saved(`d${i}`), name: i === 0 ? 'Upper body strength day' : `Conditioning ${i}`, color: 'pink', position: i,
    slots: [slot(`${i}a`, 1, 1), slot(`${i}b`, 8, 100), slot(`${i}c`, 10, 20)],
  })),
}

async function expectToFit(page: Page) {
  const problems = await page.evaluate(() => {
    const found: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) found.push('page scrolls sideways')
    for (const element of document.querySelectorAll('button, a, input:not([hidden])')) {
      const box = element.getBoundingClientRect()
      const name = `${element.getAttribute('aria-label') ?? element.textContent}: ${Math.round(box.width)}x${Math.round(box.height)}`
      if (!element.matches('input') && (box.width < 43.5 || box.height < 43.5)) found.push(`too small, ${name}`)
      if (element.matches('input') && parseFloat(getComputedStyle(element).fontSize) < 16) found.push(`iOS would zoom in, ${name}`)
      if (element.closest('dialog') && (box.left < 0 || box.right > innerWidth)) found.push(`off screen, ${name}`)
    }
    for (const unit of document.querySelectorAll('dialog label span')) {
      if (unit.getBoundingClientRect().right > unit.parentElement!.getBoundingClientRect().right + 0.5) found.push('unit runs under the plus button')
    }
    return found
  })
  expect(problems).toEqual([])
}

test('every screen fits and every button is big enough to hit', async ({ page }) => {
  await openInstalled(page)
  await expectToFit(page)
  await page.locator('input[type=file]').setInputFiles({
    name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectToFit(page)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('button', { name: /set 10,/ })).toBeVisible()
  await expectToFit(page)

  const first = page.getByRole('button', { name: /set 1,/ }).first()
  await first.click()
  await expect(page.getByRole('checkbox')).toBeVisible()
  await expectToFit(page)
  await page.waitForTimeout(600)
  await first.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectToFit(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: /^Seated.*1007\.5/ }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectToFit(page)
  await page.getByRole('button', { name: 'Cancel' }).click()

  for (const link of ['#/progress', '#/settings', '#/edit/d0', '#/edit/d0/add', '#/edit/d0/0b', '#/edit/d0/0b/swap']) {
    await page.goto(link)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectToFit(page)
  }
  await page.goto('#/edit/d0/add')
  await page.getByRole('button', { name: 'Create your own' }).click()
  await expectToFit(page)
})
