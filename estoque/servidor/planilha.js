/* ---------- Google: planilha, sessões e menu ---------- */

function doGet() { return saida_({ ok: true, app: 'estoque-trade', recado: 'O servidor do Estoque Trade está no ar.' }); }
/** Sobe quando o código passa a usar uma coluna nova: as abas se ajustam sozinhas na primeira chamada. */
const VERSAO_ABAS = '4';
const SITE = 'https://thithivlogs.github.io/meu-planejamento/trade/';
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_e) { return saida_({ ok: false, erro: 'Pedido inválido.' }); }
  atualizarAbas_();
  if (ESCREVE.indexOf(req.acao) < 0) return saida_(atender(ambiente_(), req));
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return saida_({ ok: false, interno: true, erro: 'Muita gente pedindo ao mesmo tempo. Tente de novo em instantes.' });
  // o ambiente nasce depois da trava, para ler o estoque já com o pedido anterior
  const fila = [];
  let r;
  try { r = atender(ambiente_(fila), req); SpreadsheetApp.flush(); } finally { trava.releaseLock(); }
  // o email sai depois de o pedido estar gravado e a fila livre: se ele falhar, o pedido continua valendo
  if (r.ok) fila.forEach((m) => { if (aviso_().ligado) entregar_(m); });
  return saida_(r);
}

/* ---------- aviso por email ---------- */

function aviso_() {
  const props = PropertiesService.getScriptProperties(), ler = (k) => { try { return JSON.parse(props.getProperty(k) || '{}'); } catch (_e) { return {}; } }, c = ler('AVISO');
  return { para: c.para || [], ligado: c.ligado === true, ultimo: ler('AVISO_ULTIMO') };
}
/** Manda e anota como foi. Devolve o erro já explicado, ou vazio. Nunca derruba quem chamou. */
function entregar_(m) {
  let erro = '';
  try {
    const link = SITE + '#' + m.rota, para = aviso_().para;
    MailApp.sendEmail({
      to: para.join(','), subject: m.assunto, name: 'Estoque Trade', body: m.texto + '\n\nAbrir no site: ' + link,
      htmlBody: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left"><tr><td bgcolor="#205527" style="padding:14px 24px;font:bold 16px Arial,sans-serif;color:#ffffff">Estoque Trade</td></tr><tr><td style="padding:24px">' + m.html + '<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr><td bgcolor="#205527" style="padding:13px 22px"><a href="' + link + '" style="font:bold 15px Arial,sans-serif;color:#ffffff;text-decoration:none">Abrir no site</a></td></tr></table></td></tr></table></td></tr></table>',
    });
  } catch (e) {
    console.error(e && e.stack ? e.stack : String(e));
    const t = String((e && e.message) || e);
    erro = /permiss|autoriz|authoriz/i.test(t) ? 'O Google ainda não deixou o site mandar email. No Apps Script, escolha "autorizarEmail" e clique em Executar.' : /too many|limit|vezes|quota/i.test(t) ? 'O Gmail chegou no limite de avisos de hoje. Amanhã volta sozinho.' : 'O Google não conseguiu mandar o email. Confira os endereços e teste de novo.';
  }
  try { PropertiesService.getScriptProperties().setProperty('AVISO_ULTIMO', JSON.stringify({ quando: new Date().toISOString(), pedido: m.pedido, erro: erro })); } catch (_e) { /* só perde a anotação */ }
  return erro;
}
/** Rode uma vez pelo editor, antes de implantar: é aqui que o Google pede a permissão para mandar email. */
function autorizarEmail() { console.log('Email autorizado. Hoje ainda dá para mandar ' + MailApp.getRemainingDailyQuota() + ' avisos. Agora pode implantar.'); }
function atualizarAbas_() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO') || props.getProperty('ABAS') === VERSAO_ABAS) return;
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return;
  try { if (props.getProperty('ABAS') !== VERSAO_ABAS) { preparar_(); SpreadsheetApp.flush(); } } finally { trava.releaseLock(); }
}
function saida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ambiente_(fila) {
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache(), segredo = props.getProperty('SEGREDO');
  if (!segredo) throw new Error('Rode "Preparar planilha" no menu Estoque Trade.');
  return {
    banco: banco_(),
    agora: () => Date.now(),
    hoje: () => Utilities.formatDate(new Date(), 'America/Belem', 'yyyy-MM-dd'),
    assinar: (t) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, segredo, Utilities.Charset.UTF_8)).replace(/=+$/, ''),
    marcaAdmin: () => props.getProperty('SENHA') || '',
    senhaConfere: (s) => resumo_(s) === props.getProperty('SENHA'),
    tentativas: (k) => Number(cache.get('erro:' + k)) || 0,
    errou: (k, seg) => { cache.put('erro:' + k, String((Number(cache.get('erro:' + k)) || 0) + 1), seg); Utilities.sleep(500); },
    avisar: (m) => { if (fila) fila.push(m); },
    aviso: { ler: aviso_, gravar: (c) => props.setProperty('AVISO', JSON.stringify(c)), enviar: entregar_ },
    registrar: (e) => console.error(e && e.stack ? e.stack : String(e)),
  };
}
/** A senha nunca é guardada: fica só um resumo que não dá para desfazer. */
function resumo_(senha) {
  const sal = PropertiesService.getScriptProperties().getProperty('SEGREDO');
  let r = senha;
  for (let i = 0; i < 300; i++) r = Utilities.base64Encode(Utilities.computeHmacSha256Signature(r, sal, Utilities.Charset.UTF_8));
  return r;
}

