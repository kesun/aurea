import { afterEach, it, expect, vi } from 'vitest'
import { publishSnapshot } from '../../src/client/offline/snapshot'
import type { Inventory } from '../../src/shared/inventory'
afterEach(() => vi.unstubAllGlobals())
it('never replaces a usable offline snapshot after interruption or a stale download', async () => {
  const url = '/photo/' + 'a'.repeat(64)
  const data: Inventory = {
    rev: 2,
    generation: crypto.randomUUID(),
    hairPrefs: {},
    itemRevisions: { ['a'.repeat(32)]: 1 },
    items: [
      {
        uid: 'a'.repeat(32),
        kind: 'Lip',
        place: '',
        brand: '',
        photos: [{ position: -1, src: url }],
        shades: [{ uid: '1'.repeat(32), f: 'Matte', n: 'Lip', c: '#770022' }],
      },
    ],
  }
  const files = new Map<string, Response>([
    ['/offline-library', Response.json({ version: 2, saved: 1, inventory: { ...data, rev: 1 } })],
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
  vi.stubGlobal('navigator', { locks: { request: (_name: string, run: () => Promise<void>) => run() } })
  const scans = vi.spyOn(cache, 'keys')
  const image = () => new Response('photo', { headers: { 'Content-Type': 'image/jpeg' } })
  vi.stubGlobal('fetch', async (p: string) => (p === url ? Response.error() : image()))
  const published = vi.fn()
  const sync = (current: boolean) => publishSnapshot(data, () => current, vi.fn(), published)
  const revision = async () => (await files.get('/offline-library')!.clone().json()).inventory.rev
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
  scans.mockClear()
  data.rev = 3
  await sync(true)
  expect(scans).not.toHaveBeenCalled()
  expect(await revision()).toBe(3)
  files.delete('/offline-library')
  files.delete(url)
  await sync(true)
  expect(scans).toHaveBeenCalledOnce()
  expect(files.has(url)).toBe(true)
  data.rev = 1
  await sync(true)
  expect(await revision()).toBe(3)
  data.generation = crypto.randomUUID()
  await sync(true)
  expect(await revision()).toBe(1)
})
