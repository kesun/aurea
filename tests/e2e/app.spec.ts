import { hairCatalogue } from '../../src/domain/hairstyles'
import { protocol, readBackup } from '../../src/shared/inventory'
import sharp from 'sharp'
import { shortCommit } from '../../scripts/commit'
import { test, expect, type APIRequestContext, type Page } from '@playwright/test'

test('an older server cannot accept rotated photos', async ({ page }) => {
  await page.route('**/library', async (route) => {
    const response = await route.fetch({ headers: { ...route.request().headers(), 'x-aurea-protocol': '5' } })
    await route.fulfill({ response, headers: { 'x-aurea-build': response.headers()['x-aurea-build'] } })
  })
  await page.goto('/')
  await expect(page.locator('#state')).toContainText('Server update required')
  await expect(page.locator('#copyStatus')).toContainText('Restart Aurea')
})

test('an empty initial sync response never reports a connected inventory', async ({ page }) => {
  await page.route('**/library', (route) => route.fulfill({ status: 204 }))
  await page.goto('/')
  await expect(page.locator('#state')).toContainText('Inventory not loaded')
  await expect(page.locator('#copyStatus')).toContainText('Restart')
})

test('save today’s look and open it offline on another device', async ({ page, browser, request }) => {
  const { rev, generation } = await (await request.get('/library')).json()
  const jpeg = await sharp({ create: { width: 80, height: 80, channels: 3, background: '#784f5b' } })
    .jpeg()
    .toBuffer()
  const items = [
    {
      kind: 'Fragrances',
      format: 'Eau de Parfum',
      brand: 'Studio',
      name: 'Midnight',
      place: 'Shelf',
      detail: 'Woody',
      baseNotes: 'Patchouli, amber',
      shades: [],
      photos: [],
    },
    {
      kind: 'Eyeshadow',
      format: 'Palette',
      brand: 'Studio',
      name: 'Rose',
      place: 'Drawer',
      photos: [{ position: 0, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }],
      shades: ['#d3a487', '#784f5b', '#e8a698', '#9c78b3'].map((c, j) => ({
        c,
        n: 'Shade ' + j,
        f: 'Matte',
      })),
    },
  ]
  expect((await put(request, '/library', { data: { rev, items, hairPrefs: {} } })).ok()).toBeTruthy()
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } })
  try {
    await phone.addInitScript(() => {
      localStorage.setItem('aurea-cache', 'yes')
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          async request(type: string) {
            document.documentElement.dataset.wake = type
            return {
              async release() {
                delete document.documentElement.dataset.wake
              },
            }
          },
        },
      })
    })
    const root = phone.locator('html')
    await phone.goto('/')
    await phone.locator('#playground').click()
    await expect(root).not.toHaveAttribute('data-wake')
    await phone.locator('[data-pick="0"]').click()
    await expect(phone.locator('#lookCount')).toHaveText('My look · 1')
    await expect(root).toHaveAttribute('data-wake', 'screen')
    await phone.locator('#collection').click()
    await expect(root).not.toHaveAttribute('data-wake')
    await page.goto('/')
    await page.locator('#playground').click()
    await page.locator('#studio .stylePreferences').click()
    await page.locator('#styleChoices button').first().click()
    await page.getByRole('button', { name: 'Suggest look', exact: true }).click()

    const directions = await page.locator('#lookGuide').innerText()
    const save = page.getByRole('button', { name: 'Save as today’s look', exact: true })
    await expect(save).toBeInViewport()
    await save.click()
    await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeDisabled()
    await expect(phone.locator('.openToday')).toBeVisible({ timeout: 10000 })
    expect(
      (
        await request.put('/today', {
          headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': generation },
          data: { rev: rev + 1, today: null },
        })
      ).status(),
    ).toBe(409)

    await phone.locator('.openToday').click()
    await expect(root).toHaveAttribute('data-wake', 'screen')
    for (const state of ['hidden', 'visible']) {
      await phone.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, value })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state)
      await expect.poll(() => root.getAttribute('data-wake')).toBe(state === 'visible' ? 'screen' : null)
    }
    await expect(phone.locator('#prepList')).toContainText('Rose')
    await expect(phone.locator('#lookGuide')).toHaveText(directions, { useInnerText: true })
    await expect(phone.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
    await phone.context().setOffline(true)
    await phone.reload()

    await phone.locator('.openToday').click()
    await expect(root).toHaveAttribute('data-wake', 'screen')
    await expect(phone.locator('#prepList')).toContainText('Rose')
    await expect(phone.locator('#studio .lookBar #scentPair')).toContainText('Midnight')
    await phone.locator('#lookGuide [data-photo]').first().click()
    await expect(phone.locator('#shadePhoto')).toBeVisible()
    await phone.keyboard.press('Escape')
    await phone.getByText('Back to my look').click()
    await expect(phone.locator('#lookCount')).toHaveText('My look · 1')
    await expect(phone.locator('[data-pick="0"]')).toHaveAttribute('aria-pressed', 'true')
    await phone.locator('#clearLook').click()
    await expect(root).not.toHaveAttribute('data-wake')
    await expect(phone.getByLabel('Clear today’s look')).toBeDisabled()
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByLabel('Clear today’s look').click()
    await expect(page.locator('.openToday')).toHaveCount(0)
  } finally {
    await phone.close()
  }
})

async function put(
  request: APIRequestContext,
  path: string,
  {
    data,
  }: {
    data: {
      inbox?: object[]
      items?: { uid?: string; shades: object[] }[]
      item?: { shades: object[] }
      revision?: number
      rev?: number
      lookbook?: object[]
      hairPrefs?: object
    }
  },
) {
  const { generation } = await (await request.get('/library')).json()
  const items = data.items ?? (data.item ? [data.item] : [])
  for (const [i, p] of items.entries()) {
    if (!('uid' in p)) Object.assign(p, { uid: i.toString(16).padStart(32, '0') })
    for (const [j, s] of p.shades.entries())
      if (!('uid' in s)) Object.assign(s, { uid: j.toString(16).padStart(32, '0') })
  }
  return request.put(path, {
    data,
    headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': generation },
  })
}
test(
  'collection, archive, library, playground and hairstyles',
  { tag: '@visual' },
  async ({ page, request }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const { rev } = await (await request.get('/library')).json()
    const items = Array.from({ length: 30 }, (_, i) => ({
      kind: 'Eyeshadow',
      format: 'Palette',
      brand: 'Studio',
      name: 'Palette ' + i,
      place: 'Drawer ' + ((i % 3) + 1),
      photos: [],
      shades: ['#d3a487', '#784f5b', '#e8a698', '#9c78b3'].map((c, j) => ({
        c,
        n: 'Shade ' + j,
        f: j ? 'Matte' : 'Shimmer',
      })),
    }))
    expect((await put(request, '/library', { data: { rev, items, hairPrefs: {} } })).ok()).toBeTruthy()
    await page.goto('/')
    const ui = (id: string) => page.locator('#' + id)
    await expect(ui('collectionStats')).toContainText('30')
    const commit = shortCommit()
    if (commit) await expect(page.locator('#state code')).toHaveText(commit)
    await expect(ui('summary').locator('#count')).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)
    await page.mouse.move(0, 0)
    const beautyDots = ui('grid').locator('.card').first().locator('.info > .productSwatches:last-child i')
    await expect(beautyDots).toHaveCount(4)
    await expect(beautyDots.first()).toHaveCSS('width', '15px')
    await expect(page).toHaveScreenshot('collection.png')
    await ui('grid')
      .locator('.card')
      .first()
      .screenshot({ path: test.info().outputPath('beauty.png') })
    await ui('grid').locator('.card').first().click()
    await expect(ui('editor')).toBeVisible()
    await expect(page).toHaveScreenshot('editor.png')
    await ui('usedUp').check()
    await ui('save').click()
    await expect(ui('archiveOpen')).toContainText('archive (1)')
    await ui('archiveOpen').click()
    await ui('archiveQuery').fill('unknown product')
    await expect(ui('archiveList')).toHaveText('No matching archived products.')
    await ui('archiveQuery').fill('STUDIO')
    await expect(ui('archiveList').locator('button')).toHaveCount(1)
    await expect(ui('archiveList').locator('.archiveInfo > .productSwatches:last-child i')).toHaveCount(4)
    await ui('archiveList').locator('button').first().click()
    await ui('usedUp').uncheck()
    await ui('save').click()
    await expect(ui('editor')).not.toBeVisible()
    await page.keyboard.press('Escape')
    await ui('galleryToggle').click()
    await expect(ui('grid')).toHaveClass(/gallery/)
    await ui('galleryToggle').click()
    await ui('library').click()
    await expect(ui('grid').locator('.shadeTile')).toHaveCount(120)
    await expect(page).toHaveScreenshot('library.png')
    const shimmer = ui('grid').locator('.shadePaint .finishIcon').first()
    await expect(shimmer).toHaveCSS('right', '5px')
    await expect(shimmer).toHaveCSS('bottom', '5px')
    await expect(ui('grid').locator('.shadeTile.fabricSwatch')).toHaveCount(120)
    await ui('galleryToggle').click()
    await expect(ui('grid').locator('.shadeTile.fabricSwatch')).toHaveCount(0)
    await expect(shimmer).toHaveCSS('right', '3px')
    await expect(shimmer).toHaveCSS('bottom', '3px')
    await ui('galleryToggle').click()
    await ui('playground').click()
    await expect(ui('studio')).toBeVisible()
    await expect(page).toHaveScreenshot('playground.png')
    const pan = page
      .locator('.lookPans .fabricSwatch')
      .filter({ has: page.locator('.finishIcon') })
      .first()
    await pan.click()
    await expect(pan).toHaveAttribute('aria-pressed', 'true')
    await expect(pan.locator('.finishIcon')).toBeVisible()
    await pan.screenshot({ path: test.info().outputPath('selected-pan.png') })
    await pan.click()
    await expect(pan).toHaveAttribute('aria-pressed', 'false')
    await ui('studio').locator('.stylePreferences').click()
    const cards = ui('styleChoices').locator('button')
    await expect(cards).toHaveCount(6)
    await cards.first().click()
    await expect(cards.first()).toHaveAttribute('aria-pressed', 'true')
    await expect(ui('lookCount')).toHaveText('My look')
    await ui('studio')
      .locator('.lookBar')
      .screenshot({ path: test.info().outputPath('beauty-options.png') })
    await page.getByRole('button', { name: 'Wild card', exact: true }).click()
    await expect(ui('lookCount')).toContainText('·')
    await expect(ui('studio').locator('.styleSummary')).toHaveText('Goth')
    await page.getByRole('button', { name: 'Suggest look', exact: true }).click()
    if (!(await ui('lookDetails').evaluate((el) => el.hasAttribute('open'))))
      await ui('lookDetails').locator(':scope > summary').click()
    await expect(ui('prepList')).toBeVisible()
    await ui('fashionTab').click()
    for (const id of ['tones', 'seriesFilter', 'availabilityFilter']) await expect(ui(id)).toBeHidden()
    for (const id of ['seasonFilter', 'setFilter', 'wearFilter']) await expect(ui(id)).toBeVisible()
    await expect(ui('sortOrder')).not.toContainText('Most shades')
    await expect(ui('sortOrder')).not.toContainText('Series')
    await expect(page).toHaveScreenshot('wardrobe.png')
    await ui('collectionStats').click()
    await expect(ui('overviewBody')).toContainText('No items')
    await page.keyboard.press('Escape')
    await ui('hairHome').click()
    await expect(ui('hairGrid').locator('button')).toHaveCount(hairCatalogue.length)
    await expect(page).toHaveScreenshot('hair.png')
    await ui('hairGrid').locator('button').first().click()
    await expect(ui('hairDialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await ui('beautyTab').click()
    await expect(ui('playground')).toHaveAttribute('aria-current', 'page')
    await expect(ui('studio')).toBeVisible()
    await expect(ui('browse')).toBeHidden()
    await ui('playground').press('ArrowRight')
    await expect(ui('collection')).toBeFocused()
    await expect(ui('studio')).toBeHidden()
    await expect(ui('browse')).toBeVisible()
    for (const view of ['collection', 'library', 'playground']) {
      await ui(view).click()
      await ui('fashionTab').click()
      await expect(ui('hairHome')).toHaveAttribute('aria-current', 'page')
      await expect(ui('title')).toHaveText('Hairstyles')
      await expect(ui('studio')).toBeHidden()
      await ui('beautyTab').click()
      await expect(ui('collection')).toBeVisible()
      await expect(ui(view)).toHaveClass('active')
    }
    expect(errors).toEqual([])
  },
)
test('an installed copy opens offline, blocks edits and reconnects', async ({ page, context, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const jpeg = await sharp({ create: { width: 160, height: 120, channels: 3, background: '#ad5577' } })
    .jpeg()
    .toBuffer()
  const item = {
    kind: 'Lip',
    brand: 'Test',
    format: 'Lipstick',
    name: 'Offline Rose',
    aesthetics: ['Edgy', 'Coquette'],
    aestheticWeights: { Edgy: 0.35 },
    place: 'Drawer',
    photos: [{ position: -1, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }],
    shades: [{ n: 'Rose', c: '#ad5577', f: 'Gloss' }],
  }
  expect((await put(request, '/library', { data: { rev, items: [item] } })).ok()).toBeTruthy()
  // Rehearse upgrading an installed copy without clearing its original photo.
  const photo = (await (await request.get('/library')).json()).items[0].photos[0].src
  await page.route('**/old-install', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Old installation</title>' }),
  )
  await page.goto('/old-install')
  await page.evaluate(async (src) => {
    const cache = await caches.open('aurea-photos-1')
    await cache.put('/offline-library', Response.json({ rev: 999999, items: [] }))
    await cache.put(src, await fetch(src))
  }, photo)
  let downloaded = false
  page.on('request', (req) => {
    if (new URL(req.url()).pathname === photo) downloaded = true
  })
  await page.goto('/')
  await page.locator('#data').click()
  await page.locator('#enableOffline').click()
  await expect(page.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  expect(downloaded).toBe(false)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('#grid')).toContainText('Offline Rose')
  await expect
    .poll(() =>
      page
        .locator('#grid img')
        .first()
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0)
  await expect(page.locator('#add')).toBeHidden()
  await expect(page.locator('#offlineNotice')).toBeVisible()
  await page.locator('#grid .card').first().click()
  await page.locator('#styleEditor > summary').click()
  await page.locator('.aestheticPicker summary').click()
  await expect(page.getByRole('slider', { name: 'Edgy' })).toBeDisabled()
  await expect(page.getByRole('slider', { name: 'Edgy' })).toHaveValue('0.35')
  await expect(page.getByRole('slider', { name: 'Coquette' })).toHaveValue('1')
  await page.keyboard.press('Escape')
  await context.setOffline(false)
  await expect(page.locator('#add')).toBeVisible({ timeout: 12000 })
  await expect(page.locator('#state')).toContainText('Connected')
})

for (const kind of ['Eyeshadow', 'Fragrances'])
  test(
    kind + ' Set aside persists after saving and excludes products from Playground',
    async ({ page, request }) => {
      const { rev } = await (await request.get('/library')).json()
      const item =
        kind === 'Fragrances'
          ? {
              kind,
              brand: 'Test',
              format: 'Eau de Parfum',
              name: 'Rose',
              place: 'Drawer',
              photos: [],
              shades: [],
              detail: 'Floral',
            }
          : {
              kind,
              brand: 'Test',
              format: 'Palette',
              name: 'Rose',
              place: 'Drawer',
              photos: [],
              shades: [{ n: 'Rose', c: '#ad5577', f: 'Matte' }],
            }
      expect((await put(request, '/library', { data: { rev, items: [item] } })).ok()).toBeTruthy()
      await page.goto('/')
      const ui = (id: string) => page.locator('#' + id)
      await expect(ui('collectionStats')).toContainText(kind === 'Eyeshadow' ? '1shade' : '0shades')
      await ui('collectionStats').click()
      const titleFont = (id: string) =>
        ui(id).evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.fontFamily, style.fontSize, style.fontWeight, style.backgroundImage]
        })
      const summaryFont = await titleFont('overviewTitle')
      await ui('summaryArchive').click()
      expect(await titleFont('archiveTitle')).toEqual(summaryFont)
      await expect(ui('archiveList')).toContainText('No used up products')
      await page.keyboard.press('Escape')
      const card = ui('grid').locator('.card').first()
      await card.click()
      await ui('stock').locator('summary').click()
      await ui('backupCount').fill('2')
      await ui('refillCount').fill('1')
      await expect(ui('stockSummary')).toContainText('2 backups · 1 refill')
      if (kind === 'Fragrances') {
        await ui('volume').fill('50')
        await ui('remaining').fill('0')
        await ui('scentMenu').locator('summary').click()
        await ui('scentChoices').getByLabel('Amber', { exact: true }).check()
        await ui('scentMenu').locator('summary').click()
      }
      await ui('setAside').check()
      await ui('save').click()
      await expect(ui('editor')).toBeHidden()
      expect((await (await request.get('/library')).json()).items[0].setAside).toBe(true)
      await card.click()
      await expect(ui('setAside')).toBeChecked()
      await expect(ui('backupCount')).toHaveValue('2')
      await expect(ui('refillCount')).toHaveValue('1')
      if (kind === 'Fragrances') {
        await expect(ui('volume')).toHaveValue('50')
        await expect(ui('scentSummary')).toHaveText('Amber, Floral')
      }
      await page.reload()
      await expect(card).toContainText('Set aside')
      if (kind === 'Fragrances') await expect(card).toContainText('50 ml / 0% left')
      if (!(await ui('availabilityFilter').isVisible())) await ui('filterToggle').click()
      await ui('category').selectOption(kind)
      await ui('availabilityFilter').selectOption('available')
      await expect(card).toBeHidden()
      await ui('availabilityFilter').selectOption('aside')
      await expect(card).toBeVisible()
      await card.click()
      await expect(ui('setAside')).toBeChecked()
      await page.keyboard.press('Escape')
      await ui('reset').click()
      await expect(ui('availabilityFilter')).toHaveValue('all')
      await ui('playground').click()
      await expect(ui('studio').locator('.stylePreferences')).toBeDisabled()
    },
  )

