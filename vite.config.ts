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
        this.addWatchFile('src/client/offline-worker.js')
      },
      writeBundle() {
        const version = createHash('sha256')
        for (const file of ['app.js', 'app.css', 'index.html', 'offline-worker.js'])
          version.update(fs.readFileSync((file.startsWith('app.') ? 'dist/' : 'src/client/') + file))
        const id = version.digest('hex').slice(0, 16)
        fs.writeFileSync(
          'dist/index.html',
          fs.readFileSync('src/client/index.html', 'utf8').replace('__AUREA_BUILD__', id),
        )
        fs.writeFileSync(
          'dist/offline-worker.js',
          '// ' + id + '\n' + fs.readFileSync('src/client/offline-worker.js', 'utf8'),
        )
      },
    },
  ],
})
