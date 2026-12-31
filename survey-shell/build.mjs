// Build static survey shell: esbuild JS + Tailwind v4 (postcss) CSS.
import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
mkdirSync(new URL('./assets', import.meta.url), { recursive: true })
await build({
  entryPoints: [new URL('./entry.jsx', import.meta.url).pathname],
  bundle: true, minify: true, format: 'iife',
  outfile: new URL('./assets/app.js', import.meta.url).pathname,
  loader: { '.css': 'empty' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const cssIn = readFileSync(new URL('../src/components/directions/directions.css', import.meta.url), 'utf8')
const out = await postcss([tailwind()]).process(cssIn, {
  from: new URL('../src/components/directions/directions.css', import.meta.url).pathname })
writeFileSync(new URL('./assets/app.css', import.meta.url), out.css)
console.log('shell built', out.css.length, 'css bytes')
