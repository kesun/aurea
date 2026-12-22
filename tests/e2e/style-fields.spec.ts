import { expect, test } from '@playwright/test'

test('fashion details show ordered scales and explain choices without changing the draft', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('#fashionTab').click()
  await page.locator('#add').click()
  await page.locator('#styleEditor > summary').click()
  const length = page.getByLabel('Length', { exact: true })
  await expect(length.locator('option')).toHaveText([
    'Not specified',
    'Cropped',
    'Waist',
    'Hip',
    'Longline',
    'Mini',
    'Above knee',
    'Knee',
    'Midi',
    'Ankle',
    'Maxi',
    'Full',
  ])
  await expect(page.locator('[data-attribute=Warmth] option')).toHaveText([
    'Not specified',
    'Very light',
    'Light',
    'Medium',
    'Warm',
    'Very warm',
  ])
  await length.selectOption('Midi')
  const about = (name: string) => page.getByRole('button', { name: 'About ' + name, exact: true })
  const guide = page.locator('.styleGuide')
  await about('Length').click()
  await expect(guide).toContainText('mid-calf')
  await expect(guide.locator('dt')).toHaveText((await length.locator('option').allTextContents()).slice(1))
  await guide.screenshot({ path: test.info().outputPath('guide.png') })
  await page.keyboard.press('Escape')
  await expect(guide).toHaveCount(0)
  await expect(length).toHaveValue('Midi')
  await page.locator('#cutFields').screenshot({ path: test.info().outputPath('controls.png') })
  await about('Aesthetics').click()
  await expect(guide).toContainText('Balletcore')
  await guide.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('#styleTags')).toBeHidden()
  await expect(length).toHaveValue('Midi')
  await page.locator('#kind').selectOption('Hair accessories')
  await about('Pieces owned').click()
  await expect(guide).toContainText('matching pair')
})
