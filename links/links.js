'use strict';
/* BASE — Links
 * Links guardados no Supabase (tabela public.links), sincronizados em tempo real
 * entre todos os aparelhos em que você entra com a mesma conta.
 * O login é o mesmo do BASE Planejamento (mesma sessão no mesmo site).
 */

const cfg = window.APP_CONFIG || {};
const DEMO = window.BASE_DEMO || null;   // prévia sem nuvem (dados só no aparelho)
const configured = DEMO ? true :/^https:\/\/.+\.supabase\.co$/.test(cfg.supabaseUrl || '') && cfg.supabaseAnonKey && !String(cfg.supabaseAnonKey).startsWith('SUA_');
const DISPLAY_NAME = cfg.displayName || 'Thih';
const SESSION_KEY = 'base_session';          // compartilhada com o BASE Planejamento
const CACHE_KEY = 'base_links_cache_v1';
const THEME_KEY = 'base_links_theme';
const RAIL_KEY = 'base_links_rail';

const DEFAULT_CATEGORIES = ['Trabalho', 'Financeiro', 'Planejamento', 'Outros'];
const CATEGORY_META = {
  Trabalho: { label: 'Trabalho', icon: 'briefcase', hue: 262 },
  Financeiro: { label: 'Financeiro', icon: 'wallet', hue: 145 },
  Planejamento: { label: 'Planejamento', icon: 'calendar', hue: 32 },
  Outros: { label: 'Outros Links', icon: 'link', hue: 192 }
};

/* Logos oficiais das marcas (conjuntos "logos" e "simple-icons", licença CC0), servidas pelo
 * Iconify em SVG nítido. Se a marca não está aqui, o site usa o ícone (favicon) do próprio endereço.
 * [regra do endereço, conjunto, nome, cor] */
/*BRANDS*/
const BRANDS = [
  [/(^|\.)music\.youtube\.com$/, 'simple-icons', 'youtubemusic', '#FF0000'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'logos', 'youtube-icon'],
  [/(^|\.)spotify\.com$/, 'logos', 'spotify-icon'],
  [/(^|\.)canva\.com$/, 'simple-icons', 'canva', '#00C4CC'],
  [/^gemini\.google\.com$/, 'logos', 'google-gemini-icon'],
  [/^drive\.google\.com$/, 'logos', 'google-drive'],
  [/^tasks\.google\.com$/, 'simple-icons', 'googletasks', '#2684FC'],
  [/^script\.google\.com$/, 'simple-icons', 'googleappsscript', '#4285F4'],
  [/^calendar\.google\.com$/, 'logos', 'google-calendar'],
  [/^meet\.google\.com$/, 'logos', 'google-meet'],
  [/^mail\.google\.com$/, 'logos', 'google-gmail'],
  [/^photos\.google\.com$/, 'logos', 'google-photos'],
  [/^classroom\.google\.com$/, 'simple-icons', 'googleclassroom', '#0F9D58'],
  [/^maps\.google\.com$/, 'logos', 'google-maps'],
  [/^(www\.)?google\.com$/, 'logos', 'google-icon'],
  [/(^|\.)sharepoint\.com$/, 'simple-icons', 'microsoftsharepoint', '#0078D4'],
  [/(^|\.)powerbi\.com$/, 'logos', 'microsoft-power-bi'],
  [/(^|\.)powerapps\.com$/, 'simple-icons', 'powerapps', '#742774'],
  [/(^|\.)teams\.(microsoft|live)\.com$/, 'logos', 'microsoft-teams'],
  [/(^|\.)(onedrive\.live\.com|1drv\.ms)$/, 'logos', 'microsoft-onedrive'],
  [/(^|\.)(outlook\.office\.com|outlook\.live\.com)$/, 'simple-icons', 'microsoftoutlook', '#0078D4'],
  [/(^|\.)(cloud\.microsoft|office\.com|microsoft365\.com|microsoft\.com)$/, 'logos', 'microsoft-icon'],
  [/(^|\.)successfactors\.(eu|com)$/, 'logos', 'sap'],
  [/(^|\.)notion\.(so|site)$/, 'logos', 'notion-icon'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'logos', 'openai-icon'],
  [/(^|\.)whatsapp\.com$/, 'logos', 'whatsapp-icon'],
  [/(^|\.)instagram\.com$/, 'logos', 'instagram-icon'],
  [/(^|\.)linkedin\.com$/, 'logos', 'linkedin-icon'],
  [/(^|\.)github\.com$/, 'logos', 'github-icon'],
  [/(^|\.)figma\.com$/, 'logos', 'figma'],
  [/(^|\.)trello\.com$/, 'logos', 'trello'],
  [/(^|\.)slack\.com$/, 'logos', 'slack-icon'],
  [/(^|\.)netflix\.com$/, 'logos', 'netflix-icon'],
  [/(^|\.)facebook\.com$/, 'logos', 'facebook'],
  [/(^|\.)tiktok\.com$/, 'logos', 'tiktok-icon'],
  [/(^|\.)nubank\.com\.br$/, 'simple-icons', 'nubank', '#820AD1'],
  [/(^|\.)mercadopago\.com\.br$/, 'simple-icons', 'mercadopago', '#00B1EA'],
  [/(^|\.)ifood\.com\.br$/, 'simple-icons', 'ifood', '#EA1D2C']
];
/*END*/
function brandFor(host) {
  const b = host && BRANDS.find(([re]) => re.test(host));
  return b ? logoUrl(b[1], b[2], b[3]) : '';
}
function logoUrl(set, name, color) {
  if (DEMO) return DEMO.logos?.[`${set}:${name}`] || '';
  return `https://api.iconify.design/${set}/${name}.svg${color ? `?color=${encodeURIComponent(color)}` : ''}`;
}

/* Links que estavam no site do Canva (thiagoandde.my.canva.site/base-links).
 * O Canva só mostra o domínio na página; onde o endereço completo não pôde ser
 * lido, o link fica marcado com needs_review para você completar (ou importar do Canva). */
