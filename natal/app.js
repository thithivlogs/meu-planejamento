import { criarCena, pintarBolinha, corDe } from './cena.js?v=3';
import { dizer, abrir, fechar, bolona, recolhe, envelope, fechaEnvelope, rolar, espera } from './magia.js?v=3';
import { missao, CAIXAS } from './missoes.js?v=2';
import * as avisos from './avisos.js?v=2';
import * as som from './som.js';

const $ = id => document.getElementById(id), cfg = window.APP_CONFIG || {}, corpo = document.body;
const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f.filter(x => x != null)); return e; };
const icone = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const guarda = { ler: k => { try { return localStorage.getItem(k); } catch { return null; } }, por: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const eLargo = () => innerWidth > 800;

let chave = guarda.ler('mm-chave'); const eraDaqui = !!guarda.ler('mm-palavra');
if (!chave) { chave = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); guarda.por('mm-chave', chave); }
let palavra = guarda.ler('mm-palavra') || '';
// O link de convite leva a palavra (#g=). O link de acesso, usado no iPhone, leva também a chave da pessoa (&c=).
const linkDe = minha => `${location.origin}${location.pathname}#g=${encodeURIComponent(palavra)}${minha ? '&c=' + chave : ''}`;
function doLink(h = location.hash) {
  const m = h.match(/#g=([^&]+)(?:&c=([0-9a-f]{48}))?$/); if (!m) return false; try { palavra = decodeURIComponent(m[1]); } catch { return false; }
  if (m[2] && !eraDaqui) { chave = m[2]; guarda.por('mm-chave', chave); } if (h === location.hash) history.replaceState(null, '', location.pathname + location.search); return true;
}
doLink();

const enfeites = new Map(), mensagens = new Map();
let rev = 0, eu = null, dono = false, dentro = false, editando = false, aba = null, lidas = +(guarda.ler('mm-lidas') || 0), primeira = true, meuNovo = null, atual = null;
const vivos = () => [...enfeites.values()].filter(e => !e.apagado), recados = () => [...mensagens.values()].filter(m => !m.apagado);

// ---------- banco ----------
const FALAS = {
  palavra_errada: 'Essa não é a palavra do grupo. Confira e tente de novo.', palavra_curta: 'Use pelo menos 6 letras.', ja_criado: 'O grupo já tem uma palavra. Peça o convite para quem criou.',
  arquivo_invalido: 'Não deu para usar esse arquivo. Tente outro.', arvore_cheia: 'A árvore está cheia: já são 120 bolinhas.', sem_bolinha: 'Pendure sua bolinha antes de conversar.',
  devagar: 'Muitas mensagens seguidas. Espere um minutinho.', nao_pode: 'Só quem criou pode apagar isso.', banco: 'O banco ainda não foi preparado.', rede: 'Sem conexão. Confira a internet e tente de novo.'
};
const falar = e => FALAS[e.message] || 'Algo não funcionou. Tente de novo.';
const demo = new URLSearchParams(location.search).has('previa') ? import('./previa.js?v=2') : null;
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
    const p = new Promise((ok, nao) => filaM.push(async () => { try { ok(URL.createObjectURL(emBlob(await rpc('mm_ver', { p_palavra: palavra, p_id: id })))); } catch (e) { midias.delete(id); nao(e); } finally { ativas--; puxa(); } }));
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
if (!cena) { $('tAbre').textContent = 'A árvore não carregou'; corpo.classList.remove('espera'); $('bAbre').lastElementChild.textContent = 'Tentar de novo'; $('bAbre').onclick = () => location.reload(); await new Promise(() => {}); }
// Diz à cena em que pedaço da tela a árvore deve caber.
function ajeita() {
  const p = { left: $('cartao').offsetLeft, top: $('cartao').offsetTop }, L = innerWidth, A = innerHeight, g = eLargo();
  if (corpo.classList.contains('caindo') || corpo.classList.contains('ceu')) cena.quadro(0, A * .1, L, A * .9);
  else if (corpo.classList.contains('entrada')) g ? cena.quadro(0, 70, p.left + 10, A - 34) : cena.quadro(0, 14, L, Math.max(150, p.top + 14));
  else if (aba) g ? cena.quadro(0, 86, L - 430, A - 92) : cena.quadro(0, 8, L, Math.max(120, A - $('painel').offsetHeight - 6));
  else cena.quadro(0, g ? 52 : 104, L, A - (g ? 88 : 92));
  $('barra').style.left = aba && g ? `calc(50% - 215px)` : '';
}
addEventListener('resize', ajeita); new ResizeObserver(ajeita).observe($('cartao'));

// ---------- abertura ----------
let abriu; const abertura = new Promise(ok => abriu = ok);
async function descer() {
  if (!cena.noCeu()) return; corpo.classList.replace('ceu', 'caindo'); som.ligar(); if (musicaOn) musica(true); som.queda(); setTimeout(() => $('bPula').hidden = !corpo.classList.contains('caindo'), 900);
  await cena.descer(); corpo.classList.remove('caindo'); $('bPula').hidden = true; abriu(); requestAnimationFrame(ajeita);
}
cena.aoPousar(() => som.magia()); $('bPula').onclick = () => cena.pular(); $('bAbre').onclick = descer;

function avisar(t) { const a = $('aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('ve'), 4200); }
function etapa(n) { document.querySelectorAll('#cartao section').forEach(s => s.hidden = s.dataset.e !== n); $('cartao').scrollTop = 0; corpo.classList.add('entrada'); requestAnimationFrame(ajeita); }

// ---------- novidades ----------
// Com o banco antigo, a missão viaja no começo do texto. Aqui ela volta para o lugar.
function separa(m) { if (m.missao || !m.texto?.startsWith('🎁 ')) return; const [q, ...r] = m.texto.slice(3).split('\n'); if (!r.length) return; m.missao = q; m.texto = r.join('\n'); m.presente = { foto: 0, texto: 1, audio: 2 }[m.tipo]; }
let puxando = null;
function novidades() { return puxando ||= puxarNovas().finally(() => puxando = null); }
async function puxarNovas() {
  let d; const chegaram = [];
  do {
    d = await doGrupo('mm_novidades', { p_desde: rev }); rev = d.rev; eu = d.eu; dono = d.dono;
    for (const e of d.enfeites) { const v = enfeites.get(e.id); if (v && JSON.stringify(v) === JSON.stringify(e)) continue; enfeites.set(e.id, e); chegaram.push(e); }
    for (const m of d.mensagens) { separa(m); mensagens.set(m.id, m); }
    desenha(d.mensagens, chegaram.length > 0);
  } while (d.mais);
  const novas = !primeira && d.mensagens.filter(m => !m.apagado && m.autor !== eu);
  if (novas?.length) { som.chegou(); const m = novas.at(-1), q = nomeDe(m.autor); if (dentro && (aba !== 'conversa' || m.missao)) avisar(m.missao ? `${q} cumpriu uma missão!` : m.tipo === 'foto' ? `${q} mandou uma foto` : m.tipo === 'audio' ? `${q} mandou um áudio` : `${q}: ${m.texto.length > 70 ? m.texto.slice(0, 68) + '…' : m.texto}`); }
  for (const e of chegaram) {
    if (e.apagado) { cena.tirar(e.id); continue; }
    const novo = !cena.tem(e.id) && !primeira;
    midia(e.foto).then(abre).then(i => { const a = enfeites.get(e.id); if (a.apagado || a.foto !== e.foto) return; const voa = novo && dentro, minha = e.id === meuNovo; cena.por(e.id, i, voa, minha ? origem : null).then(() => { if (!voa) return; som.magia(); avisar(minha ? 'Sua bolinha está na árvore!' : `${e.nome} acabou de pendurar a bolinha!`); if (minha) { cena.nevasca(); setTimeout(convida, 4500); } }); }).catch(() => {});
  }
  primeira = false; $('bMinha').lastElementChild.textContent = eu ? 'Minha bolinha' : 'Pendurar'; $('bMinha').querySelector('use').setAttribute('href', eu ? '#i-bola' : '#i-mais'); $('bPrecisa').hidden = !!eu; $('escrever').hidden = !eu || !!grav; conta();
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
const nomeDe = id => enfeites.get(id)?.nome || 'Alguém';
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
function linha(m, ant) {
  const meu = m.autor === eu, e = enfeites.get(m.autor), ini = !ant || ant.autor !== m.autor || dataDe(m) - dataDe(ant) > 6e5 || dia(dataDe(m)) !== dia(dataDe(ant));
  const f = el('div', { className: 'fala' }); if (!meu && ini) f.append(el('b', { textContent: nomeDe(m.autor) }));
  if (m.missao) f.append(el('p', { className: 'missao' }, icone('presente'), el('span', { textContent: m.missao })));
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
async function apagar(oque, id) { try { await doGrupo('mm_apagar', { p_oque: oque, p_id: id }); await novidades(); await novidades(); avisar('Apagado.'); } catch (e) { avisar(falar(e)); } }

const vazio = (t, s) => el('div', { className: 'vazio' }, el('b', { textContent: t }), s);
function desenha(novas, mudouGente) {
  const L = $('lista'), perto = L.scrollHeight - L.scrollTop - L.clientHeight < 140, todas = recados(), fila = novas.filter(m => !m.apagado);
  const soNovas = !mudouGente && !primeira && !novas.some(m => m.apagado) && L.querySelector('.msg');
  if (soNovas) { for (const m of fila) { if (L.querySelector(`[data-id="${m.id}"]`)) continue; const a = todas[todas.indexOf(m) - 1]; if (a && dia(dataDe(a)) !== dia(dataDe(m))) L.append(el('div', { className: 'dia', textContent: dia(dataDe(m)) })); L.append(linha(m, a)); } }
  else if (novas.length || mudouGente || primeira) { const n = [], topo = L.scrollTop; let a = null; for (const m of todas) { if (!a || dia(dataDe(a)) !== dia(dataDe(m))) n.push(el('div', { className: 'dia', textContent: dia(dataDe(m)) })); n.push(linha(m, a)); a = m; } L.replaceChildren(...(n.length ? n : [vazio('Quem começa?', 'Mande um oi, uma foto da ceia ou um áudio para o grupo.')])); L.scrollTop = topo; }
  if (novas.length && (perto || fila.some(m => m.autor === eu))) L.scrollTop = L.scrollHeight;
  if (novas.some(m => m.tipo === 'foto') || mudouGente || primeira) { const f = todas.filter(m => m.tipo === 'foto').reverse(); $('grade').replaceChildren(...(f.length ? f.map(m => el('button', { type: 'button', className: 'momento', onclick: () => grande(m) }, foto(m.midia, `Foto de ${nomeDe(m.autor)}`), el('b', { textContent: nomeDe(m.autor) }), m.texto && el('span', { textContent: m.texto }))) : [vazio('Nossos momentos', 'As fotos que vocês mandarem na conversa aparecem aqui.')])); }
  if (mudouGente || primeira || novas.some(m => m.missao || m.apagado)) { const v = vivos(), q = id => { const n = recados().filter(m => m.missao && m.autor === id).length; return n ? el('small', { textContent: n > 1 ? `${n} missões cumpridas` : '1 missão cumprida' }) : null; }; $('mural').replaceChildren(...(v.length ? v.map(e => el('button', { type: 'button', className: 'rec', onclick: () => mostrar(e.id) }, foto(e.foto, ''), el('div', {}, el('b', { textContent: e.nome }), el('span', { textContent: e.mensagem }), q(e.id)))) : [vazio('Árvore esperando', 'Os recados das bolinhas aparecem aqui.')])); }
  marca();
}
function marca() {
  const L = recados(), u = L.reduce((a, m) => Math.max(a, +dataDe(m)), 0); if (aba === 'conversa' && !document.hidden) { lidas = Math.max(lidas, u); guarda.por('mm-lidas', lidas); }
  const n = L.filter(m => m.autor !== eu && +dataDe(m) > lidas).length; $('novas').hidden = !n; $('novas').textContent = n > 99 ? '99+' : n; document.title = (n && dentro ? `(${n}) ` : '') + 'Natal dos Mais Mais';
}
function painel(q) {
  aba = q; corpo.classList.toggle('painel', !!q); $('painel').inert = !q; ajeita(); if (!q) return; cena.desfocar();
  document.querySelectorAll('.rola').forEach(p => p.hidden = p.dataset.p !== q); document.querySelectorAll('.abas [data-aba]').forEach(b => b.ariaSelected = b.dataset.aba === q); $('fChat').hidden = q !== 'conversa';
  if (q === 'conversa') $('lista').scrollTop = 1e9; marca();
}
document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => painel(aba === b.dataset.aba && b.closest('#barra') ? null : b.dataset.aba));
$('bFecha').onclick = () => painel(null);
addEventListener('keydown', e => { if (e.key === 'Escape' && aba && !document.querySelector('dialog[open]')) painel(null); });
function grande(m) { const d = $('dFotoGrande'), i = d.querySelector('img'); i.removeAttribute('src'); i.alt = `Foto de ${nomeDe(m.autor)}`; midia(m.midia).then(u => i.src = u).catch(e => avisar(falar(e))); d.querySelector('p').textContent = nomeDe(m.autor) + (m.texto ? `: ${m.texto}` : ''); abrir(d); }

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
function miraMissao(s) { alvo = s; $('alvo').hidden = !s; if (s) $('alvoTxt').textContent = s.texto; campo.placeholder = s?.tipo === 'texto' ? 'Sua resposta' : 'Escreva para o grupo'; }
$('bSoltaAlvo').onclick = () => miraMissao(null);
async function mandar(d) {
  const s = alvo?.tipo === d.p_tipo ? alvo : null, tudo = { p_texto: '', p_midia: null, p_segundos: 0, ...d };
  if (s) try { await doGrupo('mm_missao', { ...tudo, p_missao: s.texto, p_presente: s.i }); } catch (e) { if (e.message !== 'banco') throw e; await doGrupo('mm_enviar', { ...tudo, p_texto: `🎁 ${s.texto}\n${tudo.p_texto}`.slice(0, 1000) }); }
  else await doGrupo('mm_enviar', tudo);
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

// ---------- formulário da bolinha ----------
const rec = { img: null, x: 0, y: 0, z: 1, nova: false }, LADO = 480, gR = $('recorte').getContext('2d');
function recorta() {
  if (!rec.img) return null; const c = el('canvas', { width: LADO, height: LADO }), i = rec.img, w = i.naturalWidth, h = i.naturalHeight, k = LADO / Math.min(w, h) * rec.z, W = w * k, H = h * k;
  rec.x = Math.max(-(W - LADO) / 2, Math.min((W - LADO) / 2, rec.x)); rec.y = Math.max(-(H - LADO) / 2, Math.min((H - LADO) / 2, rec.y));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, LADO, LADO); g.drawImage(i, (LADO - W) / 2 + rec.x, (LADO - H) / 2 + rec.y, W, H); return c;
}
let origem = null, abrindo = 0; const corPrevia = () => eu && editando ? corDe(eu) : 0, previa = () => pintarBolinha(gR, recorta(), corPrevia(), 768);
function revela() { const eu = ++abrindo, t0 = performance.now(), f = recorta(); (function p(t) { if (eu !== abrindo) return; const k = Math.min(1, Math.max(0, (t - t0) / 1200)); pintarBolinha(gR, f, corPrevia(), 768, k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(p); })(t0); }
$('arquivo').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { rec.img = await abre(URL.createObjectURL(a)); Object.assign(rec, { x: 0, y: 0, z: 1, nova: true }); $('zoom').value = 1; $('ajuste').hidden = false; $('tFoto').textContent = 'Trocar foto'; $('fBola').querySelector('.erro').textContent = ''; revela(); } catch { $('fBola').querySelector('.erro').textContent = 'Não deu para abrir essa foto. Tente uma em JPG ou PNG.'; } };
$('zoom').oninput = e => { abrindo++; rec.z = +e.target.value; rec.nova = true; previa(); };
let pega = null; const cv = $('recorte');
cv.onpointerdown = e => { if (!rec.img) return $('arquivo').click(); pega = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!pega) return; const k = LADO / (cv.clientWidth * .67); rec.x += (e.clientX - pega[0]) * k; rec.y += (e.clientY - pega[1]) * k; pega = [e.clientX, e.clientY]; rec.nova = true; abrindo++; previa(); };
cv.onpointerup = cv.onpointercancel = () => pega = null;
async function formulario(edita) {
  editando = edita; painel(null); $('tForma').textContent = edita ? 'Sua bolinha' : 'Pendure sua bolinha'; $('bPendurar').textContent = edita ? 'Salvar' : 'Pendurar na árvore'; $('bEspiar').textContent = dentro ? 'Voltar para a árvore' : 'Só dar uma olhada'; $('fBola').querySelector('.erro').textContent = '';
  if (edita) { const e = enfeites.get(eu); $('nome').value = e.nome; $('recado').value = e.mensagem; try { rec.img = await abre(await midia(e.foto)); Object.assign(rec, { x: 0, y: 0, z: 1, nova: false }); $('zoom').value = 1; $('ajuste').hidden = false; $('tFoto').textContent = 'Trocar foto'; } catch {} }
  previa(); etapa('forma');
}
$('fBola').onsubmit = async e => {
  e.preventDefault(); const erro = e.target.querySelector('.erro'), b = $('bPendurar'); erro.textContent = ''; if (!rec.img && !editando) { erro.textContent = 'Escolha uma foto para a sua bolinha.'; return; }
  const n = $('nome').value.trim(), m = $('recado').value.trim(); if (!n || !m) { erro.textContent = 'Preencha seu nome e um recado.'; return; }
  som.ligar(); b.disabled = true; const txt = b.textContent; b.textContent = 'Só um instante';
  try {
    const f = !editando || rec.nova ? recorta()?.toDataURL('image/jpeg', .84) : null, r = await doGrupo('mm_enfeitar', { p_nome: n, p_mensagem: m, p_foto: f || null });
    if (!editando) { meuNovo = r.id; resta = 7; const b = cv.getBoundingClientRect(); origem = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * .4 }; } entrar(); await novidades(); await novidades(); if (editando) avisar('Bolinha atualizada.');
    editando = false; e.target.reset(); rec.img = null; $('ajuste').hidden = true; $('tFoto').textContent = 'Escolher foto';
  } catch (x) { erro.textContent = falar(x); } finally { b.disabled = false; b.textContent = txt; }
};
$('bEspiar').onclick = () => { som.ligar(); entrar(); };

// ---------- entrada ----------
let musicaOn = guarda.ler('mm-som') !== '0';
function musica(v) { musicaOn = v; som.musicaLigada(v); $('bSom').ariaPressed = v; $('bSom').querySelector('use').setAttribute('href', v ? '#i-som' : '#i-mudo'); $('bSom').ariaLabel = v ? 'Desligar a música' : 'Ligar a música'; guarda.por('mm-som', v ? '1' : '0'); }
function entrar() { corpo.classList.remove('entrada'); if (!dentro) dentro = true; ajeita(); conta(); }
 $('bSom').onclick = () => musica($('bSom').ariaPressed !== 'true'); $('bNeve').onclick = () => { som.ligar(); som.magia(); cena.nevasca(); };
$('bMinha').onclick = () => { if (!eu) return formulario(false); painel(null); mostrar(eu); };
$('bConvite').onclick = async () => {
  if (!palavra || !rev && primeira) return avisar('Entre no grupo primeiro.'); const url = `${location.origin}${location.pathname}#g=${encodeURIComponent(palavra)}`, text = 'Vem pendurar sua foto na árvore do Natal dos Mais Mais!';
  if (navigator.share && !eLargo()) try { return await navigator.share({ title: 'Natal dos Mais Mais', text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); avisar('Convite copiado. Cole no grupo.'); } catch { avisar(url); }
};
async function comecar() {
  etapa('carregando');
  try {
    if (!palavra && !demo) return etapa((await rpc('mm_estado')).criado ? 'palavra' : 'criar');
    await novidades(); if (!demo) guarda.por('mm-palavra', palavra);
    setTimeout(veSino, 0); if (eu) { const n = vivos().length; await abertura; entrar(); setTimeout(convida, 6000); avisar(n === 1 ? `Que bom te ver, ${enfeites.get(eu).nome}! Chame o resto do grupo.` : `Que bom te ver, ${enfeites.get(eu).nome}! A árvore já tem ${n} bolinhas.`); } else formulario(false);
  } catch (e) {
    if (e.message === 'palavra_errada') { try { if (!(await rpc('mm_estado')).criado) return etapa('criar'); } catch {} etapa('palavra'); $('fPalavra').querySelector('.erro').textContent = falar(e); }
    else if (e.message === 'banco') etapa('banco'); else { $('falhaTxt').textContent = falar(e); etapa('falha'); }
  }
}
$('bDeNovo').onclick = $('bJaFiz').onclick = comecar;
$('fPalavra').onsubmit = e => { e.preventDefault(); e.target.querySelector('.erro').textContent = ''; const v = $('palavra').value.trim(); if (!(v.includes('#g=') && doLink(v.slice(v.indexOf('#g='))))) palavra = v; comecar(); };
$('fCriar').onsubmit = async e => { e.preventDefault(); const v = $('novaPalavra').value.trim(); try { await rpc('mm_criar', { p_palavra: v, p_chave: chave }); palavra = v; comecar(); } catch (x) { e.target.querySelector('.erro').textContent = falar(x); } };
$('aSql').href = `https://supabase.com/dashboard/project/${new URL(cfg.supabaseUrl).hostname.split('.')[0]}/sql/new`;
const sql = fetch('banco.sql?v=2').then(r => r.ok ? r.text() : '').catch(() => '');
$('bCopiaSql').onclick = async () => { try { const t = await sql; if (!t) throw 0; await navigator.clipboard.writeText(t); avisar('Código copiado.'); } catch { avisar('Não deu para copiar. O código está no arquivo natal/banco.sql.'); } };
addEventListener('hashchange', () => { if (doLink()) { if (!demo) guarda.por('mm-palavra', palavra); location.reload(); } });

// ---------- bolinha de perto ----------
function mostrar(id, lado = 0) {
  const e = enfeites.get(id), d = $('dBola'), v = vivos(); if (!e || e.apagado || d.classList.contains('sai')) return; atual = id; if (aba) painel(null); som.toque(); $('balao').classList.remove('ve');
  const de = cena.posTela(id), so = v.length < 2; cena.focar(id); abrir(d); clearTimeout(mostrar.t); mostrar.t = setTimeout(() => som.revela(), 850);
  bolona($('palco'), e, midia(e.foto).then(abre), lado ? null : de || { x: innerWidth / 2, y: innerHeight, r: 20 }, lado);
  $('dNome').textContent = e.nome; $('dNome').style.animation = 'none'; $('dNome').offsetWidth; $('dNome').style.animation = ''; dizer($('dMsg'), e.mensagem, lado ? 500 : 750); $('dData').textContent = `Pendurada em ${new Date(e.criado).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`;
  $('dConta').textContent = `${v.findIndex(x => x.id === id) + 1} de ${v.length}`; $('dEdita').hidden = id !== eu; $('dApaga').hidden = id !== eu && !dono; $('dAntes').style.visibility = $('dDepois').style.visibility = so ? 'hidden' : ''; desarma();
}
const desarma = () => { delete $('dApaga').dataset.armado; $('dApaga').textContent = 'Apagar'; };
const vizinha = s => { const v = vivos(), i = v.findIndex(e => e.id === atual); if (v.length > 1) mostrar(v[(i + s + v.length) % v.length].id, s); };
async function fechaBola() { const d = $('dBola'); if (!d.open || d.classList.contains('sai')) return; const p = atual && cena.posTela(atual); clearTimeout(mostrar.t); cena.desfocar(); recolhe(p); await fechar(d); }
$('dAntes').onclick = () => vizinha(-1); $('dDepois').onclick = () => vizinha(1);
$('dEdita').onclick = async () => { await fechaBola(); formulario(true); }; $('dApaga').onclick = async e => { const id = atual; if (e.target.dataset.armado) { await fechaBola(); return apagar('enfeite', id); } e.target.dataset.armado = 1; e.target.textContent = 'Apagar mesmo?'; };
$('dBola').onclose = () => { atual = null; desarma(); };
let dedo = null; $('dBola').addEventListener('pointerdown', e => dedo = e.clientX); $('dBola').addEventListener('pointerup', e => { const d = dedo == null ? 0 : e.clientX - dedo; dedo = null; if (Math.abs(d) > 55) vizinha(d < 0 ? 1 : -1); });
$('dBola').addEventListener('keydown', e => { if (e.key === 'ArrowRight') vizinha(1); if (e.key === 'ArrowLeft') vizinha(-1); });

// ---------- presentes e estrela ----------
const puladas = JSON.parse(guarda.ler('mm-pula') || '[0,0,0]'), pula = i => { puladas[i]++; guarda.por('mm-pula', JSON.stringify(puladas)); };
function sorteia(i) { const f = recados().filter(m => m.missao && m.presente === i && m.autor === eu).length; return missao(i, eu || 'visita', f + puladas[i], f, vivos().filter(e => e.id !== eu).map(e => e.nome)); }
function presente(i) {
  if ($('dCarta').open) return; cena.presente(i, true); som.magia(); const s = sorteia(i), de = cena.posPresente(i); let outra = false;
  setTimeout(() => envelope({ de, ...s, aoFechar: () => { cena.presente(i, false); if (outra) setTimeout(() => presente(i), 450); }, outra: () => { outra = true; pula(i); }, acao: async () => {
    if (!eu) return formulario(false); miraMissao(s); painel('conversa'); if (s.tipo === 'texto') campo.focus(); else { const b = s.tipo === 'foto' ? document.querySelector('label[for=fotoChat]') : $('bGrava'); b.classList.add('chama'); setTimeout(() => b.classList.remove('chama'), 5000); }
  } }), 420);
}
// Missão cumprida: volta para a árvore e o presente se abre com a próxima.
async function cumpriu(i) {
  som.magia(); avisar('Missão cumprida! Chegou outra no presente.'); await espera(1500); if (campo.value.trim() || anexo || grav) return; painel(null); await espera(900); if (document.querySelector('dialog[open]')) return;
  cena.presente(i, true); const p = cena.posPresente(i); cena.brilhar(p.x, p.y, 50); som.revela(); await espera(1100); if (!$('dCarta').open) cena.presente(i, false);
}

// ---------- avisos no celular ----------
let sino = 'erro';
const dadosSW = () => ({ url: cfg.supabaseUrl, anon: cfg.supabaseAnonKey, palavra, chave });
async function veSino() {
  sino = demo ? 'demo' : await avisos.estado(() => rpc('mm_push', { p_palavra: palavra })).catch(() => 'erro'); $('bSino').ariaPressed = sino === 'ligado'; $('bSino').classList.toggle('pede', ['desligado', 'instalar'].includes(sino) || sino === 'falta' && dono);
  if (sino === 'ligado') avisos.ligar(doGrupo, dadosSW()).catch(() => {}); if (!document.hidden) avisos.limpa();
}
const meio = () => ({ x: innerWidth / 2, y: innerHeight * .9 });
async function ligaSino() { try { const ok = await avisos.ligar(doGrupo, dadosSW()); avisar(ok ? 'Avisos ligados! Vou te chamar quando tiver novidade.' : 'Você não liberou os avisos. Dá para mudar tocando no sino.'); } catch (e) { console.error(e); avisar('Não deu para ligar os avisos neste aparelho.'); } veSino(); }
function cartaSino() {
  if (sino === 'falta' && dono) return envelope({ de: meio(), titulo: 'Falta um passo', texto: 'Para ligar os avisos e guardar as missões, rode de novo o código do banco. Nada do que já está na árvore se perde.', assina: 'só você precisa fazer isso', botao: 'Copiar e abrir o Supabase', ja: () => { $('bCopiaSql').onclick(); setTimeout(() => open($('aSql').href, '_blank', 'noopener'), 300); } });
  if (sino === 'instalar') { history.replaceState(null, '', linkDe(true)); return envelope({ de: meio(), titulo: 'Avisos no iPhone', texto: '1. Abra este site no Safari.\n2. Toque em Compartilhar.\n3. Escolha “Adicionar à Tela de Início”.\n4. Abra pelo ícone novo e toque no sino.', assina: 'se ele pedir a palavra, cole o seu acesso', botao: 'Copiar meu acesso', ja: () => navigator.clipboard?.writeText(linkDe(true)).then(() => avisar('Acesso copiado. Ele é só seu, não mande para ninguém.'), () => {}), aoFechar: () => history.replaceState(null, '', location.pathname + location.search) }); }
  envelope({ de: meio(), titulo: 'Não perca nada', texto: 'Quer um aviso no celular quando alguém mandar mensagem, cumprir uma missão ou pendurar a bolinha?', assina: 'dá para desligar quando quiser', botao: 'Ativar avisos', ja: ligaSino });
}
$('bSino').onclick = async () => {
  if (sino === 'demo') return avisar('Na demonstração os avisos ficam desligados.'); if (sino === 'erro') await veSino();
  if (sino === 'ligado') { if (!$('bSino').dataset.armado) { $('bSino').dataset.armado = 1; setTimeout(() => delete $('bSino').dataset.armado, 4000); return avisar('Os avisos estão ligados. Toque de novo para desligar.'); } delete $('bSino').dataset.armado; await avisos.desligar(doGrupo).catch(() => {}); avisar('Avisos desligados.'); return veSino(); }
  if (sino === 'negado') return avisar('Os avisos estão bloqueados. Libere as notificações deste site nas configurações do navegador.');
  if (sino === 'semsuporte') return avisar('Este navegador não recebe avisos. Abra o link no Chrome.');
  if (sino === 'falta' && !dono) return avisar('Os avisos ainda não foram ligados por quem cuida do site.'); if (sino === 'erro') return avisar('Sem conexão. Tente de novo.'); cartaSino();
};
// Convida uma vez só, depois que a pessoa já está na árvore.
async function convida() {
  await veSino(); const k = 'mm-convite-' + sino; if (guarda.ler(k) || !eu || !(['desligado', 'instalar'].includes(sino) || sino === 'falta' && dono)) return;
  if (aba || document.querySelector('dialog[open]') || corpo.classList.contains('entrada')) return setTimeout(convida, 8000); guarda.por(k, 1); cartaSino();
}
const vaiPara = q => { if (dentro && q === 'conversa' && !document.querySelector('dialog[open]')) painel('conversa'); };
navigator.serviceWorker?.addEventListener('message', e => vaiPara(e.data?.abre));
document.addEventListener('visibilitychange', () => { if (!document.hidden) avisos.limpa(); });
const doAviso = new URLSearchParams(location.search).get('aviso');
if (doAviso) { history.replaceState(null, '', location.pathname + location.hash); abertura.then(async () => { await espera(700); vaiPara(doAviso); }); }

function abreEstrela() { som.magia(); conta(); setTimeout(() => abrir($('dEstrela')), 380); }
$('bLuva').onclick = async () => {
  const r = $('bLuva').getBoundingClientRect(), n = vivos().map(e => e.nome), lista = n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n.at(-1) : n[0]; await fechar($('dEstrela'));
  envelope({ de: { x: r.left + r.width * .3, y: r.top + r.height / 2 }, titulo: 'Papai Noel mandou avisar', texto: lista ? `Conferi a lista duas vezes. Este ano ${n.length > 1 ? 'se comportaram' : 'se comportou'}, mais ou menos: ${lista}. O presente de vocês já chegou, é ter esse grupo.` : 'A lista dos Mais Mais ainda está em branco. Pendure a primeira bolinha!', assina: 'com carinho, P. Noel' });
};
const some = d => d.id === 'dBola' ? fechaBola() : d.id === 'dCarta' ? fechaEnvelope() : fechar(d);
document.querySelectorAll('dialog').forEach(d => { d.oncancel = e => { e.preventDefault(); some(d); }; d.onclick = e => { if (e.target === d || e.target.closest('.fecha') || e.target.className === 'veu') some(d); }; });
cena.aoTocar((o, q) => {
  if (o === 'ceu') return descer(); if (!dentro || corpo.classList.contains('entrada') || corpo.classList.contains('caindo')) return; if (aba && !eLargo()) return painel(null);
  if (o === 'bola') mostrar(q); if (o === 'presente') presente(q); if (o === 'estrela') abreEstrela(); if (o === 'vazia') { som.toque(); avisar(eu ? 'Essa ainda espera por alguém. Convide mais um amigo!' : 'Essa bolinha pode ser a sua. Toque em Pendurar.'); } if (o === 'vale') som.toque();
});

let falando = null, resta = 3;
cena.aCadaQuadro(dt => {
  const b = $('balao'); resta -= dt; const pode = dentro && !corpo.classList.contains('entrada') && !document.querySelector('dialog[open]') && cena.pronta() && !(aba && !eLargo());
  if (falando) { const p = cena.posTela(falando); if (!p || resta < 0 || !pode) { b.classList.remove('ve'); falando = null; resta = 1.6; } else { const w = b.offsetWidth, x = Math.max(10, Math.min(innerWidth - w - 10, p.x - w / 2)); b.style.setProperty('--px', Math.max(18, Math.min(w - 18, p.x - x)) + 'px'); b.style.translate = `${x}px ${Math.max(eLargo() ? 84 : 112, p.y - p.r * 1.3 - 14 - b.offsetHeight)}px`; b.classList.add('ve'); } }
  else if (resta < 0 && pode) { const id = cena.daVez(Math.random() * 3 | 0) || cena.daVez(0), e = enfeites.get(id); if (e) { falando = id; resta = 5.5; b.hidden = false; b.replaceChildren(el('b', { textContent: e.nome }), el('span', { textContent: e.mensagem })); } else resta = 1; }
});

let festejou = false;
function conta() {
  const a = new Date(), y = a.getFullYear(), alvo = new Date(y, 11, 25), c = $('conta'); if (a.getMonth() === 11 && a.getDate() >= 25) { c.textContent = a.getDate() === 25 ? 'Feliz Natal, Mais Mais!' : 'Boas festas, Mais Mais!'; $('eTitulo').textContent = c.textContent; document.querySelector('.relogio').hidden = true; if (a.getDate() === 25 && dentro && cena.pronta() && !festejou) { festejou = true; cena.festa(); som.magia(); } return; }
  const s = Math.floor((alvo - a) / 1000), d = Math.floor(s / 86400), p = n => String(n).padStart(2, '0'); [['eD', d], ['eH', Math.floor(s / 3600) % 24], ['eM', Math.floor(s / 60) % 60], ['eS', s % 60]].forEach(([k, v]) => rolar($(k), v)); $('eTitulo').textContent = d ? 'Falta pouco' : 'É logo mais'; c.textContent = `Natal em ${d ? d + (d > 1 ? ' dias e ' : ' dia e ') : ''}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
conta(); setInterval(conta, 1000); botoes(); ajeita(); comecar();
await document.fonts?.ready.catch(() => {}); await espera(150); corpo.classList.remove('espera'); if (doAviso) { descer(); cena.pular(); }
if (demo) avisar('Demonstração com amigos de mentirinha. Nada aqui fica salvo.');
