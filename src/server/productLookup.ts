import type { FastifyInstance } from 'fastify'
import { lookupQuery, matchesCode, type LookupQuery, type ProductMatch } from '../domain/identification.ts'

function text(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 240) : ''
}
export async function lookupProduct(query: LookupQuery): Promise<ProductMatch[]> {
  const path =
    'barcode' in query
      ? 'lookup?upc=' + query.barcode
      : 'search?s=' + encodeURIComponent(query.brand + ' ' + query.style)
  const response = await fetch('https://api.upcitemdb.com/prod/trial/' + path, {
    signal: AbortSignal.timeout(6500),
    redirect: 'error',
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) return []
  if (!response.ok) throw Error('Lookup unavailable')
  const data = await response.json()
  if (!Array.isArray(data?.items)) throw Error('Invalid response')
  const matches: ProductMatch[] = []
  for (const row of data.items) {
    const name = text(row?.title),
      brand = text(row?.brand)
    if (!name) continue
    if (
      ![row.upc, row.ean, row.gtin].some((barcode) =>
        matchesCode(query, { barcode: text(barcode), style: text(row.model), brand }),
      )
    )
      continue
    matches.push({
      name,
      brand,
      ...('barcode' in query ? { size: text(row.size), colour: text(row.color) } : {}),
    })
  }
  return matches.slice(0, 5)
}

export function productLookup(app: FastifyInstance) {
  app.post('/api/product-lookup', { bodyLimit: 1024 }, async (req, reply) => {
    if (req.headers['content-type'] !== 'application/json') return reply.code(415).send()
    const query = lookupQuery.safeParse(req.body)
    if (!query.success) return reply.code(400).send()
    try {
      return await lookupProduct(query.data)
    } catch {
      return reply.code(503).send()
    }
  })
}
