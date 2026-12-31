// Percorre o fluxo do vendedor, tira prints em /prints e confere erros, rolagem lateral,
// área de toque (44 px) e acessibilidade. Uso: npm run build:demo && npm run prints
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { preview } from 'vite'
import lerExcel from 'read-excel-file/node'
const req = createRequire(import.meta.url), { chromium } = req('playwright')
const axe = readFileSync(req.resolve('axe-core/axe.min.js'), 'utf8')
const dir = process.env.SAIDA ?? 'prints'; mkdirSync(dir, { recursive: true })
// foto de teste com proporção diferente de 4:5
const FOTO = { name: 'teste.jpg', mimeType: 'image/jpeg', buffer: await sharp('public/fotos/BC-5001-g.webp').resize(1200, 900, { fit: 'cover' }).jpeg().toBuffer() }
const srv = await preview({ preview: { port: 0 }, logLevel: 'error' }), url = srv.resolvedUrls.local[0]
const nav = await chromium.launch(), problemas = []

async function rodar({ nome, w, h, tema, dpr = 1 }) {
  const cel = w < 768, ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark', hasTouch: cel, isMobile: cel, locale: 'pt-BR' })
  await ctx.addInitScript((t) => { localStorage['estoque:tema'] ??= JSON.stringify(t) }, tema)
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
      await p.fill('#codigo', '999'); await p.click('button >> text=Entrar >> nth=0'); await p.waitForSelector('text=Não achei esse setor'); await foto('02-erro')
      await p.fill('#codigo', '201'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao')
    })
    await passo('catálogo', async () => {
      await foto('03-catalogo')
      await p.fill('#busca', 'oculos'); await p.waitForSelector('text=Nenhum material'); await p.fill('#busca', 'lona')
      await p.waitForFunction(() => document.querySelectorAll('.cartao').length === 1); await p.fill('#busca', ''); await p.waitForTimeout(600)
      await p.click('[aria-label="Adicionar Cartaz A2 Happy Hour"]'); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/${nome}-04-voando.png` })
      const q = p.locator('.cartao [aria-label="Quantidade de Cartaz A2 Happy Hour"]'); if (await q.inputValue() !== '1') diz('não começou em 1')
      await p.waitForTimeout(500); await p.click('.cartao [aria-label="Aumentar Cartaz A2 Happy Hour"]'); await p.waitForTimeout(250); if (await q.inputValue() !== '2') diz('não foi para 2')
      const mais = await p.locator('.cartao [aria-label="Aumentar Cartaz A2 Happy Hour"]').boundingBox(); await p.mouse.move(mais.x + 20, mais.y + 20); await p.mouse.down(); await p.waitForTimeout(1000); await p.mouse.up(); await p.waitForTimeout(300)
      if (+await q.inputValue() < 5) diz('segurar não acelerou'); await foto('04-card'); await q.fill('1'); await q.press('Enter'); await p.waitForTimeout(200); if (await q.inputValue() !== '1') diz('digitar não funcionou')
      await p.click('[aria-label^="Filtros"]'); await foto('05-filtros'); await p.keyboard.press('Escape'); await p.waitForTimeout(400)
    })
    await passo('detalhe', async () => {
      await p.click('h2 >> text=Balde de gelo 5 litros'); await p.waitForTimeout(120); await p.screenshot({ path: `${dir}/${nome}-06-crescendo.png` })
      await foto('07-detalhe'); const d = p.locator('[role=dialog]')
      for (let i = 0; i < 12; i++) await d.locator('[aria-label^=Aumentar]').click()
      await d.locator('text=Limite de 12 por pedido').waitFor(); await foto('08-limite')
      await d.locator('text=Adicionar').click(); await d.locator('text=Já tem').waitFor(); await p.waitForTimeout(1300); await d.locator('text=No limite').waitFor()
      await (cel ? p.click('[role=dialog] >> text=Catálogo') : p.click('[role=dialog] [aria-label=Fechar]')); await p.waitForTimeout(600)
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
      await p.click('text=Enviar pedido'); await p.waitForSelector('text=Informe o código do PDV')
      await p.fill('#cc', '99999'); await p.waitForSelector('text=não está na base'); await p.fill('#cc', '10437'); await p.waitForSelector('text=Para esse canal, vão até 6'); await foto('10-canal'); await p.fill('#cc', '')
      await p.fill('#cn', 'mare'); await p.click('[role=option] >> text=Restaurante Maré Alta'); await p.waitForSelector('text=Maré Alta Refeições')
      await p.fill('#cc', '10437'); await p.waitForSelector('text=L. N. Comércio'); if (await p.inputValue('#cn') !== 'Mercadinho Lua Nova') diz('nome fantasia não veio da base')
      await p.waitForSelector('text=já foi para esse PDV'); await p.click('text=Amanhã'); await foto('10-finalizar')
      await p.click('text=Enviar pedido'); await p.waitForSelector('text=Ajuste os materiais que não vão'); await p.waitForTimeout(700); if (!(await p.locator('text=Ajuste os materiais que não vão').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight - 90 }))) diz('aviso do canal fora da tela'); await foto('10-bloqueio')
      await p.click('text=Ajustar meu pedido'); await p.waitForSelector('text=Para esse canal', { state: 'detached' })
      // toque duplo no botão de enviar
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.startsWith('Enviar pedido')); b.click(); b.click() })
      await p.waitForSelector('text=Pedido enviado'); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${nome}-11-caixa.png` })
      await p.waitForTimeout(3000); await foto('12-enviado'); await p.click('text=Acompanhar pedido'); await p.waitForSelector('h2 >> text=TR-0042'); await p.waitForTimeout(500); await foto('13-pedidos')
      if (await p.locator('li h2').count() !== 4) diz('esperava 4 pedidos (3 do setor + 1)')
      const seg = p.locator('text=Segure para cancelar'); await seg.scrollIntoViewIfNeeded(); const b = await seg.boundingBox()
      const segurar = async (ms) => { await p.mouse.move(b.x + 20, b.y + 10); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up() }
      await segurar(300); await p.waitForTimeout(200); if (!(await seg.count())) diz('cancelou sem segurar até o fim')
      await segurar(1200); await p.waitForSelector('text=voltou para o estoque')
    })
    await passo('saldo mudou', async () => {
      await p.evaluate(() => { location.hash = 'inicio' }); await p.waitForSelector('.cartao'); await p.waitForTimeout(700)
      await p.click('[aria-label="Adicionar Ombrelone 2 m"]')
      await p.evaluate(() => { const b = JSON.parse(localStorage['estoque:demo6']); b.Estoque.filter((x) => x.codigo === 'OB-6001').forEach((x) => { x.reservado = x.total }); localStorage['estoque:demo6'] = JSON.stringify(b); location.hash = 'finalizar' })
      await p.fill('#cc', '10422'); await p.waitForSelector('text=Porto Bebidas'); await p.click('text=Enviar pedido'); await p.waitForSelector('text=Não há saldo'); await p.locator('[role=alert]').scrollIntoViewIfNeeded(); await foto('14-saldo-mudou')
      await p.evaluate(() => { location.hash = 'inicio' }); await p.waitForSelector('.cartao'); await p.click('[aria-label="Ver lista compacta"]'); await foto('15-compacto')
      await p.click('[aria-label*="Abrir opções"]:visible'); await foto('16-pessoa')
    })
    // um acesso por vez: sair do setor, entrar como administrador, e o contrário
    const vai = async (h) => { await p.evaluate((x) => { location.hash = x }, h); await p.waitForTimeout(1000) }
    const virarAdmin = async (t) => { await vai('pessoa'); await p.click('text=Sair deste setor'); await p.click('text=Entrar como administrador'); await p.fill('#senha', 'qualquer'); if (t) await foto(t); await p.keyboard.press('Enter'); await p.waitForSelector('#fundo-admin') }
    const virarVendedor = async () => { await vai('inicio'); await p.fill('#codigo', '201'); await p.keyboard.press('Enter'); await p.waitForSelector('.cartao') }
    await passo('administrador', async () => {
      await vai('pessoa'); await foto('16-pessoa'); if (await p.locator('text=/administrador/i').count()) diz('vendedor vê a área do administrador')
      await virarAdmin('17-senha')
      const linha = p.locator('li button', { hasText: 'TR-0041' }); await linha.waitFor(); await foto('17-pedidos'); await linha.click(); await p.waitForSelector('[role=dialog] >> text=Data de saída')
      const d = p.locator('[role=dialog]'); await d.locator('[aria-label^="Quantidade de Balde"]').fill('3'); await d.locator('text=Hoje').click(); await foto('17-pedido')
      await d.locator('text=Aprovar e separar').click(); await p.waitForSelector('text=TR-0041 aprovado'); await p.waitForTimeout(600); await p.click('text=/^Programados/'); await foto('17-programados')
      await p.locator('li button', { hasText: 'TR-0041' }).click(); await d.locator('text=Já saiu').click(); await p.waitForSelector('text=O estoque já baixou'); await p.waitForTimeout(500)
      await p.click('text=/^Entregues/'); await p.locator('li button', { hasText: 'TR-0041' }).waitFor()
    })
    await passo('controle', async () => {
      await p.click('text=/^Da planilha/'); await p.waitForSelector('text=Para entregar'); await foto('17-controle'); await p.locator('li button', { hasText: 'Mercadinho Lua Nova' }).click()
      const d = p.locator('[role=dialog]'); await d.locator('text=Quem leva').waitFor(); await d.locator('input[id$=motorista]').fill('Nivaldo'); await d.locator('role=switch[name=/Tirar do estoque/]').click(); await foto('17-saida')
      await d.locator('text=Confirmar saída').click(); await p.waitForSelector('text=Saída registrada e estoque baixado'); await p.waitForTimeout(600); await p.click('text=/^Entregues \\d+$/ >> nth=-1'); await p.locator('li button', { hasText: 'Mercadinho Lua Nova' }).waitFor()
    })
    await passo('pdvs', async () => {
      await p.click('role=tab[name="PDVs"]').catch(() => p.click('text=/^PDVs$/')); await p.waitForSelector('text=em material entregue'); await p.fill('#consulta', '10422'); await p.waitForSelector('text=Atenção: já recebeu'); await p.selectOption('#consulta-m', 'BD-3001'); await p.waitForSelector('text=Não enviar'); await foto('17-consulta'); await p.locator('li li button', { hasText: 'Balde de gelo' }).click(); await p.fill('#saida', '2026-10-05'); await p.locator('[role=dialog] >> text=/^Salvar$/').click(); await p.waitForSelector('text=Controle atualizado'); await p.waitForTimeout(600); if (!(await p.locator('li li', { hasText: '05/10/26' }).count())) diz('data de entrega não mudou na lista'); await foto('17-datas'); await p.fill('#consulta', ''); await p.fill('[aria-label="Buscar PDV"]', '20311'); await p.click('text=Boteco da Praça'); await p.waitForSelector('text=TR-0041'); await foto('17-pdvs')
    })
    await passo('planilhas', async () => {
      await p.click('text=/^Planilhas$/'); await p.waitForSelector('text=Baixar em Excel'); await foto('17-planilhas')
      const [baixado] = await Promise.all([p.waitForEvent('download'), p.click('text=Baixar planilha')]); const arq = `${dir}/${nome}.xlsx`; await baixado.saveAs(arq)
      const abas = await lerExcel(arq); if (abas.map((a) => a.sheet).join() !== 'Estoque,Entregues,A entregar,Investido por PDV') diz('abas erradas no Excel')
      if (!abas[1].data.some((l) => l[2] === 'TR-0041' && l[12] === 3)) diz('a saída não apareceu no Excel')
      // a própria planilha baixada serve de teste de leitura
      await p.click('text=Controle de saída'); await p.setInputFiles('[data-planilha]', arq); await p.waitForSelector('text=Qual coluna é o quê?'); await p.selectOption('#aba', '2'); await p.waitForTimeout(300); await foto('17-importar')
      await p.click('text=Voltar para planilhas'); await p.click('text=Hierarquia'); await p.evaluate(() => { const dt = new DataTransfer(); dt.setData('text', 'Setor\tVendedor\tMesa\n201\tHelena Couto\tMesa 2\n202\tGil Nazaré\tMesa 2\n\tSem setor\tMesa 3'); document.querySelector('#colar').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
      await p.waitForSelector('text=2 linhas prontas'); await p.click('text=Gravar 2 linhas'); await p.waitForSelector('text=Hoje: 2 setores')
    })
    await passo('materiais', async () => {
      await p.click('text=/^Materiais$/'); await p.waitForSelector('text=livres'); await foto('17-admin')
      await p.click('text=Novo material'); await p.fill('[role=dialog] input >> nth=0', 'Testeira de teste'); await p.locator('[role=dialog] >> text=Criar material').click(); await p.waitForSelector('text=TE-1001'); await p.waitForTimeout(500); await foto('17-novo'); await p.keyboard.press('Escape'); await p.waitForTimeout(600)
      if (!(await p.locator('text=Ombrelone 2 m').count())) diz('faltou material no admin')
      const chave = p.getByRole('switch', { name: 'Mostrar Balde de gelo 5 litros para os vendedores' })
      await chave.click(); await p.waitForSelector('text=Vendedor não vê'); if (await chave.getAttribute('aria-checked') !== 'false') diz('chave não mudou')
      await foto('17-ocultar'); await virarVendedor()
      await vai('admin-materiais'); if (await p.locator('#fundo-admin, #senha').count() || await p.evaluate(() => localStorage.getItem('estoque:admin'))) diz('vendedor alcança a área do administrador')
      if (await p.locator('.cartao', { hasText: 'Balde de gelo 5 litros' }).count()) diz('vendedor vê material oculto')
      if (await p.locator('.cartao', { hasText: 'Ombrelone 2 m' }).count()) diz('vendedor vê material sem estoque')
      await virarAdmin(); await vai('admin-materiais'); await p.waitForSelector('text=livres'); await p.click('text=/^Ocultos/'); await p.waitForTimeout(300); if (!(await p.locator('main li', { hasText: 'Balde de gelo 5 litros' }).count()) || !(await p.locator('main li', { hasText: 'Ombrelone 2 m' }).count()) || await p.locator('main li', { hasText: 'Cartaz A2' }).count()) diz('filtro de ocultos errado'); await chave.click(); await p.click('[role=group] >> text=Todos'); await p.waitForTimeout(400)
      await p.click('text=Desligar todos'); await p.waitForSelector('text=fora da vista'); await p.click('text=Desfazer'); await p.waitForTimeout(500); if (await p.locator('text=Vendedor não vê').count() !== 1) diz('desfazer não voltou')
      await p.click('[aria-label="Mais opções para todos"]'); await p.waitForTimeout(350); await foto('18-menu'); await p.keyboard.press('Escape')
      await p.click('[aria-label="Abrir Balde de gelo 5 litros"]'); await p.waitForTimeout(600); await p.getByRole('dialog').getByRole('switch', { name: 'Mostrar quantidade de Balde de gelo 5 litros' }).click(); await p.waitForTimeout(300); await foto('19-editor'); await p.click('summary >> text=Regra por canal'); await p.locator('[role=dialog] li', { hasText: 'Mercearia' }).locator('select').selectOption('nao'); await foto('19-canais'); await p.click('text=Salvar regra'); await p.waitForSelector('text=Regra por canal salva'); await p.waitForTimeout(300)
      await p.setInputFiles('[data-foto]', { name: 'x.txt', mimeType: 'image/png', buffer: Buffer.from('nada') }); await p.waitForSelector('text=Não consegui abrir')
      await p.setInputFiles('[data-foto]', FOTO); await p.waitForSelector('text=Salvar foto')
      const d = p.locator('.deslizador'); const c = await d.boundingBox(); await p.mouse.move(c.x + c.width * .1, c.y + 22); await p.mouse.down(); await p.mouse.move(c.x + c.width * .35, c.y + 22, { steps: 5 }); await p.screenshot({ path: `${dir}/${nome}-20-recorte.png` }); await p.mouse.up(); await foto('21-recorte')
      await p.click('text=Salvar foto'); await p.waitForSelector('text=Foto nova em'); await p.waitForTimeout(500)
      if (!(await p.locator('[role=dialog] .cartaz img').getAttribute('src')).startsWith('data:image/webp')) diz('foto enviada não apareceu')
      await foto('22-salva'); await vai('admin-materiais'); await virarVendedor(); await vai('m-BD-3001'); await p.waitForSelector('[role=dialog] >> text=O Trade confirma'); await foto('23-oculto')
      const tela = await p.locator('[role=dialog]').innerText(); if (/\b(70|58|82)\b/.test(tela)) diz('número oculto apareceu para o vendedor')
    })
  } catch { /* já anotado */ }
  await ctx.close()
}

const alvos = [
  { nome: '390', w: 390, h: 844, tema: 'dark', dpr: 1 }, { nome: '390-claro', w: 390, h: 844, tema: 'light' },
  { nome: '1440', w: 1440, h: 900, tema: 'dark' }, { nome: '1440-claro', w: 1440, h: 900, tema: 'light' }, { nome: '360', w: 360, h: 640, tema: 'dark' },
]
await Promise.all(alvos.filter((a) => !process.argv[2] || process.argv.slice(2).includes(a.nome)).map(rodar))
console.log(problemas.length ? problemas.join('\n') : 'Tudo certo.')
await nav.close(); await srv.close(); process.exit(problemas.length ? 1 : 0)
