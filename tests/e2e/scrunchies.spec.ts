import { expect, test } from '@playwright/test'

test('wardrobe lists scrunchies together and saves a jumbo scrunchie', async ({ page, request }) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('Hair accessories')
  const format = page.locator('#format')
  const options = await format.locator('option').allTextContents()
  const start = options.indexOf('Scrunchie')
  const sizes = ['Scrunchie', 'Oversized statement lace scrunchie', 'Jumbo statement lace scrunchie']
  expect(options.slice(start, start + sizes.length)).toEqual(sizes)
  for (const size of sizes) {
    await format.selectOption(size)
    await expect(format).toHaveValue(size)
  }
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
    expect.objectContaining({ name, kind: 'Hair accessories', format: sizes[2], wearState: 'Set aside' }),
  )
})