const SEED = [
  ['My Hr', 'https://performancemanager5.successfactors.eu/', 'Trabalho', 'rh successfactors sap', false, true],
  ['Canva', 'https://www.canva.com/', 'Trabalho', 'design', false, false],
  ['Microsoft Office', 'https://m365.cloud.microsoft/', 'Trabalho', 'office 365 outlook teams excel word', false, false],
  ['SharePoint de Trade (SLZ e BEL)', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint trade sao luis belem', false, true],
  ['Base certa', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint', false, true],
  ['Solicitação de EPI e Uniformes', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint epi uniforme', false, true],
  ['Pierserv', 'https://lis.pslogistica.com.br/', 'Trabalho', 'logistica ps', false, true],
  ['Gestão de ativos (Fechamento do mês)', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint ativos fechamento', false, true],
  ['Controle de Saída de Material', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint material saida', false, true],
  ['Solicitação de Material', 'https://forms.cloud.microsoft/', 'Trabalho', 'forms formulario material', false, true],
  ['Estruturação de NF', 'https://heinekenfinance.service-now.com/', 'Trabalho', 'nota fiscal servicenow', false, true],
  ['Share Point - CDA BENEVIDES', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint cda benevides', false, true],
  ['Share Point - Base Certa', 'https://heiway.sharepoint.com/', 'Trabalho', 'sharepoint base certa', false, true],
  ['PAS - BI', 'https://app.powerbi.com/', 'Trabalho', 'power bi pas dashboard', false, true],
  ['Rota Foco - FDS e Refrigeração', 'https://script.google.com/', 'Trabalho', 'apps script rota fds refrigeracao', false, true],
  ['Painel de Analises CDA Belém', 'https://script.google.com/', 'Trabalho', 'apps script painel cda belem', false, true],
  ['Reconhecimento HNK', 'https://apps.powerapps.com/', 'Trabalho', 'power apps heineken', false, true],
  ['BASE Finanças', 'https://thiagoandde.my.canva.site/', 'Financeiro', 'canva base financas', false, true],
  ['Novo Financeiro', 'https://finflow-thih.ruby-swan-6813.chatgpt.site/', 'Financeiro', 'finflow chatgpt', false, false],
  ['Invest', 'https://sites.google.com/', 'Financeiro', 'investimentos google sites', false, true],
  ['Investimento CHATGPT', 'https://invest-thih.ruby-swan-6813.chatgpt.site/', 'Financeiro', 'investimentos chatgpt', false, false],
  ['BASE Planejamento', 'https://thiagoandde.my.canva.site/', 'Planejamento', 'canva base', false, true],
  ['Novo Planejamento', 'https://base-thih-plano.ruby-swan-6813.chatgpt.site/', 'Planejamento', 'plano chatgpt', false, false],
  ['Gemini', 'https://gemini.google.com/', 'Outros', 'ia google', false, false],
  ['Music YouTube', 'https://music.youtube.com/', 'Outros', 'musica', false, false],
  ['BASE Faculdade', 'https://thiagoandde.my.canva.site/', 'Outros', 'canva faculdade unasp', true, true],
  ['Portfólio', 'https://thiagoandde.my.canva.site/', 'Outros', 'canva portfolio', false, true],
  ['Google Tarefas', 'https://tasks.google.com/', 'Outros', 'tarefas tasks', true, false],
  ['Drive UNASP EAD', 'https://drive.google.com/', 'Outros', 'faculdade unasp ead drive', false, true],
  ['Portal da Faculdade', 'https://aluno-ies.educadventista.org/', 'Outros', 'faculdade unasp aluno', false, false],
  ['Secretaria', 'https://acmsnet.org/', 'Outros', 'faculdade secretaria', false, true],
  ['Spotify', 'https://open.spotify.com/', 'Outros', 'musica', false, false]
].map(([name, url, category, keywords, favorite, needs_review], position) => ({ name, url, category, keywords, favorite, needs_review, position, image: '' }));

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const safeUrl = url => /^https?:\/\//i.test(url || '') ? url : '#';
const catLabel = c => CATEGORY_META[c]?.label || c;
function normalizeUrl(value) {
  let v = String(value || '').trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
  try { const u = new URL(v); if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null; return u.href; } catch { return null; }
}
function rootDomain(host) {
  const parts = host.split('.');
  const two = parts.slice(-2).join('.');
  if (/^(com|net|org|gov|edu)\.[a-z]{2}$/.test(two) && parts.length > 2) return parts.slice(-3).join('.');
  return two;
}
function hashHue(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function initials(name) {
  const words = String(name).replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w && !/^(de|da|do|e|-)$/i.test(w));
  return ((words[0]?.[0] || '?') + (words[1]?.[0] || '')).toUpperCase();
}
function nameFromUrl(url) {
  const h = hostOf(url); if (!h) return '';
  const label = h.split('.').find(p => !['www', 'app', 'apps', 'm'].includes(p)) || h;
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function timeAgo(date) {
  if (!date) return '';
  const s = Math.round((Date.now() - date) / 1000);
  if (s < 20) return 'agora';
  if (s < 60) return `há ${s}s`;
  const m = Math.round(s / 60); if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60); return `há ${h} h`;
}

const ICON = {
  search: '<path d="m21 21-4.3-4.3"/><circle cx="11" cy="11" r="7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  dots: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M21 9h-6a3 3 0 0 0 0 6h6z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-9-1 2-2 3-4 3 0-2-1-4-2-6-1 4-4 7-4 12 0 4 3 7 7 7z"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  planner: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  sync: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  chev: '<path d="m15 6-6 6 6 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  leaf: '<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20 13 12"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  cloud: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 11 3.5 3.5 0 0 1 18 18z"/>'
};
const svg = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] || ICON.link}</svg>`;

/* ---------- estado ---------- */
let session = null;
let links = [];
let loaded = false;
let setupMissing = false;
const ui = { filter: 'all', query: '', sort: 'order' };
const sync = { state: 'idle', at: null, live: false };

/* ---------- Supabase (REST + Auth) ---------- */
function saveSession(data) {
  session = data;
  try { if (data) localStorage.setItem(SESSION_KEY, JSON.stringify(data)); else localStorage.removeItem(SESSION_KEY); } catch {}
}
let refreshing = null;
async function refreshSession() {
  if (!session?.refresh_token) throw new Error('Sessão expirada.');
  if (!refreshing) {
    refreshing = (async () => {
      let res;
      try {
        res = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST', headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: session.refresh_token })
        });
      } catch { const e = new Error('Sem conexão.'); e.offline = true; throw e; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { saveSession(null); throw new Error('Sua sessão expirou. Entre novamente.'); }
      saveSession({ ...data, expires_at: Math.floor(Date.now() / 1000) + data.expires_in });
      realtime.updateToken();
    })().finally(() => { refreshing = null; });
  }
  return refreshing;
}
/* Prévia: imita a nuvem guardando os links só neste aparelho. */
const DEMO_KEY = 'base_links_demo_v1';
function demoApi(path, options = {}) {
  let rows; try { rows = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); } catch { rows = []; }
  const save = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(rows)); } catch {} };
  const u = new URL(path, 'https://demo.local'), m = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : null;
  const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
  if (u.pathname === '/rest/v1/rpc/open_link') { const r = rows.find(x => x.id === body.link_id); if (r) { r.click_count = (r.click_count || 0) + 1; r.last_opened_at = new Date().toISOString(); save(); } return null; }
  if (u.pathname !== '/rest/v1/links') return null;
  if (m === 'GET') return rows.sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
  if (m === 'POST') { [].concat(body).forEach((r, i) => rows.push({ click_count: 0, last_opened_at: null, keywords: '', image: '', favorite: false, needs_review: false, position: 0, ...r, id: r.id || `d${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 6)}`, created_at: new Date(Date.now() + i).toISOString() })); save(); return null; }
  if (m === 'PATCH') { const r = rows.find(x => x.id === id); if (r) Object.assign(r, body); save(); return null; }
  if (m === 'DELETE') { rows = rows.filter(x => x.id !== id); save(); return null; }
  return null;
}
async function api(path, options = {}, retry = true) {
  if (DEMO) return demoApi(path, options);
  if (session?.expires_at && Date.now() / 1000 > session.expires_at - 60) {
    try { await refreshSession(); } catch (e) { if (!e.offline) { showAuth(); throw e; } }
  }
  const headers = {
    apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json',
    Authorization: `Bearer ${session?.access_token || cfg.supabaseAnonKey}`, ...options.headers
  };
  let res;
  try { res = await fetch(`${cfg.supabaseUrl}${path}`, { ...options, headers }); }
  catch { const e = new Error('Sem conexão com a nuvem. Nada foi alterado.'); e.offline = true; throw e; }
  const raw = await res.text();
  let data = null;
  if (raw) { try { data = JSON.parse(raw); } catch { data = raw; } }
  if (res.status === 401 && retry && session?.refresh_token) {
    try { await refreshSession(); } catch (e) { if (!e.offline) showAuth(); throw e; }
    return api(path, options, false);
  }
  if (!res.ok) {
    const e = new Error(data?.msg || data?.message || data?.error_description || 'Não foi possível falar com a nuvem.');
    e.status = res.status; e.code = data?.code; throw e;
  }
  return data;
}
async function restoreSession() {
  try {
    const old = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!old?.refresh_token) return;
    session = old;
    if (old.expires_at && Date.now() / 1000 > old.expires_at - 60) {
      try { await refreshSession(); } catch (e) { if (!e.offline) session = null; }
    }
  } catch { session = null; }
}

/* ---------- cache local (abre instantâneo; a nuvem é a fonte da verdade) ---------- */
function saveCache() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ user: session?.user?.id, at: Date.now(), links })); } catch {}
}
function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && c.user === session?.user?.id && Array.isArray(c.links)) { links = c.links; loaded = true; sync.at = c.at; return true; }
  } catch {}
  return false;
}

/* ---------- carregar / salvar ---------- */
let loadSeq = 0;
async function loadLinks(quiet = false) {
  if (!session) return;
  const seq = ++loadSeq;
  setSync('syncing');
  try {
    const data = await api('/rest/v1/links?select=*&order=position.asc,created_at.asc');
    if (seq !== loadSeq) return;
    links = Array.isArray(data) ? data : [];
    loaded = true; setupMissing = false;
    saveCache();
    setSync('ok');
    render();
  } catch (e) {
    if (seq !== loadSeq) return;
    if (e.offline) { setSync('offline'); if (!quiet) toast('Sem internet: mostrando a última cópia salva.', { error: true }); render(); return; }
    if (e.code === '42P01' || e.code === 'PGRST205' || /relation .*links|could not find the table/i.test(e.message)) {
      setupMissing = true; loaded = true; setSync('error'); render(); return;
    }
    setSync('error');
    if (!quiet) toast(e.message, { error: true });
  }
}
let reloadTimer = null;
function scheduleReload() { clearTimeout(reloadTimer); reloadTimer = setTimeout(() => loadLinks(true), 350); }

async function mutate(fn, okMessage) {
  try {
    const out = await fn();
    if (okMessage) toast(okMessage);
    await loadLinks(true);
    return out ?? true;
  } catch (e) {
    toast(e.offline ? 'Sem internet: a alteração não foi salva. Tente de novo.' : e.message, { error: true });
    return false;
  }
}
const nextPosition = () => links.reduce((m, l) => Math.max(m, l.position || 0), -1) + 1;
const insertLinks = rows => api('/rest/v1/links', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows.map(r => ({ ...r, user_id: session.user.id }))) });
const patchLink = (id, payload) => api(`/rest/v1/links?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(payload) });
const deleteLink = id => api(`/rest/v1/links?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });

function recordOpen(id) {
  const l = links.find(x => x.id === id); if (!l) return;
  l.click_count = (l.click_count || 0) + 1; l.last_opened_at = new Date().toISOString();
  saveCache();
  api('/rest/v1/rpc/open_link', { method: 'POST', body: JSON.stringify({ link_id: id }) }).catch(() => {});
}

/* ---------- tempo real (Supabase Realtime via WebSocket) ---------- */
const realtime = {
  ws: null, ref: 0, joinRef: null, hb: null, retry: 0, timer: null, topic: 'realtime:base-links',
  connect() {
    this.stop(false);
    if (DEMO || !session || !configured || !('WebSocket' in window)) return;
    const url = `${cfg.supabaseUrl.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.supabaseAnonKey)}&vsn=1.0.0`;
    let ws;
    try { ws = new WebSocket(url); } catch { return; }
    this.ws = ws;
    ws.onopen = () => {
      this.joinRef = String(++this.ref);
      ws.send(JSON.stringify({
        topic: this.topic, event: 'phx_join', ref: this.joinRef, join_ref: this.joinRef,
        payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'links', filter: `user_id=eq.${session.user.id}` }] }, access_token: session.access_token }
      }));
      this.hb = setInterval(() => this.send('phoenix', 'heartbeat', {}), 25000);
    };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.event === 'phx_reply' && m.ref === this.joinRef) {
        const ok = m.payload?.status === 'ok';
        this.retry = ok ? 0 : this.retry; sync.live = ok; renderSync();
      }
      if (m.event === 'postgres_changes') scheduleReload();
      if (m.event === 'system' && m.payload?.status === 'error') { sync.live = false; renderSync(); }
    };
    ws.onclose = () => {
      clearInterval(this.hb); sync.live = false; renderSync();
      if (this.ws !== ws || !session) return;
      const delay = Math.min(30000, 1500 * 2 ** this.retry++);
      this.timer = setTimeout(() => this.connect(), delay);
    };
    ws.onerror = () => {};
  },
  send(topic, event, payload) {
    if (this.ws?.readyState !== 1) return;
    const msg = { topic, event, payload, ref: String(++this.ref) };
    if (topic !== 'phoenix') msg.join_ref = this.joinRef;
    this.ws.send(JSON.stringify(msg));
  },
  updateToken() { if (session) this.send(this.topic, 'access_token', { access_token: session.access_token }); },
  stop(clearState = true) {
    clearTimeout(this.timer); clearInterval(this.hb);
    const ws = this.ws; this.ws = null;
    if (ws) { try { ws.close(); } catch {} }
    if (clearState) sync.live = false;
  }
};

/* ---------- toast ---------- */
let toastTimer = null;
function toast(message, opts = {}) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(message)}</span>${opts.action ? `<button type="button">${esc(opts.action.label)}</button>` : ''}`;
  el.className = `toast show ${opts.error ? 'error' : ''}`;
  if (opts.action) el.querySelector('button').onclick = () => { el.classList.remove('show'); opts.action.fn(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), opts.action ? 6500 : 3800);
}

