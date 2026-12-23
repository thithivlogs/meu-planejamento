// O que acontece por cima da cena: a bolinha gigante, os envelopes dos presentes e a carta da estrela.
import { pintarBolinha, corDe } from './cena.js';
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

// ---------- bolinha gigante ----------
let vez = 0, atualB = null;
function balanca(e, lado = 1) { anima(e, [9, -6.5, 4.5, -3, 1.8, -1, 0].map(a => ({ rotate: `${a * lado}deg`, easing: 'ease-in-out' })), { duration: 3400 }); }
export function bolona(palco, enf, img, de, lado) {
  const eu = ++vez, b = el('div', 'bolona'), g = el('div', 'gira'), c = el('canvas'), L = 720; c.width = c.height = L; g.append(el('i', 'fio'), c); b.append(g); const q = c.getContext('2d'), cor = corDe(enf.id), velha = atualB; atualB = b; palco.append(b); pintarBolinha(q, null, cor, L);
  const lar = palco.clientWidth, foto = Promise.resolve(img).catch(() => null);
  if (velha && lado) { anima(velha, [{ transform: 'none' }, { transform: `translateX(${-lado * (innerWidth / 2 + lar / 2)}px)` }], { duration: 900, easing: 'cubic-bezier(.6,0,.3,1)' }); velha.firstChild.animate([{ rotate: '0deg' }, { rotate: `${lado * 14}deg` }], { duration: 700, fill: 'forwards', easing: 'ease-in' }); setTimeout(() => velha.remove(), 920); anima(b, [{ transform: `translateX(${lado * (innerWidth / 2 + lar / 2)}px)` }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.3,0,.2,1)' }); setTimeout(() => balanca(g, lado), calmo ? 0 : 560); }
  else { velha?.remove(); const r = palco.getBoundingClientRect(); if (de) anima(b, [{ transform: `translate(${de.x - r.left - r.width / 2}px,${de.y - r.top - r.height / 2}px) scale(${de.r * 2.5 / r.width})` }, { transform: 'none' }], { duration: 900 }); setTimeout(() => balanca(g), calmo ? 0 : 420); }
  Promise.all([foto, espera(lado ? 820 : 760)]).then(([i]) => { if (!i) return; const t0 = performance.now(), D = calmo ? 1 : 1500; (function passo(t) { if (eu !== vez) return; const k = Math.min(1, Math.max(0, (t - t0) / D)); pintarBolinha(q, i, cor, L, k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(passo); })(t0); });
}
export function recolhe(para) { const b = atualB; atualB = null; vez++; if (!b) return; const r = b.parentNode.getBoundingClientRect(); anima(b, [{ transform: 'none', opacity: 1 }, { transform: para ? `translate(${para.x - r.left - r.width / 2}px,${para.y - r.top - r.height / 2}px) scale(${para.r * 2.5 / r.width})` : 'scale(.3)', opacity: para ? 1 : 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)' }); setTimeout(() => b.remove(), 460); }

// ---------- envelope ----------
let guardaEnv = null;
export async function envelope({ de, titulo, texto, assina, botao, acao, aoFechar }) {
  const d = $('dCarta'), e = d.querySelector('.envelope'); if (d.open) return; e.className = 'envelope'; $('cTitulo').textContent = titulo; $('cTexto').replaceChildren(); $('cAssina').textContent = ''; $('cBotao').hidden = !botao; $('cBotao').textContent = botao || ''; $('cBotao').onclick = async () => { await fechaEnvelope(); acao?.(); }; guardaEnv = { de, aoFechar }; abrir(d);
  const r = e.getBoundingClientRect(); await anima(e, [{ transform: `translate(${de.x - r.left - r.width / 2}px,${de.y - r.top - r.height / 2}px) scale(.12) rotate(-14deg)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'translateY(-4%) scale(1.03) rotate(2deg)', offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 1050 }).finished;
  await espera(180); e.classList.add('rompe'); await espera(480); e.classList.add('aberto'); await espera(520); e.classList.add('sobe'); await espera(620); if (!d.open || d.classList.contains('sai')) return; e.classList.add('le'); dizer($('cTexto'), texto, 250); $('cAssina').textContent = assina || '';
}
export async function fechaEnvelope() {
  const d = $('dCarta'), e = d.querySelector('.envelope'), g = guardaEnv; if (!d.open || !g) return; guardaEnv = null; e.classList.remove('le'); await espera(280); e.classList.remove('sobe'); await espera(420); e.classList.remove('aberto'); d.classList.add('sai'); const r = e.getBoundingClientRect(); await anima(e, [{ transform: 'none', opacity: 1 }, { transform: `translate(${g.de.x - r.left - r.width / 2}px,${g.de.y - r.top - r.height / 2}px) scale(.12) rotate(10deg)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.7,.4)' }).finished; d.classList.remove('sai'); d.close(); e.getAnimations().forEach(a => a.cancel()); g.aoFechar?.();
}

// ---------- contagem com números que rolam ----------
export function rolar(alvo, valor) {
  const s = String(valor).padStart(2, '0'); while (alvo.children.length < s.length) { const c = el('span', 'rolo'), f = el('span'); for (let i = 0; i < 10; i++) f.append(el('b', '', i)); c.append(f); alvo.prepend(c); }
  while (alvo.children.length > s.length) alvo.firstChild.remove(); [...s].forEach((n, i) => alvo.children[i].firstChild.style.transform = `translateY(${-n * 10}%)`); alvo.setAttribute('aria-label', valor);
}

// ---------- surpresas dos presentes ----------
const FOTO = ['Mande uma foto da sua ceia. Vale prato bonito e vale prato já atacado.', 'Mostre a sua árvore. Se não tiver árvore, invente uma com o que houver em casa.', 'Mande uma foto com a pessoa mais engraçada da sua família.', 'Procure no celular a foto mais antiga que você tem com alguém dos Mais Mais.', 'Tire uma foto agora, do jeito que você está. Sem arrumar o cabelo.', 'Mostre o presente mais esquisito que você já ganhou.', 'Mande a foto do cantinho mais natalino da sua casa.'];
const PERGUNTA = ['Uva passa no arroz: sim ou não? Defenda sua posição.', 'Qual foi o melhor momento dos Mais Mais neste ano?', 'O que não pode faltar na sua mesa de Natal?', 'Qual presente de criança você nunca esqueceu?', 'Se o grupo viajasse junto em janeiro, para onde seria?', 'Qual música faz você lembrar deste grupo?', 'Quem dos Mais Mais dormiria antes da meia-noite?', 'O que você quer que aconteça com a gente no ano que vem?'];
const usa = {}; const tira = (k, l) => { usa[k] ??= Math.random() * l.length | 0; return l[usa[k]++ % l.length]; };
export function surpresa(i, nomes) {
  if (i === 0) return { titulo: 'Desafio de foto', texto: tira('f', FOTO), assina: 'valendo já', botao: 'Mandar minha foto', tipo: 'foto' };
  if (i === 1) return { titulo: 'Pergunta da roda', texto: tira('p', PERGUNTA), assina: 'todo mundo responde', botao: 'Responder na conversa', tipo: 'texto' };
  const n = nomes.length ? tira('n', nomes) : null; return n ? { titulo: 'Sorteio do carinho', texto: `Saiu ${n}! Grave um áudio curtinho dizendo por que é bom ter ${n} no grupo.`, assina: 'a voz vale mais que texto', botao: 'Gravar na conversa', tipo: 'audio' } : { titulo: 'Sorteio do carinho', texto: 'A árvore ainda está esperando mais gente. Chame alguém dos Mais Mais para pendurar a bolinha.', assina: 'quanto mais, melhor' };
}
