import { expect, test } from 'vitest'
import { formatMaterials, materialNames } from '../../src/domain/materials'

test('fashion materials use sentence case and preserve textile abbreviations', () => {
  const names = formatMaterials(
    ' faux LEATHER, pu leather, PVC,  silk, sILK, , recycled rpet, GORE-tex, ÉCRU COTTON ',
  )
  expect(names).toBe('Faux leather, PU leather, PVC, Silk, Recycled rPET, GORE-TEX, Écru cotton')
  expect(formatMaterials(names)).toBe(names)
  expect(materialNames('wool, NYLON, wool', ['WOOL'])).toEqual(['Wool', 'Nylon'])
  expect(formatMaterials('')).toBe('')
})

test('multilingual garment tags list each fibre once without percentages or registration numbers', () => {
  const label =
    '94% cotton, 6% elastane, 94% coton, 6% élasthanne CA 23725 RN 122354, 6% elastane ca 23725 rn 122354'
  expect(materialNames(label)).toEqual(['Cotton', 'Elastane'])
  expect(formatMaterials('Shell: 94% algodón 6% spandex / 綿94% ポリウレタン6%')).toBe('Cotton, Elastane')
  expect(formatMaterials('Lining: 100% POLYESTER; Doublure: 100% polyester')).toBe('Polyester')
  expect(formatMaterials('98,5% laine / 1.5% elastan')).toBe('Wool, Elastane')
})
