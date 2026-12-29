// Artes fictícias dos impressos. Só texto de campanha: nenhuma marca é desenhada aqui.
// Uso: node artes.mjs <chopp.png> <pasta de saída>
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(import.meta.url)('playwright'), [, , copo, saida] = process.argv
const raiz = join(dirname(fileURLToPath(import.meta.url)), '../..'), b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`
const fonte = b64(join(raiz, 'node_modules/@fontsource-variable/red-hat-display/files/red-hat-display-latin-wght-normal.woff2'), 'font/woff2')
const italico = b64(join(raiz, 'node_modules/@fontsource-variable/red-hat-display/files/red-hat-display-latin-wght-italic.woff2'), 'font/woff2')
const C = `<img src="${b64(copo, 'image/png')}" class="c" `
const luz = (x, y, a, b) => `background:radial-gradient(90% 60% at ${x} ${y},${a},transparent 70%),${b};`
const A = {
  happy: [1190, 1684, luz('50%', '62%', '#2f7d3a', '#0c2613'), `<h1 style="font-size:270px;left:70px;top:70px;font-style:italic">Hoje<br>tem<br>happy<br>hour</h1>${C} style="width:1180px;left:330px;top:760px"><p style="left:76px;bottom:80px;font-size:62px;width:420px">Das 17h às 20h, na mesa de sempre.</p>`],
  churrasco: [1190, 1684, luz('60%', '70%', '#d8552a', '#6d160f'), `<h1 style="font-size:226px;left:70px;top:80px">Carne no<br>ponto,<br>copo<br>gelado</h1>${C} style="width:1120px;left:260px;top:700px"><p style="left:76px;bottom:80px;font-size:66px;width:420px">Combo churrasco<br><b>em casa</b></p>`],
  verao: [1190, 1684, 'background:linear-gradient(#f7a823,#ef6a2c 55%,#c22f4b);', `<i style="width:900px;height:900px;left:145px;top:560px;background:#ffd35a"></i><h1 style="font-size:264px;left:60px;top:60px;color:#fff8e8">Verão<br>na orla</h1>${C} style="width:1260px;left:-30px;top:560px">`],
  porta: [800, 2000, luz('50%', '60%', '#2f7d3a', '#0b2211'), `<h1 style="font-size:236px;left:60px;top:80px;font-style:italic">Abra.<br>Tá no<br>grau.</h1>${C} style="width:1160px;left:-180px;top:760px">`],
  testeira: [1500, 500, luz('80%', '50%', '#2a6fb8', '#0d2a55'), `<h1 style="font-size:210px;left:70px;top:36px;font-style:italic">Bem<br>gelada</h1>${C} style="width:660px;right:60px;top:-150px">`],
  topo: [1300, 620, luz('75%', '60%', '#2f7d3a', '#0c2613'), `<h1 style="font-size:200px;left:60px;top:90px;font-style:italic">Leve<br>gelada</h1>${C} style="width:760px;right:-20px;top:-130px">`],
  lateral: [600, 2000, luz('50%', '30%', '#2f7d3a', '#0c2613'), ''],
  balcao: [1300, 700, luz('70%', '50%', '#8fd0ea', '#1b6a99'), `<h1 style="font-size:240px;left:70px;top:70px">Pega<br>a sua</h1>${C} style="width:840px;right:-60px;top:-130px">`],
  faixa: [3000, 180, 'background:linear-gradient(90deg,#1b6a99,#58b4dc);', `<h1 style="font-size:128px;left:60px;top:18px;font-style:italic">Oferta gelada</h1><h1 style="font-size:128px;left:1240px;top:18px">Leve 12</h1><h1 style="font-size:128px;left:2060px;top:18px;font-style:italic">Oferta gelada</h1>`],
  faixa2: [3000, 300, 'background:linear-gradient(90deg,#e4572e,#f7a823);', `<h1 style="font-size:216px;left:70px;top:24px">Tropical</h1><h1 style="font-size:216px;left:1200px;top:24px;font-style:italic">bem gelado</h1>`],
  rollup: [800, 2000, luz('50%', '65%', '#2b66b0', '#0a1f44'), `<h1 style="font-size:218px;left:58px;top:110px">A noite<br>pede<br>mais<br>uma</h1>${C} style="width:1200px;left:-200px;top:820px">`],
  lona: [1200, 1600, 'background:linear-gradient(160deg,#ffcf4a,#f5863a 60%,#e4572e);', `<i style="width:760px;height:760px;right:-160px;top:-120px;background:#fff3c9"></i><h1 style="font-size:270px;left:70px;bottom:270px">Gelado<br>do seu<br>jeito</h1><p style="left:78px;bottom:110px;font-size:70px">Peça com gelo e limão</p>`],
  bolacha: [1000, 1000, luz('50%', '40%', '#2f7d3a', '#0f3318'), `<i style="inset:46px;border:10px solid #f3efe0"></i><h1 style="font-size:226px;left:0;right:0;text-align:center;top:235px;font-style:italic">mais<br>uma?</h1><p style="left:0;right:0;text-align:center;bottom:150px;font-size:54px">vire se já deu</p>`],
  bolacha2: [1000, 1000, 'background:#e9dcc0;', `<i style="inset:50px;border:8px solid #4a2c17;border-radius:44px"></i><h1 style="font-size:220px;left:100px;top:130px;color:#4a2c17">Boa<br>prosa,<br>bom<br>copo</h1>`],
  bandeja: [1000, 1000, luz('50%', '45%', '#b9382c', '#6b130f'), `<i style="inset:120px;border:8px solid #f4e6c4"></i><h1 style="font-size:190px;left:0;right:0;text-align:center;top:290px;font-style:italic">sempre<br>na mesa</h1>`],
  balde: [2400, 700, 'background:#1c6a2e;', ['0', '1200px'].map((x) => `<h1 style="font-size:178px;left:calc(${x} + 262px);top:180px;font-style:italic">no gelo<br>é melhor</h1>`).join('')],
  camisa: [1200, 1400, 'background:#a81f1a;', `<h1 style="font-size:150px;left:0;right:0;text-align:center;top:430px;font-style:italic">churrasco<br>em casa</h1>`],
}
const nav = await chromium.launch(), p = await nav.newPage(); mkdirSync(saida, { recursive: true })
await Promise.all(Object.entries(A).map(async ([n, [w, h, fundo, corpo]]) => {
  const q = await nav.newPage({ viewport: { width: w, height: h } })
  await q.setContent(`<style>@font-face{font-family:R;src:url(${fonte});font-weight:300 900}@font-face{font-family:R;font-style:italic;src:url(${italico});font-weight:300 900}*{margin:0;box-sizing:border-box}body{position:relative;width:${w}px;height:${h}px;overflow:hidden;font-family:R;color:#f6f3e6;${fundo}}h1{position:absolute;font-weight:850;letter-spacing:-.045em;line-height:.86;z-index:1}p{position:absolute;font-weight:650;line-height:1.1;z-index:3}.c{position:absolute;z-index:2}i{position:absolute;border-radius:50%}</style>${corpo}`)
  await q.evaluate(() => document.fonts.ready); await q.screenshot({ path: join(saida, `${n}.png`) })
}))
await nav.close()
