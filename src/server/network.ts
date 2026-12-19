import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { isIPv4 } from 'node:net'
import { promisify } from 'node:util'
import { z } from 'zod'

const homeSchema = z.object({
  address: z.string().refine(isIPv4),
  network: z.string().min(1).optional(),
})
type Home = z.infer<typeof homeSchema>

export function configDirectory(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, user: string) {
  if (env.AUREA_CONFIG_DIR) return path.resolve(env.AUREA_CONFIG_DIR)
  if (platform === 'win32') return path.join(env.LOCALAPPDATA || path.join(user, 'AppData', 'Local'), 'Aurea')
  if (platform === 'darwin') return path.join(user, 'Library', 'Application Support', 'Aurea')
  return path.join(env.XDG_CONFIG_HOME || path.join(user, '.config'), 'Aurea')
}

export function networkConfig(env: NodeJS.ProcessEnv, platform = process.platform) {
  if (env.AUREA_TEST_DIR || env.AUREA_LAN === '0') return { lan: false }
  const homeDir = configDirectory(platform, env, os.homedir())
  const file = path.join(homeDir, 'home.json')
  const lan = env.AUREA_LAN === '1'
  if (!fs.existsSync(file)) return { lan }
  const home = homeSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')))
  // A saved Windows profile must never fall back to address-only matching.
  if (home.network && platform !== 'win32')
    throw Error('This home profile requires Windows network detection.')
  if (!home.network && !lan) return { lan: false }
  return { lan: true, homeDir, home }
}

export function privateAddresses(interfaces = os.networkInterfaces()) {
  return [
    ...new Set(
      Object.values(interfaces)
        .flat()
        .flatMap((i) =>
          i &&
          !i.internal &&
          i.family === 'IPv4' &&
          /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)
            ? [i.address]
            : [],
        ),
    ),
  ]
}

export async function onHomeNetwork(home: Home) {
  if (!home.network) return privateAddresses().includes(home.address)
  const shell = path.join(process.env.SystemRoot!, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const query =
    'Get-NetConnectionProfile | ForEach-Object { $p=$_; Get-NetIPAddress -InterfaceIndex $p.InterfaceIndex -AddressFamily IPv4 | Select-Object IPAddress,@{Name="Network";Expression={$p.InstanceID}} } | ConvertTo-Json -Compress'
  try {
    const { stdout } = await promisify(execFile)(shell, ['-NoProfile', '-Command', query], {
      windowsHide: true,
      timeout: 12000,
    })
    return [JSON.parse(stdout)].flat().some((p) => p.Network === home.network && p.IPAddress === home.address)
  } catch {
    return false
  }
}
