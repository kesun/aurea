import { test, expect, vi, afterEach } from 'vitest'
import { labelCodes, lookupQuery, validBarcode } from '../../src/domain/identification'
import { lookupProduct, productLookup } from '../../src/server/productLookup'
import Fastify from 'fastify'
afterEach(() => {
  vi.unstubAllGlobals()
})
function report(raw: string) {
  return (
    'ORIGINAL TEXT\n' +
    raw +
    '\nENGLISH TRANSLATION\n\nFINAL JSON\n{"product_code":"AB-123","barcode":"012345678905"}'
  )
}
test('requires printed evidence and rejects conflicting or invalid identifiers', () => {
  expect(labelCodes(report('Style: AB-123\n0 12345 67890 5'))).toEqual({
    style: 'AB-123',
    barcode: '012345678905',
  })
  expect(labelCodes(report('RN 12345\n012345678906'))).toEqual({ style: '', barcode: '' })
  expect(labelCodes(report('012345678905\n4006381333931\nStyle: AB-123\nStyle: AC-123'))).toEqual({
    style: '',
    barcode: '',
  })
  expect(validBarcode('00000000')).toBe(false)
  expect(lookupQuery.safeParse({ barcode: '012345678905', report: 'private' }).success).toBe(false)
})
test('only exact codes are returned and a style cannot supply variant data', async () => {
  const fetcher = vi.fn(async () =>
    Response.json({
      items: [
        { brand: 'Studio', model: 'AB-123', ean: '0012345678905', title: 'Classic', size: 'S', color: 'Red' },
        { brand: 'Another', model: 'AB-123', title: 'Classic II', ean: '4006381333931' },
      ],
    }),
  )
  vi.stubGlobal('fetch', fetcher)
  expect(await lookupProduct({ barcode: '012345678905' })).toEqual([
    { name: 'Classic', brand: 'Studio', size: 'S', colour: 'Red' },
  ])
  expect(await lookupProduct({ brand: 'studio', style: 'ab-123' })).toEqual([
    { name: 'Classic', brand: 'Studio' },
  ])
})
test('lookup rejects unexpected fields before contacting the provider and handles outages', async () => {
  const app = Fastify()
  productLookup(app)
  const fetcher = vi.fn(async () => new Response(null, { status: 429 }))
  vi.stubGlobal('fetch', fetcher)
  const send = (payload: object) => app.inject({ method: 'POST', url: '/api/product-lookup', payload })
  expect((await send({ barcode: '012345678905', photo: 'private' })).statusCode).toBe(400)
  expect(fetcher).not.toHaveBeenCalled()
  expect((await send({ barcode: '012345678905' })).statusCode).toBe(503)
  await app.close()
})
