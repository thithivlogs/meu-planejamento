// Teste de ponta a ponta do site com o FDS em Foco ligado (servidor 3.0+): escolha de painel, FDS e volta ao Giro.
// Usa o Codigo.gs de verdade no simulador e dados FICTÍCIOS. Rodar:  node giro-foco/testes/site-fds.e2e.js
// Com a cópia local da planilha real do FDS (nunca versionar):  GIRO_FDS_REAL=/caminho/fds.json node giro-foco/testes/site-fds.e2e.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { criarAmbiente } = require('./simulador-apps-script');
const { estadoAntigo, clientesFicticios, fdsFicticio, SENHA_ADMIN_TESTE, comNomesDaPlanilha, NOMES_FDS } = require('./dados-ficticios');

const RAIZ = path.join(__dirname, '..');
const URL_NUVEM = 'https://nuvem.teste/macros/s/teste/exec';
const REAL = process.env.GIRO_FDS_REAL ? JSON.parse(fs.readFileSync(process.env.GIRO_FDS_REAL, 'utf8')) : null;

const amb = criarAmbiente({
  propriedades: { GIRO_CDA_CLOUD_STATE: JSON.stringify(estadoAntigo(clientesFicticios())) },
  abasIniciais: comNomesDaPlanilha(REAL || fdsFicticio()),   // planilha única: abas do FDS com prefixo FDS_
  arquivosHtml: { FdsApp: fs.readFileSync(path.join(RAIZ, 'fds', 'FdsApp.html'), 'utf8'), FdsImagens: fs.readFileSync(path.join(RAIZ, 'fds', 'FdsImagens.html'), 'utf8') },
});
amb.ctx.migrarDadosAntigos();
// A página como o Apps Script 3.0 entrega: com a escolha de painel ligada.
const SITE = fs.readFileSync(path.join(RAIZ, 'site', 'index.html'), 'utf8').replace('window.GIRO_FDS_ATIVO || false', 'true');
const linhas = nome => { const a = amb.abas[NOMES_FDS[nome] || nome]; return a.getRange(1, 1, a.getLastRow(), 11).getValues(); };

