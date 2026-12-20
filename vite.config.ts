import {shortCommit} from './scripts/commit.ts'
import {build} from 'esbuild'
import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'src/client/main.tsx',
      name: 'Aurea',
      formats: ['iife'],
      fileName: () => 'app.js',
      cssFileName: 'app',
    },
    target: 'es2022',
  },
  plugins: [
    {
      name: 'aurea-assets',
      buildStart() {
        for (const file of fs.readdirSync('assets', { recursive: true, encoding: 'utf8' })) {
          const src = path.join('assets', file)
          if (!fs.statSync(src).isFile()) continue
          this.addWatchFile(src)
          if (
            /^(aurea\.png|aurea-rays\.webp|hair-\d\.webp|ImperialScript-Regular\.ttf|royal-damask\.svg|app\.webmanifest)$/.test(
              path.basename(file),
            )
          )
            this.emitFile({ type: 'asset', fileName: path.basename(file), source: fs.readFileSync(src) })
        }
        this.addWatchFile('src/client/index.html')
        this.addWatchFile('src/worker/worker.ts')
      },
      async writeBundle(_, bundle) {
        const version = createHash('sha256')
        const assets = Object.keys(bundle).sort().map((name) => {
          const data = fs.readFileSync(path.join('dist', name))
          if (data.length > 4 * 1024 * 1024) throw new Error(name + ' exceeds the 4 MiB precache limit')
          version.update(data)
          // Match Workbox's cache revisions so installed clients can reuse unchanged files.
          return { name, revision: createHash('md5').update(data).digest('hex') }
        })
        const template = fs.readFileSync('src/client/index.html', 'utf8').replace('__AUREA_COMMIT__', shortCommit())
        const id = version.update(template).update(fs.readFileSync('src/worker/worker.ts')).digest('hex').slice(0, 16)
        const html = template.replace('__AUREA_BUILD__', id).replace(/app\.(css|js)"/g, 'app.$1?v=' + id + '"')
        const entries = assets.map(({ name, revision }) => ({
          url: '/' + name + (/^app\.(js|css)$/.test(name) ? '?v=' + id : ''),
          revision,
        }))
        entries.push({ url: '/', revision: id })
        const worker=await build({
          entryPoints:['src/worker/worker.ts'],bundle:true,minify:true,write:false,target:'es2022',
          define:{'process.env.NODE_ENV':'"production"',PRECACHE:JSON.stringify(entries)}
        })
        fs.writeFileSync('dist/offline-worker.js',worker.outputFiles[0].contents)
        fs.writeFileSync('dist/index.html',html)
      },
    },
  ],
})
