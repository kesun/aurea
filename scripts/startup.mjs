import { execFileSync } from 'node:child_process'
import path from 'node:path'

if (process.platform !== 'win32') throw Error('This shortcut is for Windows sign-in only.')
const shell = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
// Keep paths out of the command text so spaces and quotes are harmless.
const command = `
$ErrorActionPreference = 'Stop'
$startup = [Environment]::GetFolderPath('Startup')
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Aurea.lnk'))
$link.TargetPath = $env:AUREA_NODE
$link.WorkingDirectory = $env:AUREA_ROOT
$link.Arguments = '"' + (Join-Path $env:AUREA_ROOT 'serve.cjs') + '"'
$link.Description = 'Aurea home collection server'
$link.WindowStyle = 7
$link.Save()
`
execFileSync(shell, ['-NoProfile', '-NonInteractive', '-Command', command], {
  env: { ...process.env, AUREA_NODE: process.execPath, AUREA_ROOT: path.resolve(import.meta.dirname, '..') },
  stdio: 'inherit',
})
console.log('Updated Aurea.lnk for the next Windows sign-in.')
