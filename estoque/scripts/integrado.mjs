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
  // caixa e unidade, e o email que sai quando entra pedido
  const foto = async (n) => { if (process.env.SAIDA) { await p.waitForTimeout(700); await p.screenshot({ path: `${process.env.SAIDA}/${n}.png` }) } }
  const admin = async () => { await vai('pessoa'); await p.click('text=Sair deste setor'); await p.click('text=Entrar como administrador'); await p.fill('#senha', 'teste-longo-1'); await p.keyboard.press('Enter'); await p.waitForSelector('#fundo-admin') }
  const vendedor = async () => { await p.click('text=Sair'); await p.fill('#codigo', '201'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao') }
  await admin(); await importar('Estoque contado', 'Material\tQuantidade\tMedida\nTaça\t3\tCaixa(s)', '1 linha'); await vai('admin-materiais'); await p.waitForSelector('text=1 material ainda sai'); await p.click('text=Ligar todos'); await p.click('[aria-label="Mais opções para todos"]'); await p.click('[role=menuitem] >> text=Mostrar quantidades'); await p.waitForTimeout(600)
   await foto('admin-materiais'); await p.click('text=Pedidos'); await p.click('text=Ligar aviso por email'); await p.fill('#para', 'trabalho@exemplo.com'); await foto('admin-avisos'); await p.click('text=Salvar e ligar'); await p.waitForSelector('text=Mandar um teste'); await p.click('text=Mandar um teste'); await p.waitForSelector('text=Teste enviado'); confere(g.estado.emails.length === 1, 'teste não saiu')
  await vai('admin-materiais'); await p.click('text=Preencher'); await p.fill('[id^=cx-]', '12'); await p.waitForSelector('text=viram 36 unidades'); await foto('admin-caixas'); await p.click('text=Salvar 1'); await p.waitForSelector('text=agora sai por unidade'); await p.waitForSelector('text=ainda sai', { state: 'detached' })
  await vai('admin-m-TA-1001'); await p.waitForSelector('label >> text=Unidades por caixa'); await p.locator('label >> text=Unidades por caixa').scrollIntoViewIfNeeded(); await foto('admin-ficha')
  await vai('admin-materiais'); await p.waitForTimeout(500); await vendedor(); await vai('m-TA-1001'); await p.waitForSelector('button >> text=Caixa com 12'); await foto('detalhe-unidade')
  await p.click('button >> text=Caixa com 12'); await p.click('[aria-label="Aumentar Taça"]'); await p.waitForSelector('text=São 24 unidades'); await foto('detalhe-caixa'); await p.click('[role=dialog] >> text=/^Adicionar$/'); await p.waitForSelector('text=2 caixas de 12'); await vai('carrinho'); await p.waitForSelector('text=24 unidades'); await foto('carrinho-caixa')
  await p.click('[aria-label="Pedir Taça por"] >> text=Unidade'); const q = p.locator('[role=dialog] [aria-label="Quantidade de Taça"]'); confere(await q.inputValue() === '24', 'trocar a medida mudou a quantidade'); await q.fill('6'); await q.press('Enter'); await p.waitForTimeout(200); confere(await q.inputValue() === '6', 'não aceitou 6 unidades'); await foto('carrinho-unidade')
  await vai('finalizar'); await p.fill('#cc', '500'); await p.waitForSelector('text=Teste Ltda'); await p.waitForSelector('text=6 unidades'); await foto('finalizar-unidade'); await p.click('text=Enviar pedido'); await p.waitForSelector('text=Pedido enviado')
  const est = g.folhas.get('Estoque').c.find((l) => l[0] === 'TA-1001'); confere(est[2] === 36 && est[3] === 6, `estoque da Taça: ${est}`); confere(g.estado.emails.length === 2 && g.estado.emails[1].body.includes('Taça') && g.estado.emails[1].body.includes('6 unidades'), 'email do pedido não saiu certo')
  if (process.env.SAIDA) { const e = await nav.newPage({ viewport: { width: 640, height: 640 } }); await e.setContent(g.estado.emails[1].htmlBody); await e.screenshot({ path: `${process.env.SAIDA}/email.png` }); await e.close() }
  // pedido pelo nome, recusado com motivo
  await vai('inicio'); await admin(); await vai('admin-planilhas'); await p.click('text=Incluir pessoas'); await p.fill('#eq-nome', 'Rita Lopes'); await p.fill('#eq-funcao', 'Gestão'); await p.click('text=/^Incluir$/'); await p.waitForSelector('text=Rita Lopes já pode entrar'); await foto('equipe')
  await vai('admin-planilhas'); await p.waitForTimeout(500); await p.click('text=Sair'); await p.click('text=/^Nome$/'); await p.fill('#codigo', 'rita lopes'); await foto('entrada-nome'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao'); await p.waitForSelector('button >> text=/^Gestão$/ >> visible=true'); await foto('inicio-nome')
  await p.click('[aria-label="Adicionar Taça"]'); await vai('finalizar'); await p.fill('#cc', '500'); await p.waitForSelector('text=Teste Ltda'); await p.click('text=Enviar pedido'); await p.waitForSelector('text=Pedido enviado'); confere(g.estado.emails.at(-1).body.includes('Quem pediu: Rita Lopes, Gestão'), 'email sem o nome de quem pediu')
  await vai('inicio'); await p.waitForTimeout(400); await vai('pessoa'); await p.click('[role=dialog] >> text=/^Sair$/'); await p.click('text=Entrar como administrador'); await p.fill('#senha', 'teste-longo-1'); await p.keyboard.press('Enter'); await p.click('text=Rita Lopes, Gestão'); await p.click('text=/^Recusar$/'); await p.click('text=Acabou o material.'); await foto('recusar'); await p.click('text=Recusar pedido'); await p.waitForSelector('text=recusado. O material voltou')
  await vai('admin'); await p.waitForTimeout(400); await p.click('text=Sair'); confere(await p.inputValue('#codigo') === 'rita lopes', 'nome não ficou lembrado'); await p.focus('#codigo'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao'); await vai('pedidos'); await p.waitForSelector('text=O Trade não pôde atender'); await p.waitForSelector('text=Acabou o material.'); await foto('motivo')
  await vai('inicio'); await p.waitForSelector('.cartao'); await vai('pessoa'); await p.click('[role=dialog] >> text=/^Sair$/'); await p.click('text=/^Setor$/'); await p.fill('#codigo', '201'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao')
  g.folhas.get('Hierarquia').c[1][1] = 'Outra Pessoa'; await p.waitForTimeout(3000); await vai('pedidos'); await p.waitForSelector('text=Entre com o código do seu setor')
} catch (e) { problemas.push(String(e).split('\n').slice(0, 4).join(' ')); if (process.env.SAIDA) await p.screenshot({ path: `${process.env.SAIDA}/integrado-FALHA.png` }) }
console.log(problemas.join('\n') || 'Tudo certo.')
await nav.close(); rmSync(pasta, { recursive: true, force: true }); process.exit(problemas.length ? 1 : 0)
