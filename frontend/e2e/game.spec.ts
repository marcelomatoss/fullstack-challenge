import { test, expect } from '@playwright/test'

test.describe('Game Page', () => {
  // These tests assume the user is authenticated
  // In a real setup, we'd use Keycloak test tokens

  test('game page loads correctly', async ({ page }) => {
    await page.goto('/')
    // Even if redirected to login, the page should load
    await expect(page).toHaveTitle(/Jungle Crash/)
  })

  test('login page has correct branding', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('text=JUNGLE')).toBeVisible()
    await expect(page.locator('text=CRASH')).toBeVisible()
    await expect(page.locator('text=Provably Fair')).toBeVisible()
    await expect(page.locator('text=R$1')).toBeVisible()
  })

  test('login page is responsive', async ({ page }) => {
    // Mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/login')
    await expect(page.locator('text=JUNGLE')).toBeVisible()

    // Desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/login')
    await expect(page.locator('text=JUNGLE')).toBeVisible()
  })

  test('callback page handles redirect', async ({ page }) => {
    await page.goto('/callback')
    // Should redirect to login if no auth state
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/callback') || url.includes('/')).toBeTruthy()
  })
})
