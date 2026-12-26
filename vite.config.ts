import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import manifest from './package.json' with { type: 'json' }
import { PRICE_HOSTS } from './src/config.ts'

const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "manifest-src 'self'",
  "worker-src 'self'",
  `connect-src 'self' ${Object.values(PRICE_HOSTS).join(' ')}`,
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** Limits the built app to its own files and the price services in src/config.ts. */
const contentPolicy = (): Plugin => ({
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' },
  ],
})

/** Writes the service worker with the exact list of files to keep offline. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const publicFiles = readdirSync('public')
    const files = ['./', ...Object.keys(bundle).filter((file) => file !== 'index.html'), ...publicFiles]
    const hash = createHash('sha256')
    for (const item of Object.values(bundle)) hash.update(item.type === 'chunk' ? item.code : item.source)
    for (const file of publicFiles) hash.update(readFileSync(`public/${file}`))
    const source = readFileSync('src/pwa/sw.js', 'utf8')
      .replace('__VERSION__', hash.digest('hex').slice(0, 12))
      .replace('__FILES__', JSON.stringify(files))
    this.emitFile({ type: 'asset', fileName: 'sw.js', source })
  },
})

export default defineConfig({
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { __APP_VERSION__: JSON.stringify(manifest.version) },
  plugins: [react(), contentPolicy(), offline()],
  test: { include: ['tests/**/*.test.ts'] },
})
