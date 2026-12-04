// Tira os prints do site (celular 390 px, dados FICTÍCIOS) usados na apresentação animada.
// Usa o Codigo.gs de verdade no simulador do Apps Script, igual aos testes. Rodar:
//   node giro-foco/apresentacao/capturar-telas.js      → grava os PNG em giro-foco/apresentacao/telas-png/
// Depois: python3 giro-foco/apresentacao/converter-telas.py  (PNG → WebP em telas/)
'use strict';
process.env.TZ = 'America/Belem';   // "hoje" igual ao do site e do FDS (horário de Belém)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const T = path.join(__dirname, '..', 'testes');
const { criarAmbiente } = require(path.join(T, 'simulador-apps-script'));
const { SENHA_ADMIN_TESTE, estadoAntigo, fdsFicticio, comNomesDaPlanilha } = require(path.join(T, 'dados-ficticios'));

const RAIZ = path.join(__dirname, '..');
const SAIDA = path.join(__dirname, 'telas-png');
fs.mkdirSync(SAIDA, { recursive: true });
const URL_NUVEM = 'https://nuvem.teste/macros/s/teste/exec';

// ---------- dados de vitrine (todos inventados) ----------
const hoje = new Date();
const dd = n => String(n).padStart(2, '0');
const hojeBR = `${dd(hoje.getDate())}/${dd(hoje.getMonth() + 1)}/${hoje.getFullYear()}`;
const PESSOAS = { '15623': 'Carlos Mendes', '15619': 'Rafael Costa', '15627': 'Fernanda Rocha', '15640': 'Diego Martins', '15610': 'Juliana Alves', '15631': 'Marcos Lima' };
const MESAS = { '31470': 'Paula Ribeiro', '31472': 'André Souza' };
const SETOR_MESA = { '15623': '31470', '15619': '31470', '15627': '31470', '15640': '31470', '15610': '31472', '15631': '31472' };
const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
const DIA_HOJE = DIAS_SEMANA[Math.min(Math.max(hoje.getDay(), 1), 5) - 1];
const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
const ontemBR = `${dd(ontem.getDate())}/${dd(ontem.getMonth() + 1)}/${ontem.getFullYear()}`;
const CLIENTES = {
  '15623': [
    ['Bar do Zé', 'Bar', 'GIRO ZERO', 'BAIXO DESEMPENHO', 0, 2, 2],
    ['Adega Boa Vista', 'Adega', 'GIRO ZERO', 'GIRO ZERO', 0, 2, 1],
    ['Choperia Ver-o-Peso', 'Bar', 'BAIXO DESEMPENHO', 'GIRO EFICIENTE', 1.1, 2.4, 2],
    ['Mercadinho Sol Nascente', 'Mercado', 'BAIXO DESEMPENHO', 'GIRO ZERO', 0.9, 2, 1],
    ['Conveniência Nazaré', 'Conveniência', 'BAIXO DESEMPENHO', 'BAIXO DESEMPENHO', 1.3, 2.2, 1],
    ['Restaurante Sabor do Pará', 'Restaurante', 'GIRO EFICIENTE', 'GIRO ZERO', 2.6, 2.2, 2],
    ['Lanchonete Umarizal', 'Lanchonete', 'GIRO EFICIENTE', 'BAIXO DESEMPENHO', 2.1, 1.8, 1],
    ['Bar Esquina 22', 'Bar', 'GIRO EFICIENTE', 'GIRO EFICIENTE', 3.2, 2.5, 3],
    ['Distribuidora Marambaia', 'Mercado', 'GIRO EFICIENTE', 'BAIXO DESEMPENHO', 2.4, 2, 1],
  ],
};
const OUTROS = ['Bar Batista Campos', 'Adega Pedreira', 'Mercado Cremação', 'Bar Reduto', 'Quiosque Doca', 'Petiscaria Guamá', 'Adega Telégrafo', 'Bar Jurunas'];
const STATUS = ['GIRO ZERO', 'BAIXO DESEMPENHO', 'GIRO EFICIENTE'];

