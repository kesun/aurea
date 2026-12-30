import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { createRequire } from 'node:module'

const { fixture } = createRequire(import.meta.url)('../../card-test.cjs')

test('wardrobe swatches have separate single-tap controls', async ({ page }) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const swatches = page.locator('.fabricSwatch')
  const add = page.getByRole('button', { name: 'Add colour', exact: true })
  for (const colour of ['#ab5577', '#214044', '#faf0d7', '#716cb0', '#dfa575']) {
    await add.click()
    await swatches.last().locator('input').fill(colour)
  }
  await expect(swatches).toHaveCount(5)
  await expect(add).toHaveCount(0)
  await page.getByRole('button', { name: 'Select colour 2' }).click()
  await expect(swatches.nth(1).locator('[aria-pressed]')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Remove colour 3' }).click()
  await expect(swatches).toHaveCount(4)
  const desktopHover = await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)
  const frame = swatches.nth(2)
  const sample = frame.locator('input')
  await page.mouse.move(0, 0)
  const shadow = await frame.evaluate((el) => getComputedStyle(el).boxShadow)
  await sample.hover()
  if (desktopHover) {
    await expect(frame).not.toHaveCSS('box-shadow', shadow)
    const glow = await frame.evaluate((el) => getComputedStyle(el).boxShadow)
    await frame.hover({ position: { x: 2, y: 35 } })
    await expect(frame).toHaveCSS('box-shadow', glow)
    for (const control of await frame.locator('button').all()) {
      await control.hover()
      await expect(frame).toHaveCSS('box-shadow', glow)
    }
    const sheen = () => frame.evaluate((el) => getComputedStyle(el, '::before').animationName)
    await expect.poll(sheen).toBe('none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(sheen).toBe('panSheen')
    await page.mouse.move(0, 0)
    await expect.poll(sheen).toBe('none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(sample).toHaveValue('#716cb0')
  } else {
    await expect(frame).toHaveCSS('box-shadow', shadow)
  }
  for (const button of await swatches.first().locator('button').all()) {
    const lettering = button.locator('span')
    const initial = await lettering.evaluate((el) => getComputedStyle(el).color)
    await button.hover()
    await expect(lettering).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    if (desktopHover) {
      await expect(lettering).not.toHaveCSS('color', initial)
    }
    await expect(button).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)')
    await page.mouse.down()
    await expect(button).toHaveCSS('box-shadow', 'none')
    await expect(button).toHaveCSS('translate', 'none')
    await page.mouse.move(0, 0)
    await page.mouse.up()
    await button.hover()
    await expect(button).toHaveCSS('box-shadow', 'none')
    expect(await button.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none')
    const target = await button.boundingBox()
    const colour = await swatches.first().locator('input').boundingBox()
    expect(colour!.y + colour!.height).toBeLessThanOrEqual(target!.y)
  }
  await expect(page.locator('#colourPicks strong')).toHaveText('Colour swatches (4)')
  const well = swatches.first().locator('input')
  await expect(well).toHaveCSS('width', '68px')
  await expect(well).toHaveCSS('height', '68px')
  await expect(well).toHaveCSS('border-radius', '4px')
  await expect(swatches.nth(1).locator('[aria-pressed]')).toHaveAttribute('aria-pressed', 'true')
  await expect(swatches.nth(2).locator('input')).toHaveValue('#716cb0')
  const edit = page.locator('[aria-label="Edit colour 1"]')
  await edit.fill('#b41122')
  await expect(edit).toHaveValue('#b41122')
  await edit.click()
  await expect(swatches.first().locator('[aria-pressed]')).toHaveAttribute('aria-pressed', 'true')
})

test('narrow wardrobe swatches keep touch targets separate and keyboard focus in the group', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const add = page.locator('#newColour')
  const inputs = page.locator('.fabricSwatch input')
  await add.press('Enter')
  await expect(inputs.first()).toBeFocused()
  for (let i = 1; i < 5; i++) await add.click()
  await expect(inputs).toHaveCount(5)
  await page.locator('#colourPicks').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect
    .poll(() =>
      inputs.evaluateAll((nodes) =>
        nodes.every((input) => {
          const rect = input.getBoundingClientRect()
          return (
            rect.left >= 0 &&
            rect.right <= window.innerWidth &&
            document.elementFromPoint(rect.x + rect.width / 2, rect.y + 10) === input
          )
        }),
      ),
    )
    .toBe(true)
  await page.getByRole('button', { name: 'Select colour 4' }).press('Space')
  await page.getByRole('button', { name: 'Remove colour 2' }).press('Enter')
  await expect(inputs.nth(1)).toBeFocused()
  await expect(page.getByRole('button', { name: 'Select colour 3' })).toHaveAttribute('aria-pressed', 'true')
  for (let i = 4; i > 0; i--) await page.getByRole('button', { name: 'Remove colour ' + i }).press('Enter')
  await expect(add).toBeFocused()
})

