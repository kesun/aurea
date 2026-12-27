import { test, expect } from '@playwright/test'

test('switching Hubby mode keeps the header and navigation in place', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.locator('#state')).toContainText('Connected')
  const toggle = page.getByRole('switch', { name: 'Hubby mode' })
  const widths = info.project.name === 'desktop' ? [1280, 1101, 1024, 850, 580] : [480, 430, 375, 320]
  const positions = () =>
    page.evaluate(() =>
      ['header', '.worlds', '#hubbyMode', 'main'].map((selector) => {
        const { x, y, height } = document.querySelector(selector)!.getBoundingClientRect()
        return [x, y, selector === 'main' ? 0 : height]
      }),
    )
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    const regular = await positions()
    await toggle.click()
    await expect(toggle).toBeChecked()
    const hubby = await positions()
    await toggle.click()
    await expect(toggle).not.toBeChecked()
    expect(hubby, String(width)).toEqual(regular)
    expect(await positions(), String(width)).toEqual(regular)
  }
})
