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

test('pearl highlights stay upright as the sun turns and stop with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const mark = page.locator('#wordmark')
  await expect(mark.locator('.pearl')).toHaveCount(12)
  const angles = await mark.evaluate((root) => {
    for (const animation of root.getAnimations({ subtree: true })) {
      animation.pause()
      animation.currentTime = 15000
    }
    const angle = (selector: string) => {
      const matrix = new DOMMatrix(getComputedStyle(root.querySelector(selector)!).transform)
      return Math.atan2(matrix.b, matrix.a)
    }
    return [angle('.wordmarkArt'), angle('.pearlOrbit'), angle('.pearl')]
  })
  expect(angles[0]).toBeCloseTo(Math.PI / 2)
  expect(angles[1]).toBeCloseTo(angles[0])
  expect(angles[2]).toBeCloseTo(-angles[0])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(mark.locator('.wordmarkArt')).toHaveCSS('animation-name', 'none')
  await expect(mark.locator('.pearl').first()).toHaveCSS('animation-name', 'none')
})
