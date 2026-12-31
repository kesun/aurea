import { shortcuts } from './shortcut.ts'
import { readLabel } from './label.ts'
import { staticAssets } from '../shared/assets.ts'
import Fastify from 'fastify'
import { existsSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { addresses, homeDir, home, port, project } from './config.ts'
import {
  readInbox,
  readItems,
  revisions,
  revision,
  generation,
  photo,
  readHair,
  readToday,
  readLookbook,
  saveLookbook,
  saveToday,
  exportLibrary,
  save,
  saveItem,
  itemState,
} from './repository.ts'
import { thumbnail, updatePreview, warmPreviews } from './thumbnails.ts'
import {
  itemSchema,
  collectionSchema,
  lookbookWriteSchema,
  protocol,
  todayWriteSchema,
} from '../shared/inventory.ts'

export const app = Fastify({ bodyLimit: 512 * 1024 * 1024, exposeHeadRoutes: false })
const dist = join(project, 'dist')
function page() {
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  const version = html.match(/name="aurea-build" content="([a-f0-9]+)"/)?.[1]
  if (!version) throw Error('Incomplete build')
  return { html, version }
}
app.addHook('onRequest', async (request, reply) => {
  const host = request.headers.host
  const tls = request.protocol === 'https'
  const expectedPort = tls ? port + 1 : port
  reply.headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  })
  if (
    ![...addresses, 'localhost'].some((a) => host === a + ':' + expectedPort) ||
    (request.headers.origin && request.headers.origin !== request.protocol + '://' + host)
  )
    return reply.code(403).send()
  if (request.method === 'PUT' && request.headers['content-type'] !== 'application/json')
    return reply.code(415).send()
  if (request.method === 'PUT') {
    if (request.headers['x-aurea-protocol'] !== protocol) return reply.code(426).send()
    if (request.headers['x-aurea-generation'] !== generation) return reply.code(409).send()
  }
})
app.setErrorHandler((error, _, reply) => {
  const status = error instanceof Error && 'statusCode' in error ? Number(error.statusCode) : 500
  if (status >= 500) console.error('Server error', error instanceof Error ? error.message : 'Unknown')
  reply.code(status).send()
})
shortcuts(app)
app.get('/', (_, reply) => {
  const { html, version } = page()
  return reply.header('X-Aurea-Build', version).type('text/html; charset=utf-8').send(html)
})
const files: Record<string, string> = {
  'app.js': 'text/javascript',
  'app.css': 'text/css',
  'offline-worker.js': 'text/javascript',
}
for (const [source, type] of Object.entries(staticAssets)) files[basename(source)] = type
for (const [file, type] of Object.entries(files))
  app.get('/' + file, (_, reply) => {
    if (type.startsWith('image/') || type.startsWith('font/'))
      reply.header('Cache-Control', 'private, max-age=86400')
    return reply.type(type).send(readFileSync(join(dist, file)))
  })
if (home && homeDir) {
  const certificate = join(homeDir, 'Aurea.cer')
  if (existsSync(certificate))
    app.get('/Aurea.cer', (_, reply) =>
      reply.type('application/x-x509-ca-cert').send(readFileSync(certificate)),
    )
}
app.get<{ Params: { id: string } }>('/photo/:id', (req, reply) => {
  const image = photo(req.params.id)
  return image ? reply.type('image/jpeg').send(Buffer.from(image)) : reply.code(404).send()
})
app.get<{ Params: { id: string; size: string } }>('/thumb/:size/:id', async (req, reply) => {
  const { id, size } = req.params
  if (!['400', '600'].includes(size)) return reply.code(404).send()
  const image = await thumbnail(id, size)
  if (!image) return reply.code(404).send()
  return reply
    .header('Cache-Control', 'private, max-age=86400, immutable')
    .type('image/jpeg')
    .send(Buffer.from(image))
})
app.get('/export', (_, reply) =>
  reply
    .header(
      'Content-Disposition',
      'attachment; filename="Aurea-' + new Date().toISOString().slice(0, 10) + '.json"',
    )
    .send(exportLibrary()),
)
function library(items = readItems()) {
  return {
    rev: revision(),
    items,
    inbox: readInbox(),
    generation,
    itemRevisions: revisions(),
    hairPrefs: readHair(),
    today: readToday(),
    lookbook: readLookbook(),
  }
}
app.put('/label', { bodyLimit: 12 * 1024 * 1024 }, async (req, reply) => {
  const text = await readLabel((req.body as { src?: unknown })?.src)
  return text === undefined ? reply.code(400).send() : reply.send({ text })
})
app.put('/lookbook', (req, reply) => {
  const parsed = lookbookWriteSchema.safeParse(req.body)
  if (!parsed.success) return reply.code(400).send()
  if (parsed.data.rev !== revision()) return reply.code(409).send()
  saveLookbook(parsed.data.lookbook)
  return reply.send(library())
})
app.put('/today', { bodyLimit: 1024 * 1024 }, (req, reply) => {
  const parsed = todayWriteSchema.safeParse(req.body)
  if (!parsed.success) return reply.code(400).send()
  if (parsed.data.rev !== revision()) return reply.code(409).send()
  saveToday(parsed.data.today)
  return reply.send(library())
})
app.get('/library', (req, reply) => {
  reply.header('X-Aurea-Build', page().version)
  reply.header('X-Aurea-Protocol', protocol)
  // Older tabs understand the build header but cannot parse the new inventory.
  if (req.headers['x-revision'] !== undefined && req.headers['x-aurea-protocol'] !== protocol)
    return reply.code(204).send()
  const rev = revision()
  if (req.headers['x-aurea-generation'] === generation && req.headers['x-revision'] === String(rev))
    return reply.code(204).send()
  return reply.send(library())
})
app.put('/library', (req, reply) => {
  const payload = collectionSchema.safeParse(req.body)
  if (!payload.success) return reply.code(400).send()
  const { items, hairPrefs, rev } = payload.data
  if (rev !== revision()) return reply.code(409).send()
  try {
    save(items, hairPrefs, payload.data.lookbook, payload.data.inbox)
  } catch {
    return reply.code(400).send()
  }
  warmPreviews(items).catch(console.error)
  return reply.send(library(items))
})

app.put<{ Params: { id: string } }>('/library/:id', (req, reply) => {
  const body = req.body
  if (!body || typeof body !== 'object' || !('revision' in body) || !('item' in body))
    return reply.code(400).send()
  const id = req.params.id
  if (!/^[a-f0-9]{32}$/.test(id)) return reply.code(400).send()
  const state = itemState(id)
  if (!state || state.revision !== body.revision) return reply.code(409).send()
  const parsed = itemSchema.safeParse(body.item)
  if (!parsed.success || parsed.data.uid !== id) return reply.code(400).send()
  const item = parsed.data
  const current = 'baseRev' in body && body.baseRev === revision()
  try {
    saveItem(item, Number(state.position))
  } catch {
    return reply.code(400).send()
  }
  updatePreview(item).catch(console.error)
  return reply.send(current ? { item, rev: revision() } : library())
})
