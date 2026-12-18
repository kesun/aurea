import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import https from 'node:https'
import { execFile } from 'node:child_process'
import { addresses, port, home, homeDir } from './config.ts'
import { app } from './api.ts'
import { snapshot, readItems } from './repository.ts'
import { warmPreviews } from './thumbnails.ts'
await app.ready()
const handle = app.routing.bind(app)
console.log('Anyone who can reach Auréa on your network can view and edit your collection.')
console.log('Use only on trusted home Wi-Fi. Keep this window open. Close to stop.')
for (const addr of new Set(addresses)) listen(addr)
function listen(addr: string) {
  const server = http.createServer(handle)
  server.on('error', (e) => console.error('Cannot listen on', addr, e.message))
  server.listen(port, addr, () =>
    console.log(addr === '127.0.0.1' ? 'Computer' : 'Phone', 'http://' + addr + ':' + port),
  )
  return server
}
if (home && homeDir) {
  const shell = path.join(process.env.SystemRoot!, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const tls = {
    key: fs.readFileSync(path.join(homeDir, 'server.key')),
    cert: fs.readFileSync(path.join(homeDir, 'server.pem')),
  }
  const query =
    'Get-NetConnectionProfile | ForEach-Object { $p=$_; Get-NetIPAddress -InterfaceIndex $p.InterfaceIndex -AddressFamily IPv4 | Select-Object IPAddress,@{Name="Network";Expression={$p.InstanceID}} } | ConvertTo-Json -Compress'
  let phones: http.Server[] = []
  function checkNetwork() {
    execFile(
      shell,
      ['-NoProfile', '-Command', query],
      { windowsHide: true, timeout: 12000 },
      (error, out) => {
        let allowed = false
        try {
          allowed =
            !error &&
            [JSON.parse(out)].flat().some((p) => p.Network === home!.network && p.IPAddress === home!.address)
        } catch {}
        if (allowed && phones.length && phones.every((server) => server.listening)) return
        addresses.splice(1)
        for (const server of phones) {
          server.close()
          server.closeAllConnections()
        }
        phones = []
        if (!allowed) return
        addresses.push(home!.address)
        const secure = https.createServer(tls, handle)
        secure.on('error', console.error)
        secure.listen(port + 1, home!.address, () =>
          console.log('Phone https://' + home!.address + ':' + (port + 1)),
        )
        phones = [listen(home!.address), secure]
      },
    )
  }
  checkNetwork()
  setInterval(checkNetwork, 30000).unref()
}
function daily() {
  try {
    snapshot()
  } catch (e) {
    console.error('Backup failed', e instanceof Error ? e.message : 'Unknown')
  }
}
daily()
warmPreviews(readItems()).catch(console.error)
setInterval(daily, 3600000).unref()
