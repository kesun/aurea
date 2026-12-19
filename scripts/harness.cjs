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
const s =
  views.replace(/(?:closeId|wrapperId|labelId)=/g, 'id=').replace(/id=\{?["'](\w+)["']\}?/g, 'id=$1 ') +
  '\n' +
  source
// Render the same React panels in the lightweight DOM used by smoke.cjs.
const react = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { useResults, present } = require('../src/client/stores/results.ts')
const { registerHooks }=require('node:module')
const { fileURLToPath }=require('node:url')
const hooks=registerHooks({
 resolve(specifier,context,next){
 if(specifier==='./ProductCards')specifier+='.tsx'
 return next(specifier,context)
 },
 load(url,context,next){
 if(!url.endsWith('.tsx'))return next(url,context)
 return {format:'commonjs',shortCircuit:true,source:ts.transpileModule(fs.readFileSync(fileURLToPath(url),'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ESNext,jsx:ts.JsxEmit.ReactJSX}
 }).outputText}
 }
})
const panels=require('../src/client/components/Results.tsx')
hooks.deregister()
function load(env) {
  env.Event = Event
  env.AbortController = AbortController
  for (const file of external) Object.assign(env, require(file))
  env.present = (name, value) => {
    present(name, value)
    Object.assign(useResults.getInitialState(),useResults.getState())
    const view = panels[name[0].toUpperCase() + name.slice(1)]
    env.document.getElementById(name).innerHTML = renderToStaticMarkup(react.createElement(view))
  }
  vm.runInContext(source, env)
  const refreshLegacyViews=env.render
  env.render=()=>{
    refreshLegacyViews()
    const {fashion,beautyView,hairView}=env.useNavigation.getState()
    if(hairView||(!fashion&&beautyView==='playground'))return
    const {items,rev}=env.currentInventory()
    const {grid,count}=env.collectionModel(items,env.useFilters.getState(),env.useAvailability.getState().value,fashion,!fashion&&beautyView==='library',env.currentSort(),false,rev)
    env.gridModel=grid
    env.document.getElementById('count').textContent=count
    env.document.getElementById('grid').innerHTML=renderToStaticMarkup(react.createElement(panels.Grid,{model:grid}))
  }
  vm.runInContext(
    `
 for(const [key,field] of Object.entries({items:'items',revision:'rev',hairPrefs:'hairPrefs'})){
 Object.defineProperty(globalThis,key,{configurable:true,get(){return session[key]},set(value){publishInventory({...currentInventory(),[field]:value})}})
 }
 for(const key of Object.keys(session))Object.defineProperty(globalThis,key,{configurable:true,get(){return session[key]},set(v){session[key]=v}})
 ` +
      source.slice(
        source.indexOf('function mount() {') + 'function mount() {'.length,
        source.indexOf('return () => {', source.indexOf('function mount() {')),
      ),
    env,
  )
}
module.exports = { load, s }
