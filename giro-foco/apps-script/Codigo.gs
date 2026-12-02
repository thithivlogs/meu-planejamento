/**
 * GIRO FOCO — Nuvem na planilha "Giro foco - Planilha/nuvem" (versão 2)
 * ---------------------------------------------------------------------------
 * Cole este arquivo inteiro em Extensões → Apps Script da planilha (substituindo o código antigo).
 *
 * O que muda em relação à versão antiga:
 *  - Cada cliente vira UMA LINHA na aba "Clientes" (antes era tudo numa célula, cortada em 45.000 caracteres).
 *  - Cada ação grava só o que mudou (ex.: a venda de um cliente). Duas pessoas usando ao mesmo tempo
 *    não apagam mais o trabalho uma da outra.
 *  - Senhas são conferidas aqui no servidor. O navegador nunca recebe senhas nem dados de outras mesas.
 *  - Toda alteração fica registrada na aba "Log".
 *
 * Abas criadas automaticamente: Clientes, Config, Senhas, Historico, Alertas, Log.
 * A aba antiga "Nuvem_Giro" e o estado antigo (Propriedades do script) NÃO são apagados: ficam como backup.
 *
 * Primeiro uso: no editor do Apps Script, escolha a função "migrarDadosAntigos" e clique em Executar.
 * O site em tela cheia fica no arquivo HTML "Site" deste projeto (Arquivo + → HTML → nome: Site).
 */

// ============================== CONFIGURAÇÕES ==============================

var VERSAO_API = '3.5.0';
var ARQUIVO_DO_SITE = 'Site';             // (opcional) arquivo HTML com o site dentro do Apps Script; tem prioridade
// De onde o site é baixado quando não existe o arquivo "Site". Atualizações do site chegam sozinhas (em até 10 min).
var URL_BASE_GITHUB = 'https://raw.githubusercontent.com/thithivlogs/meu-planejamento/claude/giro-foto-site-improvements-dnxhu6/';
var URL_CODIGO_DO_SITE = URL_BASE_GITHUB + 'giro-foco/site/index.html';
// Tela do FDS em Foco (só baixada quando alguém abre o painel de FDS). Arquivos HTML "FdsImagens" e
// "FdsApp" dentro do projeto do Apps Script, se existirem, têm prioridade sobre o download.
var URL_FDS_IMAGENS = URL_BASE_GITHUB + 'giro-foco/fds/FdsImagens.html';
var URL_FDS_APP = URL_BASE_GITHUB + 'giro-foco/fds/FdsApp.html';
var CHAVE_ESTADO_ANTIGO = 'GIRO_CDA_CLOUD_STATE';
var DIAS_VALIDADE_ACESSO = 30;          // por quantos dias o aparelho fica conectado
var MAX_TENTATIVAS_ERRADAS = 8;         // tentativas de senha errada antes de bloquear por 10 minutos
var MAX_ALERTAS = 80;
var MAX_DIAS_HISTORICO = 35;
var FUSO = 'America/Belem';           // fuso de Belém (PA)

var ABA = {
  clientes: 'Clientes',
  config: 'Config',
  senhas: 'Senhas',
  historico: 'Historico',
  alertas: 'Alertas',
  log: 'Log',
  embalagens: 'Embalagens',
  movimentos: 'Movimentos',          // quem mudou de status de um dia para o outro (comparativo diário)
  detalhe: 'HistoricoDetalhe'        // fotografia de cada dia por mesa e por setor (clientes e refrigeradores)
};
var MAX_DIAS_COMPARATIVO = 95;       // quantos dias de comparativo ficam guardados
var DIAS_COMPARATIVO_SITE = 45;      // quantos dias o site recebe de uma vez

// Campos de cada cliente e o tipo de cada um.
// "texto" fica gravado como texto puro na planilha (preserva zeros à esquerda, ex.: "0026").
var CAMPOS_CLIENTE = [
  ['idCliente', 'texto'], ['cliente', 'texto'], ['cnpj', 'texto'],
  ['setorId', 'texto'], ['vendedorNome', 'texto'], ['supId', 'texto'], ['supNome', 'texto'],
  ['statusGiro', 'texto'], ['expurgado', 'texto'], ['categoria', 'texto'], ['matriz', 'texto'],
  ['grupo', 'texto'], ['idGrupo', 'texto'],
  ['ativos', 'numero'], ['realHL', 'numero'], ['metaHL', 'numero'], ['retornoPct', 'numero'],
  ['monthStartStatus', 'texto'], ['monthStartHL', 'numero'], ['prevStatus', 'texto'], ['prevHL', 'numero'],
  ['vendaInformada', 'booleano'], ['vendaCaixas', 'numero'], ['vendaPrevisao', 'texto'], ['vendaObs', 'texto'],
  ['vendaAutor', 'texto'], ['vendaData', 'texto'], ['saidaConfirmada', 'booleano'],
  ['mes', 'texto'], ['regional', 'texto'], ['idCentro', 'texto'], ['idOrg', 'texto'], ['operacao', 'texto'],
  ['unir', 'texto'],
  ['atualizadoEm', 'texto'], ['atualizadoPor', 'texto'],
  // Novos no fim (não mudar a posição das colunas acima): embalagem vendida e o volume exato em HL.
  ['vendaEmbalagem', 'texto'], ['vendaHL', 'numero'],
  // Colunas da base nova (dez/2026): dia de visita do cliente e a coluna "Separado".
  ['visita', 'texto'], ['separado', 'texto'],
  // Comparativo diário (3.4.0): status, refrigeradores e expurgo do DIA ANTERIOR e o dia do status atual.
  ['statusDiaAnterior', 'texto'], ['ativosDiaAnterior', 'numero'], ['expDiaAnterior', 'texto'], ['statusData', 'texto']
];

// Uma linha por cliente que mudou (ou entrou/saiu) em cada dia de base. tipo: MUDOU, NOVO, EXPURGADO, VOLTOU, SAIU_DA_BASE.
var CAMPOS_MOV = [['data', 'texto'], ['idCliente', 'texto'], ['cliente', 'texto'], ['setorId', 'texto'], ['vendedorNome', 'texto'],
  ['supId', 'texto'], ['supNome', 'texto'], ['de', 'texto'], ['para', 'texto'], ['ativos', 'numero'], ['tipo', 'texto']];
// Fotografia do dia: uma linha por mesa e uma por setor (sem expurgos). Eq = refrigeradores (ativos em campo).
var CAMPOS_DETALHE = [['data', 'texto'], ['nivel', 'texto'], ['id', 'texto'], ['nome', 'texto'], ['supId', 'texto'],
  ['clientes', 'numero'], ['zeroCli', 'numero'], ['baixoCli', 'numero'], ['eficCli', 'numero'],
  ['equip', 'numero'], ['zeroEq', 'numero'], ['baixoEq', 'numero'], ['eficEq', 'numero'], ['expurgados', 'numero']];

// Campos que vêm da planilha da empresa (importação). Os demais são lançamentos feitos no site.
var CAMPOS_BASE = ['mes', 'regional', 'idCentro', 'idOrg', 'operacao', 'statusGiro', 'matriz', 'idCliente',
  'cliente', 'cnpj', 'idGrupo', 'grupo', 'categoria', 'supId', 'supNome', 'setorId', 'vendedorNome',
  'ativos', 'realHL', 'metaHL', 'retornoPct', 'unir', 'expurgado', 'visita', 'separado'];

var CAMPOS_HISTORICO = [
  ['dateLabel', 'texto'], ['totalClients', 'numero'], ['totalAtivos', 'numero'], ['zeroAtivos', 'numero'],
  ['baixoAtivos', 'numero'], ['eficAtivos', 'numero'], ['zeroPct', 'numero'], ['baixoPct', 'numero'],
  ['eficPct', 'numero']
];

var CAMPOS_ALERTA = [
  ['id', 'texto'], ['type', 'texto'], ['title', 'texto'], ['desc', 'texto'], ['time', 'texto'],
  ['clientId', 'texto'], ['setorId', 'texto'], ['supId', 'texto'], ['criadoEm', 'texto']
];

// Embalagens que o vendedor escolhe ao calcular a falta e ao informar a venda.
// HL por pacote = ml × unidades ÷ 100.000 (1 HL = 100 litros). Ex.: 600 ml × 12 = 7,2 L = 0,072 HL.
var CAMPOS_EMBALAGEM = [['nome', 'texto'], ['ml', 'numero'], ['unidades', 'numero'], ['ativa', 'booleano']];
var EMBALAGENS_PADRAO = [
  { nome: '330ml c/12', ml: 330, unidades: 12, ativa: true },
  { nome: '330ml c/24', ml: 330, unidades: 24, ativa: true },
  { nome: '600ml c/12', ml: 600, unidades: 12, ativa: true },
  { nome: '600ml c/24', ml: 600, unidades: 24, ativa: true }
];

var CAMPOS_SENHA = [['tipo', 'texto'], ['codigo', 'texto'], ['senha', 'texto'], ['obs', 'texto']];
var CAMPOS_LOG = [['quando', 'texto'], ['quem', 'texto'], ['acao', 'texto'], ['idCliente', 'texto'], ['detalhes', 'texto']];

// Valores iniciais da aba Config (só usados se a chave ainda não existir).
var CONFIG_PADRAO = {
  adminPass: '',                       // definida na migração (vem do sistema antigo)
  sellerPassMode: 'SAME_AS_SETOR',     // SAME_AS_SETOR | CODE_PLUS_SUFFIX | CUSTOM_KEYWORD
  sellerSuffix: '01',
  sellerKeyword: '',
  supPassMode: 'SAME_AS_MESA',         // SAME_AS_MESA | CODE_PLUS_SUFFIX | CUSTOM_KEYWORD
  supSuffix: '01',
  supKeyword: '',
  calcMetricMode: 'ATIVOS',
  boxFactorHL: 0.0396,
  lastUpdateLabel: '',
  lastUpdateDateISO: '',
  dataVersion: '1',
  senhaVersao: '1'
};
var CONFIG_PUBLICA = ['calcMetricMode', 'boxFactorHL', 'lastUpdateLabel', 'lastUpdateDateISO', 'dataVersion', 'baseAtualizadaEm'];

// ============================== ENTRADA (WEB APP) ==============================

function doGet(e) {
  var acao = e && e.parameter && e.parameter.acao;
  if (acao === 'ping') return responder({ ok: true, versao: VERSAO_API });
  if (acao) return responder({ ok: false, erro: 'Use o site atualizado do Giro Foco.' });
  // Sem "acao": abre o SITE em tela cheia (arquivo HTML "Site" deste projeto do Apps Script).
  // Assim o mesmo link /exec serve no celular como um aplicativo e no botão do Google Sites.
  return paginaDoSite();
}

