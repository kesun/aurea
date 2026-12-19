import fs from 'node:fs'
import path from 'node:path'
import { networkConfig, privateAddresses } from './network.ts'
export const project = path.resolve(import.meta.dirname, '../..')
const root = process.env.AUREA_TEST_DIR || project
export const data = path.join(root, 'Data'),
  backups = path.join(root, 'Backups')
for (const folder of [data, backups]) fs.mkdirSync(folder, { recursive: true })
export const port = process.env.AUREA_TEST_DIR ? 14782 : 4782
export const { lan, home, homeDir } = networkConfig(process.env)
export const addresses = ['127.0.0.1', ...(lan && !home ? privateAddresses() : [])]
