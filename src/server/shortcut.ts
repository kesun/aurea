import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { preparePhoto } from './capturePhoto.ts'
import { z } from 'zod'
import { captureDraft } from '../domain/capture.ts'
import { captureSchema } from '../shared/inventory.ts'
import { data } from './config.ts'
import { appendCapture, readInbox, captureSources } from './repository.ts'

const path = join(data, 'shortcut.sha256')
const hash = (text: string) => createHash('sha256').update(text).digest()
let active = existsSync(path) ? readFileSync(path) : undefined
let challenge: { code: string; expires: number; attempts: number } | undefined
const local = (req: FastifyRequest) => req.ip === '127.0.0.1'
const secure = (req: FastifyRequest) => local(req) || req.protocol === 'https'
function authorized(req: FastifyRequest) {
  const header = req.headers.authorization
  return (
    secure(req) &&
    active?.length === 32 &&
    header?.startsWith('Bearer ') &&
    timingSafeEqual(active, hash(header.slice(7)))
  )
}
const jpeg = z.string().max(12 * 1024 * 1024)
const body = z.strictObject({
  report: captureSchema.shape.report,
  photo: jpeg,
  fashionLabels: z.array(jpeg).max(2).optional(),
})
export function shortcuts(app: FastifyInstance) {
  // Token management requires the local listener. Only redemption and capture work over home HTTPS.
  app.put('/shortcut/code', { bodyLimit: 1024 }, async (req, reply) => {
    if (!local(req)) return reply.code(403).send()
    const code = randomInt(10000000, 100000000).toString()
    challenge = { code, expires: Date.now() + 300000, attempts: 5 }
    return { code }
  })
  app.put('/shortcut/revoke', { bodyLimit: 1024 }, async (req, reply) => {
    if (!local(req)) return reply.code(403).send()
    rmSync(path, { force: true })
    active = undefined
    challenge = undefined
    return { ok: true }
  })
  app.put('/shortcut/pair', { bodyLimit: 1024 }, async (req, reply) => {
    if (
      !secure(req) ||
      !challenge ||
      challenge.expires <= Date.now() ||
      challenge.attempts-- <= 0 ||
      (req.body as { code?: unknown })?.code !== challenge.code
    )
      return reply.code(403).send()
    challenge = undefined
    const token = randomBytes(32).toString('base64url')
    const digest = hash(token)
    writeFileSync(path, digest, { mode: 0o600 })
    active = digest
    return { authorization: 'Bearer ' + token }
  })
  app.post(
    '/api/capture',
    {
      bodyLimit: 13 * 1024 * 1024,
      onRequest: async (req, reply) => {
        if (!authorized(req))
          return reply
            .code(401)
            .send({ success: false, message: 'Check the Shortcut authorization and HTTPS address.' })
      },
    },
    async (req, reply) => {
      const input = body.safeParse(req.body)
      const fail = (message: string) => reply.code(400).send({ success: false, message })
      if (!input.success) return fail('Send report and photo as text and optionally up to two fashionLabels.')
      const { fashionLabels } = input.data
      const image = await preparePhoto(input.data.photo, fashionLabels !== undefined).catch(() => undefined)
      if (!image) return fail('Send a Base64 JPEG, up to 9 MB and 25 megapixels.')
      const labels: string[] = []
      for (const [index, photo] of (fashionLabels ?? []).entries()) {
        const label = await preparePhoto(photo).catch(() => undefined)
        if (!label) return fail('Check label photo ' + (index + 1) + ' and resend the item.')
        if (label.src === image.src || labels.includes(label.src))
          return fail('Select distinct photos for each label and the cover.')
        labels.push(label.src)
      }
      // No awaits between rechecking the token, reading the current library and committing.
      if (!authorized(req)) return reply.code(401).send({ success: false, message: 'Pair again.' })
      const items = captureSources()
      const draft = captureDraft(
        input.data.report,
        image.src,
        image.digest,
        items,
        fashionLabels ? labels : undefined,
        image.colours,
      )
      if (!draft) return fail('Expected ORIGINAL TEXT, ENGLISH TRANSLATION and FINAL JSON headings.')
      const inbox = readInbox()
      const duplicate = (p: { uid: string; capture?: { digest: string } }) =>
        p.uid === draft.uid || p.capture?.digest === image.digest
      if (inbox.some(duplicate) || items.some(duplicate))
        return { success: true, message: 'Already received this photo. No duplicate added.' }
      appendCapture(draft, inbox)
      const world = draft.collection === 'fashion' ? 'Fashion' : 'Beauty'
      return {
        success: true,
        message:
          'Saved to ' +
          world +
          ' Inbox · ' +
          [draft.brand, draft.name || draft.kind, draft.colourLabel].filter(Boolean).join(' · '),
      }
    },
  )
}