function paginaDoSite() {
  var html;
  try {
    html = htmlDoSite();
  } catch (err) {
    return HtmlService.createHtmlOutput('<p style="font:16px system-ui;padding:24px">Não consegui carregar o site agora (' +
      String(err && err.message || err).replace(/</g, '&lt;') + '). Tente de novo em alguns minutos.</p>');
  }
  // Liga o site nesta mesma implantação (se o código colado ainda não tiver a URL da nuvem).
  var url = ScriptApp.getService().getUrl();
  html = html.replace("window.GIRO_URL_NUVEM || ''", "window.GIRO_URL_NUVEM || '" + url + "'");
  // Liga a escolha de painel (Giro de refrigeração ou Oportunidades de FDS) depois do login.
  html = html.replace('window.GIRO_FDS_ATIVO || false', 'true');
  return HtmlService.createHtmlOutput(html)
    .setTitle('Rota em Foco · CDA Belém')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  var corpo;
  try {
    corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return responder({ ok: false, erro: 'Pedido inválido.' });
  }
  // Site antigo (sem "acao") tentando sobrescrever a base inteira: recusado e registrado.
  if (!corpo.acao) {
    if (corpo.clients) registrarLog('site antigo', 'ENVIO_ANTIGO_RECUSADO', '', (corpo.clients.length || 0) + ' clientes');
    return responder({ ok: false, erro: 'Versão antiga do site. Recarregue a página.' });
  }
  try {
    return responder(executarAcao(corpo));
  } catch (err) {
    var msg = err && err.usuario ? err.message : 'Erro no servidor: ' + (err && err.message ? err.message : err);
    return responder({ ok: false, erro: msg });
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function erroUsuario(msg) {
  var e = new Error(msg);
  e.usuario = true;
  return e;
}

var ACOES = {
  entrar: { publica: true, fn: acaoEntrar },
  dados: { fn: acaoDados },
  atualizacoes: { fn: acaoAtualizacoes },
  comparativo: { fn: acaoComparativo },     // dia a dia: quem saiu/entrou em cada status, por data   // data e hora da última base do Giro e do FDS (tela de escolha)
  informarVenda: { escreve: true, fn: acaoInformarVenda },
  limparAmarelo: { escreve: true, fn: acaoLimparAmarelo },
  confirmarAmarelos: { admin: true, escreve: true, fn: acaoConfirmarAmarelos },
  importarBase: { admin: true, escreve: true, fn: acaoImportarBase },
  salvarCliente: { admin: true, escreve: true, fn: acaoSalvarCliente },
  excluirCliente: { admin: true, escreve: true, fn: acaoExcluirCliente },
  salvarConfig: { admin: true, escreve: true, fn: acaoSalvarConfig },
  listarAcessos: { admin: true, fn: acaoListarAcessos },
  salvarEmbalagens: { admin: true, escreve: true, fn: acaoSalvarEmbalagens },
  definirSenha: { admin: true, escreve: true, fn: acaoDefinirSenha },
  novoCiclo: { admin: true, escreve: true, fn: acaoNovoCiclo },
  fds: { publica: true, fn: acaoFds }   // ponte para o módulo FDS (cada função confere o acesso pelo token)
};

function executarAcao(corpo) {
  var def = ACOES[corpo.acao];
  if (!def) throw erroUsuario('Ação desconhecida: ' + corpo.acao);
  var sessao = null;
  if (!def.publica) {
    sessao = validarToken(corpo.token);
    if (def.admin && sessao.perfil !== 'ADMIN') throw erroUsuario('Apenas o administrador pode fazer isso.');
  }
  if (!def.escreve) return def.fn(corpo, sessao);

  var trava = LockService.getScriptLock();
  if (!trava.tryLock(25000)) throw erroUsuario('Servidor ocupado, tente de novo em alguns segundos.');
  try {
    var resultado = def.fn(corpo, sessao);
    // A versão sempre aumenta (mesmo com duas gravações no mesmo milissegundo).
    var nova = String(Math.max(Date.now(), (Number(lerConfig().dataVersion) || 0) + 1));
    gravarConfig({ dataVersion: nova });
    resultado.dataVersion = nova;
    return resultado;
  } finally {
    trava.releaseLock();
  }
}

/** Rode esta função UMA vez pelo editor (botão Executar) para autorizar o Apps Script a baixar o site. */
function testarSite() {
  var html = htmlDoSite();
  Logger.log('Site carregado: ' + html.length + ' caracteres. Pode implantar a nova versão.');
  return html.length;
}

/** Código do site: arquivo "Site" do projeto (se existir) ou baixado do GitHub, guardado 10 min no cache. */
function htmlDoSite() {
  var html = arquivoOuDownload_(ARQUIVO_DO_SITE, URL_CODIGO_DO_SITE, 'site');
  if (html.indexOf('<!DOCTYPE html>') !== 0) throw new Error('o arquivo baixado não parece o site');
  return html;
}

/** Tela do FDS em Foco (imagens + app). Chamada pelo site só quando a pessoa escolhe o painel de FDS. */
function fdsModulo() {
  return arquivoOuDownload_('FdsImagens', URL_FDS_IMAGENS, 'fdsimg') + '\n' + arquivoOuDownload_('FdsApp', URL_FDS_APP, 'fdsapp');
}

/** Usa o arquivo HTML do projeto, se existir; senão baixa da URL e guarda em pedaços no cache (100 KB por valor). */
function arquivoOuDownload_(arquivo, url, chave) {
  try {
    return HtmlService.createHtmlOutputFromFile(arquivo).getContent();
  } catch (semArquivo) { /* segue para o download */ }
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get(chave + '_partes') || 0);
  if (n > 0) {
    var chaves = [];
    for (var i = 0; i < n; i++) chaves.push(chave + '_' + i);
    var partes = cache.getAll(chaves);
    if (chaves.every(function (k) { return partes[k] !== undefined && partes[k] !== null; })) {
      return chaves.map(function (k) { return partes[k]; }).join('');
    }
  }
  var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (resp.getResponseCode() !== 200) throw new Error('download de ' + arquivo + ' respondeu ' + resp.getResponseCode());
  var html = resp.getContentText('UTF-8');
  var TAM = 40000, guardar = {};
  for (var j = 0; j * TAM < html.length; j++) guardar[chave + '_' + j] = html.substr(j * TAM, TAM);
  guardar[chave + '_partes'] = String(j);
  try { cache.putAll(guardar, 600); } catch (cheio) { /* sem cache: baixa de novo na próxima */ }
  return html;
}

// ============================== ACESSO E SENHAS ==============================

/**
 * Sessão do login do Giro para o FDS em Foco: o mesmo token do "Manter conectado neste celular".
 * O fdsSessao_ do módulo FDS chama esta função.
 */
function validarSessao_(token) {
  var s = validarToken(token);
  return { perfil: s.perfil, codigo: s.codigo, nome: rotulo(s.perfil, s.codigo) };
}

/** Setor ou mesa que está na Hierarquia do FDS mas não na base do Giro (para conseguir entrar no FDS). */
function pessoaNaHierarquiaFds_(perfil, codigo) {
  try {
    var col = perfil === 'VENDEDOR' ? 2 : 0;
    var h = fdsLinhas_('Hierarquia', 4).filter(function (r) { return fdsTxt_(r[col]) === codigo; })[0];
    if (!h) return null;
    return { vendedorNome: fdsTxt_(h[3]), supNome: fdsTxt_(h[1]) };
  } catch (semFds) {
    return null;
  }
}

// Funções do FDS que o site pode chamar pela ponte (o mesmo que google.script.run faz dentro do Apps Script).
var FDS_FUNCOES = ['fdsModulo', 'fdsDados', 'fdsMarcarVenda', 'fdsPublicarBase', 'fdsSalvarSku', 'fdsSalvarPlano', 'fdsPlanos'];

function acaoFds(corpo) {
  var nome = String(corpo.fn || '');
  if (FDS_FUNCOES.indexOf(nome) < 0) throw erroUsuario('Função do FDS desconhecida: ' + nome);
  var funcoes = { fdsModulo: fdsModulo, fdsDados: fdsDados, fdsMarcarVenda: fdsMarcarVenda, fdsPublicarBase: fdsPublicarBase,
    fdsSalvarSku: fdsSalvarSku, fdsSalvarPlano: fdsSalvarPlano, fdsPlanos: fdsPlanos };
  var args = Array.isArray(corpo.args) ? corpo.args : [];
  return { ok: true, resultado: funcoes[nome].apply(null, args) };
}

/** Rode UMA vez pelo editor (Executar) para autorizar o acesso à planilha do FDS. */
function testarFds() {
  var cfg = fdsConfig_();
  var n = fdsLinhas_('Envio', 10).length;
  var tela = fdsModulo().length;
  Logger.log('FDS ok: base de ' + fdsTxt_(cfg.dataBase) + ', ' + n + ' linhas na aba Envio, tela com ' + tela + ' caracteres.');
  return n;
}

function acaoEntrar(corpo) {
  var perfil = String(corpo.perfil || '').toUpperCase();
  var codigo = String(corpo.codigo || '').trim();
  var senha = String(corpo.senha || '').trim();
  if (['VENDEDOR', 'SUPERVISOR', 'ADMIN'].indexOf(perfil) < 0) throw erroUsuario('Perfil inválido.');
  if (perfil !== 'ADMIN' && !codigo) throw erroUsuario('Informe o número do ' + (perfil === 'VENDEDOR' ? 'setor.' : 'da mesa.'));
  if (!senha) throw erroUsuario('Informe a senha.');

  var chaveTentativas = 'tentativas_' + perfil + '_' + (codigo || 'admin');
  var cache = CacheService.getScriptCache();
  var tentativas = Number(cache.get(chaveTentativas) || 0);
  if (tentativas >= MAX_TENTATIVAS_ERRADAS) throw erroUsuario('Muitas tentativas erradas. Aguarde 10 minutos.');

  var config = lerConfig();
  var nome = '';
  if (perfil === 'ADMIN') {
    if (!config.adminPass || senha !== String(config.adminPass)) return falhaEntrada(cache, chaveTentativas, tentativas);
    codigo = 'ADMIN';
    nome = 'Administrador';
  } else {
    var campo = perfil === 'VENDEDOR' ? 'setorId' : 'supId';
    var achado = lerClientes().filter(function (c) { return c[campo] === codigo; })[0];
    if (!achado) achado = pessoaNaHierarquiaFds_(perfil, codigo);   // existe só no FDS
    if (!achado) return falhaEntrada(cache, chaveTentativas, tentativas);
    if (senha !== senhaEsperada(perfil, codigo, config)) return falhaEntrada(cache, chaveTentativas, tentativas);
    nome = perfil === 'VENDEDOR' ? achado.vendedorNome : achado.supNome;
  }
  cache.remove(chaveTentativas);
  registrarLog(rotulo(perfil, codigo), 'ENTRAR', '', '');
  return { ok: true, token: criarToken(perfil, codigo, config), perfil: perfil, codigo: codigo, nome: nome };
}

function falhaEntrada(cache, chave, tentativas) {
  cache.put(chave, String(tentativas + 1), 600);
  throw erroUsuario('Número ou senha incorretos.');
}

/** Senha que vale para um setor/mesa: senha individual (aba Senhas) ou a regra escolhida pelo admin. */
function senhaEsperada(perfil, codigo, config) {
  var individual = lerTabela(ABA.senhas, CAMPOS_SENHA).filter(function (s) {
    return s.tipo.toUpperCase() === perfil && s.codigo === codigo && s.senha !== '';
  })[0];
  if (individual) return individual.senha;
  var modo = perfil === 'VENDEDOR' ? config.sellerPassMode : config.supPassMode;
  if (modo === 'CUSTOM_KEYWORD') return String(perfil === 'VENDEDOR' ? config.sellerKeyword : config.supKeyword);
  if (modo === 'CODE_PLUS_SUFFIX') return codigo + String(perfil === 'VENDEDOR' ? config.sellerSuffix : config.supSuffix);
  return codigo; // SAME_AS_SETOR / SAME_AS_MESA
}

function segredoToken() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('TOKEN_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', s);
  }
  return s;
}

