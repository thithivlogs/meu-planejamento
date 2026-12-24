// O que acontece por cima da cena: a lanterna de perto, as cartas das garrafas e a contagem.
import { pintarLanterna, tipoDe } from './cena.js?v=1';
const $ = id => document.getElementById(id), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const anima = (e, q, o) => e.animate(q, { fill: 'both', easing: 'cubic-bezier(.22,1,.36,1)', ...o, duration: calmo ? 1 : o.duration, delay: calmo ? 0 : o.delay || 0 });
export const espera = ms => new Promise(ok => setTimeout(ok, calmo ? 0 : ms));

// Texto que nasce palavra por palavra.
export function dizer(alvo, texto, atraso = 0) {
  const p = texto.split(/(\s+)/), n = p.filter(x => x.trim()).length, passo = Math.min(75, 1900 / Math.max(1, n)); let i = 0;
  alvo.replaceChildren(...p.map(x => { if (!x.trim()) return document.createTextNode(x); const s = el('span', 'pal'), d = el('span', '', x); d.style.animationDelay = `${atraso + i++ * passo}ms`; s.append(d); return s; }));
}
export const abrir = d => { if (!d.open) { d.showModal(); d.focus({ preventScroll: true }); } };
export function fechar(d) { if (!d.open || d.classList.contains('sai')) return Promise.resolve(); d.classList.add('sai'); return espera(420).then(() => { d.classList.remove('sai'); d.close(); }); }

// ---------- lanterna de perto ----------
let vez = 0, atualB = null;
function balanca(e, lado = 1) { anima(e, [6, -4, 2.6, -1.5, .8, 0].map(a => ({ rotate: `${a * lado}deg`, easing: 'ease-in-out' })), { duration: 3000 }); }
export function bolona(palco, p, img, de, lado) {
  const eu = ++vez, b = el('div', 'bolona'), g = el('div', 'gira'), c = el('canvas'), e = el('canvas', 'reflexo'), L = 640, tipo = tipoDe(p.cidade), velha = atualB; c.width = c.height = e.width = e.height = L; g.append(el('i', 'halo'), c, e); b.append(g); atualB = b; palco.append(b);
  const q = c.getContext('2d'), qe = e.getContext('2d'), pinta = (f, k, luz) => { pintarLanterna(q, f, tipo, L, k, luz); qe.clearRect(0, 0, L, L); qe.drawImage(c, 0, 0); }; pinta(null, 0, .25);
  const larg = palco.clientWidth, foto = Promise.resolve(img).catch(() => null);
  if (velha && lado) { const fora = innerWidth / 2 + larg / 2; anima(velha, [{ transform: 'none' }, { transform: `translate(${-lado * fora}px,3%) rotate(${-lado * 5}deg)` }], { duration: 1000, easing: 'cubic-bezier(.5,0,.4,1)' }); setTimeout(() => velha.remove(), 1020); anima(b, [{ transform: `translate(${lado * fora}px,3%) rotate(${lado * 5}deg)` }, { transform: 'none' }], { duration: 1200, easing: 'cubic-bezier(.25,.1,.2,1)' }); setTimeout(() => balanca(g, lado), calmo ? 0 : 800); }
  else { velha?.remove(); const r = palco.getBoundingClientRect(); if (de) anima(b, [{ transform: `translate(${de.x - r.left - r.width / 2}px,${de.y - r.top - r.height / 2}px) scale(${de.r * 2 / r.width})` }, { transform: 'none' }], { duration: 1050 }); setTimeout(() => balanca(g), calmo ? 0 : 500); }
  Promise.all([foto, espera(lado ? 760 : 620)]).then(([i]) => { const t0 = performance.now(), D = calmo ? 1 : 1500; (function passo(t) { if (eu !== vez) return; const k = Math.min(1, Math.max(0, (t - t0) / D)), s = k * k * (3 - 2 * k); pinta(i, s, .25 + .75 * Math.min(1, s * 1.8)); b.style.setProperty('--luz', s); if (k < 1) requestAnimationFrame(passo); })(t0); });
}
export function recolhe(para) { const b = atualB; atualB = null; vez++; if (!b) return; const r = b.parentNode.getBoundingClientRect(); anima(b, [{ transform: 'none', opacity: 1 }, { transform: para ? `translate(${para.x - r.left - r.width / 2}px,${para.y - r.top - r.height / 2}px) scale(${para.r * 2 / r.width})` : 'scale(.3)', opacity: para ? 1 : 0 }], { duration: 480, easing: 'cubic-bezier(.5,0,.3,1)' }); setTimeout(() => b.remove(), 500); }