test('sampling and switching photos keep the editor in place', async ({ page }) => {
  await page.goto('/')
  // The editor must stay put even when the browser does not anchor scroll positions.
  await page.addStyleTag({ content: '#editorBody {overflow-anchor:none}' })
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const photo = page.locator('#photo')
  const scroll = () => page.locator('#editorBody').evaluate((el) => el.scrollTop)
  for (const width of [600, 650]) {
    const buffer = await sharp({ create: { width, height: 1200, channels: 3, background: '#b95e71' } })
      .jpeg()
      .toBuffer()
    await page.locator('#inside').setInputFiles({ name: 'item.jpg', mimeType: 'image/jpeg', buffer })
    await expect(photo).toHaveJSProperty('width', width)
  }
  const first = page.locator('#tiers button').first()
  await first.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  const before = await scroll()
  expect(before).toBeGreaterThan(100)
  await first.click()
  await expect(photo).toHaveJSProperty('width', 600)
  expect.soft(await scroll()).toBeCloseTo(before, 0)
  await photo.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  const top = async () => (await photo.boundingBox())!.y
  const y = await top()
  await photo.click({ position: { x: 80, y: 110 } })
  await expect(page.locator('#area')).toBeVisible()
  expect(await top()).toBeCloseTo(y, 0)
})