/* ---------- tela de login ---------- */
function authHero() {
  return `<section class="auth-hero">
    <div class="brand on-dark">${brandMark()}<span class="brand-text">BASE <b>Links</b></span></div>
    <div>
      <h1>Todos os seus links,<br><em>em qualquer aparelho.</em></h1>
      <ul class="auth-points">
        <li>${svg('cloud', 18)} Salva na nuvem e aparece no computador, no celular e no tablet</li>
        <li>${svg('check', 18)} Logo oficial de cada site, automaticamente</li>
        <li>${svg('star', 18)} Favoritos, mais usados e busca instantânea</li>
      </ul>
    </div>
    <p class="auth-foot">Mesma conta do BASE Planejamento.</p>
  </section>`;
}
function showAuth(message = '') {
  realtime.stop();
  const root = $('#app');
  if (!configured) {
    root.innerHTML = `<div class="auth">${authHero()}<div class="auth-side"><div class="auth-card"><h2>Falta configurar a nuvem</h2><p class="muted">Preencha <code>config.js</code> com a URL e a chave publicável do Supabase e rode <code>schema.sql</code>.</p></div></div></div>`;
    return;
  }
  root.innerHTML = `
  <div class="auth">
    ${authHero()}
    <div class="auth-side">
    <form class="auth-card" id="auth-form" novalidate>
      <h2>Entrar</h2>
      <p class="muted">O que você salvar aqui aparece em todos os seus aparelhos.</p>
      <label>E-mail<input type="email" name="email" required autocomplete="email" placeholder="voce@exemplo.com"></label>
      <label>Senha<input type="password" name="password" required minlength="6" autocomplete="current-password" placeholder="Sua senha"></label>
      <button class="btn primary" type="submit">Entrar ${svg('arrow', 16)}</button>
      <button class="btn ghost" type="button" id="signup">Criar uma conta</button>
      <div id="auth-message" class="auth-message" role="status">${esc(message)}</div>
    </form>
    </div>
  </div>`;
  const form = $('#auth-form');
  const run = async mode => {
    const email = form.email.value.trim(), password = form.password.value, msg = $('#auth-message');
    if (!form.reportValidity()) return;
    msg.textContent = 'Aguarde…';
    try {
      const result = await api(mode === 'login' ? '/auth/v1/token?grant_type=password' : '/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!result?.access_token) { msg.textContent = 'Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre.'; return; }
      saveSession({ ...result, expires_at: Math.floor(Date.now() / 1000) + result.expires_in });
      start();
    } catch (e) { msg.textContent = e.offline ? 'Sem conexão. Tente novamente.' : (e.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : e.message); }
  };
  form.onsubmit = e => { e.preventDefault(); run('login'); };
  $('#signup').onclick = () => run('signup');
}
const brandMark = () => `<span class="brand-mark">${svg('link', 18)}</span>`;

/* ---------- layout principal ---------- */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}
function isWorkTime() {
  const d = new Date(), day = d.getDay(), h = d.getHours();
  return day >= 1 && day <= 5 && h >= 7 && h < 18;
}
function categories() {
  const custom = [...new Set(links.map(l => l.category).filter(c => c && !DEFAULT_CATEGORIES.includes(c)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return [...DEFAULT_CATEGORIES, ...custom];
}
function smartCategoryOrder() {
  const cats = categories();
  if (isWorkTime()) return ['Trabalho', ...cats.filter(c => c !== 'Trabalho')];
  return [...cats.filter(c => c !== 'Trabalho'), 'Trabalho'];
}
function catIcon(c) { return CATEGORY_META[c]?.icon || 'folder'; }
function catHue(c) { return CATEGORY_META[c]?.hue ?? hashHue(c); }

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isDesktopNav = () => window.matchMedia?.('(min-width: 861px)').matches;
const railOn = () => isDesktopNav() && document.body.classList.contains('rail');
function initialRail() {
  try { const v = localStorage.getItem(RAIL_KEY); if (v !== null) return v === '1'; } catch {}
  return window.innerWidth <= 1180;   // tablet: começa recolhido
}
function setRail(on, save = true) {
  document.body.classList.toggle('rail', on);
  if (save) { try { localStorage.setItem(RAIL_KEY, on ? '1' : '0'); } catch {} }
  const b = $('#rail-btn');
  if (b) { b.dataset.tip = on ? 'Expandir' : 'Recolher'; b.setAttribute('aria-label', on ? 'Expandir menu' : 'Recolher menu'); b.setAttribute('aria-expanded', String(!on)); }
  hideTip();
  setTimeout(() => slidePill(), 320);
}

function renderShell() {
  const email = session?.user?.email || '';
  const k = isMac ? '⌘K' : 'Ctrl K';
  $('#app').innerHTML = `
  <div class="app">
    <aside class="side" id="side" aria-label="Navegação">
      <div class="side-top">
        <div class="brand">${brandMark()}<span class="brand-text">BASE <b>Links</b><small>seus atalhos, sempre à mão</small></span></div>
        <button class="icon-btn rail-btn only-desktop" id="rail-btn">${svg('chev', 16)}</button>
        <button class="icon-btn only-mobile" id="close-side" aria-label="Fechar menu">${svg('x')}</button>
      </div>
      <button class="side-search" id="side-search" data-tip="Buscar (${k})">${svg('search', 16)}<span class="nav-label">Buscar links</span><kbd>${k}</kbd></button>
      <nav id="nav" aria-label="Filtros"><span class="nav-pill" id="nav-pill" aria-hidden="true"></span><div id="nav-list"></div></nav>
      <div class="side-foot">
        <div class="sync" id="sync"></div>
        <button class="side-link" data-action="backup" data-tip="Backup e importar">${svg('box', 17)}<span class="nav-label">Backup e importar</span></button>
        ${DEMO ? '' : `<a class="side-link" href="../" data-tip="BASE Planejamento">${svg('planner', 17)}<span class="nav-label">BASE Planejamento</span></a>`}
        <button class="side-link" data-action="theme" id="theme-btn" role="switch"></button>
        <div class="profile">
          <span class="avatar" data-tip="${esc(DISPLAY_NAME)}">${esc(initials(DISPLAY_NAME))}</span>
          <span class="profile-text"><b>${esc(DISPLAY_NAME)}</b><small>${DEMO ? 'Prévia neste aparelho' : esc(email)}</small></span>
          ${DEMO ? `<button class="icon-btn" data-action="reset-demo" data-tip="Recomeçar prévia" aria-label="Recomeçar prévia">${svg('sync', 16)}</button>` : `<button class="icon-btn" data-action="logout" data-tip="Sair" aria-label="Sair">${svg('logout', 16)}</button>`}
        </div>
      </div>
    </aside>
    <div class="backdrop" id="backdrop"></div>
    <main class="main">
      <header class="top">
        <button class="icon-btn only-mobile" id="open-side" aria-label="Abrir menu">${svg('menu', 20)}</button>
        <nav class="crumbs" id="crumbs" aria-label="Você está em"></nav>
        <span class="live" id="live"></span>
        <div class="top-tools">
          <label class="search">
            ${svg('search', 17)}
            <input id="search" type="search" placeholder="Buscar links, sites ou palavras-chave" autocomplete="off" enterkeyhint="go" aria-label="Buscar links">
            <kbd class="only-desktop">${k}</kbd>
          </label>
          <select id="sort" class="sort" aria-label="Ordenar">
            <option value="order">Ordem original</option>
            <option value="az">A → Z</option>
            <option value="used">Mais usados</option>
            <option value="recent">Abertos recentemente</option>
          </select>
          <button class="btn primary only-desktop top-add" data-action="add">${svg('plus')} Novo link</button>
        </div>
      </header>
      <div class="chips" id="chips" aria-label="Filtros rápidos"></div>
      <div id="content"></div>
    </main>
    <button class="fab only-mobile" data-action="add" aria-label="Adicionar link">${svg('plus', 24)}</button>
  </div>
  <div class="tip" id="tip" role="tooltip"></div>`;

  const search = $('#search');
  search.value = ui.query;
  let t = null;
  search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { const was = ui.query; ui.query = search.value.trim(); if (!was !== !ui.query) animateNext = true; renderContent(); }, 120); });
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = $('#content .card-link'); if (first) { first.click(); } }
    if (e.key === 'Escape') { search.value = ''; ui.query = ''; animateNext = true; renderContent(); search.blur(); }
  });
  $('#sort').value = ui.sort;
  $('#sort').onchange = e => { ui.sort = e.target.value; animateNext = true; renderContent(); };
  $('#open-side').onclick = () => document.body.classList.add('side-open');
  $('#close-side').onclick = $('#backdrop').onclick = () => document.body.classList.remove('side-open');
  $('#side-search').onclick = () => { document.body.classList.remove('side-open'); search.focus(); };
  setRail(initialRail(), false);
  $('#rail-btn').onclick = () => setRail(!document.body.classList.contains('rail'));
  renderTheme();
  document.fonts?.ready.then(() => slidePill());
}

