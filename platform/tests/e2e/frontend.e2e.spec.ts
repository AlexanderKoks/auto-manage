import { test, expect } from '@playwright/test'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

test('home renders in all languages', async ({ page }) => {
  for (const [path, word] of [['/', 'Services'], ['/es', 'Servicios'], ['/ru', 'Услуги']]) {
    await page.goto(BASE + path)
    await expect(page.locator('h2').first()).toContainText(word)
  }
})

test('/en prefix redirects to the canonical unprefixed URL', async ({ page }) => {
  await page.goto(BASE + '/en/parts')
  await expect(page).toHaveURL(BASE + '/parts')
})

test('online booking is gone and old links lead to services', async ({ page }) => {
  for (const [from, to] of [['/book?service=1', '/services'], ['/es/book', '/es/services'], ['/ru/book', '/ru/services'], ['/en/book', '/services']]) {
    await page.goto(BASE + from)
    expect(new URL(page.url()).pathname).toBe(to)
  }
  for (const path of ['/', '/es', '/ru', '/services', '/services/diagnostics', '/parts']) {
    await page.goto(BASE + path)
    await expect(page.locator('a[href*="/book"]')).toHaveCount(0)
    await expect(page.locator('.header .logo')).toHaveText('Mila Auto')
  }
})

test('call buttons follow "Show real contacts"', async ({ page }) => {
  await page.goto(BASE + '/services/diagnostics')
  const calls = page.locator('a.call')
  const phone = (await calls.first().innerText()).replace(/\D/g, '')
  for (const a of await calls.all()) {
    if (phone.length === 10) await expect(a).toHaveAttribute('href', `tel:+1${phone}`)
    else await expect(a).not.toHaveAttribute('href')
  }
})
