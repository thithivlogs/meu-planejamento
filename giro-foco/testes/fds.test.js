// Testes do FDS em Foco dentro do Apps Script do Giro (mesmo login). Dados FICTÍCIOS.
// Com uma cópia local da planilha real (nunca versionar):  GIRO_FDS_REAL=/caminho/fds.json node --test giro-foco/testes/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { criarAmbiente } = require('./simulador-apps-script');
const { SENHA_ADMIN_TESTE, clientesFicticios, estadoAntigo } = require('./dados-ficticios');

const { fdsFicticio, comNomesDaPlanilha, NOMES_FDS } = require('./dados-ficticios');

function ambiente(fds = fdsFicticio(), extras = {}) {
  const amb = criarAmbiente(Object.assign({
    propriedades: { GIRO_CDA_CLOUD_STATE: JSON.stringify(estadoAntigo(clientesFicticios())) },
    abasIniciais: comNomesDaPlanilha(fds),
  }, extras));
  amb.ctx.migrarDadosAntigos();
  return amb;
}
function entrar(amb, perfil, codigo, senha) {
  const r = amb.post({ acao: 'entrar', perfil, codigo, senha });
  assert.equal(r.ok, true, `entrar ${perfil} ${codigo}: ${r.erro}`);
  return r.token;
}
// Objetos criados no simulador vêm de outro "realm" do Node: compara pelo conteúdo.
const js = x => JSON.parse(JSON.stringify(x));
const txt = linha => linha.map(v => (v instanceof Object && !Array.isArray(v) ? v : String(v)));
const aba = (amb, nome) => { const a = amb.abas[NOMES_FDS[nome] || nome]; return a.getRange(1, 1, a.getLastRow(), 11).getValues(); };

test('o mesmo token do Giro abre o FDS, e cada perfil vê só o seu pedaço', () => {
  const amb = ambiente();
  const vend = amb.ctx.fdsDados(entrar(amb, 'VENDEDOR', '15623', '15623'));
  assert.deepEqual(js(vend.sessao), { perfil: 'VENDEDOR', codigo: '15623', nome: 'Setor 15623' });
  assert.deepEqual([...new Set(vend.rows.map(r => r[0]))], ['15623']);
  assert.equal(vend.rows.length, 2, 'linha com Qtd 0 e linha #N/A ficam de fora');
  assert.equal(vend.historico.length, 0);
  const sup = amb.ctx.fdsDados(entrar(amb, 'SUPERVISOR', '31470', '31470'));
  assert.deepEqual([...new Set(sup.rows.map(r => r[0]))].sort(), ['15619', '15623']);
  assert.deepEqual(sup.hier.map(h => h[2]).sort(), ['15619', '15623']);
  const adm = amb.ctx.fdsDados(entrar(amb, 'ADMIN', '', SENHA_ADMIN_TESTE));
  assert.equal(adm.rows.length, 5);
  assert.throws(() => amb.ctx.fdsDados('token-falso'), /expirou/);
});

test('vendedor marca SKU vendido (linha nova em Vendas_FDS), desfaz, e não mexe em outro setor', () => {
  const amb = ambiente();
  const t = entrar(amb, 'VENDEDOR', '15623', '15623');
  assert.deepEqual(js(amb.ctx.fdsMarcarVenda(t, '15623', '900001', 'HNKRET', true)), { ok: true });
  let v = aba(amb, 'Vendas_FDS');
  assert.equal(v.length, 2);
  assert.deepEqual(txt(v[1].slice(1, 8)), ['19/11/2026', '15623', '900001', 'HNKRET', '35', 'Setor 15623', 'Informada']);
  assert.equal(amb.ctx.fdsDados(t).vendas.length, 1);
  amb.ctx.fdsMarcarVenda(t, '15623', '900001', 'HNKRET', false);
  assert.equal(aba(amb, 'Vendas_FDS')[1][7], 'Desfeita');
  assert.throws(() => amb.ctx.fdsMarcarVenda(t, '15619', '900003', 'PRAYA', true), /não tem acesso/);
});