/* Pílula ativa que "escorrega" entre os itens do menu: a borda da frente sai primeiro e a de trás alcança. */
function slidePill(animate = false) {
  const pill = $('#nav-pill'), target = $('#nav-list .nav-item.active');
  if (!pill) return;
  if (!target) { pill.style.opacity = '0'; pill._pos = null; return; }
  const to = { t: target.offsetTop, h: target.offsetHeight };
  const from = pill._pos; pill._pos = to;
  pill.style.opacity = '1';
  pill.style.height = `${to.h}px`;
  pill.style.transform = `translateY(${to.t}px)`;
  if (!animate || !from || from.t === to.t || reduceMotion() || !pill.animate) return;
  const fb = from.t + from.h, tb = to.t + to.h, down = to.t > from.t;
  const lead = .78, trail = .22;
  const midTop = from.t + (to.t - from.t) * (down ? trail : lead);
  const midBot = fb + (tb - fb) * (down ? lead : trail);
  pill.animate([
    { transform: `translateY(${from.t}px)`, height: `${from.h}px` },
    { transform: `translateY(${midTop}px)`, height: `${midBot - midTop}px`, offset: .45 },
    { transform: `translateY(${to.t}px)`, height: `${to.h}px` }
  ], { duration: 480, easing: 'cubic-bezier(.65,0,.35,1)' });
}

/* Dicas ao passar o mouse quando o menu está recolhido (só ícones). */
function hideTip() { $('#tip')?.classList.remove('show'); }
document.addEventListener('mouseover', e => {
  const tip = $('#tip'); if (!tip) return;
  const t = e.target.closest?.('.side [data-tip]');
  if (!t || !railOn()) return hideTip();
  const r = t.getBoundingClientRect();
  tip.textContent = t.dataset.tip;
  tip.style.top = `${r.top + r.height / 2}px`;
  tip.style.left = `${r.right + 12}px`;
  tip.classList.add('show');
});

function render() {
  if (!session) return;
  if (!$('.app')) renderShell();
  renderNav(); renderContent(); renderSync();
}

function counts() {
  const c = { all: links.length, fav: links.filter(l => l.favorite).length, used: links.filter(l => l.click_count > 0).length, review: links.filter(l => l.needs_review).length };
  for (const cat of categories()) c['cat:' + cat] = links.filter(l => l.category === cat).length;
  return c;
}
function navItems() {
  const c = counts();
  const items = [
    { key: 'all', label: 'Todos os links', icon: 'grid', n: c.all },
    { key: 'fav', label: 'Favoritos', icon: 'star', n: c.fav },
    { key: 'used', label: 'Mais usados', icon: 'flame', n: c.used }
  ];
  if (c.review) items.push({ key: 'review', label: 'Completar endereço', icon: 'alert', n: c.review, warn: true });
  const cats = categories().map(cat => ({ key: 'cat:' + cat, label: catLabel(cat), icon: catIcon(cat), n: c['cat:' + cat], hue: catHue(cat) }));
  return { items, cats };
}
function renderNav(animate = false) {
  const { items, cats } = navItems();
  const btn = i => {
    const on = ui.filter === i.key;
    return `<button class="nav-item ${on ? 'active' : ''} ${i.warn ? 'warn' : ''}" data-filter="${esc(i.key)}" data-tip="${esc(i.label)} · ${i.n}" ${on ? 'aria-current="page"' : ''} ${i.hue != null ? `style="--h:${i.hue}"` : ''}><span class="nav-ico">${svg(i.icon, 17)}</span><span class="nav-label">${esc(i.label)}</span><span class="nav-n">${i.n}</span></button>`;
  };
  $('#nav-list').innerHTML = `<div class="nav-title"><span>Principal</span></div>${items.map(btn).join('')}<div class="nav-title"><span>Categorias</span></div>${cats.map(btn).join('')}`;
  $('#chips').innerHTML = [...items, ...cats].filter(i => i.n > 0 || i.key === 'all').map(i => `<button class="chip ${ui.filter === i.key ? 'active' : ''} ${i.warn ? 'warn' : ''}" data-filter="${esc(i.key)}">${esc(i.label)} <span>${i.n}</span></button>`).join('');
  slidePill(animate);
}
let animateNext = true;
function setFilter(key) {
  ui.filter = key;
  document.body.classList.remove('side-open');
  animateNext = true;
  renderNav(true); renderContent();
  window.scrollTo({ top: 0 });
  const chip = $('#chips .chip.active');
  if (chip) { const box = $('#chips'); box.scrollTo({ left: chip.offsetLeft - box.clientWidth / 2 + chip.offsetWidth / 2, behavior: reduceMotion() ? 'auto' : 'smooth' }); }
}

