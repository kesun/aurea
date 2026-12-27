import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { protocol } from '../src/shared/inventory.ts'
if (process.argv[2] !== '--child' || !process.env.AUREA_TEST_DIR) {
  const root = mkdtempSync(join(tmpdir(), 'aurea-save-'))
  try {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--child'], {
      env: { ...process.env, AUREA_TEST_DIR: root },
      stdio: 'inherit',
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
} else {
  const { app } = await import('../src/server/api.ts')
  const { save, generation, snapshot, revision, itemState } = await import('../src/server/repository.ts')
  const { warmPreviews, thumbnail } = await import('../src/server/thumbnails.ts')
  const image = async (i) =>
    'data:image/jpeg;base64,' +
    (
      await sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: i, g: 120, b: 50 } } })
        .jpeg()
        .toBuffer()
    ).toString('base64')
  const items = await Promise.all(
    Array.from({ length: 120 }, async (_, i) => ({
      uid: i.toString(16).padStart(32, '0'),
      brand: 'Test',
      name: 'Palette',
      place: 'Drawer',
      kind: 'Eyeshadow',
      photos: [{ position: 0, src: await image(i * 2) }],
      shades: [{ uid: '1'.repeat(32), n: 'Peach', c: '#ccaa88', f: 'Matte' }],
    })),
  )
  save(items, {})
  await warmPreviews(items)
  await app.ready()
  const item = items[0]
  async function edit(label) {
    const payload = { item, revision: itemState(item.uid).revision, baseRev: revision() }
    const start = performance.now()
    const response = await app.inject({
      method: 'PUT',
      url: '/library/' + item.uid,
      headers: { host: 'localhost:14782', 'x-aurea-generation': generation, 'x-aurea-protocol': protocol },
      payload,
    })
    console.log(label, (performance.now() - start).toFixed(1), 'ms')
    assert.equal(response.statusCode, 200, response.body)
    Object.assign(item, response.json().item)
  }
  const start = performance.now()
  snapshot()
  console.log('Scheduled backup', (performance.now() - start).toFixed(1), 'ms')
  item.name = 'Updated'
  await edit('First text edit with backup ready')
  await warmPreviews(items)
  item.name = 'Second'
  await edit('Text edit')
  await warmPreviews(items)
  item.photos[0].src = await image(255)
  await edit('New photo')
  assert.ok(await thumbnail(item.photos[0].src.slice(7), '400'))
  assert.ok(await thumbnail(items[1].photos[0].src.slice(7), '600'))
  const { mock } = await import('node:test')
  const { backups } = await import('../src/server/config.ts')
  assert.equal(readdirSync(backups).length, 1)
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 86400000 })
  item.name = 'Next day'
  await edit('First save after missed daily backup')
  mock.timers.reset()
  assert.equal(readdirSync(backups).length, 2)
  await app.close()
}