function clientesVitrine() {
  const lista = [];
  let n = 0;
  const add = (setor, [nome, cat, st, ini, real, meta, ativos]) => {
    n++;
    const mesa = SETOR_MESA[setor];
    lista.push({
      mes: 'Nov', regional: 'DIR REG NORTE', idCentro: '0026', idOrg: '5087', operacao: 'CDA BELEM',
      statusGiro: st, matriz: 'OURO', idCliente: String(2000 + n).padStart(7, '0'), cliente: nome,
      cnpj: '0' + String(n).padStart(13, '0'), idGrupo: 'B4', grupo: cat, categoria: cat,
      supId: mesa, supNome: MESAS[mesa], setorId: setor, vendedorNome: PESSOAS[setor],
      ativos, realHL: real, metaHL: meta, retornoPct: 0, unir: '', expurgado: 'NAO',
      monthStartStatus: ini, monthStartHL: 0.5, prevStatus: st, prevHL: 0.5, vendaInformada: false,
      vendaCaixas: 0, vendaObs: '', vendaAutor: '', vendaData: '', saidaConfirmada: false,
      visita: n % 3 ? DIA_HOJE : DIAS_SEMANA[(DIAS_SEMANA.indexOf(DIA_HOJE) + 1 + n % 4) % 5],
    });
  };
  CLIENTES['15623'].forEach(c => add('15623', c));
  ['15619', '15610', '15631', '15627', '15640'].forEach((setor, k) => OUTROS.forEach((nome, i) => {
    const st = STATUS[(i + k) % 3], ini = STATUS[(i + k + 1) % 3];
    add(setor, [nome + (k ? ' ' + (k + 1) : ''), i % 2 ? 'Adega' : 'Bar', st, ini, st === 'GIRO ZERO' ? 0 : st === 'GIRO EFICIENTE' ? 2.4 : 1.1, 2, 1 + (i % 3)]);
  }));
  return lista;
}

function historicoVitrine() {   // curva do mês: giro zero caindo, eficiente subindo
  const pts = [];
  for (let d = 1; d <= Math.min(hoje.getDate(), 28); d += 3) {
    const k = d / 28;
    const zero = 38 - 18 * k, efic = 30 + 22 * k;
    pts.push({ dateLabel: `${dd(d)}/${dd(hoje.getMonth() + 1)}`, totalClients: 33, totalAtivos: 50,
      zeroAtivos: 0, baixoAtivos: 0, eficAtivos: 0, zeroPct: +zero.toFixed(1), baixoPct: +(100 - zero - efic).toFixed(1), eficPct: +efic.toFixed(1) });
  }
  return pts;
}

