import { test, expect } from '@playwright/test'

test('dark mode follows the system and remembers a manual choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Dark mode' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#beautyTab').click()
  await page.locator('#add').click()
  await expect(page.locator('#editor')).toHaveCSS('color-scheme', 'dark')
  await page.keyboard.press('Escape')
  await toggle.click()
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await toggle.click()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
})

test('the sun rotates as one image and stops with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const mark = page.locator('#wordmark')
  const image = mark.locator('img')
  await expect(image).toHaveAttribute('src', 'aurea-rays.webp')
  await image.evaluate((img: HTMLImageElement) => img.decode())
  const animations = await mark.evaluate((root) =>
    root.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName),
  )
  expect(animations).toEqual(['aureaSpin'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(mark.locator('.wordmarkArt')).toHaveCSS('animation-name', 'none')
})
