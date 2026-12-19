const fs = require('node:fs'),
  vm = require('node:vm')
const ts = require('typescript')
const views =
  fs.readFileSync('src/client/index.html', 'utf8') +
  fs.readFileSync('src/client/App.tsx', 'utf8') +
  fs
    .readdirSync('src/client/views')
    .map((name) => fs.readFileSync('src/client/views/' + name, 'utf8'))
    .join('\n')

const path = require('node:path')
const dir = path.resolve('src/client/features')
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts'))
const external = new Set()
function compile(file) {
  const code = fs.readFileSync(path.join(dir, file), 'utf8')
  const program = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true)
  for (const node of program.statements) {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text.startsWith('../'))
      external.add(path.resolve(dir, node.moduleSpecifier.text))
  }
  return ts
    .transpileModule(code, {
      compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
    })
    .outputText.replace(/^import .*$/gm, '')
    .replace(/^export (?:\{\};)?/gm, '')
}
const first = ['session.ts', 'controls.ts', 'options.ts', 'wardrobe.ts', 'playground.ts']
const source = [...new Set([...first, ...files])].map(compile).join('\n')
const s = views.replace(/id=\{?["'](\w+)["']\}?/g, 'id=$1 ') + '\n' + source
function load(env) {
  env.Event = Event
  for (const file of external) Object.assign(env, require(file))
  vm.runInContext(source, env)
  vm.runInContext(
    `
 for(const key of Object.keys(session))Object.defineProperty(globalThis,key,{configurable:true,get(){return session[key]},set(v){session[key]=v}})
 ` +
      source.slice(
        source.indexOf('function mount() {') + 'function mount() {'.length,
        source.indexOf('startApp();', source.indexOf('function mount() {')),
      ),
    env,
  )
}
module.exports = { load, s }
