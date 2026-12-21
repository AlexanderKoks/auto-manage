import { test, expect } from '@playwright/test'
import { login } from '../helpers/login'
import { addDays, formatDay, shopTime, weekday } from '../../src/lib/booking/time'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const user = { email: process.env.SEED_ADMIN_EMAIL ?? '', password: process.env.SEED_ADMIN_PASSWORD ?? '' }

test('a phone booking takes the place on the site, cancelling gives it back', async ({ page }) => {
  test.skip(!user.email, 'needs the seeded admin (SEED_ADMIN_EMAIL)')
  let day = addDays(shopTime(new Date()).day, 21)
  while (weekday(day) !== 3) day = addDays(day, 1)
  const name = `E2E phone ${Date.now()}`
  const [y, m, d] = day.split('-').map(Number)

  await login({ page, serverURL: BASE, user })
  const add = async () => {
    await page.goto(`${BASE}/admin/collections/bookings/create`)
    await page.locator('#field-startsAt input[type=text]:not([role])').fill(`${m}/${d}/${y} 10:00 AM`)
    await page.locator('#field-startsAt input[type=text]:not([role])').press('Enter')
    await page.fill('#field-name', name)
    await page.fill('#field-phone', '2145550177')
    await page.click('#action-save')
  }
  const siteTime = async () => {
    await page.goto(`${BASE}/book`)
    await page.locator('.bk-svcs .pick').first().click()
    await page.click('.bk-nav .btn')
    await page.getByRole('button', { name: formatDay(day, 'en-US', { month: 'long', day: 'numeric' }) }).click()
    return page.locator('.bk-times .pick', { hasText: '10:00 am' })
  }

  await add()
  await expect(page).toHaveURL(/bookings\/\d+/)
  await expect(await siteTime()).toBeDisabled()
  await add() // the same time again is refused with a reason
  await expect(page.getByText('This drop-off time is taken').first()).toBeVisible()

  await page.goto(`${BASE}/admin/schedule?from=${day}`)
  const row = page.locator(`section[data-day="${day}"] > div`, { hasText: name })
  await expect(row).toContainText('10:00')
  await row.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toContainText('Cancelled')
  await expect(await siteTime()).toBeEnabled()
})