// ---------- garrafa com carta ----------
// A garrafa sai da água, vira, e o papel se desenrola dela. Ao fechar, tudo volta.
let guardaEnv = null;
const voo = (v, p) => { const r = v.getBoundingClientRect(); return `translate(${p.x - r.left - r.width / 2}px,${p.y - r.top - r.height / 2}px) scale(.2) rotate(0deg)`; };
function papel(abre) {
  const p = document.querySelector('.papiro'), a = p.querySelector('article'), H = a.offsetHeight / 2, d = { duration: abre ? 1000 : 480, easing: abre ? 'cubic-bezier(.4,0,.15,1)' : 'cubic-bezier(.5,0,.5,1)' }, ida = q => abre ? q : q.reverse(); p.style.visibility = '';
  anima(p.querySelector('.rolo1'), ida([{ transform: `translateY(${H - 9}px)` }, { transform: 'none' }]), d); anima(p.querySelector('.rolo2'), ida([{ transform: `translateY(${9 - H}px)` }, { transform: 'none' }]), d);
  return anima(a, ida([{ clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0% 0)' }]), d).finished;
}
export async function envelope({ de, titulo, texto, assina, botao, acao, ja, outra, aoFechar }) {
  const d = $('dCarta'), v = $('vidro'), p = d.querySelector('.papiro'); if (d.open) return; d.classList.remove('le'); p.style.visibility = 'hidden'; [d, ...d.querySelectorAll('*')].forEach(e => e.getAnimations().forEach(a => a instanceof CSSAnimation || a.cancel()));
  $('cTitulo').textContent = titulo; $('cTexto').textContent = texto; $('cAssina').textContent = assina || ''; $('cBotao').hidden = !botao; $('cBotao').textContent = botao || ''; $('cOutra').hidden = !outra; $('cOutra').onclick = () => { outra(); fechaEnvelope(); }; $('cBotao').onclick = async () => { ja?.(); await fechaEnvelope(); acao?.(); };
  guardaEnv = { de, aoFechar }; abrir(d); const alto = `translateY(${-Math.min(innerHeight * .36, p.offsetHeight / 2 + 40)}px)`; guardaEnv.alto = alto;
  await anima(v, [{ transform: voo(v, de), opacity: .3 }, { transform: 'translateY(-5%) scale(1.04) rotate(8deg)', opacity: 1, offset: .7 }, { transform: 'rotate(0deg)', opacity: 1 }], { duration: 1050 }).finished;
  await anima(v, [0, -7, 7, -9, 6, 0].map(a => ({ transform: `rotate(${a}deg)` })), { duration: 520, easing: 'ease-in-out' }).finished; if (!d.open || d.classList.contains('sai')) return;
  anima(v, [{ transform: 'none', opacity: 1 }, { transform: `${alto} scale(.62) rotate(-38deg)`, opacity: 1 }], { duration: 1000 });
  p.style.visibility = ''; anima(p, [{ transform: 'scale(.18) rotate(-30deg)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 900 }); papel(true); await espera(720); d.classList.add('le');
}
export async function fechaEnvelope() {
  const d = $('dCarta'), v = $('vidro'), p = d.querySelector('.papiro'), g = guardaEnv; if (!d.open || !g) return; guardaEnv = null; d.classList.remove('le'); await espera(160); d.classList.add('sai');
  papel(false); anima(p, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .5 }, { transform: 'scale(.2) rotate(-25deg)', opacity: 0 }], { duration: 760, easing: 'ease-in' }); await espera(420);
  await anima(v, [{ transform: `${g.alto} scale(.62) rotate(-38deg)`, opacity: 1 }, { transform: 'translateY(-4%) scale(.7)', opacity: 1, offset: .45 }, { transform: voo(v, g.de), opacity: .2 }], { duration: 760, easing: 'ease-in-out' }).finished; d.classList.remove('sai'); d.close(); g.aoFechar?.();
}

// ---------- contagem com números que rolam ----------
export function rolar(alvo, valor) {
  const s = String(valor).padStart(2, '0'); while (alvo.children.length < s.length) { const c = el('span', 'rolo'), f = el('span'); for (let i = 0; i < 10; i++) f.append(el('b', '', i)); c.append(f); alvo.prepend(c); }
  while (alvo.children.length > s.length) alvo.firstChild.remove(); [...s].forEach((n, i) => alvo.children[i].firstChild.style.transform = `translateY(${-n * 10}%)`); alvo.setAttribute('aria-label', valor);
}
