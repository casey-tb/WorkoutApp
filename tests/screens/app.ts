import type { Page } from '@playwright/test'

/** Opens the app as if from the iPhone home screen. */
export async function openInstalled(page: Page, path = '') {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto(path)
}

/** Opens it for the first time and picks push, pull, legs. */
export async function startFresh(page: Page) {
  await openInstalled(page)
  await page.getByRole('button', { name: 'Start with push, pull, legs' }).click()
}

export const setButton = (page: Page, exercise: string, set: number) =>
  page.getByRole('button', { name: `${exercise} set ${set},` })

/** Logs the first ever set of an exercise, which is the only one that needs a weight typed in. */
export async function logFirstSet(page: Page, exercise: string, weight: string) {
  await setButton(page, exercise, 1).click()
  await page.getByRole('textbox', { name: 'weight' }).fill(weight)
  await page.getByRole('button', { name: /^Save/ }).click()
}
