// Dados FICTÍCIOS usados nos testes (nenhum cliente real).
'use strict';
const SENHA_ADMIN_TESTE = 'admin-teste-123';

function clientesFicticios() {
  const mesas = { '31470': ['15619', '15623'], '31472': ['15610', '15631'] };
  const status = ['GIRO ZERO', 'BAIXO DESEMPENHO', 'GIRO EFICIENTE'];
  const lista = [];
  let n = 0;
  for (const [mesa, setores] of Object.entries(mesas)) {
    for (const setor of setores) {
      for (let i = 0; i < 5; i++) {
        n++;
        lista.push({
          mes: 'Nov', regional: 'DIR REG TESTE', idCentro: '0026', idOrg: '5087', operacao: 'CDA TESTE',
          statusGiro: status[n % 3], matriz: 'BRONZE', idCliente: String(1000 + n).padStart(7, '0'),
          cliente: `Cliente Teste ${n}`, cnpj: `0${String(n).padStart(13, '0')}`, idGrupo: 'B4', grupo: 'Adega',
          categoria: 'Adega', supId: mesa, supNome: `Supervisor ${mesa}`, setorId: setor, vendedorNome: `Vendedor ${setor}`,
          ativos: 1 + (n % 3), realHL: n % 3 === 0 ? 0 : 1.25 * (n % 3), metaHL: 2, retornoPct: 0, unir: '',
          expurgado: n % 7 === 0 ? 'SIM' : 'NAO', monthStartStatus: status[(n + 1) % 3], monthStartHL: 0.5,
          prevStatus: status[n % 3], prevHL: 0.5, vendaInformada: false, vendaCaixas: 0, vendaObs: '',
          vendaAutor: '', vendaData: '', saidaConfirmada: false,
        });
      }
    }
  }
  return lista;
}

function estadoAntigo(clientes) {
  return {
    adminPass: SENHA_ADMIN_TESTE, sellerPassMode: 'SAME_AS_SETOR', sellerKeyword: '', supPassMode: 'SAME_AS_MESA',
    supKeyword: '', calcMetricMode: 'ATIVOS', boxFactorHL: 0.0396, lastUpdateLabel: 'Hoje (18/11/2026)',
    lastUpdateDateISO: '18/11/2026', cloudWebhookUrl: 'https://script.google.com/macros/s/teste/exec',
    clients: clientes, dailySnapshots: [{ dateLabel: '17/11', totalClients: 10, totalAtivos: 20, zeroAtivos: 5,
      baixoAtivos: 5, eficAtivos: 10, zeroPct: 25, baixoPct: 25, eficPct: 50 }],
    alerts: [{ id: 'al_1', type: 'AMARELO', title: 'Teste', desc: 'Desc', time: 'Hoje', read: false, clientId: '' }],
  };
}

// Planilha FDS em Foco fictícia (mesas e setores iguais aos clientes fictícios do Giro, mais o 15999 só no FDS).
const CAB_ENVIO = ['Setor', 'Vendedor(a)', 'Cliente', 'Razão Social', 'Canal', 'Visita', 'Qtd.Sku.F', 'SKU que falta ativar', 'Pts.Falta', 'Mesa'];

function fdsFicticio() {
  return {
    Envio: [CAB_ENVIO,
      ['15623', 'Vendedor 15623', '900001', 'BAR TESTE UM', 'Bar A/B', 'Quinta', '2', 'HNKRET | AMSRET', '65', '31470'],
      ['15623', 'Vendedor 15623', '900002', 'MERCADO TESTE', 'Adega', 'Segunda', '1', 'HNKLN330', '10', '31470'],
      ['15619', 'Vendedor 15619', '900003', 'BAR TESTE DOIS', 'Bar A/B', 'Quinta', '1', 'PRAYA', '5', '31470'],
      ['15610', 'Vendedor 15610', '900004', 'ADEGA OUTRA MESA', 'Adega', 'Terça', '1', 'FYS', '5', '31472'],
      ['15999', 'Só no FDS', '900005', 'CLIENTE SO FDS', 'Adega', 'Quarta', '1', 'FYS', '5', '31472'],
      ['#N/A', '', '', '', '', '', '', '', '', ''],
      ['15623', 'Vendedor 15623', '900006', 'SEM SKU', 'Adega', 'Quinta', '0', '0', '0', '31470']],
    Envio_Anterior: [CAB_ENVIO],
    Hierarquia: [['Mesa', 'Supervisor', 'Setor', 'Vendedor'],
      ['31470', 'Supervisor 31470', '15619', 'Vendedor 15619'], ['31470', 'Supervisor 31470', '15623', 'Vendedor 15623'],
      ['31472', 'Supervisor 31472', '15610', 'Vendedor 15610'], ['31472', 'Supervisor 31472', '15631', 'Vendedor 15631'],
      ['31472', 'Supervisor 31472', '15999', 'Vendedor Só FDS']],
    Pontos_Canal: [['Canal', 'Grupo', 'SKU', 'Pontos'], ['Bar A/B', 'Bar / Especiais', 'HNKRET', '35'], ['Bar A/B', 'Bar / Especiais', 'AMSRET', '30'],
      ['Bar A/B', 'Bar / Especiais', 'PRAYA', '5'], ['Adega', 'Adega', 'HNKLN330', '10'], ['Adega', 'Adega', 'FYS', '5']],
    SKUs: [['Código', 'Nome no site', 'Arquivo da imagem', 'Embalagem específica'], ['HNKRET', 'Heineken RGB 600', 'heineken-600.png', 'NÃO']],
    Vendas_FDS: [['Data e hora', 'Data da base', 'Setor', 'Cliente', 'SKU', 'Pontos', 'Informado por', 'Situação']],
    Historico_FDS: [['Data da base', 'Clientes', 'SKUs pendentes', 'Pts em jogo', 'Pts ativados', 'Publicado por', 'Publicado em']],
    Planos_Acao: [['Criado em', 'Mesa', 'Setor', 'Cliente', 'Módulo', 'O que fazer', 'Responsável', 'Prazo', 'Situação', 'Criado por', 'Atualizado em']],
    Config: [['chave', 'valor', 'o que é'], ['dataBase', '19/11/2026', ''], ['dataBaseAnterior', '', ''], ['dataVersion', '1', '']],
  };
}

/** Abas do FDS com os nomes que têm na planilha única do Giro (prefixo FDS_). */
const NOMES_FDS = { Envio: 'FDS_Envio', Envio_Anterior: 'FDS_Envio_Anterior', Hierarquia: 'FDS_Hierarquia', Pontos_Canal: 'FDS_Pontos_Canal',
  SKUs: 'FDS_SKUs', Vendas_FDS: 'FDS_Vendas', Historico_FDS: 'FDS_Historico', Planos_Acao: 'Planos_Acao', Config: 'FDS_Config', Resumo: 'FDS_Resumo' };
function comNomesDaPlanilha(fds) {
  const o = {};
  for (const [nome, linhas] of Object.entries(fds)) o[NOMES_FDS[nome] || nome] = linhas;
  return o;
}

module.exports = { SENHA_ADMIN_TESTE, clientesFicticios, estadoAntigo, fdsFicticio, comNomesDaPlanilha, NOMES_FDS };