test('autocomplete and concurrent edits keep independent product changes', async ({ page, request }) => {
  const library = async () => (await request.get('/library')).json()
  const items = ['Amber', 'Rose'].map((brand, i) => ({
    uid: String(i + 1).repeat(32),
    kind: 'Lip',
    brand,
    format: 'Lipstick',
    name: 'Test',
    place: 'Drawer',
    photos: [],
    shades: [{ n: 'Lip', c: '#992255', f: 'Gloss' }],
  }))
  const initial = await put(request, '/library', { data: { rev: (await library()).rev, items } })
  expect(initial.ok()).toBeTruthy()
  const { itemRevisions } = await initial.json()
  await page.goto('/')
  await page.locator('#grid .card').filter({ hasText: 'Amber' }).click()
  const brand = page.locator('#brand')
  await brand.fill('Ros')
  await expect(page.locator('#brandList [role=option]')).toHaveText('Rose')
  await brand.press('ArrowDown')
  await brand.press('Enter')
  await expect(brand).toHaveValue('Rose')
  const second = items[1]
  const edit = { revision: itemRevisions[second.uid], item: { ...second, place: 'Travel' } }
  expect((await put(request, '/library/' + second.uid, { data: edit })).ok()).toBeTruthy()
  const saved = page.waitForResponse((r) => r.request().method() === 'PUT')
  await page.locator('#save').click()
  const result = await saved
  expect(result.url()).toContain('/library/' + items[0].uid)
  expect(result.status()).toBe(200)
  expect((await put(request, '/library/' + second.uid, { data: edit })).status()).toBe(409)
  const data = await library()
  expect(data.items[0].brand).toBe('Rose')
  expect(data.items[1].place).toBe('Travel')
  expect((await result.json()).items).toEqual(data.items)
  await page.locator('#grid .card').first().click()
  await brand.fill('Jasmine')
  const single = page.waitForResponse((r) => r.request().method() === 'PUT')
  await page.locator('#save').click()
  expect(await (await single).json()).toEqual({
    item: { ...data.items[0], brand: 'Jasmine' },
    rev: data.rev + 1,
  })
  await expect(page.locator('#grid .card').filter({ hasText: 'Jasmine' })).toHaveCount(1)
})

test('summary groups brands, excludes archived items and ignores active filters', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const product = {
    kind: 'Eyeshadow',
    format: 'Palette',
    brand: 'A & B',
    place: 'Top drawer',
    name: 'Rose',
    photos: [],
    shades: [{ n: 'Red', c: '#ff0000', f: 'Matte' }],
  }
  const items = [
    product,
    { ...product, brand: ' a & b ', name: 'Red' },
    { ...product, archivedAt: 1000 },
    {
      ...product,
      collection: 'fashion',
      size: '',
      material: '',
      kind: 'Shoes',
      format: 'Boots',
      seasons: ['Winter'],
      shades: [],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  const stats = page.locator('#collectionStats')
  await expect(stats).toContainText('2shades')
  const sort = page.locator('#sortOrder')
  await sort.selectOption('most')
  await page.locator('#library').click()
  await expect(sort).toHaveValue('')
  await expect(sort).toContainText('Similarity + lightness')
  await sort.selectOption('similar')
  await page.locator('#custom').fill('#ff0000')
  await expect(sort).toHaveValue('')
  await page.locator('#reset').click()
  await expect(sort).toHaveValue('similar')
  await page.locator('#collection').click()
  await expect(sort).toHaveValue('most')
  await page.reload()
  await expect(sort).toHaveValue('most')
  await page.locator('[data-family="Purple"]').click()
  await page.locator('#filterToggle').click()
  await expect(page.locator('#activeFilters')).toHaveText('Purple')
  await expect(page.locator('#filterPanel')).toBeHidden()
  await page.locator('#clearFilters').click()
  await expect(page.locator('#clearFilters')).toBeHidden()
  await expect(page.locator('#filterPanel')).toBeHidden()
  await page.locator('#filterToggle').click()
  await page.locator('#query').fill('missing')
  await expect(stats).toContainText('2shades')
  await stats.click()
  const body = page.locator('#overviewBody')
  await expect(body).toContainText('2products2shades1brand')
  for (const text of ['Red', 'Matte', 'A & B', 'Top drawer']) await expect(body).toContainText(text)
  await expect(body).not.toContainText('Boots')
  await page.keyboard.press('Escape')
  await page.locator('#fashionTab').click()
  await stats.click()
  for (const text of ['Shoes', 'Boots', 'Winter']) await expect(body).toContainText(text)
  await expect(body).not.toContainText('Colour families')
})

test('dialogs only dismiss after a backdrop press and release', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#data')).toBeEnabled()
  for (const [trigger, id] of [
    ['add', 'editor'],
    ['data', 'back'],
  ]) {
    await page.locator('#' + trigger).click()
    const dialog = page.locator('#' + id)
    await expect(dialog).toBeVisible()
    const bounds = (await dialog.boundingBox())!
    const inside = { clientX: bounds.x + 30, clientY: bounds.y + 30 }
    const outside = { clientX: bounds.x - 5, clientY: bounds.y - 5 }
    for (const [start, end] of [
      [inside, inside],
      [inside, outside],
      [outside, outside],
    ]) {
      const pointer = { isPrimary: true, pointerId: 1, pointerType: 'mouse', button: 0 }
      await dialog.dispatchEvent('pointerdown', { ...pointer, ...start })
      await dialog.dispatchEvent('click', { ...pointer, ...end })
      if (start === inside) await expect(dialog).toBeVisible()
    }
    await expect(dialog).toBeHidden()
  }
})
test('mouse glow follows cards and respects touch and reduced motion', async ({ page, request }, info) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      kind: 'Eyeshadow',
      format: 'Palette',
      name: 'Glow',
      brand: 'Studio',
      place: 'Drawer',
      photos: [],
      shades: [{ n: 'Rose', c: '#ad5577', f: 'Matte' }],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const card = page.locator('#grid .card').first()
  if (info.project.name === 'phone') {
    await card.dispatchEvent('pointermove', { pointerType: 'touch' })
    await expect(card).not.toHaveClass(/lit/)
    const shadow = await card.evaluate((el) => getComputedStyle(el).boxShadow)
    await card.hover()
    await expect(card).toHaveCSS('transform', 'none')
    await expect(card).toHaveCSS('box-shadow', shadow)
    return
  }
  await card.hover()
  await expect(card).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -2)')
  const glow = page.locator('#opalGlow')
  await expect(card).toHaveClass(/lit/)
  await expect(glow).toHaveClass(/visible/)
  for (const layer of [card, card.locator('.art')]) {
    await expect(layer).toHaveCSS('isolation', 'isolate')
    expect(await layer.evaluate((el) => getComputedStyle(el, '::before').zIndex)).toBe('-1')
  }
  expect(await card.evaluate((el) => el.style.getPropertyValue('--glow-x'))).toMatch(/px$/)
  await page.mouse.move(0, 0)
  await expect(card).not.toHaveClass(/lit/)
  await card.dispatchEvent('pointermove', { pointerType: 'touch' })
  await expect(glow).not.toHaveClass(/visible/)
  await expect(card).not.toHaveClass(/lit/)
  await card.hover()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(glow).not.toHaveClass(/visible/)
  await expect(card).not.toHaveClass(/lit/)
})

test('Hubby mode persists online and leaves export available', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#state')).toContainText('Connected')
  const toggle = page.getByRole('switch', { name: 'Hubby mode' })
  await expect(toggle).not.toBeChecked()
  await page.locator('header .actions').screenshot({ path: test.info().outputPath('peach.png') })
  await page.getByRole('button', { name: 'Dark mode' }).click()
  const art = page.locator('#wordmark .wordmarkArt')
  await expect(art).toHaveCSS('opacity', '1')
  await expect(art).toHaveCSS('filter', /#eveningGold/)
  await toggle.click()
  await expect(page.locator('#wordmark')).toHaveText('Zaloupeau')
  await expect(art).toHaveCSS('opacity', '1')
  await expect(art).toHaveCSS('filter', /#eveningGold/)
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await page.locator('header .actions').screenshot({ path: test.info().outputPath('egg.png') })
  const logo = page.locator('#wordmark img')
  await expect(logo).toHaveAttribute('src', 'eggplant.webp')
  await logo.evaluate((img: HTMLImageElement) => img.decode())
  await page.locator('header').screenshot({ path: test.info().outputPath('hubby.png') })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  try {
    await page.reload()
    await expect(logo).toHaveAttribute('src', 'eggplant.webp')
    await logo.evaluate((img: HTMLImageElement) => img.decode())
  } finally {
    await page.context().setOffline(false)
  }
  await expect(page.locator('#state')).toContainText('Connected')
  await expect(page.locator('#add')).toBeHidden()
  await page.locator('#data').click()
  await expect(page.locator('#download')).toBeEnabled()
  await expect(page.locator('#upload')).toBeDisabled()
  await expect(page.locator('#importBackup')).toBeHidden()
  await page.keyboard.press('Escape')
  await toggle.click()
  await expect(page.locator('#add')).toBeVisible()
  await expect(page.locator('#wordmark')).toHaveText('Auréa')
})

test.describe('grid without service worker interception', () => {
  test.use({ serviceWorkers: 'block' })
  test('long grid windows photos, resizes, falls back and retains selection', async ({ page, request }) => {
    const { rev } = await (await request.get('/library')).json()
    const jpeg = await sharp({ create: { width: 100, height: 160, channels: 3, background: '#af6688' } })
      .jpeg()
      .toBuffer()
    const items = Array.from({ length: 120 }, (_, i) => ({
      kind: 'Lip',
      format: 'Lipstick',
      name: 'Rose ' + i,
      brand: 'Studio',
      place: 'Top',
      photos: i === 119 ? [{ position: -1, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }] : [],
      shades: [{ n: 'Rose', c: '#af6688', f: 'Gloss' }],
    }))
    expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
    await page.route('**/thumb/**', (route) => route.abort())
    await page.goto('/')
    const cards = page.locator('#grid .card')
    await expect(cards).toHaveCount(items.length)
    await expect(cards.first()).toContainText('Rose 0')
    await expect(cards.last().locator('.info')).toHaveCount(0)
    await cards.last().scrollIntoViewIfNeeded()
    await expect(cards.last()).toContainText('Rose 119')
    await expect(cards.last().locator('img')).toHaveClass('portrait')
    await expect(cards.first().locator('.info')).toHaveCount(0)
    const viewport = page.viewportSize()!
    await page.setViewportSize({ ...viewport, width: viewport.width - 55 })
    await cards.last().scrollIntoViewIfNeeded()
    await expect(cards.last().locator('img')).toHaveAttribute('src', /^\/photo\//)
    await page.locator('#galleryToggle').click()
    await expect(page.locator('#grid')).toHaveClass('gallery')
    await cards.last().scrollIntoViewIfNeeded()
    await expect(cards.last().locator('img')).toHaveClass('portrait')
    await page.locator('#selectItems').click()
    await cards.first().click()
    await expect(cards.first()).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#query').fill('Rose 119')
    await expect(page.locator('#batchCount')).toContainText('1 outside filters')
    await page.locator('#reset').click()
    await expect(cards.first()).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#batchCancel').click()
    await expect(cards.first()).not.toHaveAttribute('aria-pressed', 'true')
  })
})

test('one selected item uses a collection revision and keeps the draft on conflict', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const items = ['One', 'Two'].map((name, index) => ({
    uid: String(index + 1).repeat(32),
    name,
    kind: 'Fragrances',
    format: 'Eau de Parfum',
    brand: 'Test',
    place: 'Drawer',
    shades: [],
    photos: [],
  }))
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#selectItems').click()
  await page.locator('#grid .card').first().click()
  await page.locator('#batchEdit').click()
  const place = page.locator('#batchFields [data-field=place]')
  await place.fill('Shelf')
  await page.locator('#batchFields [data-field=setAside]').selectOption('pause')
  await expect(page.locator('#batchChanges')).toHaveText('1 will change')
  await page.route('**/library', async (route) => {
    if (route.request().method() === 'PUT') return route.fulfill({ status: 409 })
    return route.continue()
  })
  page.once('dialog', (d) => d.accept())
  await page.locator('#batchApply').click()
  await expect(page.locator('#state')).toContainText('changed on another device')
  await expect(place).toHaveValue('Shelf')
  await page.unroute('**/library')
  await page.locator('#batchApply').click()
  await expect(page.locator('#batchDialog')).toBeHidden()
  const data = await (await request.get('/library')).json()
  expect(data.items[0]).toMatchObject({ place: 'Shelf', setAside: true })
  expect(data.items[1].place).toBe('Drawer')
})

test('hairstyle preferences survive reload and filter the catalogue', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [], hairPrefs: {} } })).ok()).toBeTruthy()
  async function openHair() {
    await page.goto('/')
    await page.locator('#fashionTab').click()
    await page.locator('#hairHome').click()
  }
  await openHair()
  const cards = page.locator('#hairGrid button')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  try {
    for (const sheet of [9, 10]) {
      await page.evaluate(async (n) => {
        const image = new Image()
        image.src = '/hair-' + n + '.webp'
        await image.decode()
      }, sheet)
    }
  } finally {
    await page.context().setOffline(false)
  }
  await page.locator('#hairQuery').fill('crossed low tails')
  await expect(cards).toHaveCount(1)
  await cards.first().click()
  const details = page.locator('#hairContents')
  await details.getByText('Crossed low tails').click()
  await expect(details.locator('.hairPortrait')).toHaveCount(2)
  await expect(details).toContainText('2 × Elastic')
  await expect(details).toContainText('2 matching pieces')
  await expect(details).toContainText('oversized scrunchie')
  await expect(details).toContainText('decorative pin')
  await expect(details).toContainText('You have the essentials')
  await page.locator('#hairDialog').screenshot({ path: test.info().outputPath('variation.png') })
  await page.keyboard.press('Escape')
  await page.locator('#hairQuery').fill('')
  await cards.filter({ hasText: 'High plait' }).click()
  await page.locator('#hairDialog').screenshot({ path: test.info().outputPath('flower.png') })
  const first = page.locator('#hairFlags input').first()
  const flag = await first.inputValue()
  await first.check()
  await page.locator('#saveHair').click()
  await expect(page.locator('#hairDialog')).toBeHidden()
  await openHair()
  await page.locator('#hairFilter').selectOption(flag)
  await expect(cards).toHaveCount(1)
  await expect(cards).toContainText('High plait')
  await cards.first().click()
  await expect(first).toBeChecked()
  await page.keyboard.press('Escape')
  await page.locator('#hairToggle').click()
  await page.locator('#hairClear').click()
  await expect(cards).toHaveCount(hairCatalogue.length)
})

