import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
export const project = path.resolve(import.meta.dirname, '../..')
const root = process.env.AUREA_TEST_DIR || project
export const data = path.join(root, 'Data'),
  backups = path.join(root, 'Backups')
for (const folder of [data, backups]) fs.mkdirSync(folder, { recursive: true })
export const port = process.env.AUREA_TEST_DIR ? 14782 : 4782
export const homeDir =
  process.platform === 'win32' &&
  !process.env.AUREA_TEST_DIR &&
  process.env.LOCALAPPDATA &&
  path.join(process.env.LOCALAPPDATA, 'Aurea')
export const home: { network: string; address: string } | undefined =
  homeDir && fs.existsSync(path.join(homeDir, 'home.json'))
    ? JSON.parse(fs.readFileSync(path.join(homeDir, 'home.json'), 'utf8'))
    : undefined
const localOnly =
  home || process.env.AUREA_TEST_DIR || (process.platform !== 'win32' && process.env.AUREA_LAN !== '1')
export const addresses = localOnly
  ? ['127.0.0.1']
  : [
      '127.0.0.1',
      ...Object.values(os.networkInterfaces())
        .flat()
        .filter((i) => i !== undefined)
        .filter((i) => i.family === 'IPv4' && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
        .map((i) => i.address),
    ]