test('supervisor salva plano de ação da mesa; vendedor não; admin vê todos', () => {
  const amb = ambiente();
  const sup = entrar(amb, 'SUPERVISOR', '31470', '31470');
  amb.ctx.fdsSalvarPlano(sup, { setor: '15623', modulo: 'FDS', oQue: 'Ativar Heineken RGB nos bares', responsavel: 'Vendedor', prazo: '2026-12-05' });
  const p = aba(amb, 'Planos_Acao')[1];
  assert.equal(String(p[1]), '31470'); assert.equal(p[5], 'Ativar Heineken RGB nos bares'); assert.equal(p[9], 'Mesa 31470');
  assert.equal(amb.ctx.fdsPlanos(sup).length, 1);
  assert.equal(amb.ctx.fdsPlanos(entrar(amb, 'SUPERVISOR', '31472', '31472')).length, 0);
  assert.throws(() => amb.ctx.fdsSalvarPlano(entrar(amb, 'VENDEDOR', '15623', '15623'), { oQue: 'x' }), /Só supervisor/);
  assert.equal(amb.ctx.fdsPlanos(entrar(amb, 'ADMIN', '', SENHA_ADMIN_TESTE)).length, 1);
});

test('admin publica a base do dia: a anterior vai para Envio_Anterior e o histórico ganha uma linha', () => {
  const amb = ambiente();
  const adm = entrar(amb, 'ADMIN', '', SENHA_ADMIN_TESTE);
  const nova = [['15623', 'Vendedor 15623', '900001', 'BAR TESTE UM', 'Bar A/B', 'Quinta', '1', 'AMSRET', '30', '31470']];
  const r = amb.ctx.fdsPublicarBase(adm, nova, 'Envio de oportunidades - FDS.xlsx');
  assert.equal(r.ok, true);
  assert.equal(r.ativados, 35 + 10 + 5 + 5 + 5, 'HNKRET saiu do 900001; os outros clientes saíram da base');
  assert.equal(aba(amb, 'Envio_Anterior').length, 8);
  assert.equal(aba(amb, 'Historico_FDS').length, 2);
  assert.throws(() => amb.ctx.fdsPublicarBase(entrar(amb, 'VENDEDOR', '15623', '15623'), nova), /Só o admin/);
});

test('ponte pelo link /exec (fora do Apps Script): mesmas funções, com as mesmas travas', () => {
  const amb = ambiente();
  const t = entrar(amb, 'VENDEDOR', '15623', '15623');
  const r = amb.post({ acao: 'fds', fn: 'fdsDados', args: [t] });
  assert.equal(r.ok, true, r.erro);
  assert.equal(r.resultado.rows.length, 2);
  assert.equal(amb.post({ acao: 'fds', fn: 'fdsMarcarVenda', args: [t, '15619', '900003', 'PRAYA', true] }).ok, false);
  assert.match(amb.post({ acao: 'fds', fn: 'validarSessao_', args: [t] }).erro, /desconhecida/);
  assert.match(amb.post({ acao: 'fds', fn: 'fdsDados', args: ['x'] }).erro, /expirou/);
});

test('setor que só existe na Hierarquia do FDS consegue entrar (com a regra de senha do Giro)', () => {
  const amb = ambiente();
  const r = amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '15999', senha: '15999' });
  assert.equal(r.ok, true, r.erro);
  assert.equal(r.nome, 'Vendedor Só FDS');
  assert.equal(amb.ctx.fdsDados(r.token).rows.length, 1);
  assert.equal(amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '15999', senha: 'errada' }).ok, false);
  assert.equal(amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '88888', senha: '88888' }).ok, false);
});