test('wardrobe saves a camisole as a bodysuit', async ({ request, page }) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [{ ...atelierItems()[2], format: 'Camisole', attributes: { Stretch: 'High' } }]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#grid .card').first().click()
  await expect(page.locator('#format')).toHaveValue('Camisole')
  await page.locator('#format').selectOption('Bodysuit')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const [saved] = (await (await request.get('/library')).json()).items
  expect(saved).toMatchObject({ format: 'Bodysuit', attributes: { Stretch: 'High' } })
})

test('wardrobe set members, seasons and standalone edits', async ({ request, page }) => {
  const { rev } = await (await request.get('/library')).json()
  const setName = 'Meadow in Bloom Limited Edition Summer Collection'
  const items = ['Tote', 'Clutch'].map((format) => ({
    collection: 'fashion',
    brand: 'House',
    name: format,
    place: 'Shelf',
    kind: 'Bags',
    format,
    size: '',
    material: '',
    seasons: ['Spring'],
    photos: [],
    shades: [],
    setId: 'a'.repeat(32),
    setName,
    colours: format === 'Clutch' ? ['#325152', '#65808a', '#c19260'] : undefined,
  }))
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  const clutch = page.locator('#grid .card').filter({ hasText: 'Clutch' })
  await expect(clutch.locator('.setBadge + .productSwatches:last-child i')).toHaveCount(3)
  const badge = clutch.locator('.setBadge')
  const layout = await badge.locator('span').evaluate((name) => ({
    truncated: name.scrollWidth > name.clientWidth,
    singleLine: getComputedStyle(name.parentElement!).whiteSpace === 'nowrap',
  }))
  expect(layout).toEqual({ truncated: true, singleLine: true })
  await clutch.screenshot({ path: test.info().outputPath('clutch.png') })
  await page.locator('.setBadge').first().click()
  await expect(page.locator('#setPieces button')).toHaveCount(2)
  await page.locator('#setPieces button').first().click()
  await expect(page.locator('#relatedPieces figure')).toHaveCount(1)
  await expect(page.locator('#wear1')).toBeChecked()
  await page.locator('#wear0').check()
  await expect(page.locator('#seasonChoices input:checked')).toHaveCount(5)
  await page.locator('#styleEditor > summary').click()
  await page.locator('#newColour').click()
  await page.locator('.stylePicker summary').filter({ hasText: 'Occasions' }).click()
  await page.locator('#occasionTags [value="Dinner"]').check()
  await expect(page.locator('[data-attribute="Temperature"] option').first()).toContainText('Auto')
  await page.locator('#wearState').selectOption('In laundry')
  await page.locator('[data-attribute="Capacity"]').selectOption({ index: 1 })
  const capacity = await page.locator('[data-attribute="Capacity"]').inputValue()
  await page.locator('#attr-Weather-protection').selectOption('Dry only')
  await page.locator('#setChoice').selectOption('')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const saved = (await (await request.get('/library')).json()).items
  expect(saved[0].colours).toEqual(['#c39282'])
  expect(saved[0].occasions).toEqual(['Dinner'])
  expect(saved[0].attributes.Temperature).toBeUndefined()
  expect(saved[0].attributes.Capacity).toBe(capacity)
  expect(saved[0].attributes['Weather protection']).toBe('Dry only')
  expect(saved[0].wearState).toBe('In laundry')
  expect(saved[0].seasons).toHaveLength(4)
  expect(saved[0].setId).toBeUndefined()
  expect(saved[1].setName).toBe(setName)
})

test('false eyelashes save without a swatch and follow primer in suggested looks', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      kind: 'Mascara',
      format: 'Lash primer / mascara base',
      brand: 'Studio',
      name: 'Prep',
      place: 'Drawer',
      colourless: true,
      shades: [],
      photos: [],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('False eyelashes')
  await page.locator('#brand').fill('Studio')
  await page.getByRole('button', { name: 'About Lash style' }).click()
  const guide = page.getByRole('dialog', { name: 'Lash style' })
  await expect(guide.locator('dt')).toHaveText(['Natural', 'Wispy', 'Doll-eye', 'Foxy', 'Spiky', 'Dramatic'])
  const examples = guide.locator('dt img')
  await expect(examples).toHaveCount(6)
  await examples.evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())))
  await expect(guide.getByText(/longer towards the outer corners/)).toBeVisible()
  await guide.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('#lashPlacement')).toHaveValue('Upper')
  await page.locator('#lashPlacement').selectOption('Lower')
  await page.locator('#name').fill('Petal')
  await page.locator('#detail').selectOption('Wispy')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('False eyelashes')
  await page.locator('#brand').fill('Studio')
  await expect(page.locator('#lashPlacement')).toHaveValue('Upper')
  await page.locator('#name').fill('Flutter')
  await page.locator('#format').selectOption('Half lashes')
  await page.locator('#detail').selectOption('Wispy')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  await page.reload()
  await expect(page.locator('#grid')).toContainText('Flutter')
  await expect(page.locator('#grid')).toContainText('Lower · Wispy')
  await expect(page.locator('#grid')).toContainText('Upper · Wispy')
  await page.locator('#playground').click()
  await page.locator('#studio .stylePreferences').click()
  await page.locator('#styleChoices button').filter({ hasText: 'Coquette' }).click()
  await page.getByRole('button', { name: 'Suggest look', exact: true }).click()
  await expect(page.locator('[data-role="lashBase"]')).toContainText('Prep')
  await expect(page.locator('[data-role="lashes"]')).toContainText('False eyelashes')
  await expect(page.locator('[data-role="lashes"]')).toContainText('Flutter')
  await expect(page.locator('[data-role="lashTop"]')).toHaveCount(0)
  await page.locator('#lookKinds button').filter({ hasText: 'False eyelashes' }).click()
  const upper = page.locator('#lookChoices button').filter({ hasText: 'Upper' })
  const lower = page.locator('#lookChoices button').filter({ hasText: 'Lower' })
  await expect(upper).toHaveAttribute('aria-pressed', 'true')
  if ((await lower.getAttribute('aria-pressed')) === 'false') await lower.click()
  await expect(page.locator('[data-role="lowerLashes"]')).toContainText('Petal')
  await upper.click()
  await expect(lower).toBeDisabled()
  await expect(lower).toHaveAttribute('aria-pressed', 'false')
})

test('shade drafts retain pan names and apply finish only to marked shades', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      kind: 'Eyeshadow',
      format: 'Palette',
      brand: 'Test',
      name: 'Rose',
      place: 'Shelf',
      photos: [],
      shades: [{ n: 'Petal', f: 'Matte', c: '#eaaaba' }],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#grid .card').first().click()
  await page.locator('#more').click()
  const numbers = page.locator('#entries .panNumber')
  const panName = page.locator('#entries .panName')
  await expect(panName).toHaveCount(0)
  await expect(numbers.last()).toHaveAttribute('aria-expanded', 'false')
  await numbers.last().click()
  await expect(numbers.last()).toHaveAttribute('aria-expanded', 'true')
  await panName.fill('Berry')
  await numbers.last().click()
  await expect(panName).toHaveCount(0)
  await numbers.last().click()
  await expect(panName).toHaveValue('Berry')
  await numbers.first().click()
  await expect(panName).toHaveCount(0)
  await numbers.last().click()
  await expect(panName).toHaveCount(0)
  await numbers.last().click()
  await expect(panName).toHaveValue('Berry')
  await page.getByRole('button', { name: 'Select multiple' }).click()
  await expect(page.locator('#bulkApply')).toBeDisabled()
  await page.locator('#entries .panNumber').last().click()
  await expect(page.locator('#bulkApply')).toHaveText('Apply to 1')
  await page.locator('#bulkType').selectOption('Shimmer')
  await page.locator('#bulkApply').click()
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const { shades } = (await (await request.get('/library')).json()).items[0]
  expect(shades).toMatchObject([
    { n: 'Petal', f: 'Matte' },
    { n: 'Berry', f: 'Shimmer' },
  ])
  await page.locator('#grid .card').first().click()
  await page.locator('#entries .panNumber').last().click()
  await expect(panName).toHaveCount(0)
  await numbers.last().click()
  await expect(panName).toHaveValue('Berry')
  if (page.viewportSize()!.width < 500) await page.setViewportSize({ width: 320, height: 700 })
  await page.locator('#entries .removeShade').first().click()
  await expect(panName).toHaveValue('Berry')
  const actions = page.locator('.paletteActions')
  const nameRow = actions.locator('label')
  await expect(nameRow).toHaveCSS('border-top-width', '1px')
  await expect(nameRow).toHaveCSS('padding-top', '12px')
  await expect(nameRow).toHaveCSS('margin-top', '12px')
  await actions.getByText('Undo').click()
  await expect(panName).toHaveValue('Berry')
  await page.locator('#entries .removeShade').first().click()
  await actions.getByRole('button', { name: 'Dismiss swatch removal message' }).click()
  await expect(actions.getByText('Undo')).toHaveCount(0)
  await expect(actions.getByRole('status')).toHaveCount(0)
  await expect(panName).toHaveValue('Berry')
  await expect(nameRow).toHaveCSS('border-top-width', '0px')
  await expect(page.locator('#entries .entry')).toHaveCount(1)
})

test('Playground keeps picks, coverage, guidance and scent pairing independent of inventory', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const base = { brand: 'House', place: 'Vanity', photos: [] }
  const items = [
    {
      ...base,
      kind: 'Eyeshadow',
      format: 'Palette',
      name: 'Garden',
      shades: ['#a65377', '#713047', '#d58b9a'].map((c, i) => ({ n: 'Petal ' + i, c, f: 'Shimmer' })),
    },
    { ...base, kind: 'Fragrances', name: 'Night', detail: 'Amber', baseNotes: 'Incense', shades: [] },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#playground').click()
  const picks = page.locator('#lookChoices button')
  await picks.first().click()
  await picks.nth(1).click()
  await expect(page.locator('#lookStrip button')).toHaveCount(2)
  await page.locator('#lookQuery').fill('missing')
  await expect(page.locator('#lookChoices')).toContainText('No matching')
  await page.locator('#lookChoices').getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('#lookQuery')).toHaveValue('')
  if (!(await page.locator('#lookList').isVisible())) await page.locator('#lookDetails > summary').click()
  const slider = page.locator('[data-weight]').first()
  await slider.focus()
  await slider.press('ArrowRight')
  await expect(page.locator('#evenLook')).toBeEnabled()
  await page.locator('#evenLook').click()
  await expect(slider).toHaveValue('30')
  await page.locator('#clearLook').click()
  await expect(page.locator('#prepList')).toBeHidden()
  await page.locator('#undoLook').click()
  await expect(page.locator('#prepCount')).toHaveText('1 product')
  await page.locator('#studio .stylePreferences').click()
  await page.locator('#styleChoices button').first().click()
  await page.getByRole('button', { name: 'Suggest look', exact: true }).click()
  await expect(page.locator('#studio .lookBar #scentPair')).toContainText('Night')
  await expect(page.locator('#prepGroups')).toContainText('Night')
  await page.locator('[data-steps=expand]').click()
  await expect(page.locator('#lookGuide li details:not([open])')).toHaveCount(0)
  await page.locator('[data-steps=collapse]').click()
  await expect(page.locator('#lookGuide li details[open]')).toHaveCount(0)
  await page.reload()
  await page.locator('#playground').click()
  await expect(page.locator('#lookGuide')).toContainText('Goth')
  await page.locator('#clearLook').click()
  await expect(page.locator('#scentPair')).toBeHidden()
  expect((await (await request.get('/library')).json()).rev).toBe(rev + 1)
})

