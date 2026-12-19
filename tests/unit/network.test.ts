import { afterAll, afterEach, expect, test } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { configDirectory, networkConfig, privateAddresses } from '../../src/server/network'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurea-network-'))
const env = { AUREA_CONFIG_DIR: dir }
const file = path.join(dir, 'home.json')
afterAll(() => fs.rmdirSync(dir))
afterEach(() => fs.rmSync(file, { force: true }))

test('configuration follows the user profile on each OS', () => {
  expect(configDirectory('win32', { LOCALAPPDATA: dir }, 'user')).toBe(path.join(dir, 'Aurea'))
  expect(configDirectory('darwin', {}, dir)).toBe(path.join(dir, 'Library', 'Application Support', 'Aurea'))
})

test.each(['win32', 'darwin'] as const)('LAN is opt-in and test servers stay local on %s', (platform) => {
  expect(networkConfig(env, platform).lan).toBe(false)
  const enabled = { ...env, AUREA_LAN: '1' }
  expect(networkConfig(enabled, platform).lan).toBe(true)
  expect(networkConfig({ ...enabled, AUREA_TEST_DIR: dir }, platform)).toEqual({ lan: false })
  const home = { address: '192.168.1.4' }
  fs.writeFileSync(file, JSON.stringify(home))
  expect(networkConfig(env, platform).lan).toBe(false)
  expect(networkConfig(enabled, platform)).toEqual({ lan: true, homeDir: dir, home })
})

test('saved network restrictions take priority over LAN opt-in', () => {
  const home = { address: '192.168.1.4', network: 'saved profile' }
  fs.writeFileSync(file, JSON.stringify(home))
  expect(networkConfig(env, 'win32')).toEqual({ lan: true, homeDir: dir, home })
  expect(networkConfig({ ...env, AUREA_LAN: '0' }, 'win32')).toEqual({ lan: false })
  expect(() => networkConfig({ ...env, AUREA_LAN: '1' }, 'darwin')).toThrow(/Windows/)
})

test('LAN ignores public, internal and duplicate addresses', () => {
  const info = (address: string, internal = false): os.NetworkInterfaceInfo => ({
    family: 'IPv4',
    address,
    internal,
    mac: '',
    netmask: '',
    cidr: null,
  })
  expect(
    privateAddresses({
      en0: [info('10.0.0.1'), info('172.32.0.2'), info('192.168.1.2', true)],
      en1: [info('10.0.0.1'), info('172.31.1.2')],
    }),
  ).toEqual(['10.0.0.1', '172.31.1.2'])
})