async function aparelho(navegador) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(u => { window.GIRO_URL_NUVEM = u; }, URL_NUVEM);
  await ctx.route('**/*', async route => {
    const q = route.request();
    if (q.url().startsWith('http://giro.teste/')) return route.fulfill({ contentType: 'text/html', body: SITE });
    if (q.url().startsWith(URL_NUVEM)) return route.fulfill({ contentType: 'application/json', body: JSON.stringify(amb.post(JSON.parse(q.postData() || '{}'))) });
    return route.abort();   // fontes e CDN de fora: o site precisa funcionar mesmo sem elas
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto('http://giro.teste/');
  return { ctx, p, erros };
}
async function entrar(p, perfil, codigo) {
  await p.click(`[data-perfil="${perfil}"]`);
  await p.fill('#entCodigo', codigo); await p.fill('#entSenha', codigo);
  await p.click('#btnEntrar');
  await p.waitForSelector('#telaEscolha:not([hidden])', { timeout: 15000 });
}
async function abrirFds(p) {
  await p.click('[data-painel="fds"]');
  await p.waitForSelector('#fds-root [data-dia]', { timeout: 20000 });
}

(async () => {
  const nav = await chromium.launch();
  const passos = [];
  const ok = m => passos.push('✓ ' + m);
  try {
    const vend = REAL ? '15627' : '15623';
    const V = await aparelho(nav);
    await entrar(V.p, 'VENDEDOR', vend);
    assert.equal(await V.p.isVisible('#app'), false, 'o Giro só aparece depois da escolha');
    assert.equal(await V.p.$$eval('#telaEscolha .painel-opcao', l => l.length), 2);
    ok('depois do login aparece a escolha: Giro de refrigeração ou Oportunidades de FDS');
    await V.p.waitForSelector('[data-atual="fds"]:not([hidden])', { timeout: 10000 });
    assert.match(await V.p.textContent('[data-atual="fds"]'), /^FDS atualizado (hoje|ontem|em \d{2}\/\d{2})/);
    assert.match(await V.p.textContent('[data-atual="giro"]'), /^Refrigeração atualizada /);
    assert.match(await V.p.textContent('#telaEscolha'), /Rota em Foco[\s\S]*Parceria Trade \+ Time Comercial · CDA Belém/);
    ok('a escolha mostra "Refrigeração atualizada …" e "FDS atualizado …", com o nome Rota em Foco');

    await abrirFds(V.p);
    if (REAL) {
      assert.match(await V.p.textContent('#fds-root'), /Jefferson Souza da Silva/);
      await V.p.click('#fds-root [data-dia="Quinta"]');
      const t = (await V.p.textContent('#fds-root')).replace(/\s+/g, ' ');
      assert.match(t, /Clientes de quinta\s*11/); assert.match(t, /Pontos em jogo\s*435/);
      ok('vendedor 15627 no FDS: Jefferson Souza da Silva, quinta com 11 clientes e 435 pts');
    } else {
      await V.p.click('#fds-root [data-dia="Quinta"]');
      ok('vendedor abre o FDS com o mesmo login do Giro');
    }
    const antes = linhas('Vendas_FDS').length;
    await V.p.click('#fds-root [data-mk]');
    await V.p.waitForFunction(() => /marcado como vendido/i.test(document.querySelector('#fds-root #toast').textContent), null, { timeout: 10000 });
    await V.p.waitForTimeout(500);
    const venda = linhas('Vendas_FDS');
    assert.equal(venda.length, antes + 1);
    assert.equal(String(venda[venda.length - 1][2]), vend);
    assert.equal(venda[venda.length - 1][7], 'Informada');
    ok(`marcou um SKU vendido: linha nova na aba Vendas_FDS (setor ${vend}, ${venda[venda.length - 1][4]})`);

    const outro = REAL ? '15623' : '15619';
    const recusa = await V.p.evaluate(([u, outroSetor]) => fetch(u, { method: 'POST', body: JSON.stringify({ acao: 'fds', fn: 'fdsMarcarVenda',
      args: [JSON.parse(localStorage.getItem('giro_sessao')).token, outroSetor, '1', 'HNKRET', true] }) }).then(r => r.json()), [URL_NUVEM, outro]);
    assert.equal(recusa.ok, false); assert.match(recusa.erro, /não tem acesso/);
    ok('vendedor tentando marcar no setor de outro: o servidor recusa');

    await V.p.click('#fds-root #outBtn');
    await V.p.waitForSelector('#telaEscolha:not([hidden])');
    assert.equal(await V.p.$eval('[data-ultimo="true"]', e => e.dataset.painel), 'fds');
    await V.p.click('[data-painel="giro"]');
    await V.p.waitForSelector('#app:not([hidden]) #principal .vista');
    assert.equal(await V.p.isVisible('#fds-root'), false);
    await V.p.click('#btnTrocarPainel');
    await V.p.waitForSelector('#telaEscolha:not([hidden])');
    ok('"Voltar ao início" leva à escolha (FDS destacado como último), o Giro abre e "Trocar painel" volta à escolha');

    const S = await aparelho(nav);
    const mesa = REAL ? '31476' : '31470';
    await entrar(S.p, 'SUPERVISOR', mesa);
    await abrirFds(S.p);
    await S.p.waitForSelector('#fds-root #planoForm', { timeout: 15000 });
    await S.p.fill('#fds-root #plOque', 'Ativar Heineken Long Neck nos clientes de quinta');
    await S.p.fill('#fds-root #plResp', 'Supervisor');
    await S.p.click('#fds-root #planoForm button[type="submit"]');
    await S.p.waitForFunction(() => /Plano salvo/.test(document.querySelector('#fds-root #toast').textContent), null, { timeout: 10000 });
    const plano = linhas('Planos_Acao').pop();
    assert.equal(String(plano[1]), mesa); assert.equal(plano[5], 'Ativar Heineken Long Neck nos clientes de quinta'); assert.equal(plano[9], 'Mesa ' + mesa);
    ok(`supervisor ${mesa} salvou um plano de ação pela tela: linha nova na aba Planos_Acao`);

    const A = await aparelho(nav);
    await A.p.click('[data-perfil="ADMIN"]'); await A.p.fill('#entSenha', SENHA_ADMIN_TESTE); await A.p.click('#btnEntrar');
    await A.p.waitForSelector('#telaEscolha:not([hidden])', { timeout: 15000 });
    await A.p.click('[data-painel="fds"]');
    await A.p.waitForFunction(() => /Base do dia/i.test(document.querySelector('#fds-root').textContent), null, { timeout: 20000 });
    await A.p.click('#fds-root #outBtn'); await A.p.click('[data-painel="giro"]');
    await A.p.waitForSelector('[data-aba="admin"]');
    ok('admin: o cartão FDS abre o painel do admin do FDS (Base do dia) e o admin do Giro continua no Giro');

    const erros = [...V.erros, ...S.erros, ...A.erros];
    assert.deepEqual(erros, []);
    ok('nenhum erro de JavaScript');
    console.log(passos.join('\n') + '\n\nTodos os testes do FDS passaram' + (REAL ? ' (com a planilha real do FDS).' : '.'));
  } catch (e) {
    console.log(passos.join('\n'));
    console.error('\n✗ FALHOU:', e.message);
    process.exitCode = 1;
  } finally {
    await nav.close();
  }
})();
