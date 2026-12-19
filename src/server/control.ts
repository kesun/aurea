import { createHash } from 'node:crypto'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'

const root = path.resolve(process.env.AUREA_TEST_DIR || path.join(import.meta.dirname, '../..'))
const id = createHash('sha256').update(root.toLowerCase()).digest('hex')
export const endpoint =
  process.platform === 'win32'
    ? '\\\\.\\pipe\\aurea-' + id
    : path.join(process.env.AUREA_TEST_DIR ? root : path.relative(process.cwd(), root), 'Data', 'aurea.sock')

// Start only after acquiring the loopback port, so a second launch cannot
// unlink a live instance's socket. A crash can leave a stale socket behind.
export function listenForStop(shutdown: () => Promise<void>) {
  if (process.platform !== 'win32' && fs.existsSync(endpoint) && fs.lstatSync(endpoint).isSocket())
    fs.unlinkSync(endpoint)
  let stopping = false
  const control = net.createServer((socket) => {
    socket.on('error', () => socket.destroy())
    socket.setTimeout(5000, () => socket.destroy())
    let command = ''
    socket.on('data', (chunk) => {
      command += chunk
      if (!'stop\n'.startsWith(command)) return socket.destroy()
      if (command !== 'stop\n') return
      if (stopping) return socket.destroy()
      stopping = true
      socket.pause()
      socket.setTimeout(0)
      control.close()
      void shutdown().then(() => {
        if (socket.destroyed) process.exit(0)
        socket.end('stopped\n', () => process.exit(0))
      })
    })
  })
  control.listen(endpoint, () => {
    if (process.platform !== 'win32') fs.chmodSync(endpoint, 0o600)
    console.log('Stop with npm stop')
  })
}
