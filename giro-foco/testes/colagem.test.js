// Leitura da base colada pelo admin (lerColagem do site) com o layout novo de dez/2026 e com o antigo. Dados FICTÍCIOS.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { criarAmbiente } = require('./simulador-apps-script');
const { SENHA_ADMIN_TESTE, clientesFicticios, estadoAntigo } = require('./dados-ficticios');

const html = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
const ini = html.indexOf('function lerColagem(texto) {');
const fim = html.indexOf('\n}\n', ini) + 2;
const ctx = vm.createContext({});
vm.runInContext(html.slice(ini, fim), ctx);
const lerColagem = t => JSON.parse(JSON.stringify(ctx.lerColagem(t)));

const NOVO = ['Regional\tID Centro\tID Organização de vendas\tOperação\tStatus Giro\tMatriz Potencial\tID Cliente\tCliente\tSupervisor Vendas\tDesc. Sup. Vendas\tSetor de Vendas\tDesc. Setor de Vendas\tAct.equip\tReal HL\tMeta HL\tRetorno\tSeparado\tExpurgado\tVisita',
  'DIR REG TESTE\t0026\t5087\tCDA TESTE\tBAIXO DESEMPENHO\tBRONZE\t1001\tBAR TESTE UM\t31470\tSupervisor Teste\t15623\tVendedor Teste\t1\t0,85\t2\t43%\t\tNAO\tTerça',
  'DIR REG TESTE\t0026\t5087\tCDA TESTE\tGIRO EFICIENTE\tPRATA\t1002\tADEGA TESTE DOIS\t31470\tSupervisor Teste\t15623\tVendedor Teste\t2\t2,04\t1,2\t170%\tSIM\tSIM\tSeg/Qui'].join('\n');

test('layout novo: lê pelo nome, Act.equip = ativos, Visita e Separado entram, colunas que não vieram ficam de fora', () => {
  const [a, b] = lerColagem(NOVO);
  assert.equal(a.idCliente, '1001'); assert.equal(a.cliente, 'BAR TESTE UM');
  assert.equal(a.supId, '31470'); assert.equal(a.supNome, 'Supervisor Teste');
  assert.equal(a.setorId, '15623'); assert.equal(a.vendedorNome, 'Vendedor Teste');
  assert.equal(a.statusGiro, 'BAIXO DESEMPENHO'); assert.equal(a.matriz, 'BRONZE'); assert.equal(a.idCentro, '0026');
  assert.equal(a.ativos, 1); assert.equal(a.realHL, 0.85); assert.equal(a.metaHL, 2); assert.equal(a.retornoPct, 43);
  assert.equal(a.visita, 'Terça'); assert.equal(a.separado, ''); assert.equal(a.expurgado, 'NAO');
  assert.equal(b.ativos, 2); assert.equal(b.realHL, 2.04); assert.equal(b.metaHL, 1.2); assert.equal(b.retornoPct, 170);
  assert.equal(b.separado, 'SIM'); assert.equal(b.expurgado, 'SIM'); assert.equal(b.visita, 'Seg/Qui');
  for (const k of ['cnpj', 'categoria', 'grupo', 'idGrupo', 'mes', 'unir']) assert.equal(k in a, false, k + ' não veio na base nova');
});

test('layout antigo (23 colunas) continua igual', () => {
  const t = ['Mês\tRegional\tID Centro\tID Organização de vendas\tOperação\tStatus Giro\tMatriz Potencial\tID Cliente\tCliente\tCNPJ/CPF\tID Grupo de clientes\tGrupo de clientes\tCategoria de Cliente\tSupervisor Vendas\tDesc. Sup. Vendas\tSetor de Vendas\tDesc. Setor de Vendas\tAtivos em Campo\tReal HL\tMeta HL\tRetorno %\tUNIR\tEXPURGADO',
    'Nov\tDIR\t0026\t5087\tCDA\tGIRO ZERO\tOURO\t1003\tBAR TRES\t00012345678901\tB4\tAdega\tAdega\t31472\tSup\t15610\tVend\t3\t0\t6\t0%\t\tNAO'].join('\n');
  const [c] = lerColagem(t);
  assert.equal(c.cnpj, '00012345678901'); assert.equal(c.categoria, 'Adega'); assert.equal(c.ativos, 3);
  assert.equal(c.setorId, '15610'); assert.equal(c.supId, '31472'); assert.equal(c.statusGiro, 'GIRO ZERO');
  assert.equal('visita' in c, false);
});