function sortList(list) {
  const arr = [...list];
  if (ui.sort === 'az') arr.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  else if (ui.sort === 'used') arr.sort((a, b) => (b.click_count || 0) - (a.click_count || 0) || a.position - b.position);
  else if (ui.sort === 'recent') arr.sort((a, b) => (b.last_opened_at || '').localeCompare(a.last_opened_at || '') || a.position - b.position);
  else arr.sort((a, b) => (a.position - b.position) || String(a.created_at).localeCompare(String(b.created_at)));
  return arr;
}
function searchLinks(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  return links.map(l => {
    const name = norm(l.name), hay = norm([l.name, l.url, catLabel(l.category), l.category, l.keywords].join(' '));
    if (!terms.every(t => hay.includes(t))) return null;
    let score = 0;
    for (const t of terms) { if (name.startsWith(t)) score += 6; else if (name.includes(t)) score += 3; else score += 1; }
    score += Math.min(3, (l.click_count || 0) / 5) + (l.favorite ? 1 : 0);
    return { l, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).map(x => x.l);
}

function iconSources(l) {
  const host = hostOf(l.url);
  const list = [];
  const custom = customImage(l.image);
  if (custom) list.push(custom);
  const brand = brandFor(host);
  if (brand) list.push(brand);
  if (host && !DEMO) {
    const g = d => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=128`;
    list.push(g(host));
    const root = rootDomain(host);
    if (root !== host) list.push(g(root));
    list.push(`https://icons.duckduckgo.com/ip3/${host}.ico`);
  }
  return list;
}
// Imagem escolhida por você: link http(s) ou foto enviada do aparelho (data:image). Ignora o ícone quebrado antigo do Canva.
function customImage(value) {
  const v = String(value || '').trim();
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(v) && v.length < 300000) return v;
  if (/^https?:\/\//i.test(v) && !/google\.com\/s2\/favicons/i.test(v)) return v;
  return '';
}
function iconHtml(l) {
  const own = customImage(l.image) && /^data:/.test(l.image) ? ' data-own="1"' : '';
  return `<span class="ico" style="--h:${catHue(l.category)}"><b>${esc(initials(l.name))}</b><img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"${own} data-icons="${esc(JSON.stringify(iconSources(l)))}"></span>`;
}
function hydrateIcons(root) {
  $$('img[data-icons]', root).forEach(img => {
    let list; try { list = JSON.parse(img.dataset.icons); } catch { list = []; }
    let i = 0;
    if (!list.length) return;
    const tryNext = () => { if (i < list.length) img.src = list[i]; };
    img.onload = () => {
      // O Google devolve um "globo" genérico de 16px quando não acha o ícone: pula para a próxima fonte.
      if (/google\.com\/s2\/favicons/.test(img.src) && img.naturalWidth <= 16 && i < list.length - 1) { i++; tryNext(); return; }
      img.classList.add('ok');
      if (i === 0 && img.dataset.own) img.classList.add('fill');
    };
    img.onerror = () => { i++; tryNext(); };
    tryNext();
  });
}

function card(l, showCat = false, i = 0) {
  const host = hostOf(l.url);
  return `<div class="card ${l.needs_review ? 'review' : ''}" data-id="${esc(l.id)}" style="--i:${i}">
    <a class="card-link" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" data-open="${esc(l.id)}" aria-label="Abrir ${esc(l.name)}"></a>
    ${iconHtml(l)}
    <div class="card-text">
      <div class="card-name">${esc(l.name)}</div>
      <div class="card-host">${l.needs_review ? '<span class="pill warn">completar</span>' : ''}${showCat && !l.needs_review ? `<span class="pill" style="--h:${catHue(l.category)}">${esc(catLabel(l.category))}</span>` : ''}<span class="host">${esc(host)}</span></div>
    </div>
    <button class="icon-btn star ${l.favorite ? 'on' : ''}" data-star="${esc(l.id)}" aria-pressed="${l.favorite}" aria-label="${l.favorite ? 'Remover dos favoritos' : 'Favoritar'}">${svg('star', 17)}</button>
    <button class="icon-btn" data-menu="${esc(l.id)}" aria-label="Opções de ${esc(l.name)}">${svg('dots', 17)}</button>
  </div>`;
}
function section({ title, icon, hue, list, showCat = false, cat = null, sub = '', solo = false, eyebrow = '' }) {
  if (!list.length) return '';
  const actions = cat ? `<button class="mini" data-open-all="${esc(cat)}" title="Abrir todos em novas abas">${svg('open', 15)} Abrir todos</button>${ui.filter !== 'cat:' + cat ? `<button class="mini" data-filter="cat:${esc(cat)}">Ver só esta ${svg('arrow', 14)}</button>` : ''}` : '';
  return `<section class="sec ${solo ? 'solo' : ''}" ${hue != null ? `style="--h:${hue}"` : ''}>
    <div class="sec-head">
      <div class="sec-title">
        ${solo && eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}
        <h2><span class="sec-ico">${svg(icon, solo ? 20 : 17)}</span>${esc(title)} <span class="sec-n">${list.length}</span></h2>
      </div>
      <div class="sec-actions">${actions}</div>
    </div>
    ${sub ? `<p class="sec-sub">${sub}</p>` : ''}
    <div class="grid">${list.map((l, i) => card(l, showCat, i)).join('')}</div>
  </section>`;
}

function bannerHtml() {
  const review = links.filter(l => l.needs_review).length;
  if (!review || ui.filter === 'review' || ui.query) return '';
  return `<button class="banner" data-filter="review"><span class="banner-ico">${svg('alert', 18)}</span><span class="banner-text"><b>${review} links vieram do Canva só com o endereço principal.</b> Toque para completar, ou use “Backup e importar → Trazer do Canva” para puxar todos de uma vez.</span><span class="banner-go">${svg('arrow', 18)}</span></button>`;
}

function hero() {
  const total = links.length, review = links.filter(l => l.needs_review).length;
  const pct = total ? Math.round((total - review) / total * 100) : 0;
  const favs = links.filter(l => l.favorite).length;
  const opens = links.reduce((s, l) => s + (l.click_count || 0), 0);
  const cats = categories().map(c => ({ c, n: links.filter(l => l.category === c).length })).filter(x => x.n);
  const max = Math.max(1, ...cats.map(x => x.n));
  const C = +(Math.PI * 52).toFixed(2);
  const tag = DEMO ? 'prévia' : sync.live ? 'ao vivo' : 'na nuvem';
  return `<section class="hero">
    <div class="hero-main">
      <div class="eyebrow"><span class="dot"></span>${DEMO ? 'Prévia · salvo só neste aparelho' : 'Sincronizado no computador, celular e tablet'}</div>
      <h1>${greeting()}, ${esc(DISPLAY_NAME)}.<br><em>Tudo a um clique.</em></h1>
      <p>${total} links organizados em ${cats.length} categorias. ${isWorkTime() ? 'Horário de trabalho: <b>Trabalho</b> vem primeiro.' : 'Fora do expediente: <b>Trabalho</b> fica por último.'}</p>
      <div class="hero-cta">
        <button class="btn primary" data-action="add">${svg('plus')} Novo link</button>
        <button class="btn outline" data-filter="fav">${svg('star', 16)} Acessos rápidos</button>
      </div>
      <dl class="hero-stats">
        <div><dt>Links</dt><dd>${total}</dd></div>
        <div><dt>Favoritos</dt><dd>${favs}</dd></div>
        <div><dt>Aberturas</dt><dd>${opens}</dd></div>
      </dl>
    </div>
    <svg class="stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id="stamp-path" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs>
      <circle cx="60" cy="60" r="57" class="stamp-bg"/>
      <g class="stamp-spin"><text><textPath href="#stamp-path">SEMPRE À MÃO • EM TODO APARELHO • </textPath></text></g>
      <g transform="translate(46 46) scale(1.15)" class="stamp-leaf"><path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20 13 12"/></g>
    </svg>
    <aside class="gauge-card" aria-label="Links completos: ${pct}%">
      <div class="gauge-head"><span>Links completos</span><span class="tag"><i></i>${tag}</span></div>
      <div class="gauge-wrap">
        <svg class="gauge" viewBox="0 0 128 72" aria-hidden="true"><path class="g-bg" d="M12 66a52 52 0 0 1 104 0"/><path class="g-fg" d="M12 66a52 52 0 0 1 104 0" style="--c:${C};stroke-dasharray:${C};stroke-dashoffset:${(C * (1 - pct / 100)).toFixed(2)}"/></svg>
        <div class="gauge-val"><b>${pct}</b><span>%</span></div>
      </div>
      ${review ? `<button class="gauge-sub" data-filter="review">${review} ainda só com o domínio ${svg('arrow', 14)}</button>` : `<p class="gauge-sub">Todos com o endereço completo</p>`}
      <ul class="bars">${cats.map(x => `<li><span>${esc(catLabel(x.c))}</span><i><b style="width:${(x.n / max * 100).toFixed(1)}%"></b></i><em>${x.n}</em></li>`).join('')}</ul>
    </aside>
  </section>`;
}

function viewTitle() {
  if (ui.query) return 'Busca';
  if (ui.filter === 'all') return 'Visão geral';
  return { fav: 'Favoritos', used: 'Mais usados', review: 'Completar endereço' }[ui.filter] || catLabel(ui.filter.slice(4));
}
function renderCrumbs() {
  const el = $('#crumbs'); if (!el) return;
  const home = ui.filter === 'all' && !ui.query;
  el.innerHTML = `${home ? '<span class="crumb">BASE Links</span>' : '<button class="crumb" data-filter="all">Início</button>'}<span class="crumb-sep">/</span><span class="crumb-now">${esc(viewTitle())}</span>`;
}

let animTimer = null;
function renderContent() {
  const el = $('#content'); if (!el) return;
  renderCrumbs();
  if (!loaded) { el.innerHTML = `<div class="skeleton"><div class="sk hero-sk"></div>${'<div class="sk"></div>'.repeat(8)}</div>`; return; }
  if (setupMissing) {
    el.innerHTML = `<div class="empty"><div class="empty-ico">${svg('box', 30)}</div><h2>Falta criar a tabela de links</h2><p>No Supabase, abra <b>SQL Editor</b>, cole o conteúdo de <code>schema.sql</code> e clique em <b>Run</b>. Depois recarregue esta página.</p></div>`;
    return;
  }
  if (!links.length) {
    el.innerHTML = `<div class="empty"><div class="empty-ico">${svg('link', 30)}</div><h2>Bem-vindo ao novo BASE Links</h2><p>Traga os ${SEED.length} links que estavam no seu site do Canva (Trabalho, Financeiro, Planejamento e Outros), sem perder nenhum.</p><button class="btn primary" data-action="seed">${svg('plus')} Trazer meus ${SEED.length} links do Canva</button><button class="btn ghost" data-action="add">Começar do zero</button></div>`;
    return;
  }

  let html = '';
  const solo = (o) => section({ ...o, solo: true });
  if (ui.query) {
    const res = searchLinks(ui.query);
    html = res.length ? solo({ title: `Resultados para “${ui.query}”`, eyebrow: 'Busca', icon: 'search', list: res, showCat: true, sub: 'Enter abre o primeiro resultado.' })
      : `<div class="empty small"><h2>Nenhum link encontrado</h2><p>Tente outra palavra ou <button class="link-btn" data-action="add">adicione um novo link</button>.</p></div>`;
  } else if (ui.filter === 'all') {
    html += hero() + bannerHtml();
    const favs = sortList(links.filter(l => l.favorite));
    html += section({ title: 'Acessos rápidos', icon: 'star', hue: 45, list: favs, showCat: true });
    const used = [...links].filter(l => l.click_count > 0).sort((a, b) => b.click_count - a.click_count).slice(0, 6);
    if (used.length >= 3) html += section({ title: 'Mais usados', icon: 'flame', hue: 20, list: used, showCat: true });
    for (const cat of smartCategoryOrder()) html += section({ title: catLabel(cat), icon: catIcon(cat), hue: catHue(cat), list: sortList(links.filter(l => l.category === cat)), cat });
  } else {
    html += bannerHtml();
    if (ui.filter === 'fav') {
      const favs = sortList(links.filter(l => l.favorite));
      html += favs.length ? solo({ title: 'Favoritos', eyebrow: 'Acessos rápidos', icon: 'star', hue: 45, list: favs, showCat: true }) : `<div class="empty small"><h2>Nenhum favorito ainda</h2><p>Toque na estrela de um link para ele aparecer em “Acessos rápidos”.</p></div>`;
    } else if (ui.filter === 'used') {
      const used = links.filter(l => l.click_count > 0).sort((a, b) => b.click_count - a.click_count);
      html += used.length ? solo({ title: 'Mais usados', eyebrow: 'Seu ritmo', icon: 'flame', hue: 20, list: used, showCat: true, sub: 'Contado em todos os seus aparelhos.' }) : `<div class="empty small"><h2>Ainda sem histórico</h2><p>Conforme você abre os links, os mais usados aparecem aqui.</p></div>`;
    } else if (ui.filter === 'review') {
      const list = sortList(links.filter(l => l.needs_review));
      html += list.length ? solo({ title: 'Completar endereço', eyebrow: 'Pendências', icon: 'alert', hue: 40, list, showCat: true, sub: 'O site do Canva só mostrava o domínio destes links. Abra o link antigo, copie o endereço completo e cole em “Editar”, ou importe tudo de uma vez em Backup e importar → Trazer do Canva.' }) : `<div class="empty small"><h2>Tudo completo ✨</h2><p>Todos os links têm o endereço completo.</p></div>`;
    } else if (ui.filter.startsWith('cat:')) {
      const cat = ui.filter.slice(4);
      const list = sortList(links.filter(l => l.category === cat));
      html += list.length ? solo({ title: catLabel(cat), eyebrow: 'Categoria', icon: catIcon(cat), hue: catHue(cat), list, cat }) : `<div class="empty small"><h2>Nada em ${esc(catLabel(cat))}</h2><p><button class="link-btn" data-action="add" data-cat="${esc(cat)}">Adicionar o primeiro link</button></p></div>`;
    }
  }
  el.innerHTML = html;
  hydrateIcons(el);
  if (animateNext && !reduceMotion()) {
    animateNext = false;
    el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim');
    clearTimeout(animTimer); animTimer = setTimeout(() => el.classList.remove('anim'), 1600);
  }
}

function renderSync() {
  const el = $('#sync'); if (!el) return;
  const map = {
    syncing: ['syncing', 'Sincronizando…', 'Sincronizando'],
    ok: DEMO ? ['ok', 'Prévia · salvo só neste aparelho', 'Prévia'] : [sync.live ? 'live' : 'ok', sync.live ? `Ao vivo · sincronizado ${timeAgo(sync.at)}` : `Sincronizado ${timeAgo(sync.at)}`, sync.live ? 'Ao vivo' : 'Sincronizado'],
    offline: ['off', `Sem internet · cópia de ${timeAgo(sync.at) || 'antes'}`, 'Offline'],
    error: ['err', 'Erro ao sincronizar', 'Erro'],
    idle: ['ok', 'Conectando…', 'Conectando']
  };
  const [cls, text, short] = map[sync.state] || map.idle;
  el.className = `sync ${cls}`;
  el.dataset.tip = text;
  el.innerHTML = `<span class="dot"></span><span class="sync-text">${esc(text)}</span><button class="icon-btn tiny" data-action="refresh" aria-label="Sincronizar agora">${svg('sync', 14)}</button>`;
  const live = $('#live');
  if (live) { live.className = `live ${cls}`; live.innerHTML = `<i></i>${esc(short)}`; live.title = text; }
}
function setSync(state) { sync.state = state; if (state === 'ok') sync.at = Date.now(); renderSync(); }

function renderTheme() {
  const b = $('#theme-btn'); if (!b) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  b.innerHTML = `${svg('moon', 17)}<span class="nav-label">Modo noturno</span><span class="switch" aria-hidden="true"></span>`;
  b.setAttribute('aria-checked', String(dark));
  b.dataset.tip = dark ? 'Modo claro' : 'Modo noturno';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0e1912' : '#e8e2d0';
}

/* ---------- menu de opções do card ---------- */
function closeMenu() { $('#menu-root').innerHTML = ''; }
function openMenu(id, anchor) {
  const l = links.find(x => x.id === id); if (!l) return;
  const r = anchor.getBoundingClientRect();
  const root = $('#menu-root');
  root.innerHTML = `<div class="menu" role="menu">
    <a role="menuitem" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" data-open="${esc(l.id)}">${svg('open', 16)} Abrir</a>
    <button role="menuitem" data-edit="${esc(l.id)}">${svg('edit', 16)} Editar</button>
    <button role="menuitem" data-copy="${esc(l.id)}">${svg('copy', 16)} Copiar endereço</button>
    <button role="menuitem" class="danger" data-delete="${esc(l.id)}">${svg('trash', 16)} Apagar</button>
  </div>`;
  const m = root.firstElementChild;
  const w = 210, top = Math.min(r.bottom + 6, window.innerHeight - 200), left = Math.max(10, Math.min(r.right - w, window.innerWidth - w - 10));
  m.style.top = `${top}px`; m.style.left = `${left}px`;
  m.dataset.y = String(window.scrollY);
  m.querySelector('button')?.focus({ preventScroll: true });
}

/* ---------- modais ---------- */
function openModal(html, onReady) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-layer" id="modal-layer"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  $('#modal-layer').addEventListener('mousedown', e => { if (e.target.id === 'modal-layer') closeModal(); });
  $$('[data-close]', root).forEach(b => b.onclick = closeModal);
  onReady?.(root.querySelector('.modal'));
}
function closeModal() { $('#modal-root').innerHTML = ''; }

function linkForm(l = null, prefill = {}) {
  const editing = !!l;
  const v = l || { name: prefill.name || '', url: prefill.url || '', category: prefill.category || (ui.filter.startsWith('cat:') ? ui.filter.slice(4) : ''), keywords: '', image: '', favorite: false };
  const cats = categories();
  openModal(`
    <form id="link-form" novalidate>
      <div class="modal-head"><div><h2>${editing ? 'Editar link' : 'Adicionar novo link'}</h2><p class="muted">${DEMO ? 'Na prévia, salvo só neste aparelho.' : 'Salvo na nuvem e enviado para todos os seus aparelhos.'}</p></div><button type="button" class="icon-btn" data-close aria-label="Fechar">${svg('x')}</button></div>
      <label>Endereço (URL)<input name="url" type="url" inputmode="url" required placeholder="https://…" value="${esc(v.url)}" autocomplete="off"></label>
      <div class="logo-field">
        <span id="logo-prev"></span>
        <div class="logo-info">
          <div><b>Logo</b> <span class="muted" id="logo-state"></span></div>
          <div class="logo-btns">
            <label class="mini" tabindex="0">${svg('box', 14)} Enviar imagem<input type="file" accept="image/*" id="logo-file" hidden></label>
            <button type="button" class="mini" id="logo-search-btn">${svg('search', 14)} Buscar marca</button>
            <button type="button" class="mini" id="logo-url-btn">${svg('link', 14)} Colar link</button>
            <button type="button" class="mini" id="logo-auto">Automático</button>
          </div>
        </div>
      </div>
      <div id="logo-panel"></div>
      <input type="hidden" name="image" value="${esc(customImage(v.image))}">
      <label>Nome do link<input name="name" required maxlength="200" placeholder="Ex.: Power BI do time" value="${esc(v.name)}"></label>
      <label>Categoria
        <input name="category" required maxlength="60" list="cat-list" placeholder="Escolha ou crie uma categoria" value="${esc(v.category)}">
        <datalist id="cat-list">${cats.map(c => `<option value="${esc(c)}">${esc(catLabel(c))}</option>`).join('')}</datalist>
      </label>
      <div class="cat-pick">${cats.map(c => `<button type="button" class="chip ${v.category === c ? 'active' : ''}" data-pick="${esc(c)}">${esc(catLabel(c))}</button>`).join('')}</div>
      <label>Palavras-chave <span class="muted">(opcional, ajudam na busca)</span><input name="keywords" maxlength="300" placeholder="ex.: relatório, mensal, rh" value="${esc(v.keywords)}"></label>
      <label class="check"><input type="checkbox" name="favorite" ${v.favorite ? 'checked' : ''}> Mostrar em “Acessos rápidos”</label>
      ${editing && l.needs_review ? `<label class="check warn"><input type="checkbox" name="reviewed"> Este já é o endereço completo</label>` : ''}
      <div class="form-error" id="form-error" role="alert"></div>
      <div class="modal-actions">${editing ? `<button type="button" class="btn danger-ghost" data-delete="${esc(l.id)}">${svg('trash', 16)} Apagar</button>` : ''}<span class="spacer"></span><button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn primary" id="save-btn">${editing ? 'Salvar' : 'Adicionar'}</button></div>
    </form>`, modal => {
    const f = $('#link-form', modal);
    const panel = $('#logo-panel', modal);
    const preview = () => {
      const url = normalizeUrl(f.url.value);
      const fake = { id: 'preview', name: f.name.value || nameFromUrl(url || '') || '?', url: url || '', category: f.category.value || 'Outros', image: f.image.value };
      $('#logo-prev', modal).innerHTML = iconHtml(fake);
      hydrateIcons($('#logo-prev', modal));
      $('#logo-state', modal).textContent = f.image.value ? '· escolhida por você' : (brandFor(hostOf(url || '')) ? '· logo oficial da marca' : '· ícone do próprio site');
      $('#logo-auto', modal).hidden = !f.image.value;
    };
    const setImage = value => { f.image.value = value; panel.innerHTML = ''; preview(); };
    $('#logo-auto', modal).onclick = () => setImage('');
    $('#logo-file', modal).onchange = async e => {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      try { setImage(await fileToLogo(file)); } catch (err) { $('#form-error', modal).textContent = err.message; }
    };
    $('#logo-url-btn', modal).onclick = () => {
      panel.innerHTML = `<div class="logo-panel"><input id="logo-url" type="url" inputmode="url" placeholder="Cole o endereço de uma imagem (https://…)"><button type="button" class="btn primary" id="logo-url-ok">Usar</button></div>`;
      const inp = $('#logo-url', panel); inp.focus();
      const use = () => { const u = normalizeUrl(inp.value); if (u) setImage(u); else inp.focus(); };
      $('#logo-url-ok', panel).onclick = use;
      inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); use(); } };
    };
    $('#logo-search-btn', modal).onclick = () => {
      panel.innerHTML = `<div class="logo-panel col"><input id="logo-q" type="search" placeholder="Nome da marca (ex.: youtube, excel, nubank)" value="${esc(f.name.value.split(/\s+/)[0] || '')}"><div class="logo-results" id="logo-results"></div></div>`;
      const q = $('#logo-q', panel), out = $('#logo-results', panel);
      let t = null;
      const run = async () => {
        const term = q.value.trim();
        if (!term) { out.innerHTML = ''; return; }
        out.innerHTML = '<span class="muted">Buscando…</span>';
        const found = await searchLogos(term);
        if (q.value.trim() !== term) return;
        out.innerHTML = found.length ? found.map(u => `<button type="button" class="logo-opt" data-logo="${esc(u)}"><img alt="" src="${esc(u)}" loading="lazy"></button>`).join('') : '<span class="muted">Nada encontrado. Tente outro nome ou envie uma imagem.</span>';
        $$('[data-logo]', out).forEach(b => b.onclick = () => setImage(b.dataset.logo));
      };
      q.oninput = () => { clearTimeout(t); t = setTimeout(run, 250); };
      q.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); run(); } };
      q.focus(); run();
    };
    f.url.addEventListener('blur', () => {
      const u = normalizeUrl(f.url.value);
      if (u) { f.url.value = u; if (!f.name.value.trim()) f.name.value = prefill.name || nameFromUrl(u); }
      if (l?.needs_review && f.reviewed && u && u !== l.url) f.reviewed.checked = true;
      preview();
    });
    f.image.addEventListener('change', preview);
    $$('[data-pick]', modal).forEach(b => b.onclick = () => { f.category.value = b.dataset.pick; $$('[data-pick]', modal).forEach(x => x.classList.toggle('active', x === b)); });
    preview();
    setTimeout(() => (v.url ? f.name : f.url).focus(), 30);
    f.onsubmit = async e => {
      e.preventDefault();
      const err = $('#form-error', modal);
      const url = normalizeUrl(f.url.value), name = f.name.value.trim(), category = f.category.value.trim();
      const image = customImage(f.image.value);
      if (!url) { err.textContent = 'Cole um endereço válido (ex.: https://site.com).'; f.url.focus(); return; }
      if (!name) { err.textContent = 'Dê um nome para o link.'; f.name.focus(); return; }
      if (!category) { err.textContent = 'Escolha ou digite uma categoria.'; f.category.focus(); return; }
      const payload = { name, url, category, keywords: f.keywords.value.trim(), image, favorite: f.favorite.checked };
      if (editing && l.needs_review) payload.needs_review = !((f.reviewed && f.reviewed.checked) || url !== l.url);
      $('#save-btn', modal).disabled = true;
      const ok = await mutate(() => editing ? patchLink(l.id, payload) : insertLinks([{ ...payload, position: nextPosition() }]), editing ? 'Link atualizado em todos os aparelhos.' : 'Link adicionado em todos os aparelhos.');
      if (ok) closeModal(); else $('#save-btn', modal).disabled = false;
    };
  });
}

