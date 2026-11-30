// Tira os prints do site (celular 390 px, dados FICTÍCIOS) usados na apresentação animada.
// Usa o Codigo.gs de verdade no simulador do Apps Script, igual aos testes. Rodar:
//   node giro-foco/apresentacao/capturar-telas.js      → grava os PNG em giro-foco/apresentacao/telas-png/
// Depois: python3 giro-foco/apresentacao/converter-telas.py  (PNG → WebP em telas/)
'use strict';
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
const PESSOAS = { '15623': 'Carlos Mendes', '15619': 'Rafael Costa', '15610': 'Juliana Alves', '15631': 'Marcos Lima' };
const MESAS = { '31470': 'Paula Ribeiro', '31472': 'André Souza' };
const SETOR_MESA = { '15623': '31470', '15619': '31470', '15610': '31472', '15631': '31472' };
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
    });
  };
  CLIENTES['15623'].forEach(c => add('15623', c));
  ['15619', '15610', '15631'].forEach((setor, k) => OUTROS.forEach((nome, i) => {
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
    linha('15619', '900106', 'BAR BATISTA CAMPOS', 'Bar A/B', dia, 'HNKRET', 35)];
  f.Hierarquia = [f.Hierarquia[0], ...Object.entries(SETOR_MESA).map(([s, m]) => [m, MESAS[m], s, PESSOAS[s]])];
  f.Pontos_Canal = [f.Pontos_Canal[0], ['Bar A/B', 'Bar', 'HNKRET', '35'], ['Bar A/B', 'Bar', 'AMSRET', '30'], ['Bar A/B', 'Bar', 'HNKLN330', '10'],
    ['Bar A/B', 'Bar', 'PRAYA', '5'], ['Adega', 'Adega', 'HNKLN330', '10'], ['Adega', 'Adega', 'HNKLATA', '10'], ['Adega', 'Adega', 'FYS', '5']];
  f.SKUs = [f.SKUs[0], ['HNKRET', 'Heineken 600', 'heineken-600.png', 'NÃO'], ['AMSRET', 'Amstel 600', 'amstel-600.png', 'NÃO'],
    ['HNKLN330', 'Heineken Long Neck', 'heineken-ln.png', 'NÃO'], ['PRAYA', 'Praya Long Neck', 'praya-ln.png', 'NÃO'],
    ['HNKLATA', 'Heineken Lata 350', 'heineken-lata-350.png', 'NÃO'], ['FYS', 'FYS Guaraná', 'fys-guarana.png', 'NÃO']];
  f.Config = [f.Config[0], ['dataBase', hojeBR, ''], ['dataBaseAnterior', '', ''], ['dataVersion', '2', '']];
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
amb.ctx.gravarConfig({ baseAtualizadaEm: hojeBR + ' 08:12', lastUpdateDateISO: hojeBR, lastUpdateLabel: `Hoje (${hojeBR}) às 08:12` });
const SITE = fs.readFileSync(path.join(RAIZ, 'site', 'index.html'), 'utf8').replace('window.GIRO_FDS_ATIVO || false', 'true');

async function aparelho(nav, tema = 'claro') {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
  await ctx.close();

  // ---- supervisor ----
  const S = await aparelho(nav);
  await entrar(S.p, 'SUPERVISOR', '31470', '31470');
  await S.p.click('#btnEntrar');
  await S.p.waitForSelector('#telaEscolha:not([hidden])');
  await S.p.click('[data-painel="giro"]');
  await S.p.waitForSelector('#app:not([hidden]) .cli');
  await S.p.click('.abas button[data-aba="equipe"]');
  await foto(S.p, '12-equipe');
  await S.ctx.close();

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