function fdsVitrine() {
  const f = fdsFicticio();
  const dia = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'][Math.min(Math.max(hoje.getDay(), 1), 5) - 1];
  const linha = (setor, cod, nome, canal, visita, skus, pts) =>
    [setor, PESSOAS[setor], cod, nome, canal, visita, String(skus.split('|').length), skus, String(pts), SETOR_MESA[setor]];
  f.Envio = [f.Envio[0],
    linha('15623', '900101', 'BAR DO ZÉ', 'Bar A/B', dia, 'HNKRET | AMSRET', 65),
    linha('15623', '900102', 'CHOPERIA VER-O-PESO', 'Bar A/B', dia, 'HNKRET | HNKLN330 | PRAYA', 50),
    linha('15623', '900103', 'MERCADINHO SOL NASCENTE', 'Adega', dia, 'HNKLATA | FYS', 15),
    linha('15623', '900104', 'BAR ESQUINA 22', 'Bar A/B', dia, 'AMSRET', 30),
    linha('15623', '900105', 'ADEGA BOA VISTA', 'Adega', 'Terça', 'HNKLN330', 10),
    linha('15619', '900106', 'BAR BATISTA CAMPOS', 'Bar A/B', dia, 'HNKRET', 35),
    linha('15619', '900107', 'ADEGA PEDREIRA', 'Adega', 'Segunda', 'HNKLN330 | FYS', 15),
    linha('15619', '900108', 'BAR REDUTO', 'Bar A/B', 'Quarta', 'HNKRET | AMSRET | PRAYA', 70),
    linha('15627', '900109', 'QUIOSQUE DOCA', 'Bar A/B', dia, 'AMSRET | PRAYA', 35),
    linha('15627', '900110', 'PETISCARIA GUAMÁ', 'Bar A/B', 'Terça', 'HNKRET', 35),
    linha('15627', '900111', 'MERCADO CREMAÇÃO', 'Adega', 'Quinta', 'HNKLATA | HNKLN330', 20),
    linha('15640', '900112', 'ADEGA TELÉGRAFO', 'Adega', dia, 'HNKLN330', 10),
    linha('15640', '900113', 'BAR JURUNAS', 'Bar A/B', 'Segunda', 'HNKRET | AMSRET', 65),
    linha('15640', '900114', 'CONVENIÊNCIA NAZARÉ', 'Adega', 'Quarta', 'FYS | HNKLATA', 15)];
  // base de ontem: alguns SKUs que saíram da lista hoje = ativados ("pela base")
  f.Envio_Anterior = [f.Envio[0], ...f.Envio.slice(1).map(l => l.slice()),
    linha('15623', '900120', 'LANCHONETE UMARIZAL', 'Bar A/B', dia, 'HNKRET', 35),
    linha('15627', '900121', 'BAR ESQUINA 7', 'Bar A/B', dia, 'AMSRET | HNKRET', 65),
    linha('15619', '900122', 'ADEGA MARCO', 'Adega', dia, 'HNKLN330', 10),
    linha('15640', '900123', 'BAR DA ORLA', 'Bar A/B', dia, 'HNKRET | PRAYA', 40)];
  // Bar do Zé tinha também a Long Neck ontem: comprou → saiu da lista
  f.Envio_Anterior[1] = linha('15623', '900101', 'BAR DO ZÉ', 'Bar A/B', dia, 'HNKRET | AMSRET | HNKLN330', 75);
  f.Hierarquia = [f.Hierarquia[0], ...Object.entries(SETOR_MESA).map(([s, m]) => [m, MESAS[m], s, PESSOAS[s]])];
  f.Pontos_Canal = [f.Pontos_Canal[0], ['Bar A/B', 'Bar', 'HNKRET', '35'], ['Bar A/B', 'Bar', 'AMSRET', '30'], ['Bar A/B', 'Bar', 'HNKLN330', '10'],
    ['Bar A/B', 'Bar', 'PRAYA', '5'], ['Adega', 'Adega', 'HNKLN330', '10'], ['Adega', 'Adega', 'HNKLATA', '10'], ['Adega', 'Adega', 'FYS', '5']];
  f.SKUs = [f.SKUs[0], ['HNKRET', 'Heineken 600', 'heineken-600.png', 'NÃO'], ['AMSRET', 'Amstel 600', 'amstel-600.png', 'NÃO'],
    ['HNKLN330', 'Heineken Long Neck', 'heineken-ln.png', 'NÃO'], ['PRAYA', 'Praya Long Neck', 'praya-ln.png', 'NÃO'],
    ['HNKLATA', 'Heineken Lata 350', 'heineken-lata-350.png', 'NÃO'], ['FYS', 'FYS Guaraná', 'fys-guarana.png', 'NÃO']];
  f.Config = [f.Config[0], ['dataBase', hojeBR, ''], ['dataBaseAnterior', ontemBR, ''], ['dataVersion', '2', '']];
  const quando = new Date(hoje); quando.setHours(7, 40, 0, 0);
  f.Historico_FDS = [f.Historico_FDS[0], [hojeBR, '5', '11', '170', '0', 'Admin', quando]];
  return f;
}

