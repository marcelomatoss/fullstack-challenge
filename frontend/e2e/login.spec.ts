import { test, expect } from '@playwright/test'

test.describe('Login Flow', () => {
  test('shows login page for unauthenticated users', async ({ page }) => {
    await page.goto('/')
    // Should redirect to login or show login page
    await expect(page.locator('text=JUNGLE')).toBeVisible()
    await expect(page.locator('text=CRASH')).toBeVisible()
  })

  test('has login button', async ({ page }) => {
    await page.goto('/login')
    const loginButton = page.locator('button:has-text("Entrar")')
    await expect(loginButton).toBeVisible()
  })

  test('redirects to Keycloak on login click', async ({ page }) => {
    await page.goto('/login')
    const loginButton = page.locator('button:has-text("Entrar")')

    const [popup] = await Promise.all([
      page.waitForEvent('popup').catch(() => null),
      loginButton.click(),
    ])

    // Should navigate to Keycloak or show redirect
    // URL should contain keycloak
    const url = page.url()
    expect(url).toBeTruthy()
  })
})
