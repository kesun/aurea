import { test, expect } from '@playwright/test'

test('empty views and retry after a missing inventory', async ({ page, request }) => {
  const data = await (await request.get('/library')).json()
  let unavailable = true
  await page.route('**/library', (route) =>
    unavailable
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: { ...data, items: [], lookbook: [], today: undefined } }),
  )
  await page.goto('/')
  const state = page.locator('.emptyState:visible')
  await expect(state).toContainText('Library unavailable')
  unavailable = false
  await state.getByRole('button').click()
  for (const [id, title] of [
    ['collection', 'Your first product'],
    ['library', 'Your first shade'],
    ['playground', 'Start with a shade'],
    ['fashionTab', 'Your wardrobe is empty'],
    ['outfitHome', 'Start with one piece'],
    ['atelierTab', 'Start with a hairstyle'],
    ['lookbook', 'Your first look'],
  ]) {
    await page.locator('#' + id).click()
    await expect(state).toContainText(title)
    await state.scrollIntoViewIfNeeded()
    await page.screenshot({ path: test.info().outputPath(id + '.png') })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    )
  }
  await state.getByRole('button').click()
  await expect(page.locator('#atelier')).toBeVisible()
  await page.locator('#fashionTab').click()
  await page.locator('#hairHome').click()
  await page.locator('#hairQuery').fill('zzzzzzzz')
  await expect(state).toContainText('No styles match')
  await state.getByRole('button').click()
  await expect(page.locator('#hairGrid .card').first()).toBeVisible()
})
