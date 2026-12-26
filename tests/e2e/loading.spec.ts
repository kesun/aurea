import { test, expect } from '@playwright/test'

test('collection previews give way to the first inventory', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/library', async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const sheen = page.locator('.collectionPreview .photoSheen').first()
  await expect(sheen).toBeAttached()
  await expect(sheen).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(sheen).toHaveCSS('animation-name', 'photoSheen')
  await expect(page.locator('#collectionStats b').first()).toHaveText('–')
  release()
  await expect(page.locator('#grid')).toHaveAttribute('aria-busy', 'false')
  await expect(sheen).not.toBeAttached()
})