// Reduz a imagem enviada para 128×128 (leve para sincronizar entre aparelhos).
async function fileToLogo(file) {
  if (!/^image\//.test(file.type)) throw new Error('Escolha um arquivo de imagem (PNG, JPG, WebP…).');
  if (file.size > 15 * 1024 * 1024) throw new Error('Imagem grande demais (máx. 15 MB).');
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Não consegui abrir essa imagem.')); i.src = src; });
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
    const iw = img.naturalWidth || S, ih = img.naturalHeight || S, r = Math.min(S / iw, S / ih);
    c.getContext('2d').drawImage(img, (S - iw * r) / 2, (S - ih * r) / 2, iw * r, ih * r);
    let out = c.toDataURL('image/webp', 0.92);
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
    return out;
  } finally { URL.revokeObjectURL(src); }
}
// Busca logos oficiais (Iconify: conjuntos "logos" e "simple-icons").
async function searchLogos(term) {
  if (DEMO) {
    const t = norm(term).replace(/\s+/g, '');
    return Object.keys(DEMO.logos || {}).filter(k => k.split(':')[1].replace(/-/g, '').includes(t)).map(k => DEMO.logos[k]).slice(0, 24);
  }
  try {
    const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(term)}&prefixes=logos,simple-icons&limit=48`);
    const data = await res.json();
    return (data.icons || []).map(id => { const [set, name] = id.split(':'); return logoUrl(set, name); }).slice(0, 24);
  } catch { return []; }
}

// Confirmação dentro do site (funciona também em apps e prévias que bloqueiam o confirm do navegador).
function ask(title, text, okLabel = 'Confirmar', danger = false) {
  return new Promise(resolve => {
    const root = document.createElement('div');
    root.className = 'modal-layer ask-layer';
    root.innerHTML = `<div class="modal ask" role="alertdialog" aria-modal="true"><h2>${esc(title)}</h2>${text ? `<p class="muted">${esc(text)}</p>` : ''}<div class="modal-actions"><span class="spacer"></span><button type="button" class="btn ghost" data-a="0">Cancelar</button><button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-a="1">${esc(okLabel)}</button></div></div>`;
    const done = v => { root.remove(); document.removeEventListener('keydown', key, true); resolve(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); else if (e.target === root) done(false); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(root);
    root.querySelector('[data-a="1"]').focus();
  });
}

async function removeLink(id) {
  const l = links.find(x => x.id === id); if (!l) return;
  closeMenu();
  if (!await ask(`Apagar “${l.name}”?`, 'Ele some de todos os seus aparelhos. Dá para desfazer logo em seguida.', 'Apagar', true)) return;
  closeModal(); closeMenu();
  const backup = { ...l };
  const ok = await mutate(() => deleteLink(id));
  if (ok) toast(`“${l.name}” apagado.`, { action: { label: 'Desfazer', fn: () => mutate(() => insertLinks([stripMeta(backup, true)]), 'Link restaurado.') } });
}
function stripMeta(l, keepId = false) {
  const out = { name: l.name, url: l.url, category: l.category, keywords: l.keywords || '', image: l.image || '', favorite: !!l.favorite, needs_review: !!l.needs_review, position: l.position || 0, click_count: l.click_count || 0, last_opened_at: l.last_opened_at || null };
  if (keepId && l.id) out.id = l.id;
  return out;
}

async function toggleFavorite(id) {
  const l = links.find(x => x.id === id); if (!l) return;
  l.favorite = !l.favorite; renderNav(); renderContent();
  try { await patchLink(id, { favorite: l.favorite }); saveCache(); setSync('ok'); }
  catch (e) { l.favorite = !l.favorite; render(); toast(e.offline ? 'Sem internet: favorito não salvo.' : e.message, { error: true }); }
}

async function openAll(cat) {
  const list = sortList(links.filter(l => l.category === cat));
  if (DEMO) return toast('Na prévia este botão não abre abas. No site publicado ele abre todos os links da categoria.');
  if (list.length > 6 && !await ask(`Abrir ${list.length} abas de ${catLabel(cat)}?`, '', 'Abrir todas')) return;
  let blocked = 0;
  list.forEach(l => { const w = window.open(l.url, '_blank', 'noopener'); if (!w) blocked++; recordOpen(l.id); });
  if (blocked) toast('O navegador bloqueou algumas abas. Permita pop-ups para este site e tente de novo.', { error: true });
}

/* ---------- backup, importação e migração do Canva ---------- */
const CANVA_SNIPPET = `(()=>{const o=window.open,out=[],seen=new Set();let u=null;window.open=x=>{u=x;return null};document.querySelectorAll('article.link-card').forEach(c=>{u=null;(c.querySelector('.card-copy')||c).click();const n=c.querySelector('.card-name')?.textContent.trim(),k=c.querySelector('.category-chip')?.textContent.trim()||'Outros',f=!!c.querySelector('.favorite-toggle.is-favorite');if(u&&n&&!seen.has(n+'|'+u)){seen.add(n+'|'+u);out.push({name:n,url:u,category:k==='Outros Links'?'Outros':k,favorite:f})}});window.open=o;const s=JSON.stringify({app:'base-links',links:out});const done=()=>alert(out.length+' links copiados! Volte ao BASE Links e cole em Importar.');navigator.clipboard?navigator.clipboard.writeText(s).then(done,()=>prompt('Copie tudo abaixo:',s)):prompt('Copie tudo abaixo:',s)})();`;

function backupModal() {
  const here = location.origin + location.pathname;
  const bookmarklet = `javascript:location.href=${JSON.stringify(here + '?url=')}+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title)`;
  openModal(`
    <div class="modal-head"><div><h2>Backup e importação</h2><p class="muted">Seus links já ficam na nuvem; aqui você guarda uma cópia ou traz links de outro lugar.</p></div><button type="button" class="icon-btn" data-close aria-label="Fechar">${svg('x')}</button></div>
    <div class="tile">
      <h3>1. Trazer os endereços completos do Canva</h3>
      <p class="muted">No <b>computador</b>, abra <a href="https://thiagoandde.my.canva.site/base-links" target="_blank" rel="noopener">seu site antigo do Canva</a>, aperte <kbd>F12</kbd> → aba <b>Console</b>, cole o código abaixo e aperte Enter. Ele só lê os links (não muda nada no Canva) e copia tudo. Depois cole no campo “Importar” aqui embaixo.</p>
      <div class="code"><code>${esc(CANVA_SNIPPET)}</code></div>
      <button class="btn ghost" data-copy-text="snippet">${svg('copy', 16)} Copiar código</button>
    </div>
    <div class="tile">
      <h3>2. Importar</h3>
      <p class="muted">Cole aqui o que o código copiou (ou um backup .json). Links com o mesmo nome são atualizados com o endereço completo; os novos são adicionados. Nada é apagado.</p>
      <textarea id="import-text" rows="4" placeholder='{"links":[…]}'></textarea>
      <div class="row"><label class="btn ghost file">${svg('box', 16)} Escolher arquivo<input type="file" id="import-file" accept=".json,application/json" hidden></label><button class="btn primary" id="import-btn">Importar</button></div>
      <div class="form-error" id="import-msg" role="status"></div>
    </div>
    <div class="tile">
      <h3>3. Baixar backup</h3>
      <p class="muted">Arquivo .json com todos os ${links.length} links (nome, endereço, categoria, favoritos e palavras-chave).</p>
      <button class="btn ghost" id="export-btn">${svg('box', 16)} Baixar backup</button>
    </div>
    ${DEMO ? '' : `<div class="tile">
      <h3>4. Botão “Salvar no BASE” para o navegador</h3>
      <p class="muted">Arraste o botão abaixo para a barra de favoritos. Em qualquer site, clique nele e o link já abre pronto para salvar aqui. No celular, instale este site (menu do navegador → “Adicionar à tela inicial”) e use <b>Compartilhar → BASE Links</b> (Android).</p>
      <a class="btn ghost" href="${esc(bookmarklet)}" onclick="return false" draggable="true">${svg('plus', 16)} Salvar no BASE</a>
    </div>`}`, modal => {
    modal.querySelector('[data-copy-text="snippet"]').onclick = () => copyText(CANVA_SNIPPET, 'Código copiado.');
    $('#export-btn', modal).onclick = exportBackup;
    $('#import-file', modal).onchange = async e => { const file = e.target.files[0]; if (file) $('#import-text', modal).value = await file.text(); };
    $('#import-btn', modal).onclick = async () => {
      const msg = $('#import-msg', modal);
      let data;
      try { data = JSON.parse($('#import-text', modal).value.trim()); } catch { msg.textContent = 'Não consegui ler. Cole exatamente o texto copiado (começa com {).'; return; }
      const arr = Array.isArray(data) ? data : Array.isArray(data?.links) ? data.links : null;
      if (!arr?.length) { msg.textContent = 'Nenhum link encontrado no texto.'; return; }
      $('#import-btn', modal).disabled = true; msg.textContent = 'Importando…';
      const r = await importLinks(arr);
      $('#import-btn', modal).disabled = false;
      if (r) { msg.textContent = ''; closeModal(); toast(`Importação concluída: ${r.updated} atualizados, ${r.added} novos${r.skipped ? `, ${r.skipped} ignorados` : ''}.`); }
      else msg.textContent = 'Falhou. Verifique a conexão e tente de novo.';
    };
  });
}
async function importLinks(arr) {
  const pool = [...links];
  const updates = [], inserts = [];
  let pos = nextPosition(), skipped = 0;
  for (const raw of arr) {
    const url = normalizeUrl(raw?.url), name = String(raw?.name || '').trim().slice(0, 200);
    if (!url || !name) { skipped++; continue; }
    const category = String(raw.category || 'Outros').trim().slice(0, 60) || 'Outros';
    const sameName = pool.filter(l => norm(l.name) === norm(name));
    const match = sameName.find(l => l.category === category) || sameName[0];
    if (match) {
      pool.splice(pool.indexOf(match), 1);
      const payload = { url, needs_review: false };
      if (raw.favorite === true) payload.favorite = true;
      if (raw.keywords && !match.keywords) payload.keywords = String(raw.keywords).slice(0, 300);
      if (match.url !== url || match.needs_review || payload.favorite || payload.keywords) updates.push([match.id, payload]);
    } else {
      inserts.push({ name, url, category, keywords: String(raw.keywords || '').slice(0, 300), image: /^https?:/i.test(raw.image || '') && !/google\.com\/s2/.test(raw.image) ? raw.image : '', favorite: raw.favorite === true, needs_review: false, position: pos++ });
    }
  }
  const ok = await mutate(async () => {
    for (const [id, p] of updates) await patchLink(id, p);
    if (inserts.length) await insertLinks(inserts);
  });
  return ok ? { updated: updates.length, added: inserts.length, skipped } : null;
}
function exportBackup() {
  const data = { app: 'base-links', version: 1, exported_at: new Date().toISOString(), links: sortList(links).map(l => stripMeta(l)) };
  if (DEMO) return copyText(JSON.stringify(data), 'Backup copiado (na prévia não dá para baixar arquivo).');
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `base-links-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function copyText(text, ok = 'Copiado.') {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch { toast('Não consegui copiar automaticamente neste aparelho.', { error: true }); }
}

