// Converte as renderizações em WebP e monta o vídeo da caixa. Uso: node scripts/estudio/publicar.mjs <fin> <quadros-da-caixa>
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
const [fin, quadros] = process.argv.slice(2)
mkdirSync('public/fotos', { recursive: true }); mkdirSync('public/cenas', { recursive: true })
for (const a of readdirSync(fin).filter((x) => /^[A-Z]{2}-\d+\.png$/.test(x))) for (const [t, w, q] of [['p', 400, 76], ['g', 800, 80]])
  await sharp(`${fin}/${a}`).resize(w).webp({ quality: q, effort: 6 }).toFile(`public/fotos/${a.slice(0, -4)}-${t}.webp`)
if (existsSync(`${fin}/larga.png`)) await sharp(`${fin}/larga.png`).resize(1800).webp({ quality: 78, effort: 6 }).toFile('public/cenas/larga.webp')
if (existsSync(`${fin}/alta.png`)) await sharp(`${fin}/alta.png`).resize(900).webp({ quality: 76, effort: 6 }).toFile('public/cenas/alta.webp')
if (quadros) {
  const l = readdirSync(quadros).filter((x) => x.endsWith('.png')).sort()
  await sharp(`${quadros}/${l.at(-1)}`).webp({ quality: 80 }).toFile('public/cenas/caixa.webp')
  execFileSync(process.env.FFMPEG ?? 'ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-pattern_type', 'glob', '-i', `${quadros}/*.png`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'veryslow', '-movflags', '+faststart', '-an', 'public/cenas/caixa.mp4'])
}
