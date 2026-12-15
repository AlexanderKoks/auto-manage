import { test, expect } from '@playwright/test'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

test('home renders in all languages', async ({ page }) => {
  for (const [path, word] of [['/', 'Services'], ['/es', 'Servicios'], ['/ru', 'Услуги']]) {
    await page.goto(BASE + path)
    await expect(page.locator('h2').first()).toHaveText(word)
  }
})

test('/en prefix redirects to the canonical unprefixed URL', async ({ page }) => {
  await page.goto(BASE + '/en/parts')
  await expect(page).toHaveURL(BASE + '/parts')
})

test('booking form validates and submits', async ({ page }) => {
  await page.goto(BASE + '/book')
  await page.fill('#f-name', 'A')
  await page.fill('#f-phone', '12')
  await page.click('button[type=submit]')
  await expect(page.locator('.err').first()).toBeVisible()
  await page.fill('#f-name', 'E2E Test')
  await page.fill('#f-phone', '(214) 555-0199')
  await page.click('button[type=submit]')
  await expect(page.locator('.ok')).toBeVisible()
})