test('number tags stay separated on a 21-pan palette and clustered wardrobe samples', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const points = Array.from({ length: 21 }, (_, i) => [100 + (i % 7) * 120, 100 + Math.floor(i / 7) * 110])
  const pans = points
    .map(
      ([x, y], i) =>
        '<circle cx="' + x + '" cy="' + y + '" r="51" fill="hsl(' + (315 + i * 4) + ',45%,65%)"/>',
    )
    .join('')
  const buffer = await sharp(
    Buffer.from(
      '<svg width="920" height="420"><rect width="920" height="420" fill="#eee0ce"/>' + pans + '</svg>',
    ),
  )
    .jpeg()
    .toBuffer()
  const base = {
    brand: 'Test',
    place: 'Drawer',
    photos: [{ position: 0, src: 'data:image/jpeg;base64,' + buffer.toString('base64') }],
  }
  const palette = {
    ...base,
    kind: 'Eyeshadow',
    format: 'Palette',
    name: 'Test palette',
    shades: points.map((point, i) => ({
      point,
      tier: 0,
      raw: '#ab4058',
      area: 0.06,
      n: 'Pan ' + (i + 1),
      c: '#ab4058',
      f: 'Matte',
    })),
  }
  const samples = [
    [430, 190],
    [490, 190],
    [430, 230],
    [490, 230],
    [898, 20],
  ].map((point) => ({ point, tier: 0, raw: '#ab4058', area: 0.032 }))
  const item = {
    ...base,
    kind: 'Tops',
    collection: 'fashion',
    name: 'Test fabric',
    seasons: [],
    size: '',
    material: '',
    shades: [],
    colourSamples: samples,
    colours: samples.map((s) => s.raw),
  }
  expect((await put(request, '/library', { data: { rev, items: [palette, item] } })).ok()).toBeTruthy()
  await page.goto('/')
  for (const [name, count] of [
    ['Test palette', 21],
    ['Test fabric', 5],
  ] as const) {
    if (count === 5) await page.locator('#fashionTab').click()
    await page.locator('#grid').getByText(name).first().click()
    const labels = page.locator('#makeupTools .sampleRing b')
    await expect(labels).toHaveCount(count)
    await expect(page.locator('#makeupTools .sampleRing i')).toHaveCount(count)
    const viewport = page.viewportSize()!
    for (const width of [viewport.width, 320]) {
      await page.setViewportSize({ ...viewport, width })
      await expect
        .poll(() =>
          labels.evaluateAll((nodes) => {
            const bounds = nodes[0].closest('.itemPhoto')!.getBoundingClientRect()
            const boxes = nodes.map((n) => n.getBoundingClientRect())
            return boxes.every(
              (b, i) =>
                b.left >= bounds.left + 3 &&
                b.top >= bounds.top + 3 &&
                b.right <= bounds.right - 3 &&
                b.bottom <= bounds.bottom - 3 &&
                boxes.slice(0, i).every((a) => Math.hypot(a.x - b.x, a.y - b.y) >= 27),
            )
          }),
        )
        .toBe(true)
    }
    await page.setViewportSize(viewport)
    if (count === 21) {
      const grid = page.locator('#entries')
      await grid.getByText('Select multiple').click()
      await grid.locator('.panNumber').nth(2).click()
      await expect(grid.locator('input[type=color]')).toHaveCount(0)
      const pan = grid.locator('.panColour').nth(6)
      await pan.click()
      await pan.click()
      await expect(grid.locator('#bulkApply')).toHaveText('Apply to 1')
      await pan.click()
      await grid.locator('#bulkType').selectOption('Shimmer')
      await expect(grid.locator('#bulkApply')).toHaveText('Apply to 2')
      await expect(grid.locator('.panNumber[aria-pressed=true]')).toHaveText(['3', '7'])
      await grid.locator('#bulkApply').click()
      await expect(grid.locator('.panNumber[aria-pressed=true]')).toHaveCount(0)
      await expect(grid.locator('.finishChip span').getByText('Shimmer')).toHaveCount(2)
      await grid.getByText('Done').click()
      await expect(grid.locator('input[type=color]')).toHaveCount(21)
      await grid.locator('.removeShade').nth(2).click()
      await grid.getByText('Undo').click()
      await expect(grid.locator('.entry')).toHaveCount(21)
      await expect(grid.locator('.finishChip select').nth(2)).toHaveValue('Shimmer')
      await grid.locator('.finishChip select').nth(1).selectOption('Multichrome')
      await grid.locator('.finishChip select').nth(3).selectOption('Pearlescent')
      const chip = grid.locator('.finishChip').nth(1)
      const colour = await grid.locator('.panColour').nth(1).boundingBox()
      const finish = await chip.boundingBox()
      const number = await grid.locator('.panNumber').nth(1).boundingBox()
      expect(colour!.y + colour!.height).toBeLessThanOrEqual(finish!.y)
      expect(finish!.y + finish!.height).toBeLessThanOrEqual(number!.y)
      await expect(chip).toHaveCSS('font-family', 'system-ui')
      const selector = chip.locator('select')
      await expect(selector).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)')
      await selector.focus()
      await expect(selector).toHaveCSS('box-shadow', 'none')
      await expect(chip).toHaveCSS('background-image', 'none')
      await expect(chip.locator('span')).toHaveCSS('text-decoration-line', 'underline')
      expect(
        await chip.evaluate(
          (el) => el.scrollWidth <= el.clientWidth && el.querySelector('span')!.offsetHeight < 20,
        ),
      ).toBe(true)
      if (await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)) {
        const text = chip.locator('span')
        const initial = await text.evaluate((el) => getComputedStyle(el).color)
        await selector.hover()
        await expect(text).not.toHaveCSS('color', initial)
        await expect(text).toHaveCSS('scale', '1.08')
        const bounds = await text.boundingBox()
        const frame = await grid.locator('.fabricSwatch').nth(1).boundingBox()
        expect(bounds!.x).toBeGreaterThan(frame!.x)
        expect(bounds!.x + bounds!.width).toBeLessThan(frame!.x + frame!.width)
      }
      await grid.getByLabel('Show finishes').uncheck()
      await expect(grid.locator('.finishChip')).toHaveCount(0)
    }
    await page.keyboard.press('Escape')
  }
})

test('editable beauty swatches show only numbers when needed', async ({ page }) => {
  await page.goto('/')
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('Lip')
  const entries = page.locator('#entries')
  await page.locator('#more').click()
  await expect(entries.locator('.panNumber')).toHaveCount(0)
  await expect(entries.getByLabel('Shade colour')).toBeVisible()
  if (page.viewportSize()!.width < 500) await page.setViewportSize({ width: 320, height: 700 })
  const summary = entries.locator('#finishHelp summary')
  const definitions = entries.locator('#finishHelp dl')
  await summary.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const toggle = await entries.locator('.finishToggle').boundingBox()
  const guide = await summary.boundingBox()
  expect(guide!.y).toBeCloseTo(toggle!.y, 0)
  expect(guide!.x - toggle!.x - toggle!.width).toBeCloseTo(16, 0)
  await summary.click()
  await expect(definitions).toBeVisible()
  expect(await summary.boundingBox()).toEqual(guide)
  const expanded = await definitions.boundingBox()
  expect(expanded!.y).toBeGreaterThanOrEqual(guide!.y + guide!.height)
  expect(expanded!.width).toBeCloseTo((await entries.boundingBox())!.width, 0)
  await summary.click()
  await expect(definitions).toBeHidden()
  await page.locator('#more').click()
  await expect(entries.locator('.panNumber')).toHaveText(['1', '2'])
})

test('beauty exterior and interiors share one photo row', async ({ page }) => {
  await page.goto('/')
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('Eyeshadow')
  await page.locator('#format').selectOption('Palette')
  const upload = async (id: string, width: number) => {
    const buffer = await sharp({ create: { width, height: 300, channels: 3, background: '#963c74' } })
      .jpeg()
      .toBuffer()
    await page.locator(id).setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer })
  }
  const exterior = page.locator('#makeupTools img[alt=Exterior]')
  const photo = page.locator('#photo')
  await upload('#outside', 420)
  await expect(exterior).toBeVisible()
  for (const width of [480, 520]) {
    await upload('#inside', width)
    await expect(photo).toHaveJSProperty('width', width)
    await photo.click()
  }
  const buttons = page.locator('#tiers button[aria-pressed]')
  await expect(buttons).toHaveText(['Exterior', 'Interior 1', 'Interior 2'])
  await buttons.first().click()
  await expect(exterior).toBeVisible()
  await expect(page.locator('#wb')).toBeHidden()
  await buttons.last().click()
  await expect(page.locator('#makeupTools .sampleRing')).toHaveText('2')
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Remove interior 1' }).click()
  await expect(buttons).toHaveText(['Exterior', 'Interior 1'])
  await expect(photo).toHaveJSProperty('width', 520)
  await expect(page.locator('#makeupTools .sampleRing')).toHaveText('2')
  await buttons.first().click()
  await page.getByRole('button', { name: 'Remove exterior' }).click()
  await expect(buttons).toHaveText(['Interior 1'])
  await expect(photo).toBeVisible()
})

test('photo sampling, calibration, grid review and tier switching preserve shade positions', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [] } })).ok()).toBeTruthy()
  const upload = async (background: string) => {
    const buffer = await sharp({ create: { width: 360, height: 240, channels: 3, background } })
      .jpeg()
      .toBuffer()
    await page.locator('#inside').setInputFiles({ name: 'sample.jpg', mimeType: 'image/jpeg', buffer })
    await expect(page.locator('#photo')).toBeVisible()
  }
  await page.goto('/')
  await expect(page.locator('#add')).toBeEnabled()
  await page.locator('#add').click()
  await page.locator('#brand').fill('Studio')
  await page.locator('#kind').selectOption('Eyeshadow')
  await page.locator('#format').selectOption('Palette')
  await upload('#afaaa1')
  await page.locator('#photo').click()
  const rings = page.locator('#makeupTools .sampleRing')
  await expect(rings).toHaveText(['1'])
  await expect(page.locator('#entries .entry')).toHaveCount(1)
  const colour = page.locator('#entries input[type=color]').first()
  await expect(colour).toHaveCSS('border-radius', '4px')
  await expect(colour).toHaveCSS('border-width', '0px')
  await expect(colour).toHaveCSS('padding', '0px')
  await page.locator('#wbStart').click()
  await expect(rings).toHaveCount(0)
  await page.locator('#photo').click()
  await page.locator('#wbApply').click({ timeout: 5000 })
  await expect(page.locator('#wbInfo')).toContainText('White balance on')
  await page.locator('#wbClear').click()
  await upload('#ab4058')
  await expect(page.locator('#tiers .tier')).toHaveCount(2)
  await page.locator('#gridPans').click()
  await page.locator('#gridRows').fill('1')
  await page.locator('#gridCols').fill('2')
  const photo = page.locator('#reviewPhoto')
  await photo.click({ position: { x: 22, y: 30 } })
  await photo.click({ position: { x: 145, y: 30 } })
  await expect(page.locator('#scanChips button')).toHaveCount(2)
  await page.locator('#scanFinish').selectOption('Matte')
  await page.locator('#acceptPans').click()
  await expect(page.locator('#entries .entry')).toHaveCount(3)
  await expect(rings).toHaveText(['2', '3'])
  await page.locator('#entries .panNumber').first().click()
  await expect(page.locator('#makeupTools .sampleRing.selected')).toHaveText('1')
  await expect(page.locator('#tiers [aria-pressed=true]')).toContainText('Interior 1')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const saved = (await (await request.get('/library')).json()).items[0]
  expect(saved.shades.map((x: { tier: number }) => x.tier)).toEqual([0, 1, 1])
  expect(saved.photos.map((p: { position: number }) => p.position)).toEqual([0, 1])
  await page.locator('#grid .card').first().click()
  await page.locator('#entries .removeShade').last().click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('#tiers .photoX').first().click()
  await page.locator('#entries').getByText('Undo').click()
  await expect(rings).toHaveText(['2', '3'])
  await page.keyboard.press('Escape')
  await page.locator('#playground').click()
  await page.locator('#lookChoices button').last().click()
  if (!(await page.locator('#lookList').isVisible())) await page.locator('#lookDetails > summary').click()
  await page.locator('#lookList [data-photo]').click()
  await expect(page.locator('#shadeCanvas')).toBeVisible()
  await expect(page.locator('#shadeCanvas')).toHaveAttribute('width', '360')
  await expect(page.locator('#shadePhoto .sampleRing.selected')).toHaveText(/^[123]$/)
})

test('locations use natural order in filters and recent order in both editor modes', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const places = ['Shelf 10', 'shelf 2', 'Drawer 1']
  const items = places.map((place, i) => ({
    place,
    placeOrder: 3 - i,
    kind: 'Fragrances',
    name: place,
    brand: 'Studio',
    photos: [],
    shades: [],
  }))
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await expect(page.locator('#placeFilter option')).toHaveText([
    'All locations',
    'Drawer 1',
    'shelf 2',
    'Shelf 10',
  ])
  for (const opener of ['#add', '#grid .card']) {
    await page.locator(opener).first().click()
    await page.locator('#place').click()
    await expect(page.locator('#placeList [role=option]')).toHaveText(places)
    if (opener === '#add') await page.locator('#editor .editorHeader button').click()
    else await page.locator('#name').fill('Updated')
  }
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/library/*', async (route) => {
    await pending
    await route.continue()
  })
  const save = page.locator('#save')
  await save.click()
  try {
    await expect(save).toBeDisabled()
    await expect(save).toHaveText('Saving…')
    await expect(page.locator('#remove')).toBeDisabled()
  } finally {
    release()
  }
  await expect(page.locator('#editor')).toBeHidden()
})

test('backup action stays disabled through the download and recovers on failure', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [{ kind: 'Fragrances', brand: 'Test', place: 'Shelf', photos: [], shades: [] }]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#data').click()
  const button = page.locator('#download')
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    '**/export',
    async (route) => {
      await pending
      await route.fulfill({ status: 500 })
    },
    { times: 1 },
  )
  page.once('dialog', (d) => d.accept())
  await button.click()
  try {
    await expect(button).toBeDisabled()
    await expect(button).toHaveText('Exporting…')
  } finally {
    release()
  }
  await expect(button).toBeEnabled()
  await expect(button).toHaveText('Export both collections')
  const download = page.waitForEvent('download')
  await button.click()
  expect((await download).suggestedFilename()).toMatch(/^Aurea-.*\.json$/)
})

function draftLayout(page: Page) {
  return page.locator('.draftActions button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = button as HTMLElement
      return [offsetLeft, offsetTop, offsetWidth, offsetHeight]
    }),
  )
}

test('Style preferences sits below the editing actions in each studio', async ({ page }) => {
  await page.goto('/')
  for (const [tab, view] of [
    ['beautyTab', 'playground'],
    ['fashionTab', 'outfitHome'],
    ['atelierTab', 'atelierStudio'],
  ]) {
    await page.locator('#' + tab).click()
    await page.locator('#' + view).click()
    const actions = page.locator('.draftActions:visible')
    await expect(actions.locator('.stylePreferences')).toBeVisible()
    await actions.screenshot({ path: test.info().outputPath(view + '.png') })
    const layout = await draftLayout(page)
    const toggle = layout.pop()!
    expect(toggle[1]).toBeGreaterThanOrEqual(Math.max(...layout.map(([, top, , height]) => top + height)))
  }
})

