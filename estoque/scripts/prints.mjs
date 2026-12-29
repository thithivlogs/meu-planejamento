// Percorre o fluxo do vendedor, tira prints em /prints e confere erros, rolagem lateral,
// área de toque (44 px) e acessibilidade. Uso: npm run build && npm run prints
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { preview } from 'vite'
const req = createRequire(import.meta.url), { chromium } = req('playwright')
const axe = readFileSync(req.resolve('axe-core/axe.min.js'), 'utf8')
const dir = process.env.SAIDA ?? 'prints'; mkdirSync(dir, { recursive: true })
const srv = await preview({ preview: { port: 0 }, logLevel: 'error' }), url = srv.resolvedUrls.local[0]
const nav = await chromium.launch(), problemas = []

async function rodar({ nome, w, h, tema, dpr = 1 }) {
  const cel = w < 768, ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: tema, hasTouch: cel, isMobile: cel, locale: 'pt-BR' })
  const p = await ctx.newPage(), diz = (x) => problemas.push(`[${nome}] ${x}`)
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => diz(`erro: ${e}`)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && diz(`console: ${m.text()}`))
  const foto = async (t) => {
    await p.waitForTimeout(650); await p.screenshot({ path: `${dir}/${nome}-${t}.png` })
    const r = await p.evaluate(() => {
      const raiz = document.querySelector('[role=dialog]') ?? document.body
      const peq = [...raiz.querySelectorAll('button,input,select,textarea')].filter((e) => !e.closest('[inert]')).filter((e) => { const b = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return b.width && (b.height < 43.5 || b.width < 43.5) && a.position !== 'absolute' }).map((e) => (e.ariaLabel || e.textContent) + ' ' + JSON.stringify([e.offsetWidth, e.offsetHeight]))
      return { lado: document.documentElement.scrollWidth - innerWidth, peq }
    })
    if (r.lado > 0) diz(`${t}: rolagem lateral de ${r.lado}px`)
    if (r.peq.length) diz(`${t}: toque pequeno: ${r.peq.slice(0, 5).join(' | ')}`)
    await p.evaluate(axe)
    const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] }).then((r) => r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target} ${x.nodes[0].any[0]?.message ?? ''}`)))
    v.forEach((x) => diz(`${t}: axe ${x}`))
  }
  const passo = async (n, f) => { try { await f() } catch (e) { diz(`${n}: ${String(e).split('\n').slice(0, 3).join(' ')}`); await p.screenshot({ path: `${dir}/${nome}-FALHA.png` }); throw e } }
  try {
    await passo('entrada', async () => {
      await p.goto(url); await p.waitForTimeout(1200); await foto('01-entrada')
      await p.fill('#codigo', 'trade26'); await p.click('text=Continuar'); await p.click('text=Mesa 2'); await p.selectOption('#nome', { label: 'Helena Couto' }); await foto('02-quem')
      await p.click('text=Ver catálogo'); await p.waitForSelector('.cartao')
    })
    await passo('catálogo', async () => {
      await foto('03-catalogo')
      await p.fill('#busca', 'oculos'); await p.waitForSelector('text=Nenhum material'); await p.fill('#busca', 'lona')
      await p.waitForFunction(() => document.querySelectorAll('.cartao').length === 1); await p.fill('#busca', ''); await p.waitForTimeout(600)
      await p.click('[aria-label^="Adicionar 10 de Cartaz A2 Happy"]'); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/${nome}-04-voando.png` })
      await p.click('[aria-label^="Filtros"]'); await foto('05-filtros'); await p.keyboard.press('Escape'); await p.waitForTimeout(400)
    })
    await passo('detalhe', async () => {
      await p.click('h2 >> text=Balde de gelo 5 litros'); await p.waitForTimeout(120); await p.screenshot({ path: `${dir}/${nome}-06-crescendo.png` })
      await foto('07-detalhe'); const d = p.locator('[role=dialog]')
      for (let i = 0; i < 12; i++) await d.locator('[aria-label^=Aumentar]').click()
      await d.locator('text=Limite de 12 por pedido').waitFor(); await foto('08-limite')
      await d.locator('text=Adicionar').click(); await d.locator('text=Já tem').waitFor(); await p.waitForTimeout(1300); await d.locator('text=No limite').waitFor()
      await p.click('[role=dialog] >> text=Catálogo'); await p.waitForTimeout(600)
      if (await p.locator('[role=dialog]').count()) diz('detalhe não fechou')
    })
    await passo('carrinho', async () => {
      await p.locator('[data-alvo-carrinho]:visible').click(); await foto('09-carrinho')
      await p.click('[aria-label="Remover Cartaz A2 Happy Hour"]'); await p.waitForTimeout(400); await p.click('text=Desfazer'); await p.waitForTimeout(400)
      if (await p.locator('[role=dialog] li').count() !== 2) diz('desfazer não trouxe o item de volta')
      await p.reload(); await p.waitForTimeout(1100); if (await p.locator('[role=dialog] li').count() !== 2) diz('carrinho não sobreviveu ao recarregar')
      await p.click('text=Finalizar pedido')
    })
    await passo('finalizar', async () => {
      await p.fill('#cc', '10422'); await p.fill('#cn', 'Bar do Porto'); await p.click('text=Amanhã'); await foto('10-finalizar')
      // toque duplo no botão de enviar
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Enviar pedido'); b.click(); b.click() })
      await p.waitForSelector('text=Pedido enviado'); await p.waitForTimeout(150); await p.screenshot({ path: `${dir}/${nome}-11-caixa.png` })
      await p.waitForTimeout(900); await foto('12-enviado'); await p.click('text=Acompanhar pedido'); await p.waitForSelector('h2 >> text=TR-0042'); await p.waitForTimeout(500); await foto('13-pedidos')
      if (await p.locator('li h2').count() !== 4) diz('esperava 4 pedidos (3 de exemplo + 1)')
      await p.click('text=Cancelar pedido'); await p.click('.bg-erro'); await p.waitForSelector('text=voltou para o estoque')
    })
    await passo('saldo mudou', async () => {
      await p.evaluate(() => { location.hash = 'inicio' }); await p.waitForSelector('.cartao'); await p.waitForTimeout(700)
      await p.click('[aria-label^="Adicionar 1 de Ombrelone 2 m"]')
      await p.evaluate(() => { const b = JSON.parse(localStorage['estoque:demo']); const s = b.materiais.find((x) => x.codigo === 'OB-6001').saldos[0]; s.reservado = s.total; localStorage['estoque:demo'] = JSON.stringify(b); location.hash = 'finalizar' })
      await p.click('text=Enviar pedido'); await p.waitForSelector('text=O saldo mudou'); await p.locator('[role=alert]').scrollIntoViewIfNeeded(); await foto('14-saldo-mudou')
      await p.evaluate(() => { location.hash = 'inicio' }); await p.waitForSelector('.cartao'); await p.click('[aria-label="Ver lista compacta"]'); await foto('15-compacto')
      await p.click('[aria-label*="Abrir opções"]'); await foto('16-pessoa')
    })
  } catch { /* já anotado */ }
  await ctx.close()
}

const alvos = [
  { nome: '390', w: 390, h: 844, tema: 'light', dpr: 2 }, { nome: '390-escuro', w: 390, h: 844, tema: 'dark' },
  { nome: '1440', w: 1440, h: 900, tema: 'light' }, { nome: '1440-escuro', w: 1440, h: 900, tema: 'dark' }, { nome: '360', w: 360, h: 640, tema: 'light' },
]
await Promise.all(alvos.filter((a) => !process.argv[2] || process.argv.slice(2).includes(a.nome)).map(rodar))
console.log(problemas.length ? problemas.join('\n') : 'Tudo certo.')
await nav.close(); await srv.close(); process.exit(problemas.length ? 1 : 0)
