import { expect, test } from '@playwright/test'
import { openInstalled, startFresh } from './app.ts'

test('opens with no connection after being saved once', async ({ page, context }) => {
  await startFresh(page)
  await page.goto('#/settings')
  await expect(page.getByText('Opens without signal.')).toBeVisible()
  await page.close()

  await context.setOffline(true)
  const reopened = await context.newPage()
  await openInstalled(reopened)
  await expect(reopened.getByText('Bench press')).toBeVisible()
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
  await startFresh(page)
  await page.goto('#/progress')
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
  await startFresh(page)
  for (const link of ['#/log', '#/progress', '#/settings', '#/edit/']) {
    await page.goto(link)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  }
  await page.goto('#/settings')
  await expect(page.getByText('Opens without signal.')).toBeVisible()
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

test('nothing sits in the strip iOS blurs below the clock', async ({ page, context }) => {
  const session = await context.newCDPSession(page)
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } })
  await startFresh(page)
  for (const link of ['#/log', '#/progress', '#/settings', '#/edit/']) {
    await page.goto(link)
    await expect(page.getByRole('main')).toBeVisible()
    const top = await page.evaluate(() =>
      Math.min(...[...document.querySelectorAll('main a, main button')].map((element) => element.getBoundingClientRect().top)),
    )
    expect(top).toBeGreaterThanOrEqual(90)
  }
})