test('fashion playground keeps a private outfit draft', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const jpeg = await sharp({ create: { width: 80, height: 80, channels: 3, background: '#c88589' } })
    .jpeg()
    .toBuffer()
  const items = [
    ['Tops', 'Blouse', 'Rose'],
    ['Tops', 'Shirt', 'Silk'],
    ['Bags', 'Tote', 'Ivory'],
    ['Bags', 'Clutch', 'Gold'],
  ].map(([kind, format, name], i) => ({
    uid: String(i + 1).repeat(32),
    ...([0, 2].includes(i) ? { setId: 'f'.repeat(32), setName: 'Rose and ivory' } : {}),
    kind,
    format,
    name,
    collection: 'fashion',
    brand: 'Studio',
    place: 'Closet',
    size: '',
    material: '',
    seasons: ['Spring'],
    photos: i === 0 ? [{ position: -1, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }] : [],
    shades: [],
    aesthetics: ['Romantic'],
    colours: [['#c88589', '#cedadc', '#f1e7d3', '#ba9048'][i]],
    wearState: i === 3 ? 'In laundry' : 'Available',
  }))
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  const open = async () => {
    await page.locator('#fashionTab').click()
    await page.locator('#outfitHome').click()
  }
  await open()
  const click = async (name: string) => page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Add Gold' })).toHaveCount(0)
  await expect(page.getByText('Rose', { exact: true }).filter({ visible: true })).toHaveCSS(
    'font-size',
    page.viewportSize()!.width <= 650 ? '15px' : '16px',
  )
  const ivory = page.getByRole('button', { name: 'Add Ivory', exact: true })
  const initialHeight = await ivory.evaluate((el) => el.getBoundingClientRect().height)
  await page.getByLabel('Search pieces').fill('no such piece')
  await click('Clear filters')
  await click('Add Rose')
  await click('Undo')
  await expect(page.locator('.outfit article')).toHaveCount(0)
  await click('Add Rose')
  const hint = page.getByRole('button', { name: /Ivory · Shared aesthetic/ })
  if (test.info().project.name === 'desktop') {
    await hint.hover()
    await expect(hint.locator('span')).toBeVisible()
  }
  await hint.click()
  await expect(hint.locator('em')).toHaveCount(3)
  await page
    .locator('.outfitChoice')
    .last()
    .screenshot({ path: test.info().outputPath('hint-hover.png') })
  await expect(hint.locator('span')).toBeVisible()
  await expect(ivory).toBeVisible()
  expect(await ivory.evaluate((el) => el.getBoundingClientRect().height)).toBeCloseTo(initialHeight, 2)
  await hint.press('Escape')
  const beforeLock = await draftLayout(page)
  await click('Lock Rose')
  expect(await draftLayout(page)).toEqual(beforeLock)
  await page.context().setOffline(true)
  const outfit = page.locator('#outfitStudio')
  const preferences = outfit.getByRole('button', { name: 'Style preferences' })
  await expect(preferences).toHaveAttribute('aria-expanded', 'false')
  await preferences.click()
  await expect(preferences).toHaveAttribute('aria-expanded', 'true')
  await expect(preferences).toHaveCSS('color', 'rgb(255, 249, 237)')
  await outfit
    .locator('.lookActions')
    .first()
    .screenshot({ path: test.info().outputPath('toggle.png') })
  const sets = outfit.getByLabel('Prioritize matching sets')
  await expect(sets).not.toBeChecked()
  await sets.check()
  const choose = (name: string) => outfit.getByRole('button', { name, exact: true }).click()
  await expect(outfit.locator('.fashionStyles button')).toHaveCount(6)
  await outfit.getByRole('button', { name: /^Romantic/ }).click()
  await outfit.locator('.outfitBrief summary').click()
  await outfit.getByRole('checkbox', { name: 'Academia' }).check()
  await outfit.locator('.outfitBrief summary').click()
  await choose('Dinner')
  await choose('Snowy')
  await choose('Cool')
  await expect(outfit.getByRole('button', { name: 'Snowy' })).toHaveAttribute('aria-pressed', 'false')
  await choose('Safe')
  const viewport = page.viewportSize()!
  for (const width of [320, 375, 390, 601, 851, 990, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    const titleOffsets = await outfit
      .locator('.lookBar > .lookActions:first-child > b')
      .evaluateAll((titles) =>
        titles.map(
          (title) =>
            title.getBoundingClientRect().top - title.closest('.lookBar')!.getBoundingClientRect().top,
        ),
      )
    expect(titleOffsets).toHaveLength(2)
    expect(titleOffsets[0]).toBe(titleOffsets[1])
    const cards = outfit.locator('.fashionStyles button')
    expect(
      await cards.evaluateAll((nodes) =>
        nodes.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent),
      ),
      String(width),
    ).toEqual([])
    expect(
      await cards.evaluateAll((nodes) => new Set(nodes.map((el) => el.getBoundingClientRect().left)).size),
    ).toBe(width <= 600 ? 2 : width < 990 ? 3 : 6)
    expect(await outfit.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await page.setViewportSize(viewport)
  await outfit.locator('#outfitOptions').screenshot({ path: test.info().outputPath('styles.png') })
  await choose('Style preferences')
  await expect(outfit.locator('#outfitOptions')).toBeHidden()
  await expect(outfit.getByRole('button', { name: 'Wild card' })).toBeVisible()
  await outfit.locator('.outfitRolls').screenshot({ path: test.info().outputPath('rolls.png') })
  await outfit.getByRole('button', { name: 'Suggest outfit' }).click()
  const lock = outfit.getByRole('button', { name: 'Unlock Rose' })
  const rolls = outfit.locator('.outfitRolls button')
  const [suggest, wild] = await rolls.evaluateAll((buttons) =>
    buttons.map((button) => {
      const { top, width, height } = button.getBoundingClientRect()
      return { top, width, height, border: getComputedStyle(button).border }
    }),
  )
  expect(wild).toEqual(suggest)
  if (test.info().project.name === 'desktop') {
    const hoverFrame = async (index: number) => {
      const button = rolls.nth(index)
      await button.hover()
      return button.evaluate((el) => {
        const { border, boxShadow } = getComputedStyle(el)
        return { border, boxShadow }
      })
    }
    expect(await hoverFrame(0)).toEqual(await hoverFrame(1))
  }
  await expect(rolls.last()).not.toHaveCSS(
    'background-image',
    await rolls.first().evaluate((el) => getComputedStyle(el).backgroundImage),
  )
  await expect(lock).toHaveCSS('background-image', /gradient/)
  await expect(lock).toHaveCSS('color', 'rgb(255, 249, 237)')
  await expect(lock).toBeVisible()
  await expect(outfit.getByRole('button', { name: 'Lock Ivory', exact: true })).toBeVisible()
  await expect(outfit.getByRole('status')).toContainText('Partial look')
  await expect(outfit.getByRole('status')).toContainText('Rose + Ivory')
  await outfit.screenshot({ path: test.info().outputPath('suggestion.png') })
  await outfit.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(outfit.locator('article')).toHaveCount(1)
  await outfit.getByRole('button', { name: /Wild card/ }).click()
  await expect(lock).toBeVisible()
  await choose('Style preferences')
  await expect(outfit.getByRole('button', { name: /^Romantic/ })).toHaveAttribute('aria-pressed', 'true')
  const undo = outfit.getByRole('button', { name: 'Undo', exact: true })
  if (await undo.isEnabled()) await undo.click()
  else await expect(outfit.getByRole('status')).toContainText('No other available pieces fit')
  await expect(outfit.locator('article')).toHaveCount(1)
  await choose('Reset preferences')
  await expect(sets).not.toBeChecked()
  await expect(outfit.getByRole('button', { name: 'Balanced' })).toHaveAttribute('aria-pressed', 'true')
  await outfit.getByRole('button', { name: 'Style preferences' }).click()
  await click('Add Ivory')
  await expect(page.getByRole('button', { name: 'Remove Rose' })).toHaveCount(0)
  await expect
    .poll(() => page.locator('.outfit article img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await page.context().setOffline(true)
  for (const [field, reference] of [
    ['input', '#query'],
    ['select', '#filterPanel select'],
  ]) {
    const styles = await page
      .locator(reference)
      .first()
      .evaluate((el) => {
        const css = getComputedStyle(el)
        return {
          backgroundColor: css.backgroundColor,
          backgroundImage: css.backgroundImage,
          boxShadow: css.boxShadow,
          borderColor: css.borderColor,
          fontSize: css.fontSize,
          paddingInline: css.paddingInline,
        }
      })
    for (const [key, value] of Object.entries(styles)) {
      await expect(page.locator('#outfitStudio .lookSearch ' + field)).toHaveCSS(
        key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()),
        value,
      )
    }
  }
  const cards = page.locator('.outfitGrid .card')
  const widths = await cards.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width))
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1)
  await expect(page.locator('.outfitGrid .cardDivider')).toHaveCount(3)
  const outfitDots = page.locator('.outfitGrid .info > .productSwatches:last-child i')
  await expect(outfitDots).toHaveCount(3)
  await expect(outfitDots.first()).toHaveCSS('width', '15px')
  await page.screenshot({ path: test.info().outputPath('outfit.png'), fullPage: true })
  if (test.info().project.name === 'desktop') {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const card of [cards.first(), cards.last()]) {
      await card.hover()
      await expect.poll(() => card.evaluate((el) => getComputedStyle(el, '::before').opacity)).toBe('1')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('.outfitGrid .lit')).toHaveCount(0)
  }
  await click('Unlock Rose')
  await click('Swap Rose')
  await click('Choose Silk')
  await click('Undo')
  await expect(page.getByRole('button', { name: 'Swap Rose' })).toBeVisible()
  await click('Swap Rose')
  await click('Choose Silk')
  await click('Lock Silk')
  await click('Clear unlocked')
  await click('Undo')
  await expect(outfit.locator('article')).toHaveCount(2)
  await expect(outfit.getByRole('button', { name: 'Unlock Silk' })).toBeVisible()
  await click('Clear unlocked')
  await page.context().setOffline(false)
  await page.reload()
  await open()
  await expect(page.getByRole('button', { name: 'Unlock Silk' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add Ivory' })).toBeVisible()
  await click('Unlock Silk')
  await click('Remove Silk')
  await click('Undo')
  await expect(outfit.getByRole('button', { name: 'Remove Silk' })).toBeVisible()
  await click('Clear outfit')
  await expect(page.locator('.outfit article')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})

test('Atelier studio and independent destinations', { tag: '@visual' }, async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [], hairPrefs: {} } })).ok()).toBeTruthy()
  await page.goto('/')
  const ui = (id: string) => page.locator('#' + id)
  await ui('library').click()
  await ui('query').fill('umber')
  await ui('fashionTab').click()
  await expect(ui('query')).toHaveValue('')
  await ui('query').fill('scarf')
  await ui('outfitHome').click()
  await ui('atelierTab').click()
  await expect(ui('add')).toBeHidden()
  for (const id of ['browse', 'hairRoom', 'studio', 'outfitStudio']) await expect(ui(id)).toBeHidden()
  await expect(ui('title')).toHaveText('Atelier studio')
  await expect(page).toHaveScreenshot('atelier.png')
  await ui('atelierStudio').press('ArrowRight')
  await expect(ui('lookbook')).toBeFocused()
  await ui('lookbook').click()
  await ui('beautyTab').click()
  await expect(ui('library')).toHaveAttribute('aria-current', 'page')
  await expect(ui('query')).toHaveValue('umber')
  await ui('fashionTab').click()
  await expect(ui('query')).toHaveValue('scarf')
  await expect(ui('outfitHome')).toHaveAttribute('aria-current', 'page')
  await ui('atelierTab').click()
  await expect(ui('title')).toHaveText('Lookbook')
  await page
    .locator('.destinations')
    .dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: 250, clientY: 120 }] })
  await page
    .locator('.destinations')
    .dispatchEvent('touchend', { changedTouches: [{ identifier: 1, clientX: 90, clientY: 125 }] })
  await expect(ui('title')).toHaveText('Atelier studio')
  for (const width of [320, 375, 768, 960, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    for (const tab of ['beautyTab', 'fashionTab', 'atelierTab']) {
      await ui(tab).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  }
})

test('switching from Fashion Playground to Atelier keeps the phone viewport stable', async ({ page }) => {
  test.skip(!test.info().project.use.isMobile)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.locator('#fashionTab').tap()
  await page.locator('#outfitHome').tap()
  await page.locator('.tabOrnament').evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished))
  })
  const widths = await page.evaluate(async () => {
    const before = innerWidth
    document.getElementById('atelierTab')!.click()
    await new Promise(requestAnimationFrame)
    return { before, after: innerWidth, content: document.documentElement.scrollWidth }
  })
  expect(widths.after).toBe(widths.before)
  expect(widths.content).toBe(widths.before)
  await expect(page.locator('#atelierStudio')).toHaveAttribute('aria-current', 'page')
})

test('navigation ornament slides between tabs and respects reduced motion', async ({ page }) => {
  await page.goto('/')
  await page.locator('#atelierTab').click()
  if (test.info().project.name === 'phone') {
    for (const id of ['#fashionTab', '#hairHome', '#atelierTab']) {
      const tab = page.locator(id)
      await tab.tap()
    }
    await expect(page.locator('#atelierStudio')).toHaveAttribute('aria-current', 'page')
  }
  const ornament = page.locator('.tabOrnament')
  await expect(ornament).toHaveCSS('transition-duration', '0s')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const positions = await ornament.evaluate(async (el) => {
    const x = () => el.getBoundingClientRect().left
    const start = x()
    document.getElementById('lookbook')!.click()
    await new Promise(requestAnimationFrame)
    const motion = el.getAnimations()[0]
    motion.pause()
    motion.currentTime = 100
    const middle = x()
    motion.finish()
    return [start, middle, x(), document.getElementById('lookbook')!.getBoundingClientRect().left]
  })
  expect(positions[1]).toBeGreaterThan(positions[0])
  expect(positions[1]).toBeLessThan(positions[2])
  expect(positions[2]).toBeCloseTo(positions[3], 0)
})

test('tap highlights are transparent across the app and new controls', async ({ page }) => {
  await page.goto('/')
  await page.locator('#collection').press('ArrowRight')
  await expect(page.locator('#library')).toBeFocused()
  await expect(page.locator('#library')).toHaveCSS('outline-style', 'solid')
  await page.locator('#add').click()
  await expect(page.locator('#editor')).toBeVisible()
  const highlighted = await page.evaluate(() => {
    const future = document.createElement('button')
    document.body.append(future)
    return Array.from(document.querySelectorAll('body *'))
      .filter(
        (el) => getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color') !== 'rgba(0, 0, 0, 0)',
      )
      .map((el) => el.tagName)
  })
  expect(highlighted).toEqual([])
})

