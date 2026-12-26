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
