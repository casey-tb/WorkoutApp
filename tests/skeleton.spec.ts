import { expect, type Page, test } from '@playwright/test'

/** Pretend to be opened from the iPhone home screen. */
async function openInstalled(page: Page, path = '') {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto(path)
}

test('opens with no connection after being saved once', async ({ page, context }) => {
  await openInstalled(page)
  await expect(page.getByRole('status')).toContainText('opens without signal now')
  await page.close()

  await context.setOffline(true)
  const reopened = await context.newPage()
  await openInstalled(reopened)
  await expect(reopened.getByRole('heading', { name: 'Log', exact: true })).toBeVisible()
  await expect(reopened.getByRole('status')).toContainText('opens without signal now')
  expect(await reopened.evaluate(() => document.fonts.load('16px Onest').then((fonts) => fonts.length))).toBeGreaterThan(0)

  await reopened.getByRole('link', { name: 'Progress' }).click()
  await expect(reopened.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible()
})

test('Safari on iPhone shows the install steps and no app', async ({ page }) => {
  await page.goto('')
  await expect(page.getByRole('heading', { name: /to your home screen/ })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
})

test('tabs switch pages and mark the current one', async ({ page }) => {
  await openInstalled(page, '#/progress')
  const log = page.getByRole('link', { name: 'Log' })
  const progress = page.getByRole('link', { name: 'Progress' })
  await expect(progress).toHaveAttribute('aria-current', 'page')
  await log.click()
  await expect(log).toHaveAttribute('aria-current', 'page')
  await expect(progress).not.toHaveAttribute('aria-current')
  for (const tab of [log, progress]) expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44)
})

test('nothing is blocked by the security policy or loaded from another site', async ({ page, baseURL }) => {
  const problems: string[] = []
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) problems.push(request.url())
  })
  await openInstalled(page)
  await expect(page.getByRole('status')).toContainText('opens without signal now')
  expect(problems).toEqual([])
})

test('the home screen gets a name, an icon and a full-screen window', async ({ page, request }) => {
  await page.goto('')
  const manifestUrl = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifest = await (await request.get(manifestUrl!)).json()
  expect(manifest).toMatchObject({ name: 'Third Set', display: 'standalone', start_url: '/WorkoutApp/' })

  const iconUrl = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
  const icons = [iconUrl!, ...manifest.icons.map((icon: { src: string }) => `/WorkoutApp/${icon.src}`)]
  for (const icon of icons) expect((await request.get(icon)).headers()['content-type']).toBe('image/png')
})