function atelierItems() {
  const base = { brand: 'House', place: 'Vanity', photos: [], shades: [] }
  const piece = {
    ...base,
    collection: 'fashion',
    size: '',
    material: '',
    seasons: ['Spring'],
    wearState: 'Available',
  }
  return [
    {
      ...base,
      kind: 'Eyeshadow',
      format: 'Palette',
      name: 'Garden',
      shades: ['#a65377', '#713047', '#d58b9a'].map((c, i) => ({ n: 'Petal ' + i, c, f: 'Shimmer' })),
    },
    {
      ...base,
      kind: 'Fragrances',
      name: 'Night',
      detail: 'Amber',
      baseNotes: 'Incense',
      format: 'Eau de Parfum',
    },
    { ...piece, kind: 'Tops', format: 'Blouse', name: 'Rose', colours: ['#cc8983'] },
    { ...piece, kind: 'Bags', format: 'Tote', name: 'Ivory', colours: ['#ebdbc8'] },
    {
      ...piece,
      kind: 'Hair accessories',
      format: 'Barrette',
      attributes: { Decoration: 'Bow' },
      name: 'Velvet',
      colours: ['#813246'],
    },
  ]
}

test('Lookbook ignores retired browser lists, syncs edits and opens offline', async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(60000)
  const initial = await (await request.get('/library')).json()
  const reset = async (lookbook: unknown[]) => {
    const { generation, rev } = await (await request.get('/library')).json()
    const r = await request.put('/lookbook', {
      headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': generation },
      data: { rev, lookbook },
    })
    expect(r.ok()).toBeTruthy()
  }
  await reset([])
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const look = { hair: 12, makeup: [], outfit: [], locks: [], fragrance: '' }
  const entry = { id: 'desktop', name: 'Morning', look }
  try {
    await reset([entry])
    await page.goto('/')
    await page.locator('#atelierTab').click()
    await page.locator('#lookbook').click()
    await expect(page.locator('#savedLooks h3')).toHaveText('Morning')
    const before = await (await request.get('/library')).json()
    await phone.addInitScript((entry) => {
      localStorage.setItem('aurea-cache', 'yes')
      localStorage.setItem('aurea-lookbook', JSON.stringify([{ ...entry, id: 'old', name: 'Retired' }]))
    }, entry)
    await reset([{ ...entry, id: 'phone', name: 'Evening', look: { ...look, hair: 13 } }, entry])
    await phone.goto('/')
    await phone.locator('#atelierTab').click()
    await phone.locator('#lookbook').click()
    await expect(phone.locator('#savedLooks h3')).toHaveText(['Evening', 'Morning'])
    await expect(page.locator('#savedLooks h3')).toHaveCount(2, { timeout: 12000 })
    expect((await (await request.get('/library')).json()).lookbook).toHaveLength(2)
    const stale = await request.put('/lookbook', {
      headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': before.generation },
      data: { rev: before.rev, lookbook: [] },
    })
    expect(stale.status()).toBe(409)
    page.once('dialog', (d) => d.accept('Dinner'))
    await page.getByRole('button', { name: 'Rename', exact: true }).first().click()
    await expect(phone.locator('#savedLooks h3')).toHaveText(['Dinner', 'Morning'], { timeout: 12000 })
    const backup = await (await request.get('/export')).json()
    expect(backup.lookbook[0].name).toBe('Dinner')
    await expect(phone.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
    await phone.context().setOffline(true)
    await phone.reload()
    await phone.locator('#atelierTab').click()
    await phone.locator('#lookbook').click()
    await expect(phone.locator('#savedLooks h3')).toHaveText(['Dinner', 'Morning'])
    await expect(phone.locator('#savedLooks button').filter({ hasText: 'Delete' }).first()).toBeDisabled()
    await phone.context().setOffline(false)
    phone.once('dialog', (d) => d.accept())
    await phone.locator('#savedLooks button').filter({ hasText: 'Delete' }).first().click()
    await expect(page.locator('#savedLooks h3')).toHaveText(['Morning'], { timeout: 12000 })
  } finally {
    await phone.close()
    await reset(initial.lookbook)
  }
})

test('Studio rerolls in place, respects locks and saves a look', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect(
    (
      await put(request, '/library', { data: { rev, lookbook: [], items: atelierItems(), hairPrefs: {} } })
    ).ok(),
  ).toBeTruthy()
  await page.goto('/')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  const click = (name: string) => board.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  const preferences = board.getByRole('button', { name: 'Style preferences' })
  await preferences.click()
  await expect(preferences).toHaveAttribute('aria-expanded', 'true')
  await expect(preferences).toHaveCSS('color', 'rgb(255, 249, 237)')
  await board
    .locator('.lookActions')
    .first()
    .screenshot({ path: test.info().outputPath('toggle.png') })
  await preferences.click()
  await expect(preferences).toHaveAttribute('aria-expanded', 'false')
  await expect(board.locator('#atelierOptions')).toBeHidden()
  await preferences.click()
  const options = board.locator('#atelierOptions')
  await expect(options.locator('.styleChoices button')).toHaveCount(6)
  await click('Elegant')
  await click('Coquette')
  await options.locator('summary').click()
  await options.getByLabel('Academia').check()
  await options.getByLabel('Prioritize matching sets').check()
  await options.getByLabel('Show ideas for missing clothes').uncheck()
  await click('Muted')
  await click('15 min')
  await click('Reset preferences')
  await expect(options.getByLabel('Academia')).not.toBeChecked()
  await expect(options.getByLabel('Prioritize matching sets')).not.toBeChecked()
  await expect(options.getByLabel('Show ideas for missing clothes')).toBeChecked()
  await expect(options.getByRole('button', { pressed: true })).toHaveCount(3)
  await options.locator('summary').click()
  await click('Romantic')
  await click('Snowy')
  await click('Dinner')
  await click('Warm')
  await click('10 min')
  await expect(options.getByRole('button', { pressed: true })).toHaveCount(6)
  const viewport = page.viewportSize()!
  for (const width of [320, 390, 768, 990, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await options.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await page.setViewportSize(viewport)
  await options.screenshot({ path: test.info().outputPath('brief.png') })
  await click('Suggest look')
  await expect(board).toContainText('Night')
  await expect(board).toContainText('Rose')
  await expect(board.locator('.studioPans')).toBeVisible()
  await click('Products & application')
  await expect(board.locator('.studioPans')).toBeHidden()
  const guide = board.locator('#lookGuide')
  await expect(guide.locator('button[aria-label^="Remove "]')).toHaveCount(0)
  await expect(guide).toHaveCSS('box-shadow', 'none')
  await expect(guide).toHaveCSS('border-top-width', '0px')
  const step = guide.locator('.lookPick').first()
  await expect(step.locator('summary .placeTag')).toHaveText('Vanity')
  await expect(step.locator('summary small')).toHaveCount(0)
  await step.locator('summary').click()
  await expect(step.locator('p')).toBeVisible()
  await board.screenshot({ path: test.info().outputPath('applying.png') })
  await expect(step.locator('.placeTag')).toHaveCount(1)
  await step.locator('summary').click()
  const portrait = board.locator('.hairPortrait')
  const first = await portrait.getAttribute('style')
  await click('Colour overview')
  await expect(guide).toBeHidden()
  await expect(board.locator('.studioPans')).toBeVisible()
  await click('Reroll Hairstyle')
  await expect(portrait).not.toHaveAttribute('style', first!)
  await board.screenshot({ path: test.info().outputPath('studio.png') })
  const rose = board.locator('.studioPiece.fabricSwatch').filter({ hasText: 'Rose' }).first()
  await expect(rose.locator('.pieceTools button:visible')).toHaveCount(3)
  await click('Lock Rose')
  await expect(rose.locator('.pieceTools button:disabled')).toHaveCount(2)
  await click('Lock Makeup')
  const picks = await board.locator('.lookPick').allTextContents()
  await click('Wild card')
  await expect(board.getByRole('button', { name: 'Unlock Rose' })).toBeVisible()
  await expect(board.getByRole('button', { name: 'Unlock Makeup' })).toBeVisible()
  expect(await board.locator('.lookPick').allTextContents()).toEqual(picks)
  await expect(board.locator('.studioControls')).toContainText('Dinner · Snowy · Romantic · Warm')
  const saved = await portrait.getAttribute('style')
  await click('Reroll Hairstyle')
  await expect(portrait).not.toHaveAttribute('style', saved!)
  await expect(board.getByRole('button', { name: 'Unlock Rose' })).toBeVisible()
  expect(await board.locator('.lookPick').allTextContents()).toEqual(picks)
  await click('Undo')
  await expect(portrait).toHaveAttribute('style', saved!)
  await click('Redo')
  await expect(portrait).not.toHaveAttribute('style', saved!)
  await click('Undo')
  await click('Save look')
  await page.locator('#lookbook').click()
  await expect(page.locator('#savedLooks article')).toHaveCount(1)
  await page.reload()
  await page.locator('#atelierTab').click()
  await page.locator('#lookbook').click()
  await page.getByRole('button', { name: 'Open in Studio' }).click()
  await page.reload()
  await page.locator('#atelierTab').click()
  await expect(portrait).toHaveAttribute('style', saved!)
  await expect(board.getByRole('button', { name: 'Unlock Makeup' })).toBeVisible()
})
test('Atelier canvas isolates drafts and restores a complete look', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const items = atelierItems()
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  const ui = (id: string) => page.locator('#' + id)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const click = (name: string) => button(name).click({ timeout: 5000 })
  const board = ui('atelier')
  await ui('playground').click()
  await page.locator('#lookChoices button').first().click()
  await ui('fashionTab').click()
  await ui('outfitHome').click()
  await click('Add Rose')
  await ui('atelierTab').click()
  await board.screenshot({ path: test.info().outputPath('empty.png') })
  const makeupColours = board.getByRole('group', { name: 'Makeup colours' }).getByRole('img')
  const fashionColours = board.getByRole('group', { name: 'Fashion colours' }).getByRole('img')
  await click('Use Beauty look')
  await expect(makeupColours).toHaveCount(1)
  await expect(fashionColours).toHaveCount(0)
  await click('Use Fashion outfit')
  await expect(fashionColours).toHaveCount(1)
  await click('Edit Outfit')
  await click('Add Ivory')
  await click('Apply to Atelier')
  await board.getByLabel('Add hair accessory').selectOption({ label: 'Velvet' })
  await click('Edit Makeup')
  await page.locator('#lookChoices button').nth(1).click()
  await click('Apply to Atelier')
  await expect(board.locator('.lookPick')).toHaveCount(2)
  await expect(board).toContainText('Petal 0')
  await expect(board).not.toContainText('Shimmer · Shimmer')
  await click('Choose Hairstyle')
  await ui('hairGrid').locator('button').first().click()
  await click('Choose Fragrance')
  await board.screenshot({ path: test.info().outputPath('fragrance.png') })
  await click('Choose Night')
  await expect(board).toContainText('Incense')
  await click('Lock Outfit')
  await click('Clear unlocked')
  await expect(board).toContainText('Ivory')
  await expect(board).not.toContainText('Incense')
  await click('Undo')
  await board.screenshot({ path: test.info().outputPath('complete.png') })
  await expect(board.locator('.studioPans .lookChip')).toHaveCount(2)
  await click('Edit Makeup')
  await ui('clearLook').click()
  await click('Cancel')
  await expect(board.locator('.lookPick')).toHaveCount(2)
  await ui('beautyTab').click()
  await expect(ui('lookStrip').locator('button')).toHaveCount(1)
  await ui('fashionTab').click()
  await expect(ui('outfitStudio').locator('article')).toHaveCount(1)
  await ui('atelierTab').click()
  await page.reload()
  await ui('atelierTab').click()
  await expect(board).toContainText('Night')
  await expect(board).toContainText('Velvet')
  await expect(board.locator('.hairPortrait')).toHaveCount(1)
  await expect(board.locator('.lookPick')).toHaveCount(2)
  await expect(button('Unlock Outfit')).toBeVisible()
  await page.context().setOffline(true)
  await click('Unlock Outfit')
  await click('Edit Outfit')
  await click('Remove Ivory')
  await ui('fashionTab').click()
  await ui('outfitHome').click()
  await expect(ui('outfitStudio').locator('article')).toHaveCount(1)
  await ui('atelierTab').click()
  await click('Remove Ivory')
  await expect(board).not.toContainText('Ivory')
  await click('Undo')
  await expect(board).toContainText('Ivory')
  for (const width of [320, 390, 850, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
})

test('Atelier starts with a hairstyle alone and keeps unavailable sections optional', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [] } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  const click = (name: string) => board.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await click('Choose Fragrance')
  await expect(board).toContainText('No fragrances available')
  await click('Cancel')
  const emptyLayout = await draftLayout(page)
  await click('Choose Hairstyle')
  await page.locator('#hairGrid button').first().click()
  await expect(board.locator('.hairPortrait')).toHaveCount(1)
  expect(await draftLayout(page)).toEqual(emptyLayout)
  await click('Choose Makeup')
  await expect(page.locator('#studio .stylePreferences')).toBeDisabled()
  await click('Cancel')
  await click('Choose Outfit')
  await expect(page.getByRole('button', { name: 'Style preferences' })).toBeDisabled()
  await click('Cancel')
  await click('Clear look')
  await expect(board.locator('.hairPortrait')).toHaveCount(0)
  await click('Undo')
  await expect(board.locator('.hairPortrait')).toHaveCount(1)
})

test('Studio suggests offline and drops unavailable pieces on sync', async ({ page, context, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect(
    (await put(request, '/library', { data: { rev, items: atelierItems(), hairPrefs: {} } })).ok(),
  ).toBeTruthy()
  await page.goto('/')
  await page.locator('#data').click()
  await page.locator('#enableOffline').click()
  await expect(page.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('#grid')).toContainText('Garden')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  await board.getByRole('button', { name: 'Suggest look' }).click()
  await expect(board).toContainText('Night')
  const current = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev: current.rev, items: [] } })).ok()).toBeTruthy()
  await context.setOffline(false)
  await expect(board).not.toContainText('Night', { timeout: 15000 })
  await board.getByRole('button', { name: 'Suggest look' }).click()
  await expect(board.locator('.hairPortrait')).toHaveCount(1)
  await expect(board).not.toContainText('Night')
})

test('Studio changes makeup in a full look without touching outfit, hairstyle or fragrance', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const items = atelierItems()
  const makeup = ['Lip', 'Blush', 'Eyeliner', 'Highlighter/Illuminator'].flatMap((kind, i) =>
    ['#d48880', '#963e60', '#c19689'].map((c, j) => ({
      kind,
      brand: 'House',
      place: 'Drawer',
      name: kind + i + j,
      photos: [],
      shades: [{ n: 'Tone ' + j, c, f: 'Matte' }],
    })),
  )
  expect(
    (await put(request, '/library', { data: { rev, items: [...items, ...makeup], hairPrefs: {} } })).ok(),
  ).toBeTruthy()
  await page.goto('/')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  await board.getByRole('button', { name: 'Suggest look' }).click()
  const rest = () =>
    board.locator('.studioOutfit,.hair,.fragrance').evaluateAll((nodes) => nodes.map((n) => n.innerHTML))
  const retained = await rest()
  const makeupTiles = board.locator('.studioPans')
  await expect(makeupTiles.locator('button,img')).toHaveCount(0)
  await expect(makeupTiles.locator('.paletteRow').first()).toBeVisible()
  const first = await makeupTiles.innerHTML()
  await board.getByRole('button', { name: 'Reroll Makeup', exact: true }).click()
  await expect.poll(() => makeupTiles.innerHTML()).not.toEqual(first)
  expect(await rest()).toEqual(retained)
  await board.screenshot({ path: test.info().outputPath('full-look.png') })
  await board.getByRole('button', { name: 'Undo' }).click()
  expect(await makeupTiles.innerHTML()).toEqual(first)
})

