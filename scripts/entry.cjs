const fs = require('node:fs')
const path = require('node:path')
const { spawnSync, spawn } = require('node:child_process')
process.chdir(path.resolve(__dirname, '..'))

const args = ['node_modules/vite/bin/vite.js', 'build']
const paths = [
  'src/client',
  'src/domain',
  'src/engines',
  'src/shared',
  'src/worker',
  'assets',
  'vite.config.ts',
  'scripts/commit.ts',
  'package-lock.json',
].filter((p) => fs.existsSync(p))
const built = fs.existsSync('dist/index.html') ? fs.statSync('dist/index.html').mtimeMs : 0
const { shortCommit } = require('./commit.ts')
const versionChanged =
  built &&
  !fs.readFileSync('dist/index.html', 'utf8').includes(`name="aurea-commit" content="${shortCommit()}"`)
const outdated =
  versionChanged ||
  paths.some((p) =>
    [
      p,
      ...(fs.statSync(p).isDirectory()
        ? fs.readdirSync(p, { recursive: true }).map((f) => path.join(p, f))
        : []),
    ].some((file) => fs.statSync(file).mtimeMs > built),
  )
if (outdated || !['app.js', 'app.css', 'offline-worker.js'].every((f) => fs.existsSync('dist/' + f))) {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' })
  if (r.status !== 0) process.exit(1)
}
if (!process.env.AUREA_TEST_DIR && process.env.AUREA_WATCH !== '0') {
  let building = false,
    again = false,
    timer
  function rebuild() {
    if (building) {
      again = true
      return
    }
    building = true
    spawn(process.execPath, args, { stdio: 'inherit', windowsHide: true }).once('close', () => {
      building = false
      if (again) {
        again = false
        rebuild()
      }
    })
  }
  for (const p of paths.filter((p) => fs.statSync(p).isDirectory()))
    fs.watch(p, { recursive: true }, () => {
      clearTimeout(timer)
      timer = setTimeout(rebuild, 250)
    })
}
