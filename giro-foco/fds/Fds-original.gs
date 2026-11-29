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
function fdsSS_() { return SpreadsheetApp.openById(FDS_PLANILHA_ID); }
function fdsAba_(nome) {
  var sh = fdsSS_().getSheetByName(nome);
  if (!sh) throw new Error('A aba "' + nome + '" não existe na planilha FDS em Foco - Base.');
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
