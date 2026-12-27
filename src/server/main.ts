import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import https from 'node:https'
import { once } from 'node:events'
import { onHomeNetwork } from './network.ts'
import { listenForStop } from './control.ts'
import { addresses, port, home, homeDir, lan } from './config.ts'
import { app } from './api.ts'
import { snapshot, readItems } from './repository.ts'
import { warmPreviews } from './thumbnails.ts'
await app.ready()
const handle = app.routing.bind(app)
if (lan) console.log('Anyone who can reach Auréa on your network can view and edit your collection.')
const local = http.createServer(handle)
local.listen(port, '127.0.0.1')
await once(local, 'listening')
const servers = [local]
let phones: http.Server[] = []
let stopping = false
async function shutdown() {
  stopping = true
  await Promise.all(
    [...servers, ...phones].map(
      (server) =>
        new Promise<void>((resolve) => {
          server.close(() => resolve())
        }),
    ),
  )
}
listenForStop(shutdown)
console.log('Computer http://127.0.0.1:' + port)

function listen(addr: string, tls?: https.ServerOptions) {
  const server = tls ? https.createServer(tls, handle) : http.createServer(handle)
  const phonePort = tls ? port + 1 : port
  server.on('error', (e) => console.error('Cannot listen on', addr, e.message))
  server.listen(phonePort, addr, () =>
    console.log('Phone', (tls ? 'https://' : 'http://') + addr + ':' + phonePort),
  )
  return server
}
for (const addr of addresses.slice(1)) servers.push(listen(addr))
if (home && homeDir) {
  const profile = home
  const tls = {
    key: fs.readFileSync(path.join(homeDir, 'server.key')),
    cert: fs.readFileSync(path.join(homeDir, 'server.pem')),
  }
  const checkNetwork = async () => {
    const allowed = await onHomeNetwork(profile)
    if (stopping || (allowed && phones.length && phones.every((server) => server.listening))) return
    addresses.splice(1)
    for (const server of phones) {
      server.close()
      server.closeAllConnections()
    }
    phones = []
    if (!allowed) return
    addresses.push(profile.address)
    phones = [listen(profile.address), listen(profile.address, tls)]
  }
  await checkNetwork()
  setInterval(checkNetwork, 30000).unref()
}
function daily() {
  // Backup names use UTC. Keep hourly retries for a new or unavailable database.
  const now = Date.now()
  const day = 86400000
  setTimeout(daily, Math.min(3600000, day - (now % day))).unref()
  try {
    snapshot()
  } catch (e) {
    console.error('Backup failed', e instanceof Error ? e.message : 'Unknown')
  }
}
daily()
warmPreviews(readItems()).catch(console.error)