test('nuvem: base nova grava Visita/Separado e mantém o CNPJ e a categoria que já existiam', () => {
  const amb = criarAmbiente({ propriedades: { GIRO_CDA_CLOUD_STATE: JSON.stringify(estadoAntigo(clientesFicticios())) } });
  amb.ctx.migrarDadosAntigos();
  const adm = amb.post({ acao: 'entrar', perfil: 'ADMIN', codigo: '', senha: SENHA_ADMIN_TESTE }).token;
  const antes = amb.ctx.lerClientes().find(c => c.idCliente === '0001001');
  const linhas = lerColagem(NOVO.replace(/\t1001\t/, '\t0001001\t'));
  const r = amb.post({ acao: 'importarBase', token: adm, linhas });
  assert.equal(r.ok, true, r.erro);
  const depois = amb.ctx.lerClientes().find(c => c.idCliente === '0001001');
  assert.equal(depois.visita, 'Terça');
  assert.equal(depois.cnpj, antes.cnpj); assert.equal(depois.categoria, antes.categoria);
  assert.equal(depois.cliente, 'BAR TESTE UM'); assert.equal(depois.realHL, 0.85);
  const novo = amb.ctx.lerClientes().find(c => c.idCliente === '1002');
  assert.equal(novo.separado, 'SIM'); assert.equal(novo.visita, 'Seg/Qui'); assert.equal(novo.cnpj, '');
  const vend = amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '15623', senha: '15623' }).token;
  const dados = amb.post({ acao: 'dados', token: vend });
  assert.equal(dados.clientes.find(c => c.idCliente === '1002').visita, 'Seg/Qui');
});

test('colado SEM a linha de títulos (19 colunas): ordem nova deduzida, sem trocar nome por código', () => {
  const semTitulo = NOVO.split('\n').slice(1).join('\n');
  const l = ctx.lerColagem(semTitulo);
  assert.equal(l.erro, undefined, l.erro);
  assert.equal(l.comCabecalho, false);
  assert.equal(l[0].idCliente, '1001'); assert.equal(l[0].cliente, 'BAR TESTE UM');
  assert.equal(l[0].supId, '31470'); assert.equal(l[0].setorId, '15623'); assert.equal(l[0].statusGiro, 'BAIXO DESEMPENHO');
  assert.equal(l[1].statusGiro, 'GIRO EFICIENTE'); assert.equal(l[1].ativos, 2); assert.equal(l[1].visita, 'Seg/Qui');
});

test('colunas trocadas: avisa e não deixa publicar (código do cliente com nome, status que não é de giro)', () => {
  // cabeçalho antigo em cima de linhas do layout novo = tudo deslocado
  const titulosAntigos = 'Mês\tRegional\tID Centro\tID Organização de vendas\tOperação\tStatus Giro\tMatriz Potencial\tID Cliente\tCliente\tCNPJ/CPF\tID Grupo de clientes\tGrupo de clientes\tCategoria de Cliente\tSupervisor Vendas\tDesc. Sup. Vendas\tSetor de Vendas\tDesc. Setor de Vendas\tAtivos em Campo\tReal HL\tMeta HL\tRetorno %\tUNIR\tEXPURGADO';
  const linhas = NOVO.split('\n').slice(1);
  const l = ctx.lerColagem([titulosAntigos, ...linhas, ...linhas, ...linhas].join('\n'));
  assert.ok(l.erro, 'deveria acusar colunas trocadas');
  assert.match(l.erro, /código do cliente "BAR TESTE UM"|status "BRONZE"/);
});
