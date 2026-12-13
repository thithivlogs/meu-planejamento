/**
 * BASE Links — nuvem no Google Planilhas
 *
 * Como usar (uma vez só, no computador):
 * 1. Crie uma planilha nova no Google Planilhas (ex.: "BASE Links").
 * 2. Menu Extensões → Apps Script. Apague o que estiver lá e cole este arquivo inteiro. Salve.
 * 3. Implantar → Nova implantação → engrenagem → "App da Web".
 *    Executar como: Eu.  Quem pode acessar: Qualquer pessoa.  → Implantar → Autorizar acesso.
 * 4. Copie o "URL do app da Web" (termina em /exec) e cole no BASE Links.
 *    No primeiro acesso o site pede para você criar a senha que protege seus links.
 *
 * Os links ficam na aba "Links" desta planilha. Só quem tem a senha consegue ler ou alterar
 * pelo site. A senha é guardada aqui apenas como resumo criptográfico (SHA-256).
 */

const SHEET_NAME = 'Links';
const COLS = ['id', 'name', 'url', 'category', 'keywords', 'image', 'favorite', 'needs_review', 'position', 'click_count', 'last_opened_at', 'created_at', 'updated_at'];
const EDITABLE = ['name', 'url', 'category', 'keywords', 'image', 'favorite', 'needs_review', 'position'];
const MAX_CELL = 49000; // limite do Google Planilhas é 50.000 caracteres por célula

function doGet(e) { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ error: 'bad_json' }); }
  return handle_(req);
}

function handle_(req) {
  try {
    const props = PropertiesService.getScriptProperties();
    const hash = props.getProperty('KEY_HASH');
    if (req.action === 'hello') return out_({ ok: true, app: 'base-links', v: 1, claimed: !!hash });

    if (!hash) {
      if (req.action !== 'claim') return out_({ error: 'unclaimed' });
      if (!req.key || String(req.key).length < 6) return out_({ error: 'short_key' });
      const lock = LockService.getScriptLock(); lock.waitLock(15000);
      try {
        if (props.getProperty('KEY_HASH')) return out_({ error: 'already_claimed' });
        props.setProperty('KEY_HASH', sha_(req.key));
        sheet_();
      } finally { lock.releaseLock(); }
      return out_({ ok: true, rev: rev_(), links: [] });
    }

    if (sha_(req.key || '') !== hash) { Utilities.sleep(800); return out_({ error: 'unauthorized' }); }

    switch (req.action) {
      case 'claim': return out_({ ok: true, rev: rev_(), links: readAll_() });
      case 'list': {
        const r = rev_();
        if (req.since && String(req.since) === String(r)) return out_({ rev: r, unchanged: true });
        return out_({ rev: r, links: readAll_(), sheet: SpreadsheetApp.getActiveSpreadsheet().getUrl() });
      }
      case 'insert': return write_(rows => insert_(rows, req.rows));
      case 'bulk': return write_(rows => {
        (req.updates || []).forEach(u => {
          const r = rows.find(x => x.id === String(u[0]));
          if (r) { clean_(u[1] || {}, r); r.updated_at = new Date().toISOString(); }
        });
        insert_(rows, req.rows);
      });
      case 'update': return write_(rows => {
        const r = rows.find(x => x.id === String(req.id));
        if (r) { clean_(req.patch || {}, r); r.updated_at = new Date().toISOString(); }
      });
      case 'delete': return write_(rows => {
        const i = rows.findIndex(x => x.id === String(req.id));
        if (i >= 0) rows.splice(i, 1);
      });
      case 'open': return write_(rows => {
        const r = rows.find(x => x.id === String(req.id));
        if (r) { r.click_count = (Number(r.click_count) || 0) + 1; r.last_opened_at = new Date().toISOString(); }
      }, true);
      default: return out_({ error: 'unknown_action' });
    }
  } catch (err) {
    return out_({ error: String((err && err.message) || err) });
  }
}

/* ---------- planilha ---------- */
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold').setBackground('#1f4d2e').setFontColor('#e8e2d0');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), COLS.length).setNumberFormat('@');
    sh.setColumnWidth(2, 220); sh.setColumnWidth(3, 360); sh.setColumnWidth(6, 80);
  }
  return sh;
}
function readAll_() {
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const values = sh.getRange(2, 1, n, COLS.length).getDisplayValues();
  return values.filter(v => v[0]).map(v => {
    const o = {};
    COLS.forEach((c, i) => { o[c] = v[i]; });
    o.favorite = bool_(o.favorite); o.needs_review = bool_(o.needs_review);
    o.position = Number(o.position) || 0; o.click_count = Number(o.click_count) || 0;
    o.last_opened_at = o.last_opened_at || null;
    return o;
  }).sort((a, b) => (a.position - b.position) || String(a.created_at).localeCompare(String(b.created_at)));
}
function write_(fn, quiet) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = readAll_();
    fn(rows);
    const sh = sheet_();
    const old = sh.getLastRow() - 1;
    const data = rows.map(r => COLS.map(c => cell_(r[c])));
    if (data.length) sh.getRange(2, 1, data.length, COLS.length).setNumberFormat('@').setValues(data);
    if (old > data.length) sh.getRange(data.length + 2, 1, old - data.length, COLS.length).clearContent();
    const r = bump_();
    return out_(quiet ? { ok: true, rev: r } : { ok: true, rev: r, links: rows });
  } finally { lock.releaseLock(); }
}
function insert_(rows, list) {
  const now = new Date().toISOString();
  (list || []).forEach((x, i) => {
    const row = clean_(x, {
      id: x.id ? String(x.id) : Utilities.getUuid(), name: '', url: '', category: 'Outros', keywords: '', image: '',
      favorite: false, needs_review: false, position: 0, click_count: 0, last_opened_at: '',
      created_at: new Date(Date.now() + i).toISOString(), updated_at: now
    });
    if (x.id && rows.some(r => r.id === row.id)) return;
    if (x.click_count) row.click_count = Number(x.click_count) || 0;
    if (x.last_opened_at) row.last_opened_at = String(x.last_opened_at);
    if (x.created_at) row.created_at = String(x.created_at);
    rows.push(row);
  });
}
function clean_(src, into) {
  EDITABLE.forEach(k => {
    if (!(k in src)) return;
    let v = src[k];
    if (k === 'favorite' || k === 'needs_review') v = bool_(v);
    else if (k === 'position') v = Number(v) || 0;
    else v = String(v == null ? '' : v);
    if (k === 'url' && v && !/^https?:\/\//i.test(v)) throw new Error('Endereço inválido.');
    if (k === 'image' && v.length > MAX_CELL) v = '';
    if (k === 'name') v = v.slice(0, 200);
    if (k === 'category') v = v.slice(0, 60) || 'Outros';
    into[k] = v;
  });
  return into;
}
function cell_(v) {
  if (v === true) return 'TRUE';
  if (v === false) return 'FALSE';
  if (v == null) return '';
  const s = String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function bool_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function rev_() { return PropertiesService.getScriptProperties().getProperty('REV') || '1'; }
function bump_() {
  const r = String(Date.now());
  PropertiesService.getScriptProperties().setProperty('REV', r);
  return r;
}
function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'base-links:' + s, Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Esqueceu a senha? Rode esta função uma vez pelo editor (botão Executar) e crie outra no site. */
function apagarSenha() { PropertiesService.getScriptProperties().deleteProperty('KEY_HASH'); }