test('Studio substitutes paired crystal pins for butterfly clips', async ({ page, request }) => {
  const hairPrefs = Object.fromEntries(
    hairCatalogue.filter((h) => h.id !== 25).map((h) => [h.id, ['Unsuitable']]),
  )
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      ...atelierItems().at(-1)!,
      format: 'Bobby pin',
      name: 'Starlight',
      attributes: { Decoration: 'Crystal' },
      quantity: 2,
    },
  ]
  expect((await put(request, '/library', { data: { rev, items, hairPrefs } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  await board.getByRole('button', { name: 'Suggest look' }).click()
  await expect(board.locator('.hair .canvasDetail')).toContainText('Paired side twists')
  await expect(board.locator('.hair .canvasDetail')).toContainText('2 × Starlight')
  await expect(board.getByRole('button', { name: 'Undo' })).toBeEnabled()
})

test('Studio keeps twin tails with plain ties or a matching pair of small scrunchies', async ({
  page,
  request,
}) => {
  const hairPrefs = Object.fromEntries(
    hairCatalogue.filter((h) => h.id !== 23).map((h) => [h.id, ['Unsuitable']]),
  )
  const scrunchie = { ...atelierItems().at(-1)!, format: 'Scrunchie', name: 'Silk pair', size: 'Small' }
  for (const quantity of [1, 2]) {
    const { rev } = await (await request.get('/library')).json()
    const items = [
      { ...scrunchie, quantity },
      { ...scrunchie, name: 'Different single', quantity: 1 },
    ]
    expect((await put(request, '/library', { data: { rev, items, hairPrefs } })).ok()).toBeTruthy()
    await page.goto('/')
    await page.locator('#atelierTab').click()
    const board = page.locator('#atelier')
    await board.getByRole('button', { name: 'Suggest look' }).click()
    await expect(board.locator('.hair .canvasDetail')).toContainText('Twin tails')
    await expect(board.locator('article.studioPiece')).toHaveCount(quantity === 2 ? 1 : 0)
    await expect(board.locator('.hair .canvasDetail')).toContainText(
      quantity === 2 ? '2 × Silk pair' : 'Use a plain elastic on each side.',
    )
    await board.screenshot({ path: test.info().outputPath('twins-' + quantity + '.png') })
    if (quantity === 2) {
      await expect(board.getByRole('button', { name: 'Undo' })).toBeEnabled()
      await board.getByRole('button', { name: 'Undo' }).click()
      await expect(board.locator('.hair .canvasDetail')).toContainText('Use a plain elastic on each side.')
      await expect(board.locator('.hair article.studioPiece')).toHaveCount(0)
      await board.getByRole('button', { name: 'Redo' }).click()
      await expect(board.locator('.hair .canvasDetail')).toContainText('2 × Silk pair')
    }
  }
})

test('set priority keeps a matching pair on reroll and lets it mix when cleared', async ({
  page,
  request,
}) => {
  const { rev } = await (await request.get('/library')).json()
  const base = atelierItems()[2]
  const set = { setId: 'a'.repeat(32), setName: 'Rose set' }
  const items = [
    { ...base, ...set },
    { ...base, ...set, name: 'Petal', kind: 'Bottoms', format: 'Skirt' },
    { ...base, name: 'Denim', kind: 'Bottoms', format: 'Jeans' },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#outfitHome').click()
  const outfit = page.locator('#outfitStudio')
  await outfit.getByRole('button', { name: 'Style preferences' }).click()
  const sets = outfit.getByLabel('Prioritize matching sets')
  const suggest = outfit.getByRole('button', { name: 'Suggest outfit' })
  await sets.check()
  await suggest.click()
  await expect(outfit.getByRole('button', { name: 'Lock Petal', exact: true })).toBeVisible()
  await suggest.click()
  await expect(outfit.getByRole('status')).toContainText('best matching set')
  await sets.uncheck()
  await suggest.click()
  await expect(outfit.getByRole('button', { name: 'Lock Denim', exact: true })).toBeVisible()
  await sets.check()
  await suggest.click()
  await expect(outfit.getByRole('button', { name: 'Lock Petal', exact: true })).toBeVisible()
})

test('hairstyle accessory grid reveals the selected photo and location', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const items = await Promise.all(
    ['#c39099', '#9ab2c2', '#66304b', '#c6c094', '#bda381', ''].map(async (background, i) => {
      const jpeg =
        background &&
        (await sharp({ create: { width: 160, height: 120, channels: 3, background } })
          .jpeg()
          .toBuffer())
      return {
        ...atelierItems().at(-1)!,
        name: 'Bow ' + i,
        place: 'Drawer ' + i,
        quantity: 2,
        photos: jpeg ? [{ position: -1, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }] : [],
      }
    }),
  )
  expect((await put(request, '/library', { data: { rev, items, hairPrefs: {} } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#hairHome').click()
  await page.locator('[data-hair="23"]').click()
  const grid = page.locator('.hairMatches')
  await expect(grid).toHaveCSS('display', 'grid')
  await expect(grid.locator('img')).toHaveCount(5)
  const panel = page.locator('.hairMatchDetails')
  await expect(panel).toHaveCount(0)
  await grid.getByRole('button', { name: /Bow 1/ }).click()
  await expect(panel.locator('.placeTag')).toHaveText('Drawer 1')
  await expect(panel).toContainText('2 needed')
  await expect
    .poll(() => panel.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await page.locator('#hairDialog').screenshot({ path: test.info().outputPath('accessories.png') })
  await grid.getByRole('button', { name: /Bow 5/ }).click()
  await expect(panel.locator('.placeTag')).toHaveText('Drawer 5')
  await expect(panel.locator('img')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Hide details' }).click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('#hairDialog')).toBeVisible()
})

test('Studio fits wardrobe photos and keeps the complete hairstyle portrait', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const fixture = async (width: number, height: number) => {
    const jpeg = await sharp({ create: { width, height, channels: 3, background: '#844259' } })
      .jpeg()
      .toBuffer()
    return [{ position: -1, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }]
  }
  const items = [
    { ...atelierItems()[2], photos: await fixture(120, 300) },
    { ...atelierItems()[1], photos: await fixture(160, 240) },
    { ...atelierItems().at(-1)!, photos: await fixture(300, 120) },
  ]
  const hairPrefs = Object.fromEntries(
    hairCatalogue.filter((h) => h.id !== 12).map((h) => [h.id, ['Unsuitable']]),
  )
  expect(
    (await put(request, '/library', { data: { rev, lookbook: [], items, hairPrefs } })).ok(),
  ).toBeTruthy()
  await page.goto('/')
  await page.locator('#atelierTab').click()
  const board = page.locator('#atelier')
  await board.getByRole('button', { name: 'Suggest look' }).click()
  for (const photo of [board.locator('.hairPortrait'), board.locator('.fragrance img')]) {
    await expect(photo).toHaveCSS('border-radius', '10px')
    await expect(photo).not.toHaveCSS('box-shadow', 'none')
  }
  const bottle = board.locator('.fragrance img')
  await expect
    .poll(() =>
      bottle.evaluate((img: HTMLImageElement) => {
        const { width, height } = img.getBoundingClientRect()
        return Math.abs(width - (height * img.naturalWidth) / img.naturalHeight)
      }),
    )
    .toBeLessThan(1)
  await expect(board.locator('.hairPortrait')).toHaveCSS('aspect-ratio', '4 / 5')
  await board.screenshot({ path: test.info().outputPath('frames.png') })
  for (const section of ['.studioOutfit', '.hair']) {
    const img = board.locator(section + ' .art img')
    await expect(img).toHaveCSS('object-fit', 'cover')
    await expect(img).toHaveCSS('object-position', '50% 50%')
    await expect
      .poll(() =>
        img.evaluate((el) => {
          const box = el.parentElement!.getBoundingClientRect()
          const photo = el.getBoundingClientRect()
          return Math.abs(photo.width - box.width) < 1 && Math.abs(photo.height - box.height) < 1
        }),
      )
      .toBeTruthy()
  }
  const viewport = page.viewportSize()!
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(board.locator('.studioOutfit .art img')).not.toHaveCSS('transform', 'none')
  await expect(board.locator('.hair .art img')).toHaveCSS('transform', 'none')
  await page.setViewportSize(viewport)
  await board.getByRole('button', { name: 'Save look' }).click()
  await page.locator('#lookbook').click()
  const photos = page.locator('.savedPhotos')
  await expect(photos.locator('img')).toHaveCount(3)
  await expect(photos.locator('.hairPortrait')).toBeVisible()
  for (const photo of await photos.locator('img, .hairPortrait').all()) {
    const box = (await photo.boundingBox())!
    expect(Math.abs(box.width * 1.25 - box.height)).toBeLessThan(1)
  }
  for (const img of await photos.locator('img').all()) {
    await expect(img).toHaveCSS('object-fit', 'cover')
  }
  await photos.screenshot({ path: test.info().outputPath('lookbook.png') })
})

test('duplicate an item without photos or colours', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const jpeg = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#784f5b' } })
    .jpeg()
    .toBuffer()
  const source = {
    brand: 'Studio',
    name: 'Velvet',
    place: 'Drawer',
    kind: 'Blush',
    format: 'Cream',
    detail: 'Intense',
    colourLabel: 'Rose',
    backupCount: 2,
    photos: [{ position: 0, src: 'data:image/jpeg;base64,' + jpeg.toString('base64') }],
    shades: [{ c: '#784f5b', n: 'Rose', f: 'Matte' }],
  }
  expect(
    (await put(request, '/library', { data: { rev, items: [source], hairPrefs: {} } })).ok(),
  ).toBeTruthy()
  await page.goto('/')
  await page.locator('#grid .card').first().click()
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click()
  await expect(page.locator('#heading')).toHaveText('New product')
  for (const key of ['colourLabel', 'detail', 'backupCount'])
    await expect(page.locator('#' + key)).toHaveValue('')
  await page.locator('#colourless').check()
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const { items } = await (await request.get('/library')).json()
  expect(items).toHaveLength(2)
  expect(items[0]).toMatchObject({
    name: 'Velvet',
    brand: 'Studio',
    place: 'Drawer',
    format: 'Cream',
    photos: [],
    shades: [],
  })
  expect(items[0].uid).not.toBe(items[1].uid)
  expect(items[1]).toMatchObject({
    colourLabel: 'Rose',
    detail: 'Intense',
    backupCount: 2,
    shades: source.shades,
  })
  expect(items[1].photos).toHaveLength(1)
})

test('quick entry carries filters and separates variants from new items', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      brand: 'Studio',
      series: 'Night',
      name: 'First',
      place: 'Shelf',
      kind: 'False eyelashes',
      photos: [],
      shades: [],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  const ui = (id: string) => page.locator('#' + id)
  await expect(ui('add')).toBeEnabled()
  if (!(await ui('category').isVisible())) await ui('filterToggle').click()
  for (const [id, label] of Object.entries({
    category: 'False eyelashes',
    brandFilter: 'Studio',
    seriesFilter: 'Night',
    placeFilter: 'Shelf',
  }))
    await ui(id).selectOption({ label })
  await ui('add').click()
  for (const [id, v] of Object.entries({
    kind: 'False eyelashes',
    brand: 'Studio',
    series: 'Night',
    place: 'Shelf',
  }))
    await expect(ui(id)).toHaveValue(v)
  await ui('name').fill('Flutter')
  await ui('format').selectOption('Half lashes')
  await ui('colourLabel').fill('Black')
  await ui('stock').locator('summary').click()
  await ui('backupCount').fill('2')
  await page.route('**/library', (route) =>
    route.request().method() === 'PUT' ? route.fulfill({ status: 409 }) : route.continue(),
  )
  page.once('dialog', (dialog) => dialog.accept())
  await ui('variant').click()
  await expect(ui('state')).toContainText('changed')
  await expect(ui('colourLabel')).toHaveValue('Black')
  await page.unroute('**/library')
  await ui('variant').click()
  await expect(ui('colourLabel')).toHaveValue('')
  await expect(ui('backupCount')).toHaveValue('')
  await expect(ui('name')).toHaveValue('Flutter')
  await ui('colourLabel').fill('Brown')
  await ui('another').click()
  await expect(ui('name')).toHaveValue('')
  await expect(ui('format')).toHaveValue('Half lashes')
  await expect(ui('brand')).toHaveValue('Studio')
  expect((await (await request.get('/library')).json()).items).toHaveLength(3)
})

test('quick entry suggests details and restocks the original', async ({ page, request }, info) => {
  const { rev } = await (await request.get('/library')).json()
  const items = [
    {
      brand: 'Studio',
      series: 'Night',
      name: 'Flutter',
      place: 'Shelf',
      kind: 'False eyelashes',
      format: 'Half lashes',
      colourLabel: 'Black',
      photos: [],
      shades: [],
    },
  ]
  expect((await put(request, '/library', { data: { rev, items } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#add').click()
  await page.getByRole('group', { name: 'Recent brands' }).getByText('Studio').click()
  await page.locator('#name').fill('Flutter')
  await page.locator('#name').press('Escape')
  await page.getByText('Use these details').click()
  await expect(page.locator('#format')).toHaveValue('Half lashes')
  await expect(page.locator('#place')).toHaveValue('Shelf')
  await expect(page.locator('#colourLabel')).toHaveValue('')
  await page.locator('#colourLabel').fill('Black')
  await page.locator('#colourLabel').blur()
  await expect(page.getByText('Possible duplicate')).toBeVisible()
  await page.screenshot({ path: info.outputPath('entry.png') })
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByText('+ Backup', { exact: true }).click()
  await expect(page.locator('#editor')).toBeHidden()
  const saved = (await (await request.get('/library')).json()).items
  expect(saved).toHaveLength(1)
  expect(saved[0].backupCount).toBe(1)
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#itemSize').fill('M')
  await page.locator('#material').fill('Cotton')
  await page.locator('#material').press('Enter')
  await page.locator('#name').fill('Tee')
  await page.locator('#variant').click()
  await expect(page.getByText('Reset all')).toBeVisible()
  await expect(page.locator('#name')).toHaveValue('Tee')
  await expect(page.locator('.materialTags')).toContainText('Cotton')
  await page.locator('#another').click()
  await expect(page.locator('#name')).toHaveValue('')
  await expect(page.locator('#itemSize')).toHaveValue('M')
  await expect(page.locator('.materialTags')).toHaveCount(0)
})

test('photo suggestions ignore the border and review pans before adding', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [] } })).ok()).toBeTruthy()
  const buffer = await sharp(
    Buffer.from(
      '<svg width="400" height="300"><rect width="400" height="300" fill="white"/><rect x="55" y="80" width="130" height="140" fill="#153970"/><rect x="230" y="90" width="100" height="110" fill="#be2355"/></svg>',
    ),
  )
    .png()
    .toBuffer()
  const file = { name: 'two.png', mimeType: 'image/png', buffer }
  await page.goto('/')
  await page.locator('#add').click()
  await page.locator('#kind').selectOption('Eyeshadow')
  await page.locator('#format').selectOption('Palette')
  await page.locator('#inside').setInputFiles(file)
  await expect(page.locator('#autoPans')).toContainText('Review detected pans')
  await page.locator('#autoPans').click()
  await expect(page.locator('#entries .entry')).toHaveCount(0)
  await page.locator('#scanFinish').selectOption('Matte')
  await page.locator('#acceptPans').click()
  await expect(page.locator('#entries .entry')).toHaveCount(2)
  await page.locator('#editor .editorHeader button').last().click()
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#outside').setInputFiles(file)
  await expect(page.locator('.photoSuggestions i')).toHaveCount(2)
  await expect(page.locator('#colourPicks .fabricSwatch')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add all', exact: true }).click()
  await expect(page.locator('#colourPicks .fabricSwatch')).toHaveCount(2)
  await expect(page.locator('.sampleRing')).toHaveCount(2)
})

test('photo batch groups, pauses, survives a conflict and advances after save', async ({
  page,
  request,
}, info) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [] } })).ok()).toBeTruthy()
  const files = await Promise.all(
    ['#112244', '#ab4556', '#885533', '#223344'].map(async (background, i) => ({
      name: i + '.jpg',
      mimeType: 'image/jpeg',
      buffer: await sharp({ create: { width: 250, height: 200, channels: 3, background } })
        .jpeg()
        .toBuffer(),
    })),
  )
  await page.goto('/')
  const ui = (id: string) => page.locator('#' + id)
  await ui('add').click()
  await ui('kind').selectOption('False eyelashes')
  await ui('brand').fill('Studio')
  await ui('place').fill('Shelf')
  await ui('batchFiles').setInputFiles(files)
  await page.getByText('Use as cover').click()
  await page.getByText('Group next · 1.jpg').click()
  await expect(page.locator('.batchPanel')).toContainText('Photo 1–2 of 4')
  await page.screenshot({ path: info.outputPath('batch.png') })
  await page.locator('.photoSuggestions button').first().click()
  await ui('name').fill('Flutter')
  await page.getByText('Keep product details for variants').click()
  await page.route('**/library', (route) =>
    route.request().method() === 'PUT' ? route.fulfill({ status: 409 }) : route.continue(),
  )
  page.once('dialog', (dialog) => dialog.accept())
  await ui('save').click()
  await expect(ui('state')).toContainText('changed')
  await page.unroute('**/library')
  await page.locator('#editor .editorHeader button').last().click()
  await ui('add').click()
  await page.getByText('Resume photo batch').click()
  await expect(page.locator('.batchPanel')).toContainText('Photo 1–2 of 4')
  await expect(page.locator('#entries .entry')).toHaveCount(1)
  await ui('name').press('Control+Enter')
  await expect(page.locator('.batchPanel')).toContainText('Photo 3 of 4')
  await expect(ui('name')).toHaveValue('Flutter')
  await expect(ui('place')).toHaveValue('Shelf')
  await expect(ui('brand')).toHaveValue('Studio')
  await expect(page.locator('#entries .entry')).toHaveCount(0)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(ui('save')).toHaveText('Save & finish')
  await ui('name').fill('Last')
  await ui('save').click()
  await expect(ui('editor')).toBeHidden()
  const saved = (await (await request.get('/library')).json()).items
  expect(saved).toHaveLength(2)
  expect(saved[1].photos).toHaveLength(2)
  expect(saved[1].shades).toHaveLength(1)
  expect(saved[0].name).toBe('Last')
  expect(saved[0].photos).toHaveLength(1)
})