const estado = estadoAntigo(clientesVitrine());
estado.dailySnapshots = historicoVitrine();
estado.alerts = [];
const amb = criarAmbiente({
  propriedades: { GIRO_CDA_CLOUD_STATE: JSON.stringify(estado) },
  abasIniciais: comNomesDaPlanilha(fdsVitrine()),
  arquivosHtml: { FdsApp: fs.readFileSync(path.join(RAIZ, 'fds', 'FdsApp.html'), 'utf8'), FdsImagens: fs.readFileSync(path.join(RAIZ, 'fds', 'FdsImagens.html'), 'utf8') },
});
amb.ctx.migrarDadosAntigos();
{ // duas bases (ontem e hoje) para o "dia a dia" do supervisor: ontem alguns estavam piores
  const adm = amb.post({ acao: 'entrar', perfil: 'ADMIN', codigo: '', senha: SENHA_ADMIN_TESTE }).token;
  const base = () => amb.ctx.lerClientes().map(c => { const o = {}; amb.ctx.CAMPOS_BASE.forEach(k => { o[k] = c[k]; }); return o; });
  const hojeLinhas = base();
  const ontemLinhas = hojeLinhas.map((c, i) => Object.assign({}, c, { statusGiro:
    c.statusGiro === 'GIRO EFICIENTE' && i % 3 === 0 ? 'BAIXO DESEMPENHO' : c.statusGiro === 'BAIXO DESEMPENHO' && i % 2 === 0 ? 'GIRO ZERO'
      : c.statusGiro === 'GIRO EFICIENTE' && i % 7 === 1 ? 'GIRO ZERO' : c.statusGiro === 'GIRO ZERO' && i % 5 === 0 ? 'BAIXO DESEMPENHO' : c.statusGiro }));
  amb.post({ acao: 'importarBase', token: adm, linhas: ontemLinhas, substituirTudo: true, carimbo: ontemBR.slice(0, 5) });
  amb.post({ acao: 'importarBase', token: adm, linhas: hojeLinhas, substituirTudo: true, carimbo: hojeBR.slice(0, 5) });
}
amb.ctx.gravarConfig({ baseAtualizadaEm: hojeBR + ' 08:12', lastUpdateDateISO: hojeBR, lastUpdateLabel: `Hoje (${hojeBR}) às 08:12` });
const SITE = fs.readFileSync(path.join(RAIZ, 'site', 'index.html'), 'utf8').replace('window.GIRO_FDS_ATIVO || false', 'true');

async function aparelho(nav, tema = 'claro') {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Belem', locale: 'pt-BR' });
  await ctx.addInitScript(([u, t]) => { window.GIRO_URL_NUVEM = u; localStorage.setItem('giro_tema', JSON.stringify(t)); localStorage.setItem('fds:theme', JSON.stringify(t === 'escuro' ? 'dark' : 'light')); }, [URL_NUVEM, tema]);
  await ctx.route('**/*', async r => {
    const q = r.request();
    if (q.url().startsWith('http://giro.teste/')) return r.fulfill({ contentType: 'text/html', body: SITE });
    if (q.url().startsWith(URL_NUVEM)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(amb.post(JSON.parse(q.postData() || '{}'))) });
    return r.abort();
  });
  const p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  await p.goto('http://giro.teste/');
  // sem animação de entrada nos prints e sem a bolinha de "hover" que fica depois do toque
  await p.addStyleTag({ content: '*{caret-color:transparent!important} .vista{animation:none!important}' });
  return { ctx, p };
}
const foto = async (p, nome, opc = {}) => { await p.waitForTimeout(600); await p.screenshot(Object.assign({ path: path.join(SAIDA, nome + '.png') }, opc)); console.log('✓', nome); };
async function entrar(p, perfil, codigo, senha) {
  await p.click(`[data-perfil="${perfil}"]`);
  if (perfil !== 'ADMIN') await p.fill('#entCodigo', codigo);
  await p.fill('#entSenha', senha);
}

