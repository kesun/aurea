import { expect, test } from '@playwright/test'

test('hair accessories separate mechanism, size and decoration', async ({ page, request }) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('Hair accessories')
  const format = page.locator('#format')
  const options = await format.locator('option').allTextContents()
  expect(options).toEqual(expect.arrayContaining(['Pin', 'U-pin', 'Scrunchie', 'Barrette', 'Alligator clip']))
  expect(options.join('|')).not.toMatch(/Pearl|Flower|Butterfly|Bow|Mini|lace|Jumbo/i)
  await format.selectOption('Scrunchie')
  await page.locator('#itemSize').fill('Jumbo')
  await page.locator('#styleEditor > summary').click()
  await page.locator('[data-attribute="Decoration"]').selectOption('Lace')
  const name = 'Lace ' + test.info().project.name
  await page.locator('#name').fill(name)
  const checkbox = page.locator('#setAside')
  const label = page.locator('#pauseField span')
  await label.scrollIntoViewIfNeeded()
  const box = (await checkbox.boundingBox())!
  const text = (await label.boundingBox())!
  expect(box.x + box.width).toBeLessThan(text.x)
  expect(Math.abs(box.y + box.height / 2 - text.y - text.height / 2)).toBeLessThan(1)
  await label.click()
  await expect(page.locator('#wearState')).toHaveValue('Set aside')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const { items } = await (await request.get('/library')).json()
  expect(items).toContainEqual(
    expect.objectContaining({
      name,
      kind: 'Hair accessories',
      format: 'Scrunchie',
      size: 'Jumbo',
      attributes: expect.objectContaining({ Decoration: 'Lace' }),
      wearState: 'Set aside',
    }),
  )
  await page.locator('#grid .card').filter({ hasText: name }).click()
  await expect(format).toHaveValue('Scrunchie')
  await expect(page.locator('#itemSize')).toHaveValue('Jumbo')
  await expect(page.locator('[data-attribute="Decoration"]')).toHaveValue('Lace')
})