function assinar(texto) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, segredoToken()));
}

function criarToken(perfil, codigo, config) {
  var dados = { p: perfil, c: codigo, v: String(config.senhaVersao), exp: Date.now() + DIAS_VALIDADE_ACESSO * 86400000 };
  var corpo = Utilities.base64EncodeWebSafe(JSON.stringify(dados));
  return corpo + '.' + assinar(corpo);
}

function validarToken(token) {
  var partes = String(token || '').split('.');
  if (partes.length !== 2 || assinar(partes[0]) !== partes[1]) throw erroSessao();
  var dados;
  try {
    dados = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString());
  } catch (e) {
    throw erroSessao();
  }
  if (!dados || dados.exp < Date.now()) throw erroSessao();
  if (String(dados.v) !== String(lerConfig().senhaVersao)) throw erroSessao();
  return { perfil: dados.p, codigo: dados.c };
}

function erroSessao() {
  var e = erroUsuario('Seu acesso expirou. Entre novamente.');
  e.sessao = true;
  return e;
}

function rotulo(perfil, codigo) {
  if (perfil === 'ADMIN') return 'Administrador';
  return (perfil === 'VENDEDOR' ? 'Setor ' : 'Mesa ') + codigo;
}

function podeVerCliente(sessao, c) {
  if (sessao.perfil === 'ADMIN') return true;
  if (sessao.perfil === 'VENDEDOR') return c.setorId === sessao.codigo;
  return c.supId === sessao.codigo;
}

// ============================== LEITURA ==============================

/**
 * Quando cada painel recebeu a última base: { giro: {data:'18/11/2026', hora:'08:12'}, fds: {...} }.
 * Giro: chave baseAtualizadaEm (desde a 3.2.0) ou, nas bases antigas, a hora escrita em lastUpdateLabel.
 * FDS: data da aba FDS_Config e hora da linha desse dia em FDS_Historico (coluna G).
 */
function acaoAtualizacoes(corpo, sessao) {
  var c = lerConfig(), giro = null, fds = null;
  var m = String(c.baseAtualizadaEm || '').match(/^(\d{2}\/\d{2}\/\d{4}) (\d{2}:\d{2})$/);
  if (m) giro = { data: m[1], hora: m[2] };
  else {
    var r = String(c.lastUpdateLabel || '').match(/(\d{2}\/\d{2}\/\d{4})\)?\s*às\s*(\d{1,2}:\d{2})/);
    if (r) giro = { data: r[1], hora: r[2] };
    else if (c.lastUpdateDateISO) giro = { data: String(c.lastUpdateDateISO), hora: '' };
  }
  try {
    var data = fdsTxt_(fdsConfig_().dataBase);
    if (data) {
      var hora = '';
      fdsLinhas_('Historico_FDS', 7).forEach(function (l) {
        if (fdsTxt_(l[0]) === data && l[6] && typeof l[6].getTime === 'function') hora = Utilities.formatDate(l[6], FUSO, 'HH:mm');
      });
      fds = { data: data, hora: hora };
    }
  } catch (e) { fds = null; }   // planilha sem as abas do FDS
  return { ok: true, giro: giro, fds: fds };
}

function acaoDados(corpo, sessao) {
  var config = lerConfig();
  if (corpo.desde && String(corpo.desde) === String(config.dataVersion)) {
    return { ok: true, semMudancas: true, dataVersion: config.dataVersion };
  }
  var clientes = lerClientes().filter(function (c) { return podeVerCliente(sessao, c); });
  var alertas = lerTabela(ABA.alertas, CAMPOS_ALERTA).filter(function (a) {
    if (sessao.perfil === 'ADMIN' || (!a.setorId && !a.supId)) return true;
    return sessao.perfil === 'VENDEDOR' ? a.setorId === sessao.codigo : a.supId === sessao.codigo;
  });
  var publica = {};
  CONFIG_PUBLICA.forEach(function (k) { publica[k] = config[k]; });
  publica.boxFactorHL = Number(publica.boxFactorHL) || 0.0396;
  publica.embalagens = lerEmbalagens();
  return {
    ok: true,
    perfil: sessao.perfil,
    codigo: sessao.codigo,
    config: publica,
    clientes: clientes,
    historico: lerTabela(ABA.historico, CAMPOS_HISTORICO),
    alertas: alertas,
    dataVersion: config.dataVersion
  };
}

// ============================== LANÇAMENTOS (vendedor/supervisor/admin) ==============================

function acaoInformarVenda(corpo, sessao) {
  var caixas = Math.max(1, parseInt(corpo.caixas, 10) || 1);
  var emb = acharEmbalagem(corpo.embalagem);
  var hl = arredondar(caixas * emb.hl, 4);
  var previsao = String(corpo.previsao || '').slice(0, 60);
  var obs = String(corpo.obs || '').trim().slice(0, 500);
  var autor = rotulo(sessao.perfil, sessao.codigo);
  var agora = new Date().toISOString();
  var c = atualizarCliente(corpo.idCliente, sessao, function (c) {
    c.vendaInformada = true;
    c.vendaCaixas = caixas;
    c.vendaEmbalagem = emb.nome;
    c.vendaHL = hl;
    c.vendaPrevisao = previsao;
    c.vendaObs = obs || ('Venda de ' + caixas + ' × ' + emb.nome + ' aguardando faturamento.');
    c.vendaAutor = autor;
    c.vendaData = agora;
  });
  adicionarAlerta({
    type: 'AMARELO',
    title: '🟡 Venda Informada (' + caixas + ' × ' + emb.nome + ') — ' + c.cliente,
    desc: autor + ' marcou venda no cliente ' + c.idCliente + ' (' + c.statusGiro + '). Previsão: ' + previsao + '.',
    clientId: c.idCliente, setorId: c.setorId, supId: c.supId
  });
  registrarLog(autor, 'INFORMAR_VENDA', c.idCliente, caixas + ' × ' + emb.nome + ' (' + hl + ' HL); previsão ' + previsao + '; ' + obs);
  return { ok: true, cliente: c };
}

function acaoLimparAmarelo(corpo, sessao) {
  var c = atualizarCliente(corpo.idCliente, sessao, function (c) {
    c.vendaInformada = false;
    c.vendaCaixas = 0;
    c.vendaEmbalagem = '';
    c.vendaHL = 0;
    c.vendaObs = '';
    c.vendaPrevisao = '';
  });
  registrarLog(rotulo(sessao.perfil, sessao.codigo), 'LIMPAR_AMARELO', c.idCliente, '');
  return { ok: true, cliente: c };
}

/** Altera um único cliente e grava só a linha dele. */
function atualizarCliente(idCliente, sessao, alterar) {
  var id = String(idCliente || '').trim();
  var aba = obterAba(ABA.clientes, CAMPOS_CLIENTE);
  var ids = colunaComoTexto(aba, 1);
  var idx = ids.indexOf(id);
  if (idx < 0) throw erroUsuario('Cliente ' + id + ' não encontrado. Atualize a página.');
  var linha = idx + 2;
  var c = linhaParaObjeto(aba.getRange(linha, 1, 1, CAMPOS_CLIENTE.length).getValues()[0], CAMPOS_CLIENTE);
  if (!podeVerCliente(sessao, c)) throw erroUsuario('Este cliente não pertence à sua carteira.');
  alterar(c);
  c.atualizadoEm = new Date().toISOString();
  c.atualizadoPor = rotulo(sessao.perfil, sessao.codigo);
  aba.getRange(linha, 1, 1, CAMPOS_CLIENTE.length).setValues([objetoParaLinha(c, CAMPOS_CLIENTE)]);
  return c;
}

// ============================== ADMINISTRADOR ==============================

function acaoConfirmarAmarelos(corpo, sessao) {
  var config = lerConfig();
  var fator = Number(config.boxFactorHL) || 0.0396;
  var clientes = lerClientes();
  var n = 0;
  clientes.forEach(function (c) {
    if (!c.vendaInformada) return;
    c.prevStatus = c.statusGiro;
    c.prevHL = c.realHL;
    // Usa o volume exato da embalagem vendida; vendas antigas (sem embalagem) usam o fator padrão.
    var somar = c.vendaHL > 0 ? c.vendaHL : (c.vendaCaixas || 0) * fator;
    c.realHL = arredondar(c.realHL + somar, 2);
    c.retornoPct = c.metaHL > 0 ? Math.round((c.realHL / c.metaHL) * 100) : 100;
    if (c.realHL >= c.metaHL) {
      c.statusGiro = 'GIRO EFICIENTE';
      c.saidaConfirmada = true;
    } else if (c.realHL > 0) {
      c.statusGiro = 'BAIXO DESEMPENHO';
    }
    c.vendaInformada = false;
    c.atualizadoEm = new Date().toISOString();
    c.atualizadoPor = 'Administrador';
    n++;
  });
  if (n > 0) {
    gravarClientes(clientes);
    adicionarAlerta({ type: 'SAIDA_CONFIRMADA', title: '✅ ' + n + ' Saída(s) Confirmada(s)!',
      desc: n + ' cliente(s) que estavam com sinal amarelo tiveram o volume confirmado.' });
  }
  registrarLog('Administrador', 'CONFIRMAR_AMARELOS', '', n + ' clientes');
  return { ok: true, confirmados: n };
}

