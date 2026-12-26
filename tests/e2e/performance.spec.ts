import { test, expect } from '@playwright/test'
import { protocol } from '../../src/shared/inventory'

const uid = (i: number) => i.toString(16).padStart(32, '0')
function fixture(i: number) {
  const common = {
    uid: uid(i),
    brand: 'Studio ' + (i % 13),
    name: 'Sample ' + i,
    place: 'Shelf ' + (i % 5),
    photos: [],
  }
  const colours = ['#d3a487', '#784f5b', '#e8a698', '#9c78b3']
  if (i % 2)
    return {
      ...common,
      collection: 'fashion',
      kind: i % 4 === 1 ? 'Tops' : 'Hair accessories',
      format: i % 4 === 1 ? 'Blouse' : 'Barrette',
      seasons: ['Spring'],
      size: '',
      material: '',
      colours: [colours[i % 4]],
      shades: [],
    }
  return {
    ...common,
    kind: 'Eyeshadow',
    format: 'Palette',
    shades: colours.map((c, j) => ({ uid: uid(j), c, n: 'Shade ' + j, f: j ? 'Matte' : 'Shimmer' })),
  }
}

// Run separately with AUREA_BENCH=1 against Playwright's isolated test server.
if (process.env.AUREA_BENCH)
  for (const size of [100, 500, 1000, 3000]) {
    test('inventory benchmark ' + size, async ({ page, request }) => {
      test.setTimeout(180000)
      const { rev, generation } = await (await request.get('/library')).json()
      const response = await request.put('/library', {
        data: { rev, items: Array.from({ length: size }, (_, i) => fixture(i)), hairPrefs: {} },
        headers: { 'X-Aurea-Protocol': protocol, 'X-Aurea-Generation': generation },
      })
      expect(response.ok()).toBeTruthy()
      await page.goto('/')
      await page.locator('#grid .card .info').first().waitFor({ state: 'attached' })
      const results = await page.evaluate(async () => {
        const frame = () =>
          new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        const measure = async (id: string, value?: string) => {
          const el = document.getElementById(id)!
          const t = performance.now()
          if (value === undefined) el.click()
          else {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value)
            el.dispatchEvent(new Event('input', { bubbles: true }))
          }
          await frame()
          return Math.round(performance.now() - t)
        }
        await document.fonts.ready
        await frame()
        const ready = Math.round(performance.now())
        const nodes = document.getElementsByTagName('*').length
        const search = await measure('query', 'Sample 20')
        const beauty = await measure('playground')
        const pick = await measure('lookQuery', 'Sample 20')
        const fashion = await measure('fashionTab')
        const outfit = await measure('outfitHome')
        const hair = await measure('hairHome')
        const hairstyle = await measure('hairQuery', 'pearl')
        return { ready, nodes, search, beauty, pick, fashion, outfit, hair, hairstyle }
      })
      await expect(page.locator('#hairGrid button').first()).toBeVisible()
      if (size === 3000) {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.locator('#outfitHome').click()
        const last = page.locator('.outfitGrid button.card').last()
        await last.focus()
        await expect(last.locator('.info')).toBeVisible()
        await expect(last).toBeFocused()
        const phone = test.info().project.name === 'phone'
        const reads = await last.evaluate(async (card, touch) => {
          const rect = card.getBoundingClientRect.bind(card)
          let count = 0
          card.getBoundingClientRect = () => {
            count++
            return rect()
          }
          try {
            for (let i = 0; i < 60; i++)
              card.dispatchEvent(
                new PointerEvent('pointermove', {
                  bubbles: true,
                  pointerType: touch ? 'touch' : 'mouse',
                  clientX: i,
                }),
              )
            await new Promise(requestAnimationFrame)
            return count
          } finally {
            card.getBoundingClientRect = rect
          }
        }, phone)
        expect(reads).toBe(phone ? 0 : 1)
      }
      await page.locator('#beautyTab').click()
      await page.locator('#query').evaluate((input: HTMLInputElement) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '')
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
      const library = await page.evaluate(async () => {
        const start = performance.now()
        document.getElementById('library')!.click()
        await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
        return Math.round(performance.now() - start)
      })
      await expect(page.locator('#grid .shadeTile')).toHaveCount(size * 2)
      console.log('LIBRARY', test.info().project.name, size, library)
      console.log('BENCH', test.info().project.name, size, JSON.stringify(results))
    })
  }