/** Lê cada aba uma vez por chamada e grava no fim só o que mudou. */
function banco_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), abas = {};
  const abrir = (nome) => {
    if (abas[nome]) return abas[nome];
    const folha = ss.getSheetByName(nome);
    if (!folha) throw new Error('Falta a aba ' + nome);
    const tipos = ABAS[nome], valores = folha.getDataRange().getValues(), cab = valores[0].map((c) => String(c).trim().toLowerCase());
    Object.keys(tipos).forEach((c) => { if (cab.indexOf(c) < 0) throw new Error('Falta a coluna ' + c + ' na aba ' + nome); });
    const linhas = [], onde = new Map();
    for (let i = 1; i < valores.length; i++) {
      if (valores[i].every((v) => v === '')) continue;
      const o = {};
      cab.forEach((c, j) => { if (c in tipos) o[c] = ler_(valores[i][j], tipos[c]); });
      linhas.push(o); onde.set(o, i + 1);
    }
    return (abas[nome] = { folha, cab, linhas, onde, novas: [], mudadas: new Set(), trocada: false, fim: folha.getLastRow() });
  };
  const formar = (a, nome, o) => a.cab.map((c) => (c in ABAS[nome] ? escrever_(o[c]) : ''));
  return {
    t: (nome) => abrir(nome).linhas,
    incluir: (nome, o) => { const a = abrir(nome); a.linhas.push(o); a.novas.push(o); return o; },
    alterar: (nome, o, muda) => {
      const a = abrir(nome);
      let igual = true;
      Object.keys(muda).forEach((c) => { if (o[c] !== muda[c]) { o[c] = muda[c]; igual = false; } });
      if (!igual && a.onde.has(o)) a.mudadas.add(o);
    },
    trocar: (nome, linhas) => { const a = abrir(nome); a.linhas = linhas; a.trocada = true; },
    gravar: () => {
      Object.keys(abas).forEach((nome) => {
        const a = abas[nome], w = a.cab.length;
        const bloco = (lin, dados) => {
          if (lin + dados.length - 1 > a.folha.getMaxRows()) a.folha.insertRowsAfter(a.folha.getMaxRows(), lin + dados.length - 1 - a.folha.getMaxRows());
          const area = a.folha.getRange(lin, 1, dados.length, w);
          area.setNumberFormats(dados.map(() => a.cab.map((c) => (ABAS[nome][c] === '' ? '@' : 'General')))); area.setValues(dados);
        };
        if (a.trocada) {
          if (a.linhas.length) bloco(2, a.linhas.map((o) => formar(a, nome, o)));
          if (a.fim > a.linhas.length + 1) a.folha.getRange(a.linhas.length + 2, 1, a.fim - a.linhas.length - 1, w).clearContent();
          return;
        }
        a.mudadas.forEach((o) => bloco(a.onde.get(o), [formar(a, nome, o)]));
        if (a.novas.length) bloco(a.fim + 1, a.novas.map((o) => formar(a, nome, o)));
      });
    },
  };
}
function ler_(v, tipo) {
  if (tipo === 'n') return Number(v) || 0;
  if (tipo === 'b') return v === '' ? undefined : v === true || /^(true|verdadeiro|sim|s|1)$/i.test(String(v));
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Belem', 'yyyy-MM-dd');
  // tira o apóstrofo de proteção posto por escrever_
  return String(v).trim().replace(/^'(?=[=+\-@])/, '');
}
/** Texto que começa com = + - @ vira texto mesmo, nunca fórmula. */
function escrever_(v) { return v === undefined || v === null ? '' : typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }

/* ---------- menu na planilha ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Estoque Trade').addItem('1. Preparar planilha', 'prepararPlanilha').addItem('2. Definir senha do administrador', 'definirSenha').addToUi();
}
/** Cria as abas que faltam. Pode rodar de novo: não apaga nada. */
function prepararPlanilha() {
  preparar_();
  SpreadsheetApp.getActiveSpreadsheet().toast('Abas prontas. Agora defina a senha do administrador.', 'Estoque Trade');
}
function preparar_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO')) props.setProperty('SEGREDO', Utilities.getUuid() + Utilities.getUuid());
  Object.keys(ABAS).forEach((nome) => {
    const cols = Object.keys(ABAS[nome]);
    let f = ss.getSheetByName(nome);
    if (!f) {
      f = ss.insertSheet(nome);
      f.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff');
      f.setFrozenRows(1);
      cols.forEach((c, i) => { if (ABAS[nome][c] === '') f.getRange(2, i + 1, f.getMaxRows() - 1, 1).setNumberFormat('@'); });
      return;
    }
    const cab = f.getRange(1, 1, 1, Math.max(1, f.getLastColumn())).getValues()[0].map((c) => String(c).trim().toLowerCase());
    cols.filter((c) => cab.indexOf(c) < 0).forEach((c, i) => f.getRange(1, cab.length + 1 + i).setValue(c).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff'));
  });
  const fotos = ss.getSheetByName('Fotos'); if (fotos) fotos.hideSheet();
  props.setProperty('ABAS', VERSAO_ABAS);
}
function definirSenha() {
  const ui = SpreadsheetApp.getUi();
  if (!PropertiesService.getScriptProperties().getProperty('SEGREDO')) prepararPlanilha();
  const r = ui.prompt('Senha do administrador', 'Digite a senha (pelo menos 8 caracteres):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const s = r.getResponseText();
  if (s.length < 8) return ui.alert('A senha precisa de pelo menos 8 caracteres.');
  PropertiesService.getScriptProperties().setProperty('SENHA', resumo_(s));
  ui.alert('Senha salva. Quem estava dentro como administrador precisa entrar de novo.');
}
