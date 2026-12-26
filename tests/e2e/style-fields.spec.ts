import { styleTags } from '../../src/domain/style'
import { expect, test } from '@playwright/test'

test('fashion details show ordered scales and explain choices without changing the draft', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#styleEditor > summary').click()
  const length = page.getByLabel('Length', { exact: true })
  await expect(length.locator('option')).toHaveText(['Not specified', 'Cropped', 'Waist', 'Hip', 'Longline'])
  await expect(page.locator('[data-attribute=Warmth] option')).toHaveText([
    'Not specified',
    'Very light',
    'Light',
    'Medium',
    'Warm',
    'Very warm',
  ])
  await length.selectOption('Longline')
  const about = (name: string) => page.getByRole('button', { name: 'About ' + name, exact: true })
  const guide = page.locator('.styleGuide')
  await about('Length').click()
  await expect(guide).toContainText('Below the hips')
  await expect(guide.locator('dt')).toHaveText((await length.locator('option').allTextContents()).slice(1))
  await guide.screenshot({ path: test.info().outputPath('guide.png') })
  await page.keyboard.press('Escape')
  await expect(guide).toHaveCount(0)
  await expect(length).toHaveValue('Longline')
  await page.locator('#cutFields').screenshot({ path: test.info().outputPath('controls.png') })
  await page.getByRole('button', { name: 'Aesthetics glossary' }).click()
  await expect(guide.locator('dt')).toHaveText(styleTags)
  await guide.screenshot({ path: test.info().outputPath('glossary.png') })
  await expect(guide).toContainText('Balletcore')
  await guide.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('#styleTags')).toBeHidden()
  await expect(length).toHaveValue('Longline')
  await page.locator('#kind').selectOption('Bottoms')
  await page.locator('#format').selectOption('Skirt')
  await expect(length).toHaveValue('')
  await length.selectOption('Midi')
  await page.locator('#format').selectOption('Trousers')
  await expect(length.locator('option')).toHaveText(['Not specified', 'Cropped', 'Ankle', 'Full'])
  await expect(length).toHaveValue('')
  await page.locator('#kind').selectOption('Hair accessories')
  await about('Pieces owned').click()
  await expect(guide).toContainText('matching pair')
})

test('aesthetic sliders save independent positions and clear at the left edge', async ({
  page,
  request,
}, testInfo) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  const name = 'Mixed style ' + testInfo.project.name
  await page.locator('#name').fill(name)
  const open = async () => {
    await page.locator('#styleEditor > summary').click()
    await page.locator('.aestheticPicker summary').click()
  }
  await open()
  const slider = (name: string) => page.getByRole('slider', { name, exact: true })
  const edgy = slider('Edgy')
  const coquette = slider('Coquette')
  const fairytale = slider('Fairytale')
  await expect(edgy).toHaveValue('0')
  for (const [field, position] of [
    [edgy, 0.25],
    [coquette, 0.5],
    [fairytale, 1],
  ] as const) {
    await field.scrollIntoViewIfNeeded()
    const box = (await field.boundingBox())!
    const point = { x: (box.width - 1) * position, y: box.height / 2 }
    if (testInfo.project.use.hasTouch) await field.tap({ position: point })
    else await field.click({ position: point })
  }
  const first = Number(await edgy.inputValue())
  const second = Number(await coquette.inputValue())
  expect(first).toBeGreaterThan(0)
  expect(first).toBeLessThan(second)
  expect(second).toBeLessThan(1)
  await expect(fairytale).toHaveValue('1')
  await expect(page.locator('#styleTags label')).toHaveText(styleTags)
  await page.getByRole('button', { name: 'Aesthetics glossary' }).click()
  await page.locator('.styleGuide dt').last().scrollIntoViewIfNeeded()
  await page.locator('.styleGuide button').click()
  await expect(edgy).toHaveValue(String(first))
  await page.locator('#styleTags').screenshot({ path: testInfo.outputPath('aesthetics.png') })
  const save = async () => {
    await page.locator('#save').click()
    await expect(page.locator('#editor')).toBeHidden()
  }
  await save()
  await page.reload()
  await page.locator('#fashionTab').click()
  await page.locator('#grid .card').filter({ hasText: name }).click()
  await open()
  await expect(edgy).toHaveValue(String(first))
  await expect(coquette).toHaveValue(String(second))
  await expect(fairytale).toHaveValue('1')
  await edgy.press('Home')
  await save()
  const { items } = await (await request.get('/library')).json()
  expect(items).toContainEqual(
    expect.objectContaining({
      name,
      aesthetics: ['Coquette', 'Fairytale'],
      aestheticWeights: { Coquette: second },
    }),
  )
})
