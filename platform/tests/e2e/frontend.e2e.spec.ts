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

test('booking steps validate and submit', async ({ page }) => {
  await page.goto(BASE + '/book')
  await page.locator('.bk-svcs .pick').first().click()
  await page.click('.bk-nav .btn')
  await page.locator('.bk-cal .pick:enabled').nth(2).click()
  await page.locator('.bk-times .pick:enabled').first().click()
  await page.click('.bk-nav .btn')
  await page.selectOption('#b-year', '2019')
  await page.fill('#b-make', 'Toyota')
  await page.fill('#b-model', 'Camry')
  await page.click('.bk-nav .btn')
  await page.fill('#b-name', 'A')
  await page.fill('#b-phone', '12')
  await page.click('.bk-nav .btn')
  await expect(page.locator('.err').first()).toBeVisible()
  await page.fill('#b-name', 'E2E Test')
  await page.fill('#b-phone', `(214) 555-${String(Date.now()).slice(-4)}`)
  await page.click('.bk-nav .btn')
  await expect(page.locator('.ok-box')).toBeVisible()
})