/**
 * Importa a base colada da planilha da empresa.
 * Os lançamentos do site (vendas, caixas, observações, saídas) são preservados por idCliente.
 * substituirTudo = true: clientes que não vieram na nova base são removidos (ficam registrados no Log).
 */
function acaoImportarBase(corpo) {
  var linhas = corpo.linhas;
  var diaBase = diaDaBase(corpo.carimbo);
  if (!Array.isArray(linhas) || linhas.length === 0) throw erroUsuario('Nenhuma linha para importar.');
  var atuais = lerClientes();
  var mapa = {};
  atuais.forEach(function (c) { mapa[c.idCliente] = c; });
  var vistos = {};
  var saidasEficiente = 0;
  var sairamDoZero = 0;
  var novos = [];

  linhas.forEach(function (bruta) {
    var r = normalizarCliente(bruta, true);
    if (!r.idCliente || vistos[r.idCliente]) return;
    vistos[r.idCliente] = true;
    var antigo = mapa[r.idCliente];
    var c;
    if (antigo) {
      var virouEficiente = antigo.statusGiro !== 'GIRO EFICIENTE' && r.statusGiro === 'GIRO EFICIENTE';
      var saiuDoZero = antigo.statusGiro === 'GIRO ZERO' && r.statusGiro !== 'GIRO ZERO';
      if (virouEficiente) saidasEficiente++;
      if (saiuDoZero) sairamDoZero++;
      c = copiar(antigo);
      CAMPOS_BASE.forEach(function (k) { if (bruta[k] !== undefined) c[k] = r[k]; });
      c.monthStartStatus = antigo.monthStartStatus || antigo.statusGiro;
      c.monthStartHL = antigo.monthStartStatus ? antigo.monthStartHL : antigo.realHL;
      c.prevStatus = antigo.statusGiro;
      c.prevHL = antigo.realHL;
      c.saidaConfirmada = virouEficiente || saiuDoZero || antigo.saidaConfirmada;
      c.vendaInformada = (virouEficiente || saiuDoZero) ? false : antigo.vendaInformada;
      // Dia anterior: só muda quando a base é de outro dia (colar de novo no mesmo dia não perde a comparação).
      if (String(antigo.statusData || '') !== diaBase) {
        c.statusDiaAnterior = antigo.statusGiro;
        c.ativosDiaAnterior = antigo.ativos;
        c.expDiaAnterior = antigo.expurgado;
      }
    } else {
      c = r;
      c.monthStartStatus = r.statusGiro;
      c.monthStartHL = r.realHL;
      c.prevStatus = r.statusGiro;
      c.prevHL = r.realHL;
      c.vendaInformada = false;
      c.vendaCaixas = 0;
      c.vendaHL = 0;
      c.vendaEmbalagem = '';
      c.saidaConfirmada = false;
      c.statusDiaAnterior = '';
      c.ativosDiaAnterior = 0;
      c.expDiaAnterior = '';
    }
    c.statusData = diaBase;
    c.atualizadoEm = new Date().toISOString();
    c.atualizadoPor = 'Importação';
    novos.push(c);
  });

  var removidos = [];
  if (!corpo.substituirTudo) {
    atuais.forEach(function (c) { if (!vistos[c.idCliente]) novos.push(c); });
  } else {
    atuais.forEach(function (c) { if (!vistos[c.idCliente]) removidos.push(c.idCliente); });
  }
  gravarClientes(novos);
  registrarComparativo(novos, corpo.substituirTudo ? atuais.filter(function (c) { return !vistos[c.idCliente]; }) : [], diaBase);

  var validos = novos.filter(function (c) { return !ehExpurgado(c); }).length;
  var agora = new Date();
  var dataBR = Utilities.formatDate(agora, FUSO, 'dd/MM/yyyy');
  var horaBR = Utilities.formatDate(agora, FUSO, 'HH:mm');
  var carimbo = String(corpo.carimbo || '').trim();
  gravarConfig({
    baseAtualizadaEm: dataBR + ' ' + horaBR,
    lastUpdateDateISO: dataBR,
    lastUpdateLabel: carimbo || ('Hoje (' + dataBR + ') às ' + horaBR + ' (' + validos + ' válidos • ' + (novos.length - validos) + ' expurgos)')
  });
  registrarHistorico(novos, carimbo ? carimbo.slice(0, 5) : Utilities.formatDate(agora, FUSO, 'dd/MM'));
  if (saidasEficiente > 0 || sairamDoZero > 0) {
    adicionarAlerta({ type: 'SAIDA_CONFIRMADA',
      title: '🎉 Evolução do Dia: ' + sairamDoZero + ' saíram do Zero | ' + saidasEficiente + ' p/ Eficiente!',
      desc: 'Atualização de ' + dataBR + ' às ' + horaBR + ' registrada na série do mês.' });
  }
  registrarLog('Administrador', 'IMPORTAR_BASE', '', novos.length + ' clientes; ' + removidos.length +
    ' removidos' + (removidos.length ? ' (' + removidos.slice(0, 50).join(', ') + ')' : ''));
  return { ok: true, total: novos.length, validos: validos, removidos: removidos.length,
    saidasEficiente: saidasEficiente, sairamDoZero: sairamDoZero };
}

// ============================== COMPARATIVO DIÁRIO ==============================

/** Dia da base (dd/MM/yyyy): o do carimbo do admin ("30/11 …") ou hoje. */
function diaDaBase(carimbo) {
  var hoje = new Date();
  var m = String(carimbo || '').match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/);
  if (!m) return Utilities.formatDate(hoje, FUSO, 'dd/MM/yyyy');
  var ano = m[3] ? Number(m[3]) : Number(Utilities.formatDate(hoje, FUSO, 'yyyy'));
  if (!m[3] && Number(m[2]) > Number(Utilities.formatDate(hoje, FUSO, 'MM')) + 1) ano--;   // carimbo de dezembro colado em janeiro
  return ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + ano;
}
/** "dd/MM/yyyy" → número ordenável 20261202 */
function chaveDia(d) { var p = String(d || '').split('/'); return p.length === 3 ? Number(p[2] + p[1] + p[0]) : 0; }
var ORDEM_STATUS = { 'GIRO ZERO': 0, 'BAIXO DESEMPENHO': 1, 'GIRO EFICIENTE': 2 };

/** Grava quem mudou de status no dia (comparado com o dia anterior) e a fotografia do dia por mesa e setor. */
function registrarComparativo(clientes, removidos, dia) {
  var movs = [];
  var linha = function (c, de, para, tipo) {
    return { data: dia, idCliente: c.idCliente, cliente: c.cliente, setorId: c.setorId, vendedorNome: c.vendedorNome,
      supId: c.supId, supNome: c.supNome, de: de, para: para, ativos: Math.max(1, parseInt(c.ativos, 10) || 1), tipo: tipo };
  };
  clientes.forEach(function (c) {
    var expHoje = ehExpurgado(c), expOntem = String(c.expDiaAnterior || '').toUpperCase() === 'SIM';
    if (!c.statusDiaAnterior) { movs.push(linha(c, '', c.statusGiro, 'NOVO')); return; }
    if (expHoje && !expOntem) { movs.push(linha(c, c.statusDiaAnterior, c.statusGiro, 'EXPURGADO')); return; }
    if (!expHoje && expOntem) { movs.push(linha(c, c.statusDiaAnterior, c.statusGiro, 'VOLTOU')); return; }
    if (!expHoje && c.statusDiaAnterior !== c.statusGiro) movs.push(linha(c, c.statusDiaAnterior, c.statusGiro, 'MUDOU'));
  });
  removidos.forEach(function (c) { if (!ehExpurgado(c)) movs.push(linha(c, c.statusGiro, '', 'SAIU_DA_BASE')); });
  var limite = chaveDia(Utilities.formatDate(new Date(Date.now() - MAX_DIAS_COMPARATIVO * 864e5), FUSO, 'dd/MM/yyyy'));
  var manter = function (x) { return x.data !== dia && chaveDia(x.data) >= limite; };
  gravarTabela(ABA.movimentos, CAMPOS_MOV, lerTabela(ABA.movimentos, CAMPOS_MOV).filter(manter).concat(movs));

  // fotografia do dia
  var grupos = {};
  clientes.forEach(function (c) {
    [['mesa', c.supId, c.supNome, c.supId], ['setor', c.setorId, c.vendedorNome, c.supId]].forEach(function (g) {
      var k = g[0] + '|' + g[1];
      var d = grupos[k] || (grupos[k] = { data: dia, nivel: g[0], id: g[1], nome: g[2], supId: g[3], clientes: 0, zeroCli: 0, baixoCli: 0,
        eficCli: 0, equip: 0, zeroEq: 0, baixoEq: 0, eficEq: 0, expurgados: 0 });
      if (ehExpurgado(c)) { d.expurgados++; return; }
      var eq = Math.max(1, parseInt(c.ativos, 10) || 1);
      var k2 = c.statusGiro === 'GIRO ZERO' ? 'zero' : c.statusGiro === 'GIRO EFICIENTE' ? 'efic' : 'baixo';
      d.clientes++; d.equip += eq; d[k2 + 'Cli']++; d[k2 + 'Eq'] += eq;
    });
  });
  var novosDet = Object.keys(grupos).map(function (k) { return grupos[k]; });
  gravarTabela(ABA.detalhe, CAMPOS_DETALHE, lerTabela(ABA.detalhe, CAMPOS_DETALHE).filter(manter).concat(novosDet));
}

/**
 * Comparativo diário para o site. corpo.data (dd/MM/yyyy) escolhe o dia; sem data = o último.
 * Período (3.5.0): corpo.de e corpo.ate (dd/MM/yyyy) devolvem as mudanças de todos os dias entre as duas datas.
 * Devolve: dias (resumo de cada dia), movimentos do dia escolhido e a fotografia por mesa/setor (últimos 45 dias).
 * Vendedor vê o setor dele; supervisor, a mesa dele; admin, tudo.
 */
