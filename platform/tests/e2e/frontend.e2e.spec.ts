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

test('3D shop leads from the shop to a service and back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // the camera jumps instead of flying
  await page.goto(BASE + '/services')
  const shop = page.locator('.shop')
  await expect(shop).toHaveClass(/ready/, { timeout: 30_000 })
  await shop.locator('.shop-tag', { hasText: 'Under the hood' }).click()
  await shop.locator('.shop-tag', { hasText: 'Oil & filter' }).click()
  await expect(shop.locator('.shop-panel h3')).toHaveText('Oil change & maintenance')
  await expect(shop.locator('.shop-panel a.call')).toBeVisible()
  await expect(shop.locator('.shop-panel a', { hasText: 'Full details' })).toHaveAttribute('href', '/services/oil-change')
  await page.keyboard.press('Escape')
  await expect(shop.locator('.shop-panel')).not.toHaveClass(/open/)
  await shop.locator('.shop-chips button', { hasText: 'Squealing brakes' }).click()
  await expect(shop.locator('.shop-panel h3')).toHaveText('Brakes')
  await expect(page).toHaveURL(/#shop-brakes$/)
})

test('services stay reachable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto(BASE + '/services')
  await expect(page.locator('.shop')).toHaveClass(/off/, { timeout: 30_000 })
  await page.locator('.shop-chips button', { hasText: 'A/C blows warm' }).click()
  await expect(page.locator('.shop-panel h3')).toHaveText('A/C repair')
  await expect(page.locator('.svc-rows > li')).toHaveCount(6)
})