(async () => {
  const nav = await chromium.launch();
  // ---- vendedor ----
  const { ctx, p } = await aparelho(nav);
  await foto(p, '01-entrada-vazia');
  await entrar(p, 'VENDEDOR', '15623', '15623');
  await foto(p, '02-entrada');
  await p.click('#btnEntrar');
  await p.waitForSelector('#telaEscolha:not([hidden])');
  await p.waitForSelector('[data-atual="fds"]:not([hidden])');
  await p.mouse.move(0, 0);
  await foto(p, '03-escolha');
  await p.click('[data-painel="giro"]');
  await p.waitForSelector('#app:not([hidden]) .cli');
  await foto(p, '04-carteira');
  await p.click('[data-visita="hoje"]').catch(() => {});
  await p.evaluate(() => { const b = document.querySelector('[data-visita="hoje"]'); b && b.scrollIntoView({ block: 'start' }); scrollBy(0, -130); });
  await foto(p, '14-carteira-hoje');
  await p.click('[data-visita=""]').catch(() => {});
  // lista inteira (sem a barra de abas, que é fixa) para "rolar" dentro do celular
  await p.addStyleTag({ content: '.abas{display:none!important}' });
  await foto(p, '05-carteira-inteira', { fullPage: true });
  await p.addStyleTag({ content: '.abas{display:flex!important}' });
  // informar venda (Bar do Zé, 600ml c/12, 3 pacotes)
  const id = await p.$$eval('.cli', l => { const c = l.find(x => /Bar do Zé/.test(x.textContent)); return c.querySelector('[data-vender]').dataset.vender; });
  await p.click(`[data-vender="${id}"]`);
  await p.waitForSelector('#folhaVenda[open]');
  await p.click('[data-emb-venda="600ml c/12"]').catch(() => {});
  await p.fill('#vendaCaixas', '3'); await p.dispatchEvent('#vendaCaixas', 'input');
  await p.fill('#vendaObs', 'Pedido fechado com o dono');
  await p.waitForTimeout(400);
  await foto(p, '06-venda');
  await p.click('#vendaConfirmar');
  await p.waitForTimeout(1200);
  await p.click('.abas button[data-aba="amarelos"]');
  await foto(p, '07-amarelos');
  await p.click('.abas button[data-aba="evolucao"]');
  await p.addStyleTag({ content: '.avisos{display:none!important}' });
  await foto(p, '08-evolucao');
  await p.addStyleTag({ content: '.avisos{display:grid!important}' });
  // FDS
  await p.click('#btnTrocarPainel');
  await p.waitForSelector('#telaEscolha:not([hidden])');
  await p.click('[data-painel="fds"]');
  await p.waitForSelector('#fds-root [data-dia]', { timeout: 20000 });
  await p.waitForTimeout(800);
  await foto(p, '09-fds');
  await p.evaluate(() => { const c = document.querySelector('#fds-root .entry, #fds-root [data-mk]'); c && c.scrollIntoView({ block: 'center' }); });
  await foto(p, '10-fds-clientes');
  await p.click('#fds-root [data-mk]');
  await p.waitForTimeout(900);
  await foto(p, '11-fds-vendido');
  // segunda garrafa do mesmo cliente e o botão de copiar para o WhatsApp (no teste o navegador não copia: aparece o texto)
  await p.evaluate(() => scrollTo(0, 0));
  await p.click('#fds-root #copyBtn').catch(() => {});
  await p.waitForTimeout(3000);   // espera o aviso sumir; fica a mensagem pronta para colar
  await foto(p, '15-fds-whats');
  await ctx.close();

  // ---- supervisor ----
  const S = await aparelho(nav);
  await entrar(S.p, 'SUPERVISOR', '31470', '31470');
  await foto(S.p, '16-sup-entrada');
  await S.p.click('#btnEntrar');
  await S.p.waitForSelector('#telaEscolha:not([hidden])');
  await S.p.waitForSelector('[data-atual="fds"]:not([hidden])');
  await S.p.mouse.move(0, 0);
  await foto(S.p, '17-sup-escolha');
  await S.p.click('[data-painel="giro"]');
  await S.p.waitForSelector('#app:not([hidden]) .cli');
  await S.p.click('.abas button[data-aba="equipe"]');
  await foto(S.p, '12-equipe');
  await S.p.fill('#buscaEquipe', '1562'); await S.p.dispatchEvent('#buscaEquipe', 'input');
  await S.p.waitForTimeout(700);
  await foto(S.p, '18-sup-busca');
  await S.p.fill('#buscaEquipe', ''); await S.p.dispatchEvent('#buscaEquipe', 'input');
  await S.p.click('.abas button[data-aba="evolucao"]');
  await S.p.click('[data-evo="dia"]').catch(() => {});
  await S.p.waitForTimeout(1200);
  await S.p.addStyleTag({ content: '.avisos{display:none!important}' });
  await foto(S.p, '19-sup-dia');
  await S.p.evaluate(() => { const q = document.querySelector('.qd'); q && q.closest('section').scrollIntoView({ block: 'start' }); scrollBy(0, -70); });
  await foto(S.p, '20-sup-quadro');
  await S.p.evaluate(() => scrollTo(0, 0));
  await S.p.click('.abas button[data-aba="apresentar"]');
  await S.p.waitForTimeout(1200);
  await foto(S.p, '21-sup-apresentar');
  await S.p.click('[data-ap-per="semana"]').catch(() => {});
  await S.p.waitForTimeout(1000);
  await foto(S.p, '22-sup-apresentar-semana');
  await S.p.click('[data-ap-per="dia"]').catch(() => {});
  // FDS da mesa
  await S.p.click('#btnTrocarPainel');
  await S.p.waitForSelector('#telaEscolha:not([hidden])');
  await S.p.click('[data-painel="fds"]');
  await S.p.waitForSelector('#fds-root tr.click', { timeout: 20000 });
  await S.p.waitForTimeout(900);
  await foto(S.p, '23-sup-fds');
  await S.p.evaluate(() => { const t = document.querySelector('#fds-root tr.click'); t && t.closest('section').scrollIntoView({ block: 'start' }); scrollBy(0, -12); });
  await foto(S.p, '24-sup-fds-ranking');
  await S.p.evaluate(() => { const t = document.querySelector('#fds-root .hm'); t && t.closest('section').scrollIntoView({ block: 'start' }); scrollBy(0, -12); });
  await foto(S.p, '25-sup-fds-mapa');
  await S.p.evaluate(() => { const t = document.querySelector('#fds-root .hbars'); t && t.closest('section').scrollIntoView({ block: 'start' }); scrollBy(0, -12); });
  await foto(S.p, '26-sup-fds-skus');
  await S.p.waitForSelector('#fds-root #plOque', { timeout: 10000 }).catch(() => {});
  await S.p.fill('#fds-root #plOque', 'Ativar Heineken 600 nos 5 bares de sexta').catch(() => {});
  await S.p.selectOption('#fds-root #plSetor', '15627').catch(() => {});
  await S.p.fill('#fds-root #plResp', 'Fernanda').catch(() => {});
  // prazo 12/12: lê igual em dd/mm e mm/dd (o Chromium do teste mostra a data no formato americano)
  await S.p.fill('#fds-root #plPrazo', `${hoje.getFullYear()}-12-12`).catch(() => {});
  await S.p.evaluate(() => document.activeElement && document.activeElement.blur());
  await S.p.evaluate(() => { const t = document.querySelector('#fds-root #planoForm'); t && t.closest('section').scrollIntoView({ block: 'start' }); scrollBy(0, -12); });
  await foto(S.p, '27-sup-fds-plano');
  await S.ctx.close();

  // ---- slides (computador, 1600 × 900): só o slide, sem a barra ----
  const D = await nav.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Belem', locale: 'pt-BR' });
  await D.addInitScript(u => { window.GIRO_URL_NUVEM = u; localStorage.setItem('giro_tema', JSON.stringify('claro')); }, URL_NUVEM);
  await D.route('**/*', async r => {
    const q = r.request();
    if (q.url().startsWith('http://giro.teste/')) return r.fulfill({ contentType: 'text/html', body: SITE });
    if (q.url().startsWith(URL_NUVEM)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(amb.post(JSON.parse(q.postData() || '{}'))) });
    return r.abort();
  });
  const pd = await D.newPage();
  await pd.goto('http://giro.teste/');
  await entrar(pd, 'SUPERVISOR', '31470', '31470');
  await pd.click('#btnEntrar');
  await pd.waitForSelector('#telaEscolha:not([hidden])');
  await pd.click('[data-painel="giro"]');
  await pd.waitForSelector('#app:not([hidden]) .cli');
  await pd.click('.abas button[data-aba="apresentar"]');
  await pd.waitForTimeout(1500);
  const slide = async (i, nome) => {
    await pd.click('[data-abrir-slides="0"]'); await pd.waitForTimeout(500);
    for (let k = 0; k < i; k++) { await pd.keyboard.press('ArrowRight'); await pd.waitForTimeout(250); }
    await pd.waitForTimeout(900);
    await pd.locator('#deckSlide').screenshot({ path: path.join(SAIDA, nome + '.png') }); console.log('✓', nome);
    await pd.keyboard.press('Escape'); await pd.waitForTimeout(300);
  };
  await slide(0, '28-slide-capa');
  await slide(2, '29-slide-dia');
  await slide(6, '30-slide-quadro');
  await D.close();

  // ---- modo escuro ----
  const E = await aparelho(nav, 'escuro');
  await entrar(E.p, 'VENDEDOR', '15623', '15623');
  await E.p.click('#btnEntrar');
  await E.p.waitForSelector('#telaEscolha:not([hidden])');
  await E.p.click('[data-painel="giro"]');
  await E.p.waitForSelector('#app:not([hidden]) .cli');
  await foto(E.p, '13-escuro');
  await E.ctx.close();
  await nav.close();
  void SENHA_ADMIN_TESTE;
})().catch(e => { console.error(e); process.exit(1); });
