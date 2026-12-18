const fs = require('node:fs'),
  vm = require('node:vm')
const code = fs.readFileSync('src/client/controller.js', 'utf8')
const views =
  fs.readFileSync('src/client/index.html', 'utf8') +
  fs.readFileSync('src/client/App.tsx', 'utf8') +
  fs
    .readdirSync('src/client/views')
    .map((name) => fs.readFileSync('src/client/views/' + name, 'utf8'))
    .join('\n')
const source = code.slice(
  code.indexOf('export function mount(){') + 'export function mount(){'.length,
  code.lastIndexOf('startApp()'),
)
const s = views.replace(/id=\{?["'](\w+)["']\}?/g, 'id=$1 ') + '\n' + source
function load(env) {
  Object.assign(env, require('../src/domain/style.ts'))
  vm.runInContext(source, env)
}
module.exports = { load, s }
