// Testa o site ligado ao Code.gs (com um Google de mentira): importa, põe foto, pede e derruba a sessão. Uso: npm run integrado
import http from 'node:http'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { build, preview } from 'vite'
import { google } from '../servidor/google-falso.mjs'
const { chromium } = createRequire(import.meta.url)('playwright'), g = google(); g.prepararPlanilha(); g.senha('teste-longo-1')
const problemas = [], confere = (ok, t) => ok || problemas.push(t), pasta = mkdtempSync(`${tmpdir()}/estoque-`)
const api = http.createServer((q, r) => {
  let b = ''; if (q.method === 'OPTIONS') problemas.push('o navegador fez a checagem que o Google não responde')
  q.on('data', (x) => { b += x }).on('end', async () => { r.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); r.end(b && JSON.stringify(await g.enviar(JSON.parse(b)))) })
})
await new Promise((ok) => api.listen(0, ok))
process.env.VITE_SERVIDOR = `http://localhost:${api.address().port}/exec`
await build({ build: { outDir: pasta, emptyOutDir: true }, logLevel: 'error' })
const srv = await preview({ build: { outDir: pasta }, preview: { port: 0 }, logLevel: 'error' })
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' }); p.setDefaultTimeout(8000)
p.on('pageerror', (e) => problemas.push(String(e))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problemas.push(m.text()))
const vai = (h) => p.evaluate((x) => { location.hash = x }, h)
const importar = async (qual, t, n) => {
  await vai('admin-planilhas'); await p.click(`strong >> text=${qual}`)
  await p.evaluate((x) => { const d = new DataTransfer(); d.setData('text', x); document.querySelector('#colar').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, t)
  await p.click(`text=Gravar ${n}`); await p.waitForSelector('text=Baixar em Excel')
}
try {
  await p.goto(srv.resolvedUrls.local[0]); await p.click('text=Entrar como administrador'); confere(!(await p.locator('text=demonstração').count()), 'texto de demonstração no site real')
  await p.fill('#senha', 'errada'); await p.keyboard.press('Enter'); await p.waitForSelector('text=Senha não confere')
  await p.fill('#senha', 'teste-longo-1'); await p.keyboard.press('Enter'); await p.waitForSelector('text=Nenhum pedido novo')
  await importar('Hierarquia', 'Setor\tVendedor\n201\tPessoa Um', '1 linha')
  await importar('Base de clientes', 'Código\tNome Fantasia\tRazão Social\tCanal\tSetor\n500\tBar Teste\tTeste Ltda\tBar\t201', '1 linha')
  await importar('Estoque contado', 'Material\tQuantidade\tValor\nBalde\t5\t30\nCartaz\t50\t2,5', '2 linhas')
  await vai('admin-materiais'); await p.waitForSelector('text=livres'); await p.click('text=Ligar todos'); await p.waitForSelector('text=à mostra para'); await p.click('[aria-label="Mais opções para todos"]'); await p.click('[role=menuitem] >> text=Mostrar quantidades'); await p.waitForSelector('text=Quantidade visível em'); await vai('admin-m-BA-1001'); await p.setInputFiles('[data-foto]', 'public/fotos/BC-5001-g.webp'); await p.click('text=Salvar foto'); await p.waitForSelector('text=Foto nova em')
  await vai('inicio'); await p.fill('#codigo', '0201'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao')
  await p.waitForFunction(() => [...document.querySelectorAll('.cartao img')].some((i) => i.src.startsWith('data:image/webp') && i.naturalWidth))
  if (process.env.SAIDA) { await p.waitForTimeout(800); await p.screenshot({ path: `${process.env.SAIDA}/integrado.png` }) }
  await p.click('[aria-label="Adicionar Balde"]'); await vai('finalizar'); await p.fill('#cc', '500'); await p.waitForSelector('text=Teste Ltda'); await p.click('text=Enviar pedido'); await p.waitForSelector('text=Pedido enviado')
  confere(g.folhas.get('Estoque').c[1][3] === 1, 'não reservou na planilha')
  g.folhas.get('Hierarquia').c[1][1] = 'Outra Pessoa'; await p.waitForTimeout(3000); await vai('pedidos'); await p.waitForSelector('text=Entre com o código do seu setor')
} catch (e) { problemas.push(String(e).split('\n').slice(0, 4).join(' ')); if (process.env.SAIDA) await p.screenshot({ path: `${process.env.SAIDA}/integrado-FALHA.png` }) }
console.log(problemas.join('\n') || 'Tudo certo.')
await nav.close(); rmSync(pasta, { recursive: true, force: true }); process.exit(problemas.length ? 1 : 0)
