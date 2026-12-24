import { criarCena, pintarLanterna, tipoDe } from './cena.js?v=1';
import { dizer, abrir, fechar, bolona, recolhe, envelope, fechaEnvelope, rolar, espera } from './magia.js?v=1';
import { missao, CAIXAS } from './missoes.js?v=1';
import * as avisos from './avisos.js?v=1';
import * as som from './som.js?v=1';

const $ = id => document.getElementById(id), cfg = window.APP_CONFIG || {}, corpo = document.body;
const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f.filter(x => x != null)); return e; };
const icone = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const guarda = { ler: k => { try { return localStorage.getItem(k); } catch { return null; } }, por: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, eLargo = () => innerWidth > 800;

let chave = guarda.ler('vr-chave'); const eraDaqui = !!guarda.ler('vr-palavra');
if (!chave) { chave = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); guarda.por('vr-chave', chave); }
let palavra = guarda.ler('vr-palavra') || '';
// O link de convite leva a palavra (#g=). O link de acesso, usado no iPhone, leva também a chave da pessoa (&c=).
const linkDe = minha => `${location.origin}${location.pathname}#g=${encodeURIComponent(palavra)}${minha ? '&c=' + chave : ''}`;
function doLink(h = location.hash) {
  const m = h.match(/#g=([^&]+)(?:&c=([0-9a-f]{48}))?$/); if (!m) return false; try { palavra = decodeURIComponent(m[1]); } catch { return false; }
  if (m[2] && !eraDaqui) { chave = m[2]; guarda.por('vr-chave', chave); } if (h === location.hash) history.replaceState(null, '', location.pathname + location.search); return true;
}
doLink();

const lanternas = new Map(), mensagens = new Map();
let viajando = false, rev = 0, eu = null, dono = false, dentro = false, editando = false, aba = null, lidas = +(guarda.ler('vr-lidas') || 0), primeira = true, meuNovo = null, atual = null;
const vivos = () => [...lanternas.values()].filter(e => !e.apagado), recados = () => [...mensagens.values()].filter(m => !m.apagado);

// ---------- banco ----------
const FALAS = {
  palavra_errada: 'Essa não é a palavra do grupo. Confira e tente de novo.', palavra_curta: 'Use pelo menos 6 letras.', ja_criado: 'O time já tem uma palavra. Peça o convite para quem criou.',
  arquivo_invalido: 'Não deu para usar esse arquivo. Tente outro.', rio_cheio: 'A água está cheia: já são 120 lanternas.', sem_lanterna: 'Solte sua lanterna antes de participar.',
  devagar: 'Muitas mensagens seguidas. Espere um minutinho.', nao_pode: 'Só quem criou pode apagar isso.', banco: 'O banco ainda não foi preparado.', rede: 'Sem conexão. Confira a internet e tente de novo.'
};
const falar = e => FALAS[e.message] || 'Algo não funcionou. Tente de novo.';
const demo = new URLSearchParams(location.search).has('previa') ? import('./previa.js?v=1') : null;
async function rpc(nome, dados = {}) {
  if (demo) return (await demo).rpc(nome, dados);
  let r; const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
  try {
    r = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${nome}`, { method: 'POST', signal: c.signal, headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    if (r.ok) return await r.json();
  } catch { throw Error('rede'); } finally { clearTimeout(t); }
  const e = await r.json().catch(() => ({}));
  throw Error(e.code === 'PGRST202' ? 'banco' : e.message && FALAS[e.message] ? e.message : r.status >= 500 ? 'rede' : e.message || 'erro');
}
const doGrupo = (nome, d) => rpc(nome, { p_palavra: palavra, p_chave: chave, ...d });

// Fotos e áudios são baixados uma vez e viram endereços locais.
const midias = new Map(), filaM = []; let ativas = 0;
function emBlob(d) { const m = /^data:((?:image\/(?:jpeg|png|webp))|(?:audio\/[a-z0-9]+))(?:;codecs=[\w.]+)?;base64,(.+)$/i.exec(d || ''); if (!m) throw Error('arquivo_invalido'); const b = atob(m[2]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: m[1] }); }
function midia(id) {
  if (!midias.has(id)) {
    const p = new Promise((ok, nao) => filaM.push(async () => { try { ok(URL.createObjectURL(emBlob(await rpc('vr_ver', { p_palavra: palavra, p_id: id })))); } catch (e) { midias.delete(id); nao(e); } finally { ativas--; puxa(); } }));
    midias.set(id, p); puxa();
  }
  return midias.get(id);
}
function puxa() { while (ativas < 5 && filaM.length) { ativas++; filaM.shift()(); } }
const olho = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { olho.unobserve(x.target); midia(x.target.dataset.m).then(u => x.target.src = u).catch(() => {}); } }), { rootMargin: '300px' });
const foto = (id, alt) => { const i = el('img', { alt }); i.dataset.m = id; olho.observe(i); return i; };
const abre = src => new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nao(Error('arquivo_invalido')); i.src = src; });

// ---------- cena ----------
const cena = await criarCena($('cena')).catch(e => { console.error(e); return null; });
if (!cena) { $('tAbre').textContent = 'A cena não carregou'; corpo.classList.remove('espera'); $('bAbre').lastElementChild.textContent = 'Tentar de novo'; $('bAbre').onclick = () => location.reload(); await new Promise(() => {}); }
// Diz à cena em que pedaço da tela a água deve caber.
function ajeita() {
  const p = { left: $('cartao').offsetLeft, top: $('cartao').offsetTop }, L = innerWidth, A = innerHeight, g = eLargo();
  if (viajando || corpo.classList.contains('caindo') || corpo.classList.contains('ceu')) cena.quadro(0, 0, L, A);
  else if (corpo.classList.contains('entrada')) g ? cena.quadro(0, 0, p.left + 10, A) : cena.quadro(0, 0, L, Math.max(150, p.top + 14));
  else if (aba) g ? cena.quadro(0, 60, L - 430, A - 80) : cena.quadro(0, 0, L, Math.max(120, A - $('painel').offsetHeight - 6));
  else cena.quadro(0, g ? 64 : 104, L, A - (g ? 84 : 88));
  $('barra').style.left = aba && g ? `calc(50% - 215px)` : '';
}
addEventListener('resize', ajeita); new ResizeObserver(ajeita).observe($('cartao'));

// ---------- abertura ----------
let abriu; const abertura = new Promise(ok => abriu = ok);
async function descer() {
  if (!cena.noCeu()) return; corpo.classList.replace('ceu', 'caindo'); som.ligar(); som.magia(); if (musicaOn) musica(true); setTimeout(() => $('bPula').hidden = !corpo.classList.contains('caindo'), 900);
  await cena.descer(); corpo.classList.remove('caindo'); $('bPula').hidden = true; abriu(); requestAnimationFrame(ajeita);
}
cena.aoEstourar(v => som.estouro(v)); $('bPula').onclick = () => cena.pular(); $('bAbre').onclick = descer;

function avisar(t) { const a = $('aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('ve'), 4200); }
function etapa(n) { document.querySelectorAll('#cartao section').forEach(s => s.hidden = s.dataset.e !== n); $('cartao').scrollTop = 0; corpo.classList.add('entrada'); requestAnimationFrame(ajeita); }

// ---------- novidades ----------
let puxando = null;
function novidades() { return puxando ||= puxarNovas().finally(() => puxando = null); }
async function puxarNovas() {
  let d; const chegaram = [];
  do {
    d = await doGrupo('vr_novidades', { p_desde: rev }); rev = d.rev; eu = d.eu; dono = d.dono;
    for (const e of d.lanternas) { const v = lanternas.get(e.id); if (v && JSON.stringify(v) === JSON.stringify(e)) continue; lanternas.set(e.id, e); chegaram.push(e); }
    for (const m of d.mensagens) { mensagens.set(m.id, m); }
    desenha(d.mensagens, chegaram.length > 0);
  } while (d.mais);
  const novas = !primeira && d.mensagens.filter(m => !m.apagado && m.autor !== eu);
  if (novas?.length) { som.chegou(); const m = novas.at(-1), q = nomeDe(m.autor); if (dentro && (aba !== 'conversa' || m.missao)) avisar(m.mes ? `${q} colocou uma foto em ${MESES[m.mes - 1].toLowerCase()}` : m.missao ? `${q} cumpriu uma missão!` : m.tipo === 'foto' ? `${q} mandou uma foto` : m.tipo === 'audio' ? `${q} mandou um áudio` : `${q}: ${m.texto.length > 70 ? m.texto.slice(0, 68) + '…' : m.texto}`); }
  for (const e of chegaram) {
    if (e.apagado) { cena.tirar(e.id); continue; }
    const novo = !cena.tem(e.id) && !primeira;
    midia(e.foto).then(abre).then(i => { const a = lanternas.get(e.id); if (a.apagado || a.foto !== e.foto) return; const voa = novo && dentro, minha = e.id === meuNovo; cena.por(e.id, i, voa, minha ? origem : null, a.cidade).then(() => { if (!voa) return; som.magia(); avisar(minha ? 'Sua lanterna está na água!' : `${e.nome} soltou uma lanterna!`); if (minha) { cena.fogos(5); setTimeout(convida, 4500); } }); }).catch(() => {});
  }
  primeira = false; $('bMinha').lastElementChild.textContent = eu ? 'A minha' : 'Soltar'; $('bMinha').querySelector('use').setAttribute('href', eu ? '#i-bola' : '#i-mais'); $('bPrecisa').hidden = !!eu; $('escrever').hidden = !eu || !!grav; conta();
}
let falhas = 0;
async function ciclo() {
  if (dentro && !document.hidden) try { await novidades(); if (falhas > 2) avisar('Conexão de volta.'); falhas = 0; } catch (e) { if (e.message === 'palavra_errada') { dentro = false; painel(null); etapa('palavra'); } else if (++falhas === 3) avisar('Sem conexão. Tentando de novo.'); }
  setTimeout(ciclo, Math.min(30000, 3000 * (1 + falhas)));
}
ciclo();
document.addEventListener('visibilitychange', () => { if (!document.hidden && dentro) novidades().catch(() => {}); });

// ---------- conversa ----------
const dataDe = m => new Date(m.criado), hora = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function dia(d) { const h = new Date(), o = new Date(); o.setDate(h.getDate() - 1); return d.toDateString() === h.toDateString() ? 'Hoje' : d.toDateString() === o.toDateString() ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const nomeDe = id => lanternas.get(id)?.nome || 'Alguém';
let tocador = null;
function audio(m) {
  const b = el('button', { type: 'button', className: 'redondo', ariaLabel: 'Ouvir áudio' }, icone('toca')), barra = el('i'), t = el('span', { textContent: mmss(m.segundos) }); let a;
  const para = () => { b.replaceChildren(icone('toca')); b.ariaLabel = 'Ouvir áudio'; som.abaixar(false); };
  b.onclick = async () => {
    if (a && !a.paused) return a.pause();
    try {
      if (!a) { a = new Audio(); a.onpause = a.onended = para; a.ontimeupdate = () => { barra.style.setProperty('--v', Math.min(100, a.currentTime / (m.segundos || 1) * 100) + '%'); t.textContent = mmss(a.ended ? m.segundos : a.currentTime); }; a.src = await midia(m.midia); }
      if (tocador && tocador !== a) tocador.pause(); tocador = a; await a.play(); som.abaixar(true); b.replaceChildren(icone('pausa')); b.ariaLabel = 'Pausar';
    } catch (e) { a = null; avisar(e.name === 'NotSupportedError' ? 'Este aparelho não consegue tocar esse áudio.' : e.name === 'NotAllowedError' ? 'Toque de novo para ouvir.' : falar(e)); }
  };
  return el('div', { className: 'som' }, b, barra, t);
}
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
function linha(m, ant) {
  const meu = m.autor === eu, e = lanternas.get(m.autor), ini = !ant || ant.autor !== m.autor || dataDe(m) - dataDe(ant) > 6e5 || dia(dataDe(m)) !== dia(dataDe(ant));
  const f = el('div', { className: 'fala' }); if (!meu && ini) f.append(el('b', { textContent: nomeDe(m.autor) }));
  if (m.missao) f.append(el('p', { className: 'missao' }, icone('presente'), el('span', { textContent: m.missao })));
  if (m.mes) f.append(el('p', { className: 'missao' }, icone('barco'), el('span', { textContent: `${MESES[m.mes - 1]} de 2026` })));
  if (m.tipo === 'foto') { const q = el('button', { type: 'button', className: 'quadro', onclick: () => grande(m) }, foto(m.midia, `Foto de ${nomeDe(m.autor)}`)); f.append(q); }
  if (m.tipo === 'audio') f.append(audio(m));
  if (m.texto) f.append(el('span', { textContent: m.texto }));
  const pe = el('div', { className: 'pe' }, el('time', { textContent: hora(dataDe(m)), dateTime: m.criado }));
  if (meu || dono) { const x = el('button', { type: 'button', ariaLabel: 'Apagar mensagem' }, icone('lixo')); x.onclick = () => confirma(x, () => apagar('mensagem', m.id)); pe.append(x); }
  f.append(pe);
  const l = el('div', { className: `msg${meu ? ' eu' : ''}${ini ? ' ini' : ''}` }); l.dataset.id = m.id;
  if (!meu && ini && e && !e.apagado) { const i = foto(e.foto, ''); i.onclick = () => mostrar(e.id); l.append(i); }
  l.append(f); return l;
}
// Primeiro toque arma, segundo apaga.
function confirma(b, f) { if (b.dataset.armado) return f(); b.dataset.armado = 1; b.style.color = '#ff8d8d'; avisar('Toque de novo para apagar.'); setTimeout(() => { delete b.dataset.armado; b.style.color = ''; }, 3500); }
async function apagar(oque, id) { try { await doGrupo('vr_apagar', { p_oque: oque, p_id: id }); await novidades(); await novidades(); avisar('Apagado.'); } catch (e) { avisar(falar(e)); } }

const CIDADE = { sl: 'São Luís', be: 'Belém' };
const vazio = (t, s) => el('div', { className: 'vazio' }, el('b', { textContent: t }), s);
function desenha(novas, mudouGente) {
  const L = $('lista'), perto = L.scrollHeight - L.scrollTop - L.clientHeight < 140, todas = recados(), fila = novas.filter(m => !m.apagado);
  const soNovas = !mudouGente && !primeira && !novas.some(m => m.apagado) && L.querySelector('.msg');
  if (soNovas) { for (const m of fila) { if (L.querySelector(`[data-id="${m.id}"]`)) continue; const a = todas[todas.indexOf(m) - 1]; if (a && dia(dataDe(a)) !== dia(dataDe(m))) L.append(el('div', { className: 'dia', textContent: dia(dataDe(m)) })); L.append(linha(m, a)); } }
  else if (novas.length || mudouGente || primeira) { const n = [], topo = L.scrollTop; let a = null; for (const m of todas) { if (!a || dia(dataDe(a)) !== dia(dataDe(m))) n.push(el('div', { className: 'dia', textContent: dia(dataDe(m)) })); n.push(linha(m, a)); a = m; } L.replaceChildren(...(n.length ? n : [vazio('Quem começa?', 'Mande um oi, uma foto ou um áudio para o time.')])); L.scrollTop = topo; }
  if (novas.length && (perto || fila.some(m => m.autor === eu))) L.scrollTop = L.scrollHeight;
  if (novas.some(m => m.tipo === 'foto') || mudouGente || primeira) { const f = todas.filter(m => m.tipo === 'foto').reverse(); $('grade').replaceChildren(...(f.length ? f.map(m => el('button', { type: 'button', className: 'momento', onclick: () => grande(m) }, foto(m.midia, `Foto de ${nomeDe(m.autor)}`), el('b', { textContent: nomeDe(m.autor) }), m.texto && el('span', { textContent: m.texto }))) : [vazio('Nossas fotos', 'As fotos da conversa e da viagem aparecem aqui.')])); }
  if (mudouGente || primeira || novas.some(m => m.missao || m.apagado)) { const v = vivos(), q = id => { const n = recados().filter(m => m.missao && m.autor === id).length; return n ? el('small', { textContent: n > 1 ? `${n} missões cumpridas` : '1 missão cumprida' }) : null; }; $('mural').replaceChildren(...(v.length ? v.map(e => el('button', { type: 'button', className: 'rec', onclick: () => mostrar(e.id) }, foto(e.foto, ''), el('div', {}, el('b', { textContent: e.nome }), el('small', { className: 'de', textContent: CIDADE[e.cidade] }), el('span', { textContent: e.mensagem }), e.conquista && el('span', { className: 'feito', textContent: e.conquista }), q(e.id)))) : [vazio('Água esperando', 'Os desejos das lanternas aparecem aqui.')])); }
  marca(); if (viajando && (primeira || mudouGente || novas.some(m => m.mes))) bordo();
}
function marca() {
  const L = recados(), u = L.reduce((a, m) => Math.max(a, +dataDe(m)), 0); if (aba === 'conversa' && !document.hidden) { lidas = Math.max(lidas, u); guarda.por('vr-lidas', lidas); }
  const n = L.filter(m => m.autor !== eu && +dataDe(m) > lidas).length; $('novas').hidden = !n; $('novas').textContent = n > 99 ? '99+' : n; document.title = (n && dentro ? `(${n}) ` : '') + 'Virada do Time de Trade';
}
function painel(q) {
  aba = q; corpo.classList.toggle('painel', !!q); $('painel').inert = !q; ajeita(); if (!q) return; cena.desfocar();
  document.querySelectorAll('.rola').forEach(p => p.hidden = p.dataset.p !== q); document.querySelectorAll('.abas [data-aba]').forEach(b => b.ariaSelected = b.dataset.aba === q); $('fChat').hidden = q !== 'conversa';
  if (q === 'conversa') $('lista').scrollTop = 1e9; marca();
}
document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => painel(aba === b.dataset.aba && b.closest('#barra') ? null : b.dataset.aba));
$('bFecha').onclick = () => painel(null);
addEventListener('keydown', e => { if (e.key === 'Escape' && aba && !viajando && !document.querySelector('dialog[open]')) painel(null); });
function grande(m) { const d = $('dFotoGrande'), i = d.querySelector('img'); i.removeAttribute('src'); i.alt = `Foto de ${nomeDe(m.autor)}`; midia(m.midia).then(u => i.src = u).catch(e => avisar(falar(e))); const x = $('gApaga'); x.hidden = m.autor !== eu && !dono; delete x.dataset.armado; x.style.color = ''; x.onclick = () => confirma(x, async () => { await fechar(d); apagar('mensagem', m.id); }); d.querySelector('p').textContent = nomeDe(m.autor) + (m.texto ? `: ${m.texto}` : ''); abrir(d); }

let colado = true; $('lista').addEventListener('scroll', e => { const L = e.target; colado = L.scrollHeight - L.scrollTop - L.clientHeight < 60; });
$('lista').addEventListener('load', () => { if (colado) $('lista').scrollTop = 1e9; }, true);

// ---------- enviar ----------
let anexo = null, grav = null, enviando = false;
const campo = $('texto');
function botoes() { const t = campo.value.trim() || anexo; $('bEnvia').hidden = !t; $('bGrava').hidden = !!t; campo.style.height = 'auto'; campo.style.height = Math.min(130, campo.scrollHeight + 3) + 'px'; }
campo.oninput = botoes;
campo.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('fChat').requestSubmit(); } };
async function reduzir(arq, max, limite) {
  const u = URL.createObjectURL(arq); try { const i = await abre(u); let k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), q = .82, d; do { const c = el('canvas', { width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', q); k *= .85; q -= .06; } while (d.length > limite && q > .3); return d; } finally { URL.revokeObjectURL(u); }
}
$('fotoChat').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { anexo = await reduzir(a, 1400, 480000); $('previaImg').src = anexo; $('previa').hidden = false; botoes(); campo.focus(); } catch { avisar('Não deu para abrir essa foto. Tente uma em JPG ou PNG.'); } };
const tiraFoto = () => { anexo = null; $('previa').hidden = true; botoes(); }; $('bTiraFoto').onclick = tiraFoto;
let alvo = null;
function miraMissao(s) { alvo = s; $('alvo').hidden = !s; if (s) $('alvoTxt').textContent = s.texto; campo.placeholder = s?.tipo === 'texto' ? 'Sua resposta' : 'Escreva para o time'; }
$('bSoltaAlvo').onclick = () => miraMissao(null);
async function mandar(d) {
  const s = alvo?.tipo === d.p_tipo ? alvo : null, tudo = { p_texto: '', p_midia: null, p_segundos: 0, ...d };
  if (s) await doGrupo('vr_missao', { ...tudo, p_missao: s.texto, p_presente: s.i });
  else await doGrupo('vr_enviar', tudo);
  if (s) miraMissao(null); await novidades().catch(() => {}); await novidades().catch(() => {}); $('lista').scrollTop = 1e9; if (s) cumpriu(s.i);
}
$('fChat').onsubmit = async e => {
  e.preventDefault(); const t = campo.value.trim(), f = anexo; if (enviando || (!t && !f)) return; enviando = true; $('bEnvia').disabled = true; campo.value = ''; if (f) avisar('Enviando a foto.');
  const volta = f && $('previaImg').src; tiraFoto();
  try { await mandar({ p_tipo: f ? 'foto' : 'texto', p_texto: t, p_midia: f }); } catch (x) { campo.value = t + (campo.value ? ' ' + campo.value : ''); if (volta) { anexo = f; $('previa').hidden = false; } avisar(falar(x)); }
  enviando = false; $('bEnvia').disabled = false; botoes();
};
$('bPrecisa').onclick = () => formulario(false);

// Gravação de voz: até 60 segundos.
$('bGrava').onclick = async () => {
  if (grav) return; if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return avisar('Este navegador não grava áudio. Abra o link no Chrome ou no Safari.');
  let s; grav = { pedindo: 1 };
  try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { grav = null; return avisar('Libere o microfone no navegador para gravar.'); }
  try {
    const tipo = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, { mimeType: tipo, audioBitsPerSecond: 40000 }), p = [];
    r.ondataavailable = e => e.data.size && p.push(e.data); som.abaixar(true); r.start(); const t0 = Date.now(); tocador?.pause();
    $('escrever').hidden = true; $('gravando').hidden = false; $('tempo').textContent = '0:00';
    const fim = envia => new Promise(ok => { clearInterval(grav.t); r.onstop = () => { s.getTracks().forEach(x => x.stop()); som.abaixar(false); $('gravando').hidden = true; $('escrever').hidden = false; const g = grav; grav = null; ok(envia ? { b: new Blob(p, { type: r.mimeType || tipo }), s: Math.max(1, Math.round(g.s)) } : null); }; grav.s = (Date.now() - t0) / 1000; r.stop(); });
    grav = { fim, s: 0, t: setInterval(() => { const q = (Date.now() - t0) / 1000; $('tempo').textContent = mmss(q) + ' de 1:00'; if (q >= 60) $('bMandaAudio').click(); }, 250) };
  } catch (e) { console.error(e); s.getTracks().forEach(x => x.stop()); grav = null; som.abaixar(false); avisar('Não deu para gravar neste aparelho.'); }
};
$('bCancela').onclick = () => grav?.fim?.(false);
$('bMandaAudio').onclick = async () => {
  if (!grav?.fim || grav.indo) return; grav.indo = 1; const a = await grav.fim(true); avisar('Enviando o áudio.');
  const d = await new Promise(ok => { const l = new FileReader(); l.onload = () => ok(l.result); l.readAsDataURL(a.b); });
  try { await mandar({ p_tipo: 'audio', p_midia: d.replace(/^data:([^,]*?)\s*;\s*codecs="?([^;",]+)"?/, 'data:$1;codecs=$2'), p_segundos: a.s }); } catch { try { await mandar({ p_tipo: 'audio', p_midia: d.replace(/^data:([^,]*?)\s*;\s*codecs="?([^;",]+)"?/, 'data:$1;codecs=$2'), p_segundos: a.s }); } catch (e) { avisar('O áudio não foi enviado. ' + falar(e)); } }
};

// ---------- formulário da lanterna ----------
const rec = { img: null, x: 0, y: 0, z: 1, nova: false }, LADO = 480, gR = $('recorte').getContext('2d');
function recorta() {
  if (!rec.img) return null; const c = el('canvas', { width: LADO, height: LADO }), i = rec.img, w = i.naturalWidth, h = i.naturalHeight, k = LADO / Math.min(w, h) * rec.z, W = w * k, H = h * k;
  rec.x = Math.max(-(W - LADO) / 2, Math.min((W - LADO) / 2, rec.x)); rec.y = Math.max(-(H - LADO) / 2, Math.min((H - LADO) / 2, rec.y));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, LADO, LADO); g.drawImage(i, (LADO - W) / 2 + rec.x, (LADO - H) / 2 + rec.y, W, H); return c;
}
let origem = null, abrindo = 0; const corPrevia = () => tipoDe($('fBola').cidade.value), previa = () => pintarLanterna(gR, recorta(), corPrevia(), 640);
function revela() { const eu = ++abrindo, t0 = performance.now(), f = recorta(); (function p(t) { if (eu !== abrindo) return; const k = Math.min(1, Math.max(0, (t - t0) / 1200)); pintarLanterna(gR, f, corPrevia(), 640, k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(p); })(t0); }
$('arquivo').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { rec.img = await abre(URL.createObjectURL(a)); Object.assign(rec, { x: 0, y: 0, z: 1, nova: true }); $('zoom').value = 1; $('ajuste').hidden = false; $('tFoto').textContent = 'Trocar foto'; $('fBola').querySelector('.erro').textContent = ''; revela(); } catch { $('fBola').querySelector('.erro').textContent = 'Não deu para abrir essa foto. Tente uma em JPG ou PNG.'; } };
document.querySelectorAll('[name=cidade]').forEach(c => c.onchange = () => { $('cartao').dataset.cidade = c.value; som.toque(); rec.img ? revela() : previa(); });
$('zoom').oninput = e => { abrindo++; rec.z = +e.target.value; rec.nova = true; previa(); };
let pega = null; const cv = $('recorte');
cv.onpointerdown = e => { if (!rec.img) return $('arquivo').click(); pega = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!pega) return; const k = LADO / (cv.clientWidth * .64); rec.x += (e.clientX - pega[0]) * k; rec.y += (e.clientY - pega[1]) * k; pega = [e.clientX, e.clientY]; rec.nova = true; abrindo++; previa(); };
cv.onpointerup = cv.onpointercancel = () => pega = null;
async function formulario(edita) {
  editando = edita; painel(null); $('tForma').textContent = edita ? 'Sua lanterna' : 'Solte sua lanterna'; $('bPendurar').textContent = edita ? 'Salvar' : 'Soltar na água'; $('bEspiar').textContent = dentro ? 'Voltar para a água' : 'Só dar uma olhada'; $('fBola').querySelector('.erro').textContent = '';
  if (edita) { const e = lanternas.get(eu); $('nome').value = e.nome; $('recado').value = e.mensagem; $('conquista').value = e.conquista; $('fBola').cidade.value = e.cidade; $('cartao').dataset.cidade = e.cidade; try { rec.img = await abre(await midia(e.foto)); Object.assign(rec, { x: 0, y: 0, z: 1, nova: false }); $('zoom').value = 1; $('ajuste').hidden = false; $('tFoto').textContent = 'Trocar foto'; } catch {} }
  previa(); etapa('forma');
}
$('fBola').onsubmit = async e => {
  e.preventDefault(); const erro = e.target.querySelector('.erro'), b = $('bPendurar'); erro.textContent = ''; if (!rec.img && !editando) { erro.textContent = 'Escolha uma foto para a sua lanterna.'; return; }
  const n = $('nome').value.trim(), m = $('recado').value.trim(); if (!n || !m) { erro.textContent = 'Preencha seu nome e um desejo.'; return; }
  som.ligar(); b.disabled = true; const txt = b.textContent; b.textContent = 'Só um instante';
  try {
    const f = !editando || rec.nova ? recorta()?.toDataURL('image/jpeg', .84) : null, r = await doGrupo('vr_soltar', { p_nome: n, p_cidade: e.target.cidade.value, p_conquista: $('conquista').value.trim(), p_mensagem: m, p_foto: f || null });
    if (!editando) { meuNovo = r.id; resta = 7; const b = cv.getBoundingClientRect(); origem = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * .9 }; } entrar(); await novidades(); await novidades(); if (editando) avisar('Lanterna atualizada.');
    editando = false; e.target.reset(); rec.img = null; $('ajuste').hidden = true; $('tFoto').textContent = 'Escolher foto';
  } catch (x) { erro.textContent = falar(x); } finally { b.disabled = false; b.textContent = txt; }
};
$('bEspiar').onclick = () => { som.ligar(); entrar(); };

// ---------- entrada ----------
let musicaOn = guarda.ler('vr-som') !== '0';
function musica(v) { musicaOn = v; som.musicaLigada(v); $('bSom').ariaPressed = v; $('bSom').querySelector('use').setAttribute('href', v ? '#i-som' : '#i-mudo'); $('bSom').ariaLabel = v ? 'Desligar a música' : 'Ligar a música'; guarda.por('vr-som', v ? '1' : '0'); }
function entrar() { corpo.classList.remove('entrada'); if (!dentro) dentro = true; ajeita(); conta(); }
 $('bSom').onclick = () => musica($('bSom').ariaPressed !== 'true'); $('bFogos').onclick = () => { som.ligar(); cena.fogos(7); };
$('bMinha').onclick = () => { if (!eu) return formulario(false); painel(null); mostrar(eu); };
$('bConvite').onclick = async () => {
  if (!palavra || !rev && primeira) return avisar('Entre com a palavra primeiro.'); const url = `${location.origin}${location.pathname}#g=${encodeURIComponent(palavra)}`, text = 'Vem soltar sua lanterna na virada do nosso time!';
  if (navigator.share && !eLargo()) try { return await navigator.share({ title: 'Virada do Time de Trade', text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); avisar('Convite copiado. Agora é só colar no grupo.'); } catch { avisar(url); }
};
async function comecar() {
  etapa('carregando');
  try {
    if (!palavra && !demo) return etapa((await rpc('vr_estado')).criado ? 'palavra' : 'criar');
    await novidades(); if (!demo) guarda.por('vr-palavra', palavra);
    setTimeout(veSino, 0); if (eu) { const n = vivos().length; await abertura; entrar(); setTimeout(convida, 6000); avisar(n === 1 ? `Que bom te ver, ${lanternas.get(eu).nome}! Chame o resto do time.` : `Que bom te ver, ${lanternas.get(eu).nome}! Já são ${n} lanternas na água.`); } else formulario(false);
  } catch (e) {
    if (e.message === 'palavra_errada') { try { if (!(await rpc('vr_estado')).criado) return etapa('criar'); } catch {} etapa('palavra'); $('fPalavra').querySelector('.erro').textContent = falar(e); }
    else if (e.message === 'banco') etapa('banco'); else { $('falhaTxt').textContent = falar(e); etapa('falha'); }
  }
}
$('bDeNovo').onclick = $('bJaFiz').onclick = comecar;
$('fPalavra').onsubmit = e => { e.preventDefault(); e.target.querySelector('.erro').textContent = ''; const v = $('palavra').value.trim(); if (!(v.includes('#g=') && doLink(v.slice(v.indexOf('#g='))))) palavra = v; comecar(); };
$('fCriar').onsubmit = async e => { e.preventDefault(); const v = $('novaPalavra').value.trim(); try { await rpc('vr_criar', { p_palavra: v, p_chave: chave }); palavra = v; comecar(); } catch (x) { e.target.querySelector('.erro').textContent = falar(x); } };
$('aSql').href = `https://supabase.com/dashboard/project/${new URL(cfg.supabaseUrl).hostname.split('.')[0]}/sql/new`;
const sql = fetch('banco.sql?v=1').then(r => r.ok ? r.text() : '').catch(() => '');
$('bCopiaSql').onclick = async () => { try { const t = await sql; if (!t) throw 0; await navigator.clipboard.writeText(t); avisar('Código copiado.'); } catch { avisar('Não deu para copiar. O código está no arquivo virada/banco.sql.'); } };
addEventListener('hashchange', () => { if (doLink()) { if (!demo) guarda.por('vr-palavra', palavra); location.reload(); } });

// ---------- lanterna de perto ----------
function mostrar(id, lado = 0) {
  const e = lanternas.get(id), d = $('dBola'), v = vivos(); if (!e || e.apagado || d.classList.contains('sai')) return; atual = id; if (aba) painel(null); som.toque(); $('balao').classList.remove('ve');
  const de = cena.posTela(id), so = v.length < 2; cena.focar(id); abrir(d); clearTimeout(mostrar.t); mostrar.t = setTimeout(() => som.revela(), 850);
  bolona($('palco'), e, midia(e.foto).then(abre), lado ? null : de || { x: innerWidth / 2, y: innerHeight, r: 20 }, lado);
  $('dNome').textContent = e.nome; $('dNome').style.animation = 'none'; $('dNome').offsetWidth; $('dNome').style.animation = ''; dizer($('dMsg'), e.mensagem, lado ? 500 : 750); $('dFeito').textContent = e.conquista ? `Em 2026: ${e.conquista}` : ''; $('dBola').dataset.cidade = e.cidade; $('dData').textContent = `${CIDADE[e.cidade]}, ${new Date(e.criado).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`;
  $('dConta').textContent = `${v.findIndex(x => x.id === id) + 1} de ${v.length}`; $('dEdita').hidden = id !== eu; $('dApaga').hidden = id !== eu && !dono; $('dAntes').style.visibility = $('dDepois').style.visibility = so ? 'hidden' : ''; desarma();
}
const desarma = () => { delete $('dApaga').dataset.armado; $('dApaga').textContent = 'Apagar'; };
const vizinha = s => { const v = vivos(), i = v.findIndex(e => e.id === atual); if (v.length > 1) mostrar(v[(i + s + v.length) % v.length].id, s); };
async function fechaBola() { const d = $('dBola'); if (!d.open || d.classList.contains('sai')) return; const p = atual && cena.posTela(atual); clearTimeout(mostrar.t); cena.desfocar(); recolhe(p); await fechar(d); }
$('dAntes').onclick = () => vizinha(-1); $('dDepois').onclick = () => vizinha(1);
$('dEdita').onclick = async () => { await fechaBola(); formulario(true); }; $('dApaga').onclick = async e => { const id = atual; if (e.target.dataset.armado) { await fechaBola(); return apagar('lanterna', id); } e.target.dataset.armado = 1; e.target.textContent = 'Apagar mesmo?'; };
$('dBola').onclose = () => { atual = null; desarma(); };
let dedo = null; $('dBola').addEventListener('pointerdown', e => dedo = e.clientX); $('dBola').addEventListener('pointerup', e => { const d = dedo == null ? 0 : e.clientX - dedo; dedo = null; if (Math.abs(d) > 55) vizinha(d < 0 ? 1 : -1); });
$('dBola').addEventListener('keydown', e => { if (e.key === 'ArrowRight') vizinha(1); if (e.key === 'ArrowLeft') vizinha(-1); });

// ---------- garrafas e contagem ----------
const puladas = JSON.parse(guarda.ler('vr-pula') || '[0,0,0]'), pula = i => { puladas[i]++; guarda.por('vr-pula', JSON.stringify(puladas)); };
function sorteia(i) { const f = recados().filter(m => m.missao && m.presente === i && m.autor === eu).length; return missao(i, eu || 'visita', f + puladas[i], f, vivos().filter(e => e.id !== eu).map(e => e.nome)); }
function presente(i) {
  if ($('dCarta').open) return; cena.presente(i, true); som.toque(); const s = sorteia(i), de = cena.posPresente(i); let outra = false;
  setTimeout(() => envelope({ de, ...s, aoFechar: () => { cena.presente(i, false); if (outra) setTimeout(() => presente(i), 450); }, outra: () => { outra = true; pula(i); }, acao: async () => {
    if (!eu) return formulario(false); miraMissao(s); painel('conversa'); if (s.tipo === 'texto') campo.focus(); else { const b = s.tipo === 'foto' ? document.querySelector('label[for=fotoChat]') : $('bGrava'); b.classList.add('chama'); setTimeout(() => b.classList.remove('chama'), 5000); }
  } }), 420);
}
// Missão cumprida: volta para a água e a garrafa traz a próxima.
async function cumpriu(i) {
  som.magia(); avisar('Missão cumprida! A garrafa já traz outra.'); await espera(1500); if (campo.value.trim() || anexo || grav) return; painel(null); await espera(900); if (document.querySelector('dialog[open]')) return;
  cena.presente(i, true); const p = cena.posPresente(i); cena.brilhar(p.x, p.y, 50); som.revela(); await espera(1100); if (!$('dCarta').open) cena.presente(i, false);
}

// ---------- avisos no celular ----------
let sino = 'erro';
const dadosSW = () => ({ url: cfg.supabaseUrl, anon: cfg.supabaseAnonKey, palavra, chave });
async function veSino() {
  sino = demo ? 'demo' : await avisos.estado(() => rpc('vr_push', { p_palavra: palavra })).catch(() => 'erro'); $('bSino').ariaPressed = sino === 'ligado'; $('bSino').classList.toggle('pede', ['desligado', 'instalar'].includes(sino) || sino === 'falta' && dono);
  if (sino === 'ligado') avisos.ligar(doGrupo, dadosSW()).catch(() => {}); if (!document.hidden) avisos.limpa();
}
const meio = () => ({ x: innerWidth / 2, y: innerHeight * .9 });
async function ligaSino() { try { const ok = await avisos.ligar(doGrupo, dadosSW()); avisar(ok ? 'Avisos ligados! Vou te chamar quando tiver novidade.' : 'Você não liberou os avisos. Dá para mudar tocando no sino.'); } catch (e) { console.error(e); avisar('Não deu para ligar os avisos neste aparelho.'); } veSino(); }
function cartaSino() {
  if (sino === 'falta' && dono) return envelope({ de: meio(), titulo: 'Falta um passo', texto: 'Para ligar os avisos, rode de novo o código do banco. Nada do que já está na água se perde.', assina: 'só você precisa fazer isso', botao: 'Copiar e abrir o Supabase', ja: () => { $('bCopiaSql').onclick(); setTimeout(() => open($('aSql').href, '_blank', 'noopener'), 300); } });
  if (sino === 'instalar') { history.replaceState(null, '', linkDe(true)); return envelope({ de: meio(), titulo: 'Avisos no iPhone', texto: '1. Abra este site no Safari.\n2. Toque em Compartilhar.\n3. Escolha “Adicionar à Tela de Início”.\n4. Abra pelo ícone novo e toque no sino.', assina: 'se ele pedir a palavra, cole o seu acesso', botao: 'Copiar meu acesso', ja: () => navigator.clipboard?.writeText(linkDe(true)).then(() => avisar('Acesso copiado. Ele é só seu, não mande para ninguém.'), () => {}), aoFechar: () => history.replaceState(null, '', location.pathname + location.search) }); }
  envelope({ de: meio(), titulo: 'Não perca nada', texto: 'Quer um aviso no celular quando alguém mandar mensagem, cumprir uma missão ou soltar uma lanterna?', assina: 'dá para desligar quando quiser', botao: 'Ativar avisos', ja: ligaSino });
}
$('bSino').onclick = async () => {
  if (sino === 'demo') return avisar('Na demonstração os avisos ficam desligados.'); if (sino === 'erro') await veSino();
  if (sino === 'ligado') { if (!$('bSino').dataset.armado) { $('bSino').dataset.armado = 1; setTimeout(() => delete $('bSino').dataset.armado, 4000); return avisar('Os avisos estão ligados. Toque de novo para desligar.'); } delete $('bSino').dataset.armado; await avisos.desligar(doGrupo).catch(() => {}); avisar('Avisos desligados.'); return veSino(); }
  if (sino === 'negado') return avisar('Os avisos estão bloqueados. Libere as notificações deste site nas configurações do navegador.');
  if (sino === 'semsuporte') return avisar('Este navegador não recebe avisos. Abra o link no Chrome.');
  if (sino === 'falta' && !dono) return avisar('Os avisos ainda não foram ligados por quem cuida do site.'); if (sino === 'erro') return avisar('Sem conexão. Tente de novo.'); cartaSino();
};
// Convida uma vez só, depois que a lanterna da pessoa já está na água.
async function convida() {
  await veSino(); const k = 'vr-convite-' + sino; if (guarda.ler(k) || !eu || !(['desligado', 'instalar'].includes(sino) || sino === 'falta' && dono)) return;
  if (aba || document.querySelector('dialog[open]') || viajando || corpo.classList.contains('entrada')) return setTimeout(convida, 8000); guarda.por(k, 1); cartaSino();
}
const vaiPara = q => { if (dentro && q === 'viagem' && !viajando) return viajar(new Date().getMonth()); if (dentro && q === 'conversa' && !document.querySelector('dialog[open]')) painel('conversa'); };
navigator.serviceWorker?.addEventListener('message', e => vaiPara(e.data?.abre));
document.addEventListener('visibilitychange', () => { if (!document.hidden) avisos.limpa(); });
const doAviso = new URLSearchParams(location.search).get('aviso');
if (doAviso) { history.replaceState(null, '', location.pathname + location.hash); abertura.then(async () => { await espera(700); vaiPara(doAviso); }); }

function abreEstrela() { som.magia(); conta(); setTimeout(() => abrir($('dEstrela')), 380); }
const some = d => d.id === 'dBola' ? fechaBola() : d.id === 'dCarta' ? fechaEnvelope() : fechar(d);
document.querySelectorAll('dialog').forEach(d => { d.oncancel = e => { e.preventDefault(); some(d); }; d.onclick = e => { if (e.target === d || e.target.closest('.fecha') || e.target.className === 'veu') some(d); }; });
cena.aoTocar((o, q) => {
  if (o === 'ceu') return descer(); if (!dentro || corpo.classList.contains('entrada') || viajando || corpo.classList.contains('caindo')) return; if (aba && !eLargo()) return painel(null);
  if (o === 'bola') mostrar(q); if (o === 'presente') presente(q); if (o === 'estrela') abreEstrela(); if (o === 'vazia') { som.toque(); avisar(eu ? 'Essa ainda espera por alguém do time. Mande o convite!' : 'Essa pode ser a sua. Toque em “Soltar”.'); } if (o === 'agua') som.toque();
});

let falando = null, resta = 3;
cena.aCadaQuadro(dt => {
  const b = $('balao'); resta -= dt; const pode = dentro && !viajando && $('contagem').hidden && !corpo.classList.contains('entrada') && !document.querySelector('dialog[open]') && cena.pronta() && !(aba && !eLargo());
  if (falando) { const p = cena.posTela(falando); if (!p || resta < 0 || !pode) { b.classList.remove('ve'); falando = null; resta = 1.6; } else { const w = b.offsetWidth, x = Math.max(10, Math.min(innerWidth - w - 10, p.x - w / 2)); b.style.setProperty('--px', Math.max(18, Math.min(w - 18, p.x - x)) + 'px'); b.style.translate = `${x}px ${Math.max(eLargo() ? 84 : 112, p.y - p.r - 14 - b.offsetHeight)}px`; b.classList.add('ve'); } }
  else if (resta < 0 && pode) { const id = cena.daVez(Math.random() * 3 | 0) || cena.daVez(0), e = lanternas.get(id); if (e) { falando = id; resta = 5.5; b.hidden = false; b.replaceChildren(el('b', { textContent: e.nome }), el('span', { textContent: e.mensagem })); } else resta = 1; }
});

// ---------- contagem e virada ----------
// Meia-noite de São Luís e Belém (UTC-3), não a do aparelho.
const VIRA = Date.UTC(2027, 0, 1, 3); let ensaio = 0, disse = null, festejou = false;
function numero(n) { const c = $('contagem'); c.hidden = false; c.className = ''; c.replaceChildren(el('b', { textContent: n, className: 'n' })); som.tique(n === 1); cena.fogos(n > 5 ? 1 : 2); }
function vira(real) {
  festejou = true; const c = $('contagem'); c.className = 'feliz'; c.hidden = false; c.replaceChildren(el('b', { textContent: 'Feliz ano novo!' }), el('span', { textContent: 'São Luís e Belém, no mesmo barco' })); som.tique(1); som.magia(); cena.festa(real ? 90 : 26); cena.fogos(10);
  setTimeout(() => c.classList.add('vai-se'), 7000); setTimeout(() => { c.hidden = true; c.className = ''; }, 8000); if (!real) setTimeout(() => { if (Date.now() < VIRA) cena.virar(false); }, 28000);
}
async function abrePalco() { viajando && sair(); painel(null); await Promise.all(['dEstrela', 'dBola', 'dFotoGrande'].map(k => k === 'dBola' ? fechaBola() : fechar($(k)))); }
function conta() {
  const a = Date.now(), alvo = ensaio || VIRA, s = Math.ceil((alvo - a) / 1000), p = n => String(n).padStart(2, '0'), pode = dentro && cena.pronta() && !corpo.classList.contains('entrada');
  if (s <= 10 && s > 0 && s !== disse && pode) { if (disse === null || s === 10) abrePalco(); disse = s; numero(s); }
  if (s <= 0 && (ensaio || disse !== null)) { const real = !ensaio; ensaio = 0; disse = null; vira(real); }
  const r = Math.ceil((VIRA - a) / 1000), c = $('conta');
  if (r <= 0) { c.textContent = 'Feliz 2027!'; $('eTitulo').textContent = 'Feliz 2027!'; document.querySelector('.relogio').hidden = true; $('bEnsaio').textContent = 'Soltar os fogos de novo'; cena.virar(true); if (!festejou && pode && r > -172800) vira(true); return; }
  const d = Math.floor(r / 86400), H = Math.floor(r / 3600) % 24, M = Math.floor(r / 60) % 60; [['eD', d], ['eH', H], ['eM', M], ['eS', r % 60]].forEach(([k, v]) => rolar($(k), v)); $('eTitulo').textContent = d ? 'Falta pouco' : 'É hoje'; c.textContent = `2027 em ${d ? d + (d > 1 ? ' dias e ' : ' dia e ') : ''}${p(H)}:${p(M)}:${p(r % 60)}`;
}
$('bEnsaio').onclick = async () => { som.ligar(); await fechar($('dEstrela')); if (Date.now() >= VIRA) vira(true); else if (!ensaio) { ensaio = Date.now() + 10800; disse = null; } };

// ---------- carta para o futuro ----------
const ABRE = Date.UTC(2027, 11, 1, 3);
$('bFuturo').onclick = async () => {
  if (!eu) { await fechar($('dEstrela')); return formulario(false); }
  try {
    const r = await doGrupo('vr_carta', { p_texto: null }), b = $('bFuturo').getBoundingClientRect(), de = { x: b.left + b.width * .2, y: b.top + b.height / 2 }; await fechar($('dEstrela'));
    if (r.texto) return envelope({ de, titulo: 'Sua carta chegou', texto: r.texto, assina: 'de você, em 2026' });
    if (Date.now() >= ABRE) return avisar('Você não deixou uma carta guardada.');
    $('fuDiz').textContent = r.tem ? 'Você já tem uma carta guardada. Se escrever outra, ela troca a anterior.' : 'Ela fica fechada até 1º de dezembro de 2027. Só você vai poder abrir por aqui.'; $('fFuturo').querySelector('.erro').textContent = ''; abrir($('dEscreve'));
  } catch (e) { avisar(falar(e)); }
};
$('fFuturo').onsubmit = async e => {
  e.preventDefault(); const b = e.target.querySelector('.cheio'), t = $('futuro').value.trim(); if (!t) return; b.disabled = true;
  try { await doGrupo('vr_carta', { p_texto: t }); $('futuro').value = ''; await fechar($('dEscreve')); som.magia(); cena.presente(1, true); await espera(500); cena.presente(1, false); const p = cena.posPresente(1); cena.brilhar(p.x, p.y, 40); avisar('Carta guardada. Até dezembro de 2027!'); } catch (x) { e.target.querySelector('.erro').textContent = falar(x); } finally { b.disabled = false; }
};

// ---------- viagem pelos meses ----------
const CORES = ['#5fa8d3', '#f2a541', '#e3654a', '#6db58b', '#f0c24b', '#d9482b', '#4f86c6', '#e8a07a', '#8fc1a9', '#c77dba', '#f28c5b', '#ffd36b'], CHAMA = ['Como o ano começou?', 'Teve carnaval?', 'O que ficou de março?', 'Um dia de abril para lembrar?', 'O que maio trouxe?', 'Cadê a foto do São João?', 'E o meio do ano?', 'O que agosto guardou?', 'Quem lembra de setembro?', 'Teve Círio, teve encontro?', 'O que aconteceu em novembro?', 'Como o ano está terminando?'];
let arrastou = 0, mesV = 0, qualV = 0, trocaV = 0; const doMes = m => recados().filter(x => x.mes === m + 1);
$('rota').append(el('i'), ...MESES.map((n, i) => el('button', { type: 'button', ariaLabel: n, title: n, onclick: () => navega(i) }, el('span', { textContent: n[0] }))));
function viajar(m = 0) {
  if (viajando) return; painel(null); viajando = true; corpo.classList.add('viaja'); $('viagem').inert = false; mesV = m; qualV = 0; $('balao').classList.remove('ve'); cena.viagem(m / 11); ajeita(); som.magia(); bordo();
  $('barco').animate([{ transform: 'translateX(-90vw) rotate(-5deg)' }, { transform: 'none' }], { duration: calmo ? 1 : 2200, easing: 'cubic-bezier(.16,1,.3,1)' }); $('vFecha').focus({ preventScroll: true });
}
function sair() { if (!viajando) return; viajando = false; corpo.classList.remove('viaja'); $('viagem').inert = true; cena.viagem(null); clearInterval(trocaV); requestAnimationFrame(ajeita); }
function navega(m) {
  m = Math.max(0, Math.min(11, m)); if (m === mesV) return; const s = Math.sign(m - mesV); mesV = m; qualV = 0; cena.viagem(m / 11); som.revela();
  if (!calmo) $('barco').firstChild.animate([{ transform: 'none' }, { transform: `translate(${s * 7}%,-1.5%) rotate(${s * 4.5}deg)`, offset: .35 }, { transform: `translate(${s * -2}%,1%) rotate(${s * -2}deg)`, offset: .72 }, { transform: 'none' }], { duration: 1900, easing: 'cubic-bezier(.45,0,.3,1)' }); bordo();
}
let pintando = 0;
function vela(m) {
  const p = $('pano'), eu = ++pintando; p.dataset.m = m?.id || ''; const poe = novo => { if (eu !== pintando) return; const velhos = [...p.children]; p.append(novo); const q = calmo ? 1 : 900; novo.animate([{ opacity: 0, clipPath: 'circle(0% at 10% 90%)' }, { opacity: 1, clipPath: 'circle(150% at 10% 90%)' }], { duration: q, easing: 'cubic-bezier(.4,0,.2,1)' }); velhos.forEach(v => { v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: q * .8, fill: 'forwards' }); setTimeout(() => v.remove(), q * .8); }); };
  if (!m) { const t = CHAMA[mesV]; if (p.children.length === 1 && p.textContent === t) return; return poe(el('span', { textContent: t })); }
  midia(m.midia).then(abre).then(i => { i.alt = `Foto de ${nomeDe(m.autor)}`; poe(i); }).catch(() => {});
}
function bordo() {
  const f = doMes(mesV), n = MESES[mesV]; qualV = Math.min(qualV, Math.max(0, f.length - 1)); if ($('vMes').dataset.m !== n) { $('vMes').dataset.m = n; dizer($('vMes'), n); }
  $('viagem').style.setProperty('--mes', CORES[mesV]); $('rota').style.setProperty('--v', mesV / 11); [...$('rota').querySelectorAll('button')].forEach((b, i) => { b.ariaCurrent = i === mesV; b.classList.toggle('tem', doMes(i).length > 0); }); $('vAntes').disabled = mesV === 0; $('vDepois').disabled = mesV === 11;
  $('vBota').textContent = f.length ? `Mais uma de ${n.toLowerCase()}` : `Colocar uma foto de ${n.toLowerCase()}`; $('vFotos').replaceChildren(...(f.length > 1 ? f.map((m, i) => { const b = el('button', { type: 'button', ariaLabel: `Foto ${i + 1} de ${f.length}`, onclick: () => { qualV = i; mostraV(f); gira(f); } }, foto(m.midia, '')); return b; }) : [])); mostraV(f); gira(f);
}
function mostraV(f) { const m = f[qualV]; if ($('pano').dataset.m !== (m?.id || '') || !m) vela(m); $('vDiz').textContent = m ? `${nomeDe(m.autor)}${m.texto ? ': ' + m.texto : ''}` : 'Ninguém contou esse mês ainda. A primeira foto pode ser a sua.'; [...$('vFotos').children].forEach((b, i) => { b.ariaCurrent = i === qualV; if (i === qualV) $('vFotos').scrollTo({ left: b.offsetLeft - 120, behavior: 'smooth' }); }); }
function gira(f) { clearInterval(trocaV); if (f.length > 1 && !calmo) trocaV = setInterval(() => { if (document.querySelector('dialog[open]')) return; qualV = (qualV + 1) % f.length; mostraV(f); }, 5200); }
$('bViagem').onclick = () => viajar(0); $('vFecha').onclick = sair; $('vAntes').onclick = () => navega(mesV - 1); $('vDepois').onclick = () => navega(mesV + 1);
$('pano').onclick = () => { const m = doMes(mesV)[qualV]; m ? grande(m) : $('vBota').click(); };
$('vBota').onclick = () => { if (!eu) { sair(); return formulario(false); } $('fotoMes').click(); };
let anexoMes = null, mesDaFoto = 0;
$('fotoMes').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; mesDaFoto = mesV; try { anexoMes = await reduzir(a, 1400, 480000); $('mFoto').src = anexoMes; $('mTitulo').textContent = `${MESES[mesDaFoto]} de 2026`; $('fMes').querySelector('.erro').textContent = ''; abrir($('dMes')); } catch { avisar('Não deu para abrir essa foto. Tente uma em JPG ou PNG.'); } };
$('fMes').onsubmit = async e => {
  e.preventDefault(); const b = e.target.querySelector('.cheio'); if (b.disabled) return; b.disabled = true; b.textContent = 'Só um instante';
  try { await doGrupo('vr_momento', { p_mes: mesDaFoto + 1, p_texto: $('mTexto').value.trim(), p_midia: anexoMes }); $('mTexto').value = ''; anexoMes = null; await fechar($('dMes')); await novidades().catch(() => {}); await novidades().catch(() => {}); if (viajando && mesV === mesDaFoto) { qualV = doMes(mesV).length - 1; bordo(); } som.magia(); avisar(`Sua foto está na vela de ${MESES[mesDaFoto].toLowerCase()}.`); } catch (x) { e.target.querySelector('.erro').textContent = falar(x); } finally { b.disabled = false; b.textContent = 'Colocar na vela'; }
};
let passada = null; $('viagem').addEventListener('click', x => { if (performance.now() - arrastou < 400) { x.stopPropagation(); x.preventDefault(); } }, true); $('viagem').addEventListener('pointerdown', e => passada = e.target.closest('#vFotos') ? null : e.clientX); $('viagem').addEventListener('pointerup', e => { const d = passada == null ? 0 : e.clientX - passada; passada = null; if (Math.abs(d) > 55) { navega(mesV + (d < 0 ? 1 : -1)); arrastou = performance.now(); } });
addEventListener('keydown', e => { if (!viajando || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') navega(mesV + 1); if (e.key === 'ArrowLeft') navega(mesV - 1); if (e.key === 'Escape') sair(); });

conta(); setInterval(conta, 200); botoes(); previa(); ajeita(); comecar();
await document.fonts?.ready.catch(() => {}); await espera(150); corpo.classList.remove('espera'); if (doAviso) { descer(); cena.pular(); }
if (demo) abertura.then(() => avisar('Demonstração com um time de mentirinha. Nada aqui fica salvo.'));