test('photo batch skips an unreadable file and saves wardrobe samples', async ({ page, request }) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [] } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const buffer = await sharp({ create: { width: 160, height: 120, channels: 3, background: '#a83242' } })
    .jpeg()
    .toBuffer()
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('#batchFiles').setInputFiles([
    { name: 'bad.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('bad') },
    { name: 'tee.jpg', mimeType: 'image/jpeg', buffer },
  ])
  await expect(page.getByText('Retry photo')).toBeVisible()
  await expect(page.locator('#save')).toBeDisabled()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Review photo' }).click()
  await page.locator('.photoSuggestions button').first().click()
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  const { items } = await (await request.get('/library')).json()
  expect(items).toHaveLength(1)
  expect(items[0].colours).toHaveLength(1)
  expect(items[0].colourSamples[0].tier).toBe(-1)
})

test('label reader recognises a local photo and previews pasted details', async ({ page }) => {
  await page.goto('/')
  await page.locator('#add').click()
  await page.locator('.labelReader summary').click()
  const buffer = await sharp(
    Buffer.from(
      '<svg width="900" height="360"><rect width="100%" height="100%" fill="white"/><text x="60" y="135" font-size="80" font-family="Arial">Brand: Studio</text><text x="60" y="255" font-size="80" font-family="Arial">Name: Rose</text></svg>',
    ),
  )
    .png()
    .toBuffer()
  await page.locator('#labelFile').setInputFiles({ name: 'label.png', mimeType: 'image/png', buffer })
  await expect(page.locator('.labelReader textarea')).toHaveValue(/Studio/i, { timeout: 20000 })
  await expect(page.locator('#brand')).toHaveValue('')
  await page.getByText('Apply selected fields').click()
  await expect(page.locator('#brand')).toHaveValue(/Studio/i)
  await page.locator('#editor .editorHeader button').last().click()
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('.labelReader summary').click()
  await page
    .locator('.labelReader textarea')
    .fill('UNIQLO\nMerino Crew Neck Sweater\nColor: 09 BLACK\nSize: M\n100% Wool')
  await page.getByText('Apply selected fields').click()
  await expect(page.locator('#brand')).toHaveValue('UNIQLO')
  await expect(page.locator('#format')).toHaveValue('Sweater')
  await expect(page.locator('#itemSize')).toHaveValue('M')
  await expect(page.locator('#colourLabel')).toHaveValue('09 BLACK')
  await expect(page.locator('.materialTags')).toContainText(/wool/i)
})

test('shared inbox syncs an unfinished photo, protects conflicts and finishes once', async ({
  page,
  request,
  browser,
}, info) => {
  const get = async () => (await request.get('/library')).json()
  const { rev } = await get()
  expect((await put(request, '/library', { data: { rev, items: [], inbox: [] } })).ok()).toBeTruthy()
  const other = await browser.newPage()
  try {
    await other.goto('/')
    await expect(other.locator('#add')).toBeEnabled()
    await page.goto('/')
    await page.locator('#add').click()
    await page.locator('#kind').selectOption('Lip')
    await page.locator('#name').fill('Unfinished rose')
    const buffer = await sharp({ create: { width: 210, height: 160, channels: 3, background: '#ad5577' } })
      .jpeg()
      .toBuffer()
    await page.locator('#inside').setInputFiles({ name: 'rose.jpg', mimeType: 'image/jpeg', buffer })
    await page.getByText('Save to inbox').click()
    await expect(page.locator('#editor')).toBeHidden()
    await expect(page.locator('#grid')).not.toContainText('Unfinished rose')
    const initial = await get()
    expect(initial.items).toHaveLength(0)
    expect(initial.inbox).toHaveLength(1)
    const draft = initial.inbox[0]
    expect(draft.colourless).toBeUndefined()
    const backup = readBackup(await (await request.get('/export')).json())
    const bytes = Buffer.from(backup.inbox![0].photos[0].src.slice(23), 'base64')
    expect(await (await request.get(draft.photos[0].src)).body()).toEqual(bytes)
    await expect(other.locator('#inbox summary')).toBeVisible({ timeout: 12000 })
    for (const tab of [page, other]) {
      await tab.locator('#inbox summary').click()
      await tab.locator('#inbox button').first().click()
    }
    await page.locator('#brand').fill('Studio')
    await page.getByText('Update draft').click()
    await expect(page.locator('#editor')).toBeHidden()
    await other.locator('#brand').fill('Stale')
    other.once('dialog', (dialog) => dialog.accept())
    await other.getByText('Update draft').click()
    await expect(other.locator('#state')).toContainText('changed')
    await expect(other.locator('#brand')).toHaveValue('Stale')
    await other.locator('#editor .editorHeader button').last().click()
    await expect(other.locator('#inbox button')).toContainText('Studio', { timeout: 12000 })
    await other.locator('#inbox button').click()
    await other.locator('.photoSuggestions button').first().click()
    await other.getByText('Finish item', { exact: true }).click()
    await expect(other.locator('#editor')).toBeHidden()
    const done = await get()
    expect(done.inbox).toHaveLength(0)
    expect(done.items).toHaveLength(1)
    expect(done.items[0].uid).toBe(draft.uid)
    expect(done.items[0].photos).toEqual(draft.photos)
    expect(done.items[0].shades).toHaveLength(1)
    expect((await put(request, '/library', { data: { rev: done.rev, ...backup } })).ok()).toBeTruthy()
    await page.reload()
    await page.locator('#inbox summary').click()
    await expect(page.locator('#inbox button')).toContainText('Unfinished rose')
    await page.screenshot({ path: info.outputPath('inbox.png') })
    await page.locator('#inbox button').click()
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByText('Delete draft').click()
    await expect(page.locator('#inbox')).toHaveCount(0)
    expect((await get()).items).toHaveLength(0)
  } finally {
    await other.close()
  }
})

test('fashion inbox stays available offline and batch capture survives reconnect', async ({
  page,
  request,
  context,
}) => {
  const { rev } = await (await request.get('/library')).json()
  expect((await put(request, '/library', { data: { rev, items: [], inbox: [] } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#brand').fill('Atelier')
  const files = await Promise.all(
    ['#824566', '#693122'].map(async (background, i) => ({
      name: i + '.jpg',
      mimeType: 'image/jpeg',
      buffer: await sharp({ create: { width: 160, height: 190, channels: 3, background } })
        .jpeg()
        .toBuffer(),
    })),
  )
  await page.locator('#batchFiles').setInputFiles(files)
  await page.getByText('Inbox & next').click()
  await expect(page.locator('.batchPanel')).toContainText('Photo 2 of 2')
  await page.getByText('Inbox & next').click()
  await expect(page.locator('#editor')).toBeHidden()
  await expect(page.locator('#inbox button')).toHaveCount(2)
  await page.locator('#data').click()
  await page.locator('#enableOffline').click()
  await expect(page.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#inbox summary').click()
  await expect
    .poll(() =>
      page
        .locator('#inbox img')
        .evaluateAll((images) => images.filter((img) => (img as HTMLImageElement).naturalWidth > 0).length),
    )
    .toBe(2)
  await page.locator('#inbox button').first().click()
  await expect(page.locator('#brand')).toBeDisabled()
  await expect(page.locator('#save')).toBeHidden()
  await page.locator('#editor .editorHeader button').last().click()
  await context.setOffline(false)
  await expect(page.locator('#add')).toBeVisible({ timeout: 12000 })
  await page.locator('#inbox button').first().click()
  await page.locator('#save').click()
  await expect(page.locator('#inbox button')).toHaveCount(1)
  const data = await (await request.get('/library')).json()
  expect(data.items).toHaveLength(1)
  expect(data.inbox).toHaveLength(1)
  expect(
    (await put(request, '/library', { data: { rev: data.rev, items: [], inbox: [] } })).ok(),
  ).toBeTruthy()
})

test('Shortcut pairs, submits a report once, syncs and revokes access', async ({ page, request }, info) => {
  const get = async () => (await request.get('/library')).json()
  const { rev } = await get()
  expect((await put(request, '/library', { data: { rev, items: [], inbox: [] } })).ok()).toBeTruthy()
  await page.goto('/')
  await page.locator('#data').click()
  await page.locator('.shortcutSetup summary').click()
  await page.getByText('Generate code').click()
  const code = await page.locator('.shortcutSetup output').innerText()
  await page.getByLabel('Pairing code').fill(code)
  await page.getByText('Pair Shortcut', { exact: true }).click()
  const authorization = await page.getByLabel('Authorization', { exact: true }).inputValue()
  expect(authorization.startsWith('Bearer ')).toBeTruthy()
  await page.screenshot({ path: info.outputPath('paired.png') })
  await page.locator('#back').getByText('Close').click()
  const photo = (
    await sharp({ create: { width: 240, height: 120, channels: 3, background: '#b74362' } })
      .jpeg()
      .toBuffer()
  ).toString('base64')
  const report =
    'ORIGINAL TEXT\nROUGE COCO BLOOM\n144\nUNEXPECTED\nCHANEL\nENGLISH TRANSLATION\nChannel\nFINAL JSON\n' +
    JSON.stringify({
      product_name: 'Rouge Coco Bloom',
      brand: 'Chanel',
      product_type: 'lipstick',
      series: 'Unexpected',
    })
  const send = (data: object = { photo, report }, token = authorization) =>
    request.post('/api/capture', { headers: { authorization: token }, data })
  expect((await send({ photo, report }, 'Bearer wrong')).status()).toBe(401)
  expect((await send({ photo: 'invalid', report })).status()).toBe(400)
  expect((await send({ photo, report: 'missing' })).status()).toBe(400)
  const pair = await get()
  expect(
    (
      await request.put('/shortcut/pair', {
        data: { code },
        headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': pair.generation },
      })
    ).status(),
  ).toBe(403)
  const replies = await Promise.all([send(), send()])
  expect(replies.map((r) => r.status())).toEqual([200, 200])
  const latest = await get()
  expect(latest.rev).toBe(pair.rev + 1)
  expect(latest.items).toHaveLength(0)
  expect(latest.inbox).toHaveLength(1)
  await expect(page.locator('#inbox summary')).toBeVisible({ timeout: 12000 })
  await page.locator('#inbox summary').click()
  await page.locator('#inbox button').click()
  await expect(page.locator('#colourLabel')).toHaveValue('144 Unexpected')
  await expect(page.locator('#series')).toHaveValue('')
  await expect(page.locator('#format')).toHaveValue('Lipstick')
  await page.locator('.captureReport summary').click()
  await expect(page.locator('.captureReport pre')).toHaveText(report)
  await page
    .locator('#inside')
    .setInputFiles({ name: 'swatch.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(photo, 'base64') })
  await page.locator('.photoSuggestions button').first().click()
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  expect((await get()).items[0].capture.report).toBe(report)
  expect((await (await send()).json()).message).toContain('Already received')
  expect((await get()).inbox).toHaveLength(0)
  await page.locator('#data').click()
  await page.locator('.shortcutSetup summary').click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Revoke access', exact: true }).click()
  await expect(page.getByText('Shortcut uploads disabled.')).toBeVisible()
  expect((await send()).status()).toBe(401)
})