function acaoComparativo(corpo, sessao) {
  var ver = function (x) {
    if (sessao.perfil === 'ADMIN') return true;
    return sessao.perfil === 'VENDEDOR' ? x.setorId === sessao.codigo : x.supId === sessao.codigo;
  };
  var limite = chaveDia(Utilities.formatDate(new Date(Date.now() - DIAS_COMPARATIVO_SITE * 864e5), FUSO, 'dd/MM/yyyy'));
  var movs = lerTabela(ABA.movimentos, CAMPOS_MOV).filter(function (m) { return ver(m) && chaveDia(m.data) >= limite; });
  var porDia = {};
  movs.forEach(function (m) {
    var d = porDia[m.data] || (porDia[m.data] = { data: m.data, mudaram: 0, saiuZeroCli: 0, saiuZeroEq: 0, entrouZeroCli: 0, entrouZeroEq: 0,
      paraEficCli: 0, paraEficEq: 0, saiuEficCli: 0, saiuEficEq: 0, melhoraramCli: 0, melhoraramEq: 0, pioraramCli: 0, pioraramEq: 0,
      novos: 0, expurgados: 0, sairamDaBase: 0 });
    if (m.tipo === 'NOVO') { d.novos++; return; }
    if (m.tipo === 'EXPURGADO') { d.expurgados++; return; }
    if (m.tipo === 'SAIU_DA_BASE') { d.sairamDaBase++; return; }
    if (m.tipo !== 'MUDOU') return;
    var eq = Number(m.ativos) || 1;
    d.mudaram++;
    if (m.de === 'GIRO ZERO') { d.saiuZeroCli++; d.saiuZeroEq += eq; }
    if (m.para === 'GIRO ZERO') { d.entrouZeroCli++; d.entrouZeroEq += eq; }
    if (m.para === 'GIRO EFICIENTE') { d.paraEficCli++; d.paraEficEq += eq; }
    if (m.de === 'GIRO EFICIENTE') { d.saiuEficCli++; d.saiuEficEq += eq; }
    if (ORDEM_STATUS[m.para] > ORDEM_STATUS[m.de]) { d.melhoraramCli++; d.melhoraramEq += eq; } else { d.pioraramCli++; d.pioraramEq += eq; }
  });
  var detalhe = lerTabela(ABA.detalhe, CAMPOS_DETALHE).filter(function (d) {
    if (chaveDia(d.data) < limite) return false;
    if (sessao.perfil === 'ADMIN') return true;
    if (sessao.perfil === 'SUPERVISOR') return d.supId === sessao.codigo;
    return d.nivel === 'setor' && d.id === sessao.codigo;
  });
  detalhe.forEach(function (d) { if (!porDia[d.data]) porDia[d.data] = { data: d.data, mudaram: 0 }; });
  var dias = Object.keys(porDia).map(function (k) { return porDia[k]; }).sort(function (a, b) { return chaveDia(a.data) - chaveDia(b.data); });
  if (corpo.de && corpo.ate) {
    var k1 = chaveDia(corpo.de), k2 = chaveDia(corpo.ate);
    return { ok: true, dias: dias, dia: corpo.ate, periodo: { de: corpo.de, ate: corpo.ate },
      movimentos: movs.filter(function (m) { var k = chaveDia(m.data); return k >= k1 && k <= k2; }), detalhe: detalhe };
  }
  var escolhido = corpo.data && porDia[corpo.data] ? corpo.data : (dias.length ? dias[dias.length - 1].data : '');
  return { ok: true, dias: dias, dia: escolhido,
    movimentos: movs.filter(function (m) { return m.data === escolhido; }), detalhe: detalhe };
}

function acaoSalvarCliente(corpo) {
  var r = normalizarCliente(corpo.cliente || {}, false);
  if (!r.idCliente || !r.cliente || !r.setorId) throw erroUsuario('Informe pelo menos ID do cliente, nome e setor.');
  var clientes = lerClientes();
  var idx = -1;
  clientes.forEach(function (c, i) { if (c.idCliente === r.idCliente) idx = i; });
  if (idx >= 0) {
    var c = clientes[idx];
    CAMPOS_BASE.forEach(function (k) { if (corpo.cliente[k] !== undefined) c[k] = r[k]; });
    c.atualizadoEm = new Date().toISOString();
    c.atualizadoPor = 'Administrador';
  } else {
    r.monthStartStatus = r.statusGiro;
    r.monthStartHL = r.realHL;
    r.prevStatus = r.statusGiro;
    r.prevHL = r.realHL;
    r.saidaConfirmada = r.statusGiro === 'GIRO EFICIENTE';
    r.atualizadoEm = new Date().toISOString();
    r.atualizadoPor = 'Administrador';
    clientes.unshift(r);
  }
  gravarClientes(clientes);
  registrarLog('Administrador', idx >= 0 ? 'EDITAR_CLIENTE' : 'NOVO_CLIENTE', r.idCliente, r.cliente);
  return { ok: true };
}

function acaoExcluirCliente(corpo) {
  var id = String(corpo.idCliente || '').trim();
  var clientes = lerClientes();
  var removido = clientes.filter(function (c) { return c.idCliente === id; })[0];
  if (!removido) throw erroUsuario('Cliente não encontrado.');
  gravarClientes(clientes.filter(function (c) { return c.idCliente !== id; }));
  registrarLog('Administrador', 'EXCLUIR_CLIENTE', id, JSON.stringify(removido));
  return { ok: true };
}

function acaoSalvarConfig(corpo) {
  var novo = corpo.config || {};
  var atual = lerConfig();
  var mudancas = {};
  var modosVend = ['SAME_AS_SETOR', 'CODE_PLUS_SUFFIX', 'CUSTOM_KEYWORD'];
  var modosSup = ['SAME_AS_MESA', 'CODE_PLUS_SUFFIX', 'CUSTOM_KEYWORD'];
  if (novo.sellerPassMode !== undefined) {
    if (modosVend.indexOf(novo.sellerPassMode) < 0) throw erroUsuario('Regra de senha do vendedor inválida.');
    mudancas.sellerPassMode = novo.sellerPassMode;
  }
  if (novo.supPassMode !== undefined) {
    if (modosSup.indexOf(novo.supPassMode) < 0) throw erroUsuario('Regra de senha do supervisor inválida.');
    mudancas.supPassMode = novo.supPassMode;
  }
  ['sellerSuffix', 'sellerKeyword', 'supSuffix', 'supKeyword', 'calcMetricMode', 'lastUpdateLabel'].forEach(function (k) {
    if (novo[k] !== undefined) mudancas[k] = String(novo[k]).trim();
  });
  if (novo.boxFactorHL !== undefined) {
    var f = Number(novo.boxFactorHL);
    if (!(f > 0)) throw erroUsuario('Fator de caixa inválido.');
    mudancas.boxFactorHL = f;
  }
  if (novo.adminPass !== undefined) {
    var p = String(novo.adminPass).trim();
    if (p.length < 4) throw erroUsuario('A senha de administrador precisa ter pelo menos 4 caracteres.');
    mudancas.adminPass = p;
  }
  var final = copiar(atual);
  Object.keys(mudancas).forEach(function (k) { final[k] = mudancas[k]; });
  if (final.sellerPassMode === 'CUSTOM_KEYWORD' && !final.sellerKeyword) throw erroUsuario('Informe a palavra-chave dos vendedores.');
  if (final.supPassMode === 'CUSTOM_KEYWORD' && !final.supKeyword) throw erroUsuario('Informe a palavra-chave dos supervisores.');
  if (final.sellerPassMode === 'CODE_PLUS_SUFFIX' && !final.sellerSuffix) throw erroUsuario('Informe o final da senha dos vendedores (ex.: 01).');
  if (final.supPassMode === 'CODE_PLUS_SUFFIX' && !final.supSuffix) throw erroUsuario('Informe o final da senha dos supervisores (ex.: 01).');

  var mexeuEmSenha = ['adminPass', 'sellerPassMode', 'sellerSuffix', 'sellerKeyword', 'supPassMode', 'supSuffix', 'supKeyword']
    .some(function (k) { return mudancas[k] !== undefined && String(mudancas[k]) !== String(atual[k]); });
  if (mexeuEmSenha && corpo.desconectarTodos) mudancas.senhaVersao = String(Number(atual.senhaVersao || 1) + 1);
  gravarConfig(mudancas);
  registrarLog('Administrador', 'SALVAR_CONFIG', '', Object.keys(mudancas).filter(function (k) { return k !== 'adminPass'; }).join(', ') +
    (mudancas.adminPass ? ' (senha de admin alterada)' : ''));
  return { ok: true };
}

/** Lista setores e mesas com a senha que vale hoje para cada um (só para o administrador). */
function acaoListarAcessos() {
  var config = lerConfig();
  var individuais = lerTabela(ABA.senhas, CAMPOS_SENHA);
  var vistos = {};
  var lista = [];
  lerClientes().forEach(function (c) {
    [['VENDEDOR', c.setorId, c.vendedorNome, c.supId], ['SUPERVISOR', c.supId, c.supNome, '']].forEach(function (a) {
      var chave = a[0] + '|' + a[1];
      if (!a[1] || vistos[chave]) return;
      vistos[chave] = true;
      var ind = individuais.filter(function (s) { return s.tipo.toUpperCase() === a[0] && s.codigo === a[1] && s.senha !== ''; })[0];
      lista.push({ tipo: a[0], codigo: a[1], nome: a[2], mesa: a[3], senha: senhaEsperada(a[0], a[1], config), individual: Boolean(ind) });
    });
  });
  var publica = {};
  ['sellerPassMode', 'sellerSuffix', 'sellerKeyword', 'supPassMode', 'supSuffix', 'supKeyword', 'calcMetricMode', 'boxFactorHL'].forEach(function (k) {
    publica[k] = config[k];
  });
  return { ok: true, acessos: lista, config: publica, embalagens: lerTabela(ABA.embalagens, CAMPOS_EMBALAGEM) };
}

/** Define (ou remove, com senha vazia) a senha individual de um setor ou mesa. */
function acaoDefinirSenha(corpo) {
  var tipo = String(corpo.tipo || '').toUpperCase();
  var codigo = String(corpo.codigo || '').trim();
  var senha = String(corpo.senha || '').trim();
  if (['VENDEDOR', 'SUPERVISOR'].indexOf(tipo) < 0 || !codigo) throw erroUsuario('Informe o tipo e o código.');
  var senhas = lerTabela(ABA.senhas, CAMPOS_SENHA).filter(function (s) {
    return !(s.tipo.toUpperCase() === tipo && s.codigo === codigo);
  });
  if (senha) senhas.push({ tipo: tipo, codigo: codigo, senha: senha, obs: 'Definida em ' + new Date().toISOString() });
  gravarTabela(ABA.senhas, CAMPOS_SENHA, senhas);
  registrarLog('Administrador', senha ? 'DEFINIR_SENHA' : 'REMOVER_SENHA_INDIVIDUAL', '', rotulo(tipo, codigo));
  return { ok: true };
}

// ============================== EMBALAGENS ==============================

/** Embalagens ativas, com o HL de cada pacote. Se a aba estiver vazia, cria com a lista padrão. */
function lerEmbalagens() {
  var lista = lerTabela(ABA.embalagens, CAMPOS_EMBALAGEM);
  if (lista.length === 0) {
    gravarTabela(ABA.embalagens, CAMPOS_EMBALAGEM, EMBALAGENS_PADRAO);
    lista = copiar(EMBALAGENS_PADRAO);
  }
  return lista.filter(function (e) { return e.ativa && e.ml > 0 && e.unidades > 0; }).map(function (e) {
    return { nome: e.nome, ml: e.ml, unidades: e.unidades, hl: arredondar(e.ml * e.unidades / 100000, 6) };
  });
}

