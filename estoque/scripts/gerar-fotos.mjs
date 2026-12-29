// Gera as "fotos" de exemplo em public/fotos (400 e 1200 px, WebP).
// Uso: npm run fotos            (todas)
//      npm run fotos -- BD-3001 (só algumas)
// Precisa do Playwright com Chromium instalado.
import { build } from 'esbuild'
import sharp from 'sharp'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const LADO = Number(process.env.LADO ?? 1200), AMOSTRAS = Number(process.env.AMOSTRAS ?? 80)
const js = (await build({ entryPoints: ['scripts/cena.js'], bundle: true, write: false, format: 'iife' })).outputFiles[0].text
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const pag = await nav.newPage()
pag.on('console', m => m.type() === 'error' && console.log(m.text())); pag.on('pageerror', e => console.log(String(e)))
await pag.setContent('<body></body>'); await pag.addScriptTag({ content: js })
await pag.evaluate(l => { window.r = window.montar(l) }, LADO)
const pedidos = process.argv.slice(2), todos = await pag.evaluate(() => Object.keys(window.PECAS))
for (const c of pedidos.length ? pedidos : todos) {
  const t = Date.now(), png = Buffer.from((await pag.evaluate(([c, n]) => window.r(c, n), [c, AMOSTRAS])).split(',')[1], 'base64')
  await sharp(png).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/fotos/${c}-1200.webp`)
  await sharp(png).resize(400).webp({ quality: 80, alphaQuality: 85 }).toFile(`public/fotos/${c}-400.webp`)
  console.log(c, Date.now() - t, 'ms')
}
await nav.close()