test('Lumina swatch photos keep their own calibration and wardrobe palette', async ({ page, request }) => {
  const name = 'Swatch test ' + test.info().project.name
  const card = await sharp(fixture(), { raw: { width: 1400, height: 1050, channels: 4 } })
    .composite([
      {
        input: { create: { width: 800, height: 1050, channels: 3, background: '#b37569' } },
        left: 0,
        top: 0,
      },
    ])
    .jpeg()
    .toBuffer()
  const plain = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#afaaa1' } })
    .jpeg()
    .toBuffer()
  const upload = (id: string, buffer: Buffer) =>
    page.locator(id).setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer })
  const photo = page.locator('#photo')
  const palette = page.locator('#colourPicks input')
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#name').fill(name)
  await upload('#outside', plain)
  await expect(photo).toBeVisible()
  await expect(page.locator('#insideAdd')).toContainText('+ Swatch')
  await upload('#inside', card)
  await expect(page.locator('#wbInfo')).toContainText('Lumina preview')
  await page.locator('#wbApply').click()
  await photo.click({ position: { x: 50, y: 75 } })
  const balanced = await palette.first().inputValue()
  await upload('#inside', plain)
  await expect(page.locator('#wbInfo')).toContainText('not detected')
  await page.locator('#wbStart').click()
  await photo.click()
  await page.locator('#wbApply').click()
  await photo.click()
  await expect(palette).toHaveCount(2)
  const second = await palette.last().inputValue()
  const save = async () => {
    await page.locator('#save').click()
    await expect(page.locator('#editor')).toBeHidden()
    return (await (await request.get('/library')).json()).items.find((p: { name: string }) => p.name === name)
  }
  const item = await save()
  expect(item.shades).toEqual([])
  expect(item.colours).toEqual([balanced, second])
  expect(item.photos).toMatchObject([
    { position: -1 },
    { position: 0, whiteRef: expect.any(String) },
    { position: 1, whiteRef: expect.any(String) },
  ])
  expect(item.colourSamples[0].raw).not.toBe(balanced)
  await page.locator('#data').click()
  await page.locator('#enableOffline').click()
  await expect(page.locator('#copyStatus')).toContainText('Synced', { timeout: 15000 })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#grid').getByText(name).first().click()
  await expect(photo).toBeVisible()
  await expect(page.locator('#wbApply')).toBeHidden()
  await expect(page.locator('#newColour')).toHaveCount(0)
  await expect(page.locator('.fabricSwatch input')).toHaveCount(2)
  await expect(page.locator('.fabricSwatch input').first()).toBeDisabled()
  await expect(page.locator('.fabricSwatch button:not([aria-pressed])')).toHaveCount(0)
  await expect(page.locator('#photo')).toHaveJSProperty('width', 1400)
  await page.getByRole('button', { name: 'Swatch 2', exact: true }).click()
  await expect(photo).toHaveJSProperty('width', 300)
  await page.context().setOffline(false)
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#grid').getByText(name).first().click()
  await expect(page.locator('#tiers button[aria-pressed]')).toHaveText(['Item', 'Swatch 1', 'Swatch 2'])
  await page.locator('#wbClear').click()
  await expect(palette.first()).toHaveValue(item.colourSamples[0].raw)
  await expect(palette.last()).toHaveValue(second)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Remove swatch 1' }).click()
  await expect(page.locator('#tiers .photoX')).toHaveCount(1)
  const updated = await save()
  expect(updated.photos).toEqual([item.photos[0], { ...item.photos[2], position: 0 }])
  expect(updated.colourSamples).toEqual([null, { ...item.colourSamples[1], tier: 0 }])
  expect(updated.colours).toEqual([item.colourSamples[0].raw, second])
})

test('full-width wardrobe photos support colour picking and removal', async ({ page }) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const buffer = await sharp({ create: { width: 150, height: 500, channels: 3, background: 'black' } })
    .extend({ right: 150, background: 'white' })
    .jpeg()
    .toBuffer()
  await page.locator('#outside').setInputFiles({ name: 'item.jpg', mimeType: 'image/jpeg', buffer })
  const photo = page.locator('#photo')
  const remove = page.getByRole('button', { name: 'Remove item photo' })
  await expect(photo).toHaveJSProperty('width', 300)
  await photo.scrollIntoViewIfNeeded()
  const hint = (await page.getByText(/Tap the photo to add/).boundingBox())!
  const image = (await photo.boundingBox())!
  const button = (await remove.boundingBox())!
  const panel = (await page.locator('#productPhotos').boundingBox())!
  expect(image.width).toBeCloseTo(panel.width, 0)
  expect(image.height / image.width).toBeCloseTo(500 / 300, 2)
  expect(button.y).toBeGreaterThanOrEqual(hint.y + hint.height)
  expect(button.y - image.y).toBeCloseTo(5, 0)
  expect(image.x + image.width - button.x - button.width).toBeCloseTo(5, 0)
  await photo.click({ position: { x: 15, y: 100 } })
  await expect(page.locator('#colourPicks input').first()).toHaveValue('#000000')
  await photo.click({ position: { x: image.width - 15, y: 100 } })
  await expect(page.locator('#colourPicks input').last()).toHaveValue('#ffffff')
  await remove.click()
  await expect(photo).toBeHidden()
})

