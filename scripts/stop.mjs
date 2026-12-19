import net from 'node:net'
import { endpoint } from '../src/server/control.ts'

const socket = net.connect(endpoint, () => socket.write('stop\n'))
socket.setTimeout(10000, () => socket.destroy(new Error('Timed out stopping Auréa')))
let response = ''
socket.on('data', (chunk) => {
  response += chunk
})
socket.on('error', (error) => {
  if (['ENOENT', 'ECONNREFUSED'].includes(error.code))
    console.log('No running Auréa server for this checkout.')
  else {
    console.error(error.message)
    process.exitCode = 1
  }
})
socket.on('end', () => {
  if (response === 'stopped\n') console.log('Auréa stopped.')
  else {
    console.error('Server did not confirm shutdown.')
    process.exitCode = 1
  }
})
