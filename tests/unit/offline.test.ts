import { afterEach, it, expect, vi } from 'vitest'
import { publishSnapshot } from '../../src/client/offline/snapshot'
import type { Inventory } from '../../src/shared/inventory'
afterEach(() => vi.unstubAllGlobals())
it('never replaces a usable offline snapshot after interruption or a stale download', async () => {
  const url = '/photo/' + 'a'.repeat(64)
  const data: Inventory = {
    rev: 2,
    items: [
      {
        kind: 'Lip',
        place: '',
        brand: '',
        cover: url,
        openPhoto: '',
        shades: [{ f: 'Matte', n: 'Lip', c: '#770022' }],
      },
    ],
  }
  const files = new Map<string, Response>([
    ['/offline-library', Response.json({ rev: 1 })],
    ['/photo/previous', new Response('old')],
  ])
  const cache = {
    keys: async () => Array.from(files.keys(), (p) => new Request('https://localhost' + p)),
    match: async (p: string) => files.get(p)?.clone(),
    put: async (p: string, r: Response) => {
      files.set(p, r)
    },
    delete: async (p: string) => files.delete(p),
  }
  vi.stubGlobal('caches', { open: async () => cache })
  vi.stubGlobal('navigator', {})
  const image = () => new Response('photo', { headers: { 'Content-Type': 'image/jpeg' } })
  vi.stubGlobal('fetch', async (p: string) => (p === url ? Response.error() : image()))
  const published = vi.fn()
  const sync = (current: boolean) => publishSnapshot(data, () => current, vi.fn(), published)
  const revision = async () => (await files.get('/offline-library')!.clone().json()).rev
  await expect(sync(true)).rejects.toThrow()
  expect(await revision()).toBe(1)
  expect(files.has('/photo/previous')).toBe(true)
  vi.stubGlobal('fetch', image)
  await sync(false)
  expect(await revision()).toBe(1)
  expect(published).not.toHaveBeenCalled()
  await sync(true)
  expect(await revision()).toBe(2)
  expect(files.has(url)).toBe(true)
  expect(files.has('/photo/previous')).toBe(false)
  expect(published).toHaveBeenCalledOnce()
  data.rev = 1
  await sync(true)
  expect(await revision()).toBe(2)
})
