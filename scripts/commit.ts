import { execFileSync } from 'node:child_process'

export function shortCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim()
  } catch {
    // Source archives can be built without Git metadata.
    return ''
  }
}