test('wardrobe samples retain area, pixel choice and manual edits', async ({ page }) => {
  const name = 'Two-tone fabric ' + test.info().project.name
  const buffer = await sharp({ create: { width: 600, height: 600, channels: 3, background: '#713458' } })
    .composite([
      {
        input: { create: { width: 16, height: 16, channels: 3, background: '#7bcadb' } },
        left: 292,
        top: 292,
      },
    ])
    .jpeg()
    .toBuffer()
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#name').fill(name)
  await expect(page.locator('#styleEditor #colourPicks')).toHaveCount(0)
  await page.locator('#outside').setInputFiles({ name: 'fabric.jpg', mimeType: 'image/jpeg', buffer })
  const photo = page.locator('#photo')
  await expect(photo).toHaveJSProperty('width', 600)
  await photo.click()
  const picker = page.locator('#area')
  const colours = page.locator('#colourPicks input')
  for (const size of ['0.015', '0.038', '0.075']) await picker.selectOption(size)
  await page.locator('#balanced').click()
  const balanced = await colours.first().inputValue()
  await page.locator('#direct').click()
  const direct = await colours.first().inputValue()
  expect(direct).not.toBe(balanced)
  await photo.click({ position: { x: 45, y: 65 } })
  const rings = page.locator('.sampleRing')
  await expect(rings).toHaveText(['1', '2'])
  await expect(page.locator('.sampleRing.selected')).toHaveText('2')
  await picker.selectOption('0.015')
  await photo.click({ position: { x: 45, y: 65 } })
  await expect(rings).toHaveCount(2)
  await colours.last().fill('#194368')
  await page.getByRole('button', { name: 'Select colour 1' }).click()
  await expect(picker).toHaveValue('0.075')
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#grid').getByText(name).first().click()
  await expect(picker).toHaveValue('0.075')
  await expect(page.locator('#direct')).toHaveAttribute('aria-pressed', 'true')
  await expect(rings).toHaveCount(2)
  await expect(page.locator('.sampleRing.selected')).toHaveText('1')
  const frame = (await photo.boundingBox())!
  const ring = (await rings.first().boundingBox())!
  expect(Math.abs(ring.x + ring.width / 2 - frame.x - frame.width / 2)).toBeLessThan(2)
  expect(Math.abs(ring.y + ring.height / 2 - frame.y - frame.height / 2)).toBeLessThan(2)
  expect(ring.width / frame.width).toBeCloseTo(0.15, 2)
  await expect(colours.first()).toHaveValue(direct)
  await expect(colours.last()).toHaveValue('#194368')
})

test('card rotation survives reload and resets for a replacement photo', async ({ page }) => {
  const name = 'Rotated coat ' + test.info().project.name
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#name').fill(name)
  async function upload(background: string) {
    const buffer = await sharp({ create: { width: 200, height: 400, channels: 3, background } })
      .extend({ top: 100, background: 'white' })
      .jpeg()
      .toBuffer()
    await page.locator('#outside').setInputFiles({ name: 'coat.jpg', mimeType: 'image/jpeg', buffer })
  }
  await upload('navy')
  await expect(page.locator('#photo')).toHaveJSProperty('width', 200)
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  await page.locator('#grid').getByText(name).first().click()
  const rotate = page.getByRole('button', { name: /Rotate 180/ })
  const preview = page.locator('.cardPreview img')
  await expect(preview).toHaveCSS('transform', /^matrix/)
  await rotate.click()
  await expect(preview).toHaveCSS('rotate', '180deg')
  const frame = (await page.locator('.cardPreview .art').boundingBox())!
  const image = (await preview.boundingBox())!
  expect(image.x).toBeCloseTo(frame.x, 0)
  expect(image.y).toBeCloseTo(frame.y, 0)
  await page.locator('.cardPreview').screenshot({ path: test.info().outputPath('preview.png') })
  await page.locator('#save').click()
  await expect(page.locator('#editor')).toBeHidden()
  await page.reload()
  await page.locator('#fashionTab').click()
  const card = page.locator('#grid .card').filter({ hasText: name }).first()
  await expect(card.locator('.art img')).toHaveCSS('rotate', '180deg')
  await card.click()
  await expect(rotate).toHaveAttribute('aria-pressed', 'true')
  await rotate.click()
  await expect(preview).toHaveCSS('rotate', 'none')
  await rotate.click()
  await page.getByRole('button', { name: 'Remove item photo' }).click()
  await expect(rotate).toHaveCount(0)
  await upload('red')
  await expect(rotate).toHaveAttribute('aria-pressed', 'false')
})