function acharEmbalagem(nome) {
  var lista = lerEmbalagens();
  if (!nome) {
    // Pedido sem embalagem (site antigo): usa o fator padrão da Config.
    return { nome: 'caixa padrão', hl: Number(lerConfig().boxFactorHL) || 0.0396 };
  }
  var e = lista.filter(function (x) { return x.nome === String(nome); })[0];
  if (!e) throw erroUsuario('Embalagem "' + nome + '" não existe mais. Atualize a página.');
  return e;
}

function acaoSalvarEmbalagens(corpo) {
  var lista = Array.isArray(corpo.embalagens) ? corpo.embalagens : [];
  var vistas = {};
  var limpas = lista.map(function (e) {
    var o = { nome: String(e.nome || '').trim().slice(0, 40), ml: converter(e.ml, 'numero'),
      unidades: Math.round(converter(e.unidades, 'numero')), ativa: e.ativa !== false };
    if (!o.nome) throw erroUsuario('Toda embalagem precisa de um nome.');
    if (!(o.ml > 0) || !(o.unidades > 0)) throw erroUsuario('Confira ml e unidades de "' + o.nome + '".');
    if (vistas[o.nome]) throw erroUsuario('Nome repetido: "' + o.nome + '".');
    vistas[o.nome] = true;
    return o;
  });
  if (!limpas.some(function (e) { return e.ativa; })) throw erroUsuario('Deixe pelo menos uma embalagem ativa.');
  gravarTabela(ABA.embalagens, CAMPOS_EMBALAGEM, limpas);
  registrarLog('Administrador', 'SALVAR_EMBALAGENS', '', limpas.map(function (e) { return e.nome; }).join(', '));
  return { ok: true };
}

function acaoNovoCiclo() {
  var clientes = lerClientes();
  clientes.forEach(function (c) {
    c.monthStartStatus = c.statusGiro;
    c.monthStartHL = c.realHL;
    c.prevStatus = c.statusGiro;
    c.prevHL = c.realHL;
    c.saidaConfirmada = false;
  });
  gravarClientes(clientes);
  gravarTabela(ABA.historico, CAMPOS_HISTORICO, []);
  gravarTabela(ABA.alertas, CAMPOS_ALERTA, []);
  registrarHistorico(clientes, Utilities.formatDate(new Date(), FUSO, 'dd/MM'));
  registrarLog('Administrador', 'NOVO_CICLO', '', clientes.length + ' clientes');
  return { ok: true };
}

// ============================== HISTÓRICO E ALERTAS ==============================

function registrarHistorico(clientes, rotuloData) {
  var validos = clientes.filter(function (c) { return !ehExpurgado(c); });
  if (validos.length === 0) return;
  var soma = function (lista) { return lista.reduce(function (a, c) { return a + (parseInt(c.ativos, 10) || 1); }, 0); };
  var porStatus = function (s) { return soma(validos.filter(function (c) { return c.statusGiro === s; })); };
  var tot = soma(validos);
  var z = porStatus('GIRO ZERO');
  var b = porStatus('BAIXO DESEMPENHO');
  var e = porStatus('GIRO EFICIENTE');
  var pct = function (x) { return tot > 0 ? arredondar((x / tot) * 100, 2) : 0; };
  var ponto = { dateLabel: rotuloData, totalClients: validos.length, totalAtivos: tot, zeroAtivos: z, baixoAtivos: b,
    eficAtivos: e, zeroPct: pct(z), baixoPct: pct(b), eficPct: pct(e) };
  var hist = lerTabela(ABA.historico, CAMPOS_HISTORICO).filter(function (h) { return h.dateLabel !== rotuloData; });
  hist.push(ponto);
  gravarTabela(ABA.historico, CAMPOS_HISTORICO, hist.slice(-MAX_DIAS_HISTORICO));
}

function adicionarAlerta(a) {
  var agora = new Date();
  a.id = 'al_' + agora.getTime() + '_' + Math.floor(Math.random() * 1000);
  a.time = Utilities.formatDate(agora, FUSO, 'dd/MM HH:mm');
  a.criadoEm = agora.toISOString();
  var lista = lerTabela(ABA.alertas, CAMPOS_ALERTA);
  lista.unshift(a);
  gravarTabela(ABA.alertas, CAMPOS_ALERTA, lista.slice(0, MAX_ALERTAS));
}

function registrarLog(quem, acao, idCliente, detalhes) {
  var aba = obterAba(ABA.log, CAMPOS_LOG);
  garantirTamanho(aba, aba.getLastRow() + 1, CAMPOS_LOG.length);
  // Formato texto puro: sem isso a planilha converte a data e os códigos sozinha.
  aba.getRange(aba.getLastRow() + 1, 1, 1, CAMPOS_LOG.length).setNumberFormat('@')
    .setValues([objetoParaLinha({ quando: Utilities.formatDate(new Date(), FUSO, 'dd/MM/yyyy HH:mm:ss'), quem: quem, acao: acao,
      idCliente: idCliente || '', detalhes: String(detalhes || '').slice(0, 5000) }, CAMPOS_LOG)]);
}

// ============================== MIGRAÇÃO DO SISTEMA ANTIGO ==============================

/**
 * Copia o estado antigo (Propriedades do script) para as abas novas.
 * Executar UMA vez pelo editor. Se a aba Clientes já tiver dados, use migrarDadosAntigosForcando().
 * O estado antigo não é apagado.
 */
function migrarDadosAntigos(forcar) {
  var trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try {
    var bruto = PropertiesService.getScriptProperties().getProperty(CHAVE_ESTADO_ANTIGO);
    if (!bruto) throw new Error('Não encontrei o estado antigo (' + CHAVE_ESTADO_ANTIGO + ').');
    var antigo = JSON.parse(bruto);
    if (!Array.isArray(antigo.clients)) throw new Error('Estado antigo sem a lista de clientes.');
    if (lerClientes().length > 0 && forcar !== true) {
      throw new Error('A aba Clientes já tem dados. Para sobrescrever, execute migrarDadosAntigosForcando.');
    }
    var clientes = antigo.clients.map(function (c) { return normalizarCliente(c, false); });
    gravarClientes(clientes);
    var cfg = {};
    ['adminPass', 'sellerPassMode', 'sellerKeyword', 'supPassMode', 'supKeyword', 'calcMetricMode', 'boxFactorHL',
      'lastUpdateLabel', 'lastUpdateDateISO'].forEach(function (k) {
      if (antigo[k] !== undefined && antigo[k] !== null) cfg[k] = antigo[k];
    });
    gravarConfig(cfg);
    gravarTabela(ABA.historico, CAMPOS_HISTORICO, (antigo.dailySnapshots || []).slice(-MAX_DIAS_HISTORICO));
    gravarTabela(ABA.alertas, CAMPOS_ALERTA, (antigo.alerts || []).slice(0, MAX_ALERTAS));
    obterAba(ABA.senhas, CAMPOS_SENHA);
    gravarConfig({ dataVersion: String(Date.now()) });
    registrarLog('Migração', 'MIGRAR_DADOS_ANTIGOS', '', clientes.length + ' clientes');
    var msg = 'Migração concluída: ' + clientes.length + ' clientes copiados para a aba "' + ABA.clientes + '".';
    Logger.log(msg);
    return msg;
  } finally {
    trava.releaseLock();
  }
}

function migrarDadosAntigosForcando() {
  return migrarDadosAntigos(true);
}

/** Confere se a aba Clientes tem exatamente os mesmos clientes do estado antigo. */
function conferirMigracao() {
  var antigo = JSON.parse(PropertiesService.getScriptProperties().getProperty(CHAVE_ESTADO_ANTIGO) || '{}');
  var novos = lerClientes();
  var mapa = {};
  novos.forEach(function (c) { mapa[c.idCliente] = c; });
  var problemas = [];
  (antigo.clients || []).forEach(function (a) {
    var n = mapa[String(a.idCliente).trim()];
    if (!n) { problemas.push('Faltando: ' + a.idCliente); return; }
    CAMPOS_CLIENTE.forEach(function (campo) {
      var k = campo[0];
      if (a[k] === undefined) return;
      var esperado = converter(a[k], campo[1]);
      if (String(esperado) !== String(n[k])) problemas.push(a.idCliente + '.' + k + ': "' + esperado + '" ≠ "' + n[k] + '"');
    });
  });
  var msg = 'Antigo: ' + (antigo.clients || []).length + ' | Novo: ' + novos.length + ' | Diferenças: ' + problemas.length;
  Logger.log(msg + (problemas.length ? '\n' + problemas.slice(0, 30).join('\n') : ''));
  return msg;
}

// ============================== PLANILHA (leitura/gravação em lote) ==============================

/** Aba nova do Google nasce com 1000 linhas x 26 colunas; gravar fora disso dá erro. Aumenta quando precisar. */
function garantirTamanho(aba, linhas, colunas) {
  var maxL = aba.getMaxRows();
  if (linhas > maxL) aba.insertRowsAfter(maxL, Math.max(linhas - maxL, 200));
  var maxC = aba.getMaxColumns();
  if (colunas > maxC) aba.insertColumnsAfter(maxC, colunas - maxC);
}

function obterAba(nome, campos) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var aba = ss.getSheetByName(nome);
  if (!aba) {
    aba = ss.insertSheet(nome);
    garantirTamanho(aba, 2, campos.length);
    aba.getRange(1, 1, 1, campos.length).setValues([campos.map(function (c) { return c[0]; })]).setFontWeight('bold');
    aba.setFrozenRows(1);
  } else if (!CABECALHO_CONFERIDO[nome]) {
    // Planilha criada por uma versão anterior: acrescenta as colunas novas no fim do cabeçalho.
    garantirTamanho(aba, 2, campos.length);
    var atual = aba.getRange(1, 1, 1, campos.length).getValues()[0];
    if (campos.some(function (c, i) { return String(atual[i]) !== c[0]; })) {
      aba.getRange(1, 1, 1, campos.length).setValues([campos.map(function (c) { return c[0]; })]).setFontWeight('bold');
    }
  }
  CABECALHO_CONFERIDO[nome] = true;
  return aba;
}
var CABECALHO_CONFERIDO = {};

function lerTabela(nome, campos) {
  var aba = obterAba(nome, campos);
  var n = aba.getLastRow() - 1;
  if (n <= 0) return [];
  return aba.getRange(2, 1, n, campos.length).getValues()
    .filter(function (l) { return String(l[0]) !== ''; })
    .map(function (l) { return linhaParaObjeto(l, campos); });
}

