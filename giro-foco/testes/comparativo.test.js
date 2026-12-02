// Comparativo diário: quem saiu/entrou em cada status de um dia para o outro, com refrigeradores. Dados FICTÍCIOS.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarAmbiente } = require('./simulador-apps-script');
const { SENHA_ADMIN_TESTE, clientesFicticios, estadoAntigo } = require('./dados-ficticios');
const js = x => JSON.parse(JSON.stringify(x));

function preparar() {
  const amb = criarAmbiente({ propriedades: { GIRO_CDA_CLOUD_STATE: JSON.stringify(estadoAntigo(clientesFicticios())) } });
  amb.ctx.migrarDadosAntigos();
  const adm = amb.post({ acao: 'entrar', perfil: 'ADMIN', codigo: '', senha: SENHA_ADMIN_TESTE }).token;
  const base = () => amb.ctx.lerClientes().map(c => { const r = {}; amb.ctx.CAMPOS_BASE.forEach(k => { r[k] = c[k]; }); return r; });
  const importar = (linhas, carimbo, substituirTudo = false) => {
    const r = amb.post({ acao: 'importarBase', token: adm, linhas, carimbo, substituirTudo });
    assert.equal(r.ok, true, r.erro);
  };
  return { amb, adm, base, importar };
}

test('dia 1 → dia 2: registra quem saiu do zero, para onde foi e quantos refrigeradores', () => {
  const { amb, adm, base, importar } = preparar();
  importar(base(), '01/12');                       // dia 1: fotografia, sem mudanças de status
  const b = base();
  const zeros = b.filter(c => c.statusGiro === 'GIRO ZERO' && c.expurgado !== 'SIM');
  const efic = b.find(c => c.statusGiro === 'GIRO EFICIENTE' && c.expurgado !== 'SIM');
  zeros[0].statusGiro = 'GIRO EFICIENTE';          // saiu do zero → eficiente
  zeros[1].statusGiro = 'BAIXO DESEMPENHO';        // saiu do zero → baixo
  efic.statusGiro = 'GIRO ZERO';                   // piorou: entrou no zero
  importar(b, '02/12');
  const r = amb.post({ acao: 'comparativo', token: adm });
  assert.equal(r.ok, true, r.erro);
  assert.equal(r.dia, '02/12/' + new Date().getFullYear());
  const d = r.dias.find(x => x.data === r.dia);
  assert.equal(d.saiuZeroCli, 2);
  assert.equal(d.saiuZeroEq, Number(zeros[0].ativos) + Number(zeros[1].ativos));
  assert.equal(d.entrouZeroCli, 1); assert.equal(d.entrouZeroEq, Number(efic.ativos));
  assert.equal(d.paraEficCli, 1); assert.equal(d.melhoraramCli, 2); assert.equal(d.pioraramCli, 1);
  const movs = js(r.movimentos).filter(m => m.tipo === 'MUDOU');
  assert.deepEqual(movs.map(m => m.de + '>' + m.para).sort(),
    ['BAIXO DESEMPENHO', 'GIRO EFICIENTE'].map(p => 'GIRO ZERO>' + p).concat('GIRO EFICIENTE>GIRO ZERO').sort());
  // fotografia do dia por mesa e por setor
  const mesas = r.detalhe.filter(x => x.data === r.dia && x.nivel === 'mesa');
  assert.equal(mesas.length, 2);
  assert.equal(mesas.reduce((a, m) => a + m.clientes, 0), b.filter(c => c.expurgado !== 'SIM').length);
});

test('colar a base de novo no mesmo dia não duplica nem perde a comparação', () => {
  const { amb, adm, base, importar } = preparar();
  importar(base(), '01/12');
  const b = base();
  const z = b.find(c => c.statusGiro === 'GIRO ZERO' && c.expurgado !== 'SIM');
  z.statusGiro = 'GIRO EFICIENTE';
  importar(b, '02/12');
  importar(b, '02/12');                            // de novo, igual
  const b2 = base(); const outro = b2.find(c => c.statusGiro === 'BAIXO DESEMPENHO' && c.expurgado !== 'SIM');
  outro.statusGiro = 'GIRO EFICIENTE';
  importar(b2, '02/12');                           // corrigida no mesmo dia: compara com o dia 01/12
  const r = amb.post({ acao: 'comparativo', token: adm });
  const movs = r.movimentos.filter(m => m.tipo === 'MUDOU');
  assert.equal(movs.length, 2);
  assert.equal(movs.find(m => m.idCliente === z.idCliente).de, 'GIRO ZERO');
  assert.equal(r.dias.filter(x => x.data === r.dia).length, 1);
});

test('supervisor e vendedor só veem a própria mesa/setor; dia anterior continua disponível', () => {
  const { amb, base, importar } = preparar();
  importar(base(), '01/12');
  const b = base();
  b.filter(c => c.statusGiro === 'GIRO ZERO').forEach(c => { c.statusGiro = 'GIRO EFICIENTE'; });
  importar(b, '02/12');
  const sup = amb.post({ acao: 'entrar', perfil: 'SUPERVISOR', codigo: '31470', senha: '31470' }).token;
  const r = amb.post({ acao: 'comparativo', token: sup });
  assert.ok(r.movimentos.length > 0);
  assert.ok(r.movimentos.every(m => m.supId === '31470'));
  assert.ok(r.detalhe.every(d => d.supId === '31470'));
  const vend = amb.post({ acao: 'entrar', perfil: 'VENDEDOR', codigo: '15623', senha: '15623' }).token;
  const v = amb.post({ acao: 'comparativo', token: vend });
  assert.ok(v.movimentos.every(m => m.setorId === '15623'));
  assert.ok(v.detalhe.every(d => d.nivel === 'setor' && d.id === '15623'));
  const ano = new Date().getFullYear();
  const ontem = amb.post({ acao: 'comparativo', token: sup, data: '01/12/' + ano });
  assert.equal(ontem.dia, '01/12/' + ano);
  assert.equal(ontem.movimentos.filter(m => m.tipo === 'MUDOU').length, 0);
});

test('período (de/até): devolve as mudanças de todos os dias entre as datas', () => {
  const { amb, adm, base, importar } = preparar();
  const ano = new Date().getFullYear();
  importar(base(), '27/11');
  let b = base(); const z = b.filter(c => c.statusGiro === 'GIRO ZERO' && c.expurgado !== 'SIM');
  z[0].statusGiro = 'BAIXO DESEMPENHO'; importar(b, '28/11');
  b = base(); b.find(c => c.idCliente === z[0].idCliente).statusGiro = 'GIRO EFICIENTE'; z[1].statusGiro = 'GIRO EFICIENTE';
  b.find(c => c.idCliente === z[1].idCliente).statusGiro = 'GIRO EFICIENTE'; importar(b, '01/12');
  const r = amb.post({ acao: 'comparativo', token: adm, de: '28/11/' + ano, ate: '01/12/' + ano });
  assert.equal(r.ok, true, r.erro);
  assert.deepEqual(js(r.periodo), { de: '28/11/' + ano, ate: '01/12/' + ano });
  const mud = r.movimentos.filter(m => m.tipo === 'MUDOU');
  assert.equal(mud.length, 3, 'z0 zero→baixo (28/11), z0 baixo→eficiente e z1 zero→eficiente (01/12)');
  assert.equal(r.dias.length, 3);
  const so28 = amb.post({ acao: 'comparativo', token: adm, de: '28/11/' + ano, ate: '28/11/' + ano });
  assert.equal(so28.movimentos.filter(m => m.tipo === 'MUDOU').length, 1);
});