async function seed() {
  if (links.length) return;
  const btn = $('[data-action="seed"]'); if (btn) btn.disabled = true;
  const ok = await mutate(() => insertLinks(SEED), `${SEED.length} links trazidos do Canva.`);
  if (!ok && btn) btn.disabled = false;
}

/* ---------- adicionar a partir de compartilhamento / favorito do navegador ---------- */
function consumeSharedLink() {
  const p = new URLSearchParams(location.search);
  const text = p.get('text') || '';
  const url = normalizeUrl(p.get('url') || p.get('add') || (text.match(/https?:\/\/\S+/) || [])[0] || '');
  if (!p.toString()) return;
  history.replaceState(null, '', location.pathname);
  if (url) linkForm(null, { url, name: (p.get('title') || '').trim().slice(0, 200) });
}

/* ---------- eventos globais ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open],[data-star],[data-menu],[data-edit],[data-copy],[data-delete],[data-filter],[data-action],[data-open-all]');
  if (!e.target.closest('.menu') && !e.target.closest('[data-menu]')) closeMenu();
  if (!t) return;
  if (t.dataset.open) { recordOpen(t.dataset.open); closeMenu(); return; } // o <a> abre o link normalmente
  e.preventDefault();
  if (t.dataset.star) return toggleFavorite(t.dataset.star);
  if (t.dataset.menu) { const open = $('#menu-root .menu'); if (open && open.dataset.for === t.dataset.menu) return closeMenu(); openMenu(t.dataset.menu, t); $('#menu-root .menu').dataset.for = t.dataset.menu; return; }
  if (t.dataset.edit) { closeMenu(); return linkForm(links.find(l => l.id === t.dataset.edit)); }
  if (t.dataset.copy) { closeMenu(); const l = links.find(x => x.id === t.dataset.copy); return l && copyText(l.url, 'Endereço copiado.'); }
  if (t.dataset.delete) return removeLink(t.dataset.delete);
  if (t.dataset.openAll) return openAll(t.dataset.openAll);
  if (t.dataset.filter) { if (ui.query) { ui.query = ''; const s = $('#search'); if (s) s.value = ''; } return setFilter(t.dataset.filter); }
  switch (t.dataset.action) {
    case 'add': document.body.classList.remove('side-open'); return linkForm(null, { category: t.dataset.cat });
    case 'seed': return seed();
    case 'backup': document.body.classList.remove('side-open'); return backupModal();
    case 'refresh': return loadLinks();
    case 'theme': {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      return renderTheme();
    }
    case 'logout': return logout();
    case 'reset-demo': return (async () => { if (await ask('Recomeçar a prévia?', 'Volta para os 32 links originais e apaga o que você testou.', 'Recomeçar')) { try { localStorage.removeItem(DEMO_KEY); } catch {} links = []; await insertLinks(SEED); await loadLinks(true); toast('Prévia recomeçada.'); } })();
  }
});
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (e.key === 'Escape') { closeMenu(); if ($('#modal-layer')) closeModal(); document.body.classList.remove('side-open'); }
  if (!typing && !$('#modal-layer') && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); $('#search')?.focus(); }
  if (!typing && !$('#modal-layer') && e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && session) { e.preventDefault(); linkForm(); }
});
window.addEventListener('resize', () => { closeMenu(); hideTip(); slidePill(); });
window.addEventListener('scroll', () => { const m = $('#menu-root .menu'); if (m && Math.abs(window.scrollY - Number(m.dataset.y || 0)) > 60) closeMenu(); }, { passive: true });

// Sincroniza ao voltar para a aba/aparelho e de tempos em tempos (reserva caso o tempo real caia).
const wake = () => { if (session && document.visibilityState === 'visible') { loadLinks(true); if (!realtime.ws) realtime.connect(); } };
document.addEventListener('visibilitychange', wake);
window.addEventListener('focus', wake);
window.addEventListener('online', () => { wake(); realtime.connect(); });
setInterval(() => { if (session && document.visibilityState === 'visible' && !sync.live) loadLinks(true); }, 30000);
setInterval(renderSync, 20000);
window.addEventListener('storage', e => { if (e.key === SESSION_KEY) { const s = JSON.parse(e.newValue || 'null'); if (!s) logout(true); else session = s; } });

async function logout(silent = false) {
  if (!silent) { try { await api('/auth/v1/logout', { method: 'POST' }); } catch {} }
  realtime.stop(); saveSession(null); links = []; loaded = false;
  try { localStorage.removeItem(CACHE_KEY); } catch {}
  showAuth();
}

async function start() {
  if (!session) return showAuth();
  if (DEMO) {
    if (!(demoApi('/rest/v1/links') || []).length) await insertLinks(SEED);
    render(); await loadLinks(true);
    toast('Prévia: o que você mudar fica só neste aparelho.');
    return;
  }
  if (readCache()) sync.state = 'syncing';
  render();
  consumeSharedLink();
  await loadLinks(true);
  realtime.connect();
}

(async () => {
  if (DEMO) { session = { user: { id: 'demo', email: 'prévia' }, access_token: 'demo' }; return start(); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!configured) return showAuth();
  await restoreSession();
  // Se veio de "Compartilhar"/favorito sem login, o endereço fica na URL até você entrar.
  if (!session) return showAuth();
  start();
})();
