import { mkdtempSync, mkdirSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
const root = mkdtempSync(join(tmpdir(), 'aurea-rehearsal-'))
process.env.AUREA_TEST_DIR = root
mkdirSync(join(root, 'Data'))
const file = join(root, 'Data', 'inventory.sqlite')
copyFileSync(process.argv[2], file)
const db = new DatabaseSync(file, { readOnly: true })
const original = JSON.parse(db.prepare('SELECT body FROM library').get().body)
db.close()
const { app } = await import('../src/server/api.ts')
const send = async (path = '/library', payload) =>
  app.inject({ method: payload ? 'PUT' : 'GET', url: path, headers: { host: '127.0.0.1:14782' }, payload })
const data = (await send()).json()
assert.deepEqual(data.items, original)
const [a, b] = data.items
const edit = (p) =>
  send('/library/' + p.uid, { revision: data.itemRevisions[p.uid], item: { ...p, place: 'Test only' } })
assert.equal((await edit(a)).statusCode, 200)
assert.equal((await edit(b)).statusCode, 200)
assert.equal((await edit(a)).statusCode, 409)
const latest = (await send()).json()
assert.deepEqual(latest.items.slice(2), original.slice(2))
assert.deepEqual(
  latest.items.slice(0, 2).map((p) => p.place),
  ['Test only', 'Test only'],
)
assert.deepEqual(latest.hairPrefs, data.hairPrefs)
console.log('Isolated cutover verified at revision', data.rev)
await app.close()
