import { test, expect } from '@playwright/test'

test('homepage has title and the main sections', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Bârnova/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bârnova')
  for (const id of ['acasa', 'cifre', 'servicii', 'conducere', 'anunturi', 'contact']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1)
  }
})

test('rail link scrolls to its section', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the rail is hidden on narrow screens')
  await page.goto('/')
  await page.locator('.rail a[href="#conducere"]').click()
  await expect(page).toHaveURL(/#conducere/)
})

test('theme switch toggles the dark class and persists', async ({ page }) => {
  await page.goto('/')
  const before = await page.evaluate(() => document.documentElement.classList.contains('dark'))
  await page.getByRole('button', { name: 'Schimbă tema' }).click()
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(!before)
  await page.reload()
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(!before)
})

test('no horizontal overflow on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('settings API rejects anonymous writes', async ({ request }) => {
  const response = await request.post('/api/v1/settings', { data: { key: 'sarcastic_mode', value: true } })
  expect(response.status()).toBe(401)
})
