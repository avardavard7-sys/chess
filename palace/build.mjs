import nextEnv from '@next/env'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { basename } from 'node:path'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
nextEnv.loadEnvConfig(process.cwd(), process.argv.includes('--dev'))
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!url || !key || key.startsWith('sb_secret_')) {
  throw Error('Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
}
const outdir = 'public/palace-assets'
const base = '/palace-assets/'
await mkdir(outdir, { recursive: true })
const scene = JSON.parse(gunzipSync(await readFile('palace/assets/world.bin')))
if (scene.items.length < 6000 || !scene.mesh || scene.items.some((i) => !scene.mesh[i[0]])) {
  throw Error('Incomplete palace model')
}

async function bundle(entry, options = {}) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    outdir,
    minify: true,
    target: 'es2022',
    metafile: true,
    entryNames: '[name]-[hash]',
    assetNames: '[name]-[hash]',
    publicPath: base,
    ...options,
  })
  const [output] = Object.entries(result.metafile.outputs).find(
    ([, meta]) => meta.entryPoint === entry,
  )
  return base + basename(output)
}
const mic = await bundle('palace/src/mic.js')
const worker = await bundle('palace/src/worker.js')
const [js, css] = await Promise.all([
  bundle('palace/src/app.js', {
    format: 'esm',
    define: {
      PALACE_MIC: JSON.stringify(mic),
      PALACE_CHESS_WORKER: JSON.stringify(worker),
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(url),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(key),
    },
    loader: { '.png': 'file', '.bin': 'file', '.mp3': 'file' },
  }),
  bundle('palace/style.css', { loader: { '.png': 'file' } }),
])
await writeFile('palace/manifest.json', JSON.stringify({ js, css }))
console.log('Palace assets ready:', js, css, worker)