test('tela do FDS (fdsModulo) vem do GitHub uma vez e depois do cache; arquivo do projeto tem prioridade', () => {
  const app = fs.readFileSync(require('path').join(__dirname, '..', 'fds', 'FdsApp.html'), 'utf8');
  const img = fs.readFileSync(require('path').join(__dirname, '..', 'fds', 'FdsImagens.html'), 'utf8');
  const amb = ambiente(fdsFicticio(), { internet: {} });
  amb.ctx.URL_FDS_IMAGENS = 'https://exemplo.teste/img.html'; amb.ctx.URL_FDS_APP = 'https://exemplo.teste/app.html';
  assert.throws(() => amb.ctx.fdsModulo(), /respondeu 404/);
  const amb2 = ambiente(fdsFicticio(), { internet: { 'https://exemplo.teste/img.html': img, 'https://exemplo.teste/app.html': app } });
  amb2.ctx.URL_FDS_IMAGENS = 'https://exemplo.teste/img.html'; amb2.ctx.URL_FDS_APP = 'https://exemplo.teste/app.html';
  const m1 = amb2.ctx.fdsModulo(), m2 = amb2.ctx.fdsModulo();
  assert.equal(m1, m2); assert.equal(amb2.downloads.length, 2);
  assert.ok(m1.includes('window.FDS_IMAGENS') && m1.includes('window.FDS=(function'));
  const amb3 = ambiente(fdsFicticio(), { arquivosHtml: { FdsImagens: '<script>window.FDS_IMAGENS={}</script>', FdsApp: '<script>window.FDS={}</script>' } });
  assert.equal(amb3.ctx.fdsModulo(), '<script>window.FDS_IMAGENS={}</script>\n<script>window.FDS={}</script>');
  assert.equal(amb3.downloads.length, 0);
});

test('com a planilha real do FDS (opcional, só local)', { skip: !process.env.GIRO_FDS_REAL }, () => {
  const real = JSON.parse(fs.readFileSync(process.env.GIRO_FDS_REAL, 'utf8'));
  const amb = ambiente(real);
  // o vendedor 15627 não está nos clientes fictícios do Giro: entra pela Hierarquia do FDS
  const r = amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '15627', senha: '15627' });
  assert.equal(r.ok, true, r.erro);
  const d = amb.ctx.fdsDados(r.token);
  const quinta = d.rows.filter(x => x[4] === 'Quinta');
  console.log(`  15627 (${r.nome}): ${d.rows.length} clientes; quinta ${quinta.length} clientes, ${quinta.reduce((a, x) => a + x[7], 0)} pts`);
  assert.equal(quinta.length, 11);
  assert.equal(quinta.reduce((a, x) => a + x[7], 0), 435);
  const sup = amb.post({ acao: 'entrar', perfil: 'SUPERVISOR', codigo: '31476', senha: '31476' });
  assert.equal(sup.ok, true, sup.erro);
  assert.equal(amb.ctx.fdsDados(sup.token).hier.length, 6);
});

test('atualizacoes: data e hora da última base do Giro e do FDS (tela de escolha do painel)', () => {
  const amb = ambiente();
  const adm = entrar(amb, 'ADMIN', '', SENHA_ADMIN_TESTE);
  const vend = entrar(amb, 'VENDEDOR', '15623', '15623');
  // base antiga: só a data no FDS (sem linha no histórico) e a hora tirada do rótulo antigo do Giro
  let r = amb.post({ acao: 'atualizacoes', token: vend });
  assert.equal(r.ok, true, r.erro);
  assert.deepEqual(js(r.fds), { data: '19/11/2026', hora: '' });
  // publicar as duas bases grava data e hora
  amb.ctx.fdsPublicarBase(adm, [['15623', 'Vendedor 15623', '900001', 'BAR TESTE UM', 'Bar A/B', 'Quinta', '1', 'AMSRET', '30', '31470']], 'x.xlsx');
  const linhas = clientesFicticios().slice(0, 2);
  const imp = amb.post({ acao: 'importarBase', token: adm, linhas }); assert.equal(imp.ok, true, imp.erro);
  r = amb.post({ acao: 'atualizacoes', token: vend });
  assert.match(r.giro.data, /^\d{2}\/\d{2}\/\d{4}$/); assert.match(r.giro.hora, /^\d{2}:\d{2}$/);
  assert.match(r.fds.data, /^\d{2}\/\d{2}\/\d{4}$/); assert.match(r.fds.hora, /^\d{2}:\d{2}$/);
  assert.equal(amb.post({ acao: 'atualizacoes', token: 'falso' }).ok, false);
});
