import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { protocol } from '../../src/shared/inventory'

test('Fashion Shortcut groups the cover and labels through review', async ({ page, request }) => {
  const library = async () => (await request.get('/library')).json()
  const { generation, rev } = await library()
  const headers = { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': generation }
  const put = async (path: string, data: object) => (await request.put(path, { headers, data })).json()
  await put('/library', { rev, items: [], inbox: [] })
  const { code } = await put('/shortcut/code', {})
  const { authorization } = await put('/shortcut/pair', { code })
  const [photo, tag, care] = await Promise.all(
    ['red', 'white', 'blue'].map(async (background) =>
      (
        await sharp({ create: { width: 120, height: 100, channels: 3, background } })
          .jpeg()
          .toBuffer()
      ).toString('base64'),
    ),
  )
  const report =
    'ORIGINAL TEXT\nStudio\nStyle: AB-123\n012345678905\nSize M\n100% Wool\nENGLISH TRANSLATION\nStudio\nSize M\n100% Wool\nFINAL JSON\n{"brand":"Studio","visual_type":"Sweater","seasons":["Winter"],"pattern":"Solid","sleeve_length":"Long","neckline":"Crew","product_name":"Classic","clothing_size":"M","material_composition":"100% Wool"}'
  const send = (fashionLabels = [tag, care]) =>
    request.post('/api/capture', { headers: { authorization }, data: { photo, report, fashionLabels } })
  const before = await library()
  expect((await send([tag, 'bad'])).status()).toBe(400)
  expect((await send([tag, care, photo])).status()).toBe(400)
  expect((await send()).ok()).toBeTruthy()
  expect((await (await send()).json()).message).toContain('Already received')
  const latest = await library()
  expect(latest.rev).toBe(before.rev + 1)
  expect(latest.inbox).toHaveLength(1)
  const [draft] = latest.inbox
  expect(draft).toMatchObject({
    collection: 'fashion',
    brand: 'Studio',
    size: 'M',
    material: 'Wool',
    format: 'Sweater',
    seasons: ['Winter'],
    attributes: { Pattern: 'Solid', Sleeves: 'Long', Neckline: 'Crew' },
    colours: [expect.stringMatching(/^#f[ef]0[01]0[01]$/)],
    photos: [{ position: -1 }, { position: 0 }, { position: 1 }],
  })
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#inbox summary').click()
  await page.locator('#inbox button').click()
  await expect(page.locator('#itemSize')).toHaveValue('M')
  await expect(page.locator('#format')).toHaveValue('Sweater')
  await expect(page.locator('[data-attribute="Pattern"]')).toHaveValue('Solid')
  await expect(page.locator('[data-attribute="Sleeves"]')).toHaveValue('Long')
  await expect(page.locator('[data-attribute="Neckline"]')).toHaveValue('Crew')
  let requests = 0
  await page.route('**/api/product-lookup', async (route) => {
    requests++
    expect(route.request().postDataJSON()).toEqual({ barcode: '012345678905' })
    await route.fulfill({
      json: [{ brand: 'Unverified', name: 'Merino Classic', size: 'L', colour: 'Ruby' }],
    })
  })
  await page.locator('.productLookup summary').click()
  await expect(page.getByLabel('Barcode', { exact: true })).toHaveValue('012345678905')
  await expect(page.getByLabel('Style code', { exact: true })).toHaveValue('AB-123')
  expect(requests).toBe(0)
  await page.getByRole('button', { name: 'Search barcode' }).click()
  await expect(page.getByText('Merino Classic', { exact: true })).toBeVisible()
  await expect(page.locator('#name')).toHaveValue('Classic')
  await page.getByText('Use name and fill blanks').click()
  await expect(page.locator('#name')).toHaveValue('Merino Classic')
  await expect(page.locator('#brand')).toHaveValue('Studio')
  await expect(page.locator('#itemSize')).toHaveValue('M')
  expect(requests).toBe(1)
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const saved = await library()
  expect(saved.inbox).toHaveLength(0)
  expect(saved.items[0]).toMatchObject({
    seasons: draft.seasons,
    attributes: draft.attributes,
    colours: draft.colours,
  })
  expect(saved.items[0]).toMatchObject({ name: 'Merino Classic', colourLabel: 'Ruby' })
  expect(saved.items[0].photos).toEqual(draft.photos)
  expect(saved.items[0].capture.report).toBe(report)
  const next = await request.post('/api/capture', {
    headers: { authorization },
    data: { photo: tag, report, fashionLabels: [] },
  })
  expect(next.ok()).toBeTruthy()
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#inbox summary').click()
  await page.locator('#inbox button').click()
  await page.locator('.productLookup summary').click()
  await expect(page.locator('.lookupMatch strong')).toHaveText('Merino Classic')
  expect(requests).toBe(1)
  await put('/shortcut/revoke', {})
})