function gravarTabela(nome, campos, objetos) {
  var aba = obterAba(nome, campos);
  var antigas = aba.getLastRow() - 1;
  var n = objetos.length;
  garantirTamanho(aba, n + 1, campos.length);
  if (n > 0) {
    // Colunas de texto ficam com formato "texto puro" para não perder zeros à esquerda.
    campos.forEach(function (c, i) {
      if (c[1] === 'texto') aba.getRange(2, i + 1, n, 1).setNumberFormat('@');
    });
    aba.getRange(2, 1, n, campos.length).setValues(objetos.map(function (o) { return objetoParaLinha(o, campos); }));
  }
  if (antigas > n) aba.getRange(n + 2, 1, antigas - n, campos.length).clearContent();
}

function lerClientes() { return lerTabela(ABA.clientes, CAMPOS_CLIENTE); }
function gravarClientes(lista) { gravarTabela(ABA.clientes, CAMPOS_CLIENTE, lista); }

function colunaComoTexto(aba, coluna) {
  var n = aba.getLastRow() - 1;
  if (n <= 0) return [];
  return aba.getRange(2, coluna, n, 1).getValues().map(function (l) { return String(l[0]).trim(); });
}

function lerConfig() {
  var aba = obterAba(ABA.config, [['chave', 'texto'], ['valor', 'texto']]);
  var config = copiar(CONFIG_PADRAO);
  var n = aba.getLastRow() - 1;
  if (n > 0) {
    aba.getRange(2, 1, n, 2).getValues().forEach(function (l) {
      if (String(l[0]) !== '') config[String(l[0])] = l[1] === null || l[1] === undefined ? '' : String(l[1]);
    });
  }
  return config;
}

function gravarConfig(mudancas) {
  var aba = obterAba(ABA.config, [['chave', 'texto'], ['valor', 'texto']]);
  var n = aba.getLastRow() - 1;
  var chaves = n > 0 ? aba.getRange(2, 1, n, 1).getValues().map(function (l) { return String(l[0]); }) : [];
  Object.keys(mudancas).forEach(function (k) {
    var idx = chaves.indexOf(k);
    var linha = idx >= 0 ? idx + 2 : aba.getLastRow() + 1;
    if (idx < 0) chaves.push(k);
    garantirTamanho(aba, linha, 2);
    aba.getRange(linha, 1, 1, 2).setNumberFormat('@').setValues([[k, String(mudancas[k])]]);
  });
}

// ============================== CONVERSÕES ==============================

function converter(v, tipo) {
  if (tipo === 'numero') {
    if (typeof v === 'number') return v;
    var n = parseFloat(String(v === null || v === undefined ? '' : v).replace(/\./g, function (m, i, s) {
      return /,\d+$/.test(s) ? '' : m; // "1.234,5" → "1234,5"
    }).replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }
  if (tipo === 'booleano') return v === true || ['TRUE', 'SIM', '1', 'VERDADEIRO'].indexOf(String(v).trim().toUpperCase()) >= 0;
  return v === null || v === undefined ? '' : String(v).trim();
}

function linhaParaObjeto(linha, campos) {
  var o = {};
  campos.forEach(function (c, i) { o[c[0]] = converter(linha[i], c[1]); });
  return o;
}

function objetoParaLinha(o, campos) {
  return campos.map(function (c) { return converter(o[c[0]], c[1]); });
}

function normalizarCliente(c, soBase) {
  var o = {};
  CAMPOS_CLIENTE.forEach(function (campo) { o[campo[0]] = converter(c[campo[0]], campo[1]); });
  o.statusGiro = o.statusGiro.toUpperCase();
  var exp = o.expurgado.toUpperCase();
  o.expurgado = ['SIM', 'S', 'EXPURGADO', 'TRUE', '1'].indexOf(exp) >= 0 ? 'SIM' : 'NAO';
  if (!o.supNome && o.supId) o.supNome = 'Mesa ' + o.supId;
  if (!o.vendedorNome && o.setorId) o.vendedorNome = 'Setor ' + o.setorId;
  if (o.metaHL > 0 && c.retornoPct === undefined) o.retornoPct = Math.round((o.realHL / o.metaHL) * 100);
  return o;
}

function ehExpurgado(c) { return String(c.expurgado).toUpperCase() === 'SIM'; }
function arredondar(x, casas) { var f = Math.pow(10, casas); return Math.round(x * f) / f; }
function copiar(o) { return JSON.parse(JSON.stringify(o)); }


// =============================================================================================
// FDS EM FOCO — módulo do servidor (cópia do Fds.gs do projeto FDS).
// Usa o login do Giro por validarSessao_ (definida acima).
// Os dados do FDS ficam NESTA MESMA planilha, nas abas com prefixo FDS_ (só duas linhas mudaram do original:
// fdsSS_ usa a planilha ativa e fdsAba_ traduz o nome da aba pelo mapa FDS_ABAS).
// =============================================================================================

/**
 * FDS em Foco: módulo do servidor (Apps Script).
 * Entra no MESMO projeto Apps Script do Giro Foco. Usa o mesmo login do Giro (aba Senhas da planilha "Giro foco oficial nuvem").
 * Os dados do FDS ficam na planilha "FDS em Foco - Base".
 *
 * Funções chamadas pela tela (google.script.run):
 *   fdsDados(token)                         -> tudo que a tela do FDS precisa, já filtrado pelo perfil
 *   fdsMarcarVenda(token, setor, cliente, sku, marcar)
 *   fdsPublicarBase(token, linhas, nomeArquivo)   (só admin)
 *   fdsSalvarSku(token, codigo, nome, imagem)     (só admin)
 *   fdsSalvarPlano(token, plano) / fdsPlanos(token)  (supervisor e admin)
 */

var FDS_PLANILHA_ID = '1ECrAbmrHTidZSfJEKO6MXkCuLUEi5Ooy0F6wU060Alc';
var FDS_DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];

/* ------------------------------------------------------------------ */
/* LIGAÇÃO COM O LOGIN DO GIRO FOCO                                    */
/* ------------------------------------------------------------------ */
/**
 * Precisa devolver {perfil: 'VENDEDOR' | 'SUPERVISOR' | 'ADMIN', codigo: '15627' (setor) ou '31476' (mesa) ou '', nome: '...'}
 * ou lançar um erro se a sessão não for válida.
 * >>> Ligar aqui a função que o Giro Foco já usa para validar o token/sessão do login. <<<
 */
function fdsSessao_(token) {
  if (typeof validarSessao_ === 'function') return fdsNormalizaSessao_(validarSessao_(token));
  throw new Error('Ligar fdsSessao_ à validação de sessão do Giro Foco.');
}
function fdsNormalizaSessao_(s) {
  var p = String(s.perfil || s.tipo || s.role || '').toUpperCase();
  if (p.indexOf('VEND') === 0) p = 'VENDEDOR';
  else if (p.indexOf('SUP') === 0) p = 'SUPERVISOR';
  else if (p.indexOf('ADM') === 0) p = 'ADMIN';
  return { perfil: p, codigo: String(s.codigo || s.setor || s.mesa || s.id || ''), nome: s.nome || '' };
}

/* ------------------------------------------------------------------ */
/* LEITURA                                                             */
/* ------------------------------------------------------------------ */
// Nome que o módulo usa -> nome da aba nesta planilha (uma planilha só para Giro e FDS).
var FDS_ABAS = {
  Envio: 'FDS_Envio', Envio_Anterior: 'FDS_Envio_Anterior', Hierarquia: 'FDS_Hierarquia', Pontos_Canal: 'FDS_Pontos_Canal',
  SKUs: 'FDS_SKUs', Vendas_FDS: 'FDS_Vendas', Historico_FDS: 'FDS_Historico', Planos_Acao: 'Planos_Acao', Config: 'FDS_Config'
};
function fdsSS_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function fdsAba_(nome) {
  var real = FDS_ABAS[nome] || nome;
  var sh = fdsSS_().getSheetByName(real);
  if (!sh) throw new Error('A aba "' + real + '" não existe nesta planilha.');
  return sh;
}
function fdsLinhas_(nome, colunas) {
  var sh = fdsAba_(nome), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, colunas).getValues();
}
function fdsConfig_() {
  var o = {};
  fdsLinhas_('Config', 2).forEach(function (r) { if (r[0]) o[String(r[0])] = r[1]; });
  return o;
}
function fdsTxt_(v) { return v instanceof Date ? Utilities.formatDate(v, 'America/Sao_Paulo', 'dd/MM/yyyy') : String(v == null ? '' : v).trim(); }

/** Linha da aba Envio -> formato usado pela tela: [setor, cliente, razao, canal, visita, qtd, skus, pts, mesa] */
function fdsLimpa_(r) {
  var setor = fdsTxt_(r[0]), qtd = Number(r[6]), sku = fdsTxt_(r[7]), visita = fdsTxt_(r[5]);
  if (!/^\d+$/.test(setor) || !(qtd > 0) || !sku || sku === '0' || sku.charAt(0) === '#' || FDS_DIAS.indexOf(visita) < 0) return null;
  return [setor, fdsTxt_(r[2]), fdsTxt_(r[3]), fdsTxt_(r[4]), visita, qtd, sku, Number(r[8]) || 0, fdsTxt_(r[9])];
}

function fdsDados(token) {
  var s = fdsSessao_(token), cfg = fdsConfig_();
  var hier = fdsLinhas_('Hierarquia', 4).filter(function (r) { return r[0] !== '' && r[2] !== ''; })
    .map(function (r) { return [fdsTxt_(r[0]), fdsTxt_(r[1]), fdsTxt_(r[2]), fdsTxt_(r[3])]; });
  var mesaDoSetor = {}; hier.forEach(function (h) { mesaDoSetor[h[2]] = h[0]; });

  /* escopo do perfil: vendedor vê o setor, supervisor vê a mesa, admin vê tudo */
  var dentro = function (setor) {
    if (s.perfil === 'ADMIN') return true;
    if (s.perfil === 'VENDEDOR') return setor === s.codigo;
    if (s.perfil === 'SUPERVISOR') return mesaDoSetor[setor] === s.codigo;
    return false;
  };
  var pega = function (aba) { return fdsLinhas_(aba, 10).map(fdsLimpa_).filter(function (r) { return r && dentro(r[0]); }); };

  var hierVisivel = hier.filter(function (h) { return dentro(h[2]); });

  var canais = {};
  fdsLinhas_('Pontos_Canal', 4).forEach(function (r) {
    var c = fdsTxt_(r[0]); if (!c) return;
    canais[c] = canais[c] || { grupo: fdsTxt_(r[1]), pontos: {} };
    canais[c].pontos[fdsTxt_(r[2])] = Number(r[3]) || 0;
  });
  var cat = {};
  fdsLinhas_('SKUs', 4).forEach(function (r) {
    var k = fdsTxt_(r[0]); if (!k) return;
    cat[k] = { nome: fdsTxt_(r[1]) || k, img: fdsTxt_(r[2]), especifico: /^S/i.test(fdsTxt_(r[3])) };
  });

  var base = fdsTxt_(cfg.dataBase), vendas = [];
  fdsLinhas_('Vendas_FDS', 8).forEach(function (r) {
    if (fdsTxt_(r[1]) !== base || fdsTxt_(r[7]) !== 'Informada' || !dentro(fdsTxt_(r[2]))) return;
    vendas.push({ setor: fdsTxt_(r[2]), cliente: fdsTxt_(r[3]), sku: fdsTxt_(r[4]), quando: fdsTxt_(r[0]), por: fdsTxt_(r[6]) });
  });

  return {
    sessao: s,
    base: base, prevBase: fdsTxt_(cfg.dataBaseAnterior) || null,
    rows: pega('Envio'), prev: cfg.dataBaseAnterior ? pega('Envio_Anterior') : null,
    hier: hierVisivel, canais: canais, cat: cat, vendas: vendas,
    historico: s.perfil === 'VENDEDOR' ? [] : fdsLinhas_('Historico_FDS', 7).map(function (r) { return r.map(fdsTxt_); })
  };
}

