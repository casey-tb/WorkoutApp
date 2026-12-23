import { devices, expect, test } from '@playwright/test'
import { logFirstSet, openInstalled, setButton, startFresh } from './app.ts'

test('a backup file brings everything back on an empty phone', async ({ page, browser }, info) => {
  await startFresh(page)
  await logFirstSet(page, 'Bench press', '135')
  await page.goto('#/settings')
  await expect(page.getByText("You haven't made one yet.")).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back up now' }).click()
  const file = info.outputPath('saved.json')
  await (await download).saveAs(file)
  await expect(page.getByText('Your last one was today.')).toBeVisible()

  const newPhone = await browser.newContext({ ...devices['iPhone 15'], baseURL: info.project.use.baseURL })
  const other = await newPhone.newPage()
  await openInstalled(other)
  await other.locator('input[type=file]').setInputFiles(file)
  await expect(other.getByRole('dialog')).toContainText('1 workout')
  await other.getByRole('button', { name: 'Restore backup' }).click()
  await expect(setButton(other, 'Bench press', 1)).toHaveAccessibleName(/6 reps, done$/)
  await newPhone.close()
})

test("closing the share menu doesn't count as a backup", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true
    navigator.share = () => Promise.reject(new DOMException('Closed', 'AbortError'))
  })
  await startFresh(page)
  await page.goto('#/settings')
  await page.getByRole('button', { name: 'Back up now' }).click()
  await page.waitForTimeout(300)
  await expect(page.getByText("You haven't made one yet.")).toBeVisible()
  await expect(page.getByText('Backup saved')).toHaveCount(0)
})

test('the wrong file is refused and nothing changes', async ({ page }) => {
  await startFresh(page)
  await page.goto('#/settings')
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText("isn't a Third Set backup")).toBeVisible()
  await page.goto('#/log')
  await expect(page.getByText('Bench press')).toBeVisible()
})