/* ------------------------------------------------------------------ */
/* VENDEDOR MARCA SKU VENDIDO                                          */
/* ------------------------------------------------------------------ */
function fdsMarcarVenda(token, setor, cliente, sku, marcar) {
  var s = fdsSessao_(token);
  setor = String(setor); cliente = String(cliente); sku = String(sku);
  if (!fdsPodeSetor_(s, setor)) throw new Error('Você não tem acesso a esse setor.');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var cfg = fdsConfig_(), base = fdsTxt_(cfg.dataBase), sh = fdsAba_('Vendas_FDS');
    var linhas = fdsLinhas_('Vendas_FDS', 8);
    for (var i = linhas.length - 1; i >= 0; i--) {
      var r = linhas[i];
      if (fdsTxt_(r[1]) === base && fdsTxt_(r[2]) === setor && fdsTxt_(r[3]) === cliente && fdsTxt_(r[4]) === sku && fdsTxt_(r[7]) === 'Informada') {
        if (marcar) return { ok: true };
        sh.getRange(i + 2, 8).setValue('Desfeita'); return { ok: true };
      }
    }
    if (!marcar) return { ok: true };
    var pts = fdsPontosDoCliente_(setor, cliente, sku);
    sh.appendRow([new Date(), base, setor, cliente, sku, pts, s.nome || s.codigo || s.perfil, 'Informada']);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function fdsPodeSetor_(s, setor) {
  if (s.perfil === 'ADMIN') return true;
  if (s.perfil === 'VENDEDOR') return setor === s.codigo;
  if (s.perfil === 'SUPERVISOR') {
    return fdsLinhas_('Hierarquia', 4).some(function (h) { return fdsTxt_(h[2]) === setor && fdsTxt_(h[0]) === s.codigo; });
  }
  return false;
}
function fdsPontosDoCliente_(setor, cliente, sku) {
  var canal = '';
  fdsLinhas_('Envio', 10).some(function (r) { if (fdsTxt_(r[0]) === setor && fdsTxt_(r[2]) === cliente) { canal = fdsTxt_(r[4]); return true; } return false; });
  var pts = 0;
  fdsLinhas_('Pontos_Canal', 4).some(function (r) { if (fdsTxt_(r[0]) === canal && fdsTxt_(r[2]) === sku) { pts = Number(r[3]) || 0; return true; } return false; });
  return pts;
}

/* ------------------------------------------------------------------ */
/* ADMIN PUBLICA A BASE DO DIA                                         */
/* linhas = matriz com as 10 colunas da aba Envio, na mesma ordem      */
/* ------------------------------------------------------------------ */
function fdsPublicarBase(token, linhas, nomeArquivo) {
  var s = fdsSessao_(token);
  if (s.perfil !== 'ADMIN') throw new Error('Só o admin pode publicar a base.');
  if (!linhas || !linhas.length) throw new Error('A planilha veio vazia.');
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var ss = fdsSS_(), envio = fdsAba_('Envio'), ant = fdsAba_('Envio_Anterior');
    var cfg = fdsConfig_(), hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy');

    /* 1. a base atual vira a anterior (se for de outro dia) */
    var atual = fdsLinhas_('Envio', 10);
    var trocaDia = fdsTxt_(cfg.dataBase) !== hoje;
    if (trocaDia) {
      if (ant.getLastRow() > 1) ant.getRange(2, 1, ant.getLastRow() - 1, 10).clearContent();
      if (atual.length) ant.getRange(2, 1, atual.length, 10).setValues(atual);
    }
    /* 2. grava a base nova */
    if (envio.getLastRow() > 1) envio.getRange(2, 1, envio.getLastRow() - 1, 10).clearContent();
    var dados = linhas.map(function (r) { var x = r.slice(0, 10); while (x.length < 10) x.push(''); return x; });
    envio.getRange(2, 1, dados.length, 10).setValues(dados);

    /* 3. config e histórico */
    if (trocaDia) fdsSetConfig_('dataBaseAnterior', fdsTxt_(cfg.dataBase));
    fdsSetConfig_('dataBase', hoje);
    fdsSetConfig_('dataVersion', (Number(cfg.dataVersion) || 0) + 1);

    var novas = dados.map(fdsLimpa_).filter(Boolean);
    var antigas = (trocaDia ? atual : fdsLinhas_('Envio_Anterior', 10)).map(fdsLimpa_).filter(Boolean);
    var ativados = fdsAtivados_(antigas, novas);
    var resumo = [hoje, novas.length, novas.reduce(function (t, r) { return t + r[6].split('|').length; }, 0),
      novas.reduce(function (t, r) { return t + r[7]; }, 0), ativados, s.nome || 'Admin', new Date()];
    var hist = fdsAba_('Historico_FDS');
    var hl = fdsLinhas_('Historico_FDS', 7), achou = -1;
    hl.forEach(function (r, i) { if (fdsTxt_(r[0]) === hoje) achou = i; });
    if (achou >= 0) hist.getRange(achou + 2, 1, 1, 7).setValues([resumo]); else hist.appendRow(resumo);

    SpreadsheetApp.flush();
    return { ok: true, base: hoje, clientes: novas.length, pts: resumo[3], ativados: ativados, arquivo: nomeArquivo || '' };
  } finally { lock.releaseLock(); }
}
/** pontos dos SKUs que estavam na base anterior e saíram da atual (= ativados) */
function fdsAtivados_(antigas, novas) {
  var canais = {};
  fdsLinhas_('Pontos_Canal', 4).forEach(function (r) { var c = fdsTxt_(r[0]); (canais[c] = canais[c] || {})[fdsTxt_(r[2])] = Number(r[3]) || 0; });
  var hoje = {};
  novas.forEach(function (r) { hoje[r[0] + '|' + r[1]] = r[6].split('|').map(function (x) { return x.trim(); }); });
  var total = 0;
  antigas.forEach(function (r) {
    var ainda = hoje[r[0] + '|' + r[1]] || [];
    r[6].split('|').map(function (x) { return x.trim(); }).forEach(function (sku) {
      if (ainda.indexOf(sku) < 0) total += (canais[r[3]] && canais[r[3]][sku]) || 0;
    });
  });
  return total;
}
function fdsSetConfig_(chave, valor) {
  var sh = fdsAba_('Config'), v = fdsLinhas_('Config', 1);
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === chave) { sh.getRange(i + 2, 2).setValue(valor); return; }
  sh.appendRow([chave, valor, '']);
}

/* ------------------------------------------------------------------ */
/* ADMIN: NOME E IMAGEM DOS SKUs                                       */
/* ------------------------------------------------------------------ */
function fdsSalvarSku(token, codigo, nome, imagem) {
  var s = fdsSessao_(token);
  if (s.perfil !== 'ADMIN') throw new Error('Só o admin pode editar os SKUs.');
  var sh = fdsAba_('SKUs'), v = fdsLinhas_('SKUs', 4);
  for (var i = 0; i < v.length; i++) if (fdsTxt_(v[i][0]) === codigo) {
    if (nome != null) sh.getRange(i + 2, 2).setValue(nome);
    if (imagem != null) sh.getRange(i + 2, 3).setValue(imagem);
    return { ok: true };
  }
  sh.appendRow([codigo, nome || codigo, imagem || '', 'NÃO']);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* PLANOS DE AÇÃO (supervisor e admin)                                 */
/* plano = {mesa, setor, cliente, modulo:'FDS'|'Giro', oQue, responsavel, prazo, situacao, linha?} */
/* ------------------------------------------------------------------ */
function fdsSalvarPlano(token, plano) {
  var s = fdsSessao_(token);
  if (s.perfil === 'VENDEDOR') throw new Error('Só supervisor e admin criam planos de ação.');
  var mesa = s.perfil === 'SUPERVISOR' ? s.codigo : String(plano.mesa || '');
  if (!plano.oQue) throw new Error('Escreva o que vai ser feito.');
  var sh = fdsAba_('Planos_Acao');
  var linha = [new Date(), mesa, plano.setor || '', plano.cliente || '', plano.modulo || 'FDS', plano.oQue, plano.responsavel || '', plano.prazo || '', plano.situacao || 'Aberto', s.nome || s.codigo, new Date()];
  if (plano.linha) {
    var r = Number(plano.linha), atual = sh.getRange(r, 1, 1, 11).getValues()[0];
    if (s.perfil === 'SUPERVISOR' && fdsTxt_(atual[1]) !== s.codigo) throw new Error('Esse plano é de outra mesa.');
    linha[0] = atual[0]; linha[9] = atual[9];
    sh.getRange(r, 1, 1, 11).setValues([linha]);
  } else sh.appendRow(linha);
  return { ok: true };
}
function fdsPlanos(token) {
  var s = fdsSessao_(token);
  if (s.perfil === 'VENDEDOR') return [];
  return fdsLinhas_('Planos_Acao', 11).map(function (r, i) {
    return { linha: i + 2, criado: fdsTxt_(r[0]), mesa: fdsTxt_(r[1]), setor: fdsTxt_(r[2]), cliente: fdsTxt_(r[3]), modulo: fdsTxt_(r[4]),
      oQue: fdsTxt_(r[5]), responsavel: fdsTxt_(r[6]), prazo: fdsTxt_(r[7]), situacao: fdsTxt_(r[8]), por: fdsTxt_(r[9]) };
  }).filter(function (p) { return s.perfil === 'ADMIN' || p.mesa === s.codigo; });
}
