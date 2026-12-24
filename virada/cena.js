// A cena da virada num canvas só: céu, as duas cidades, a água com reflexo, lanternas, garrafas e fogos.
const { sin, cos, min, max, abs, PI, random, hypot, sqrt, round, exp } = Math, TAU = PI * 2;
const prende = (v, a = 0, b = 1) => max(a, min(b, v)), mistura = (a, b, t) => a + (b - a) * t;
const suave = t => (t = prende(t)) * t * (3 - 2 * t), vaiVem = t => (t = prende(t)) < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const pulo = (t, c = 1.7) => { t = prende(t); return t === 0 ? 0 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
export const tipoDe = cidade => cidade === 'be' ? 1 : 0;

const NOMES = ['ceu', 'saoluis', 'belem', 'lanterna0', 'lanterna1', 'garrafa', '2027'], I = {};
const baixa = n => new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(I[n] = i); i.onerror = () => nao(Error('imagem ' + n)); i.src = `arte/${n}.webp`; });
let prontas; export const carregar = () => prontas ||= Promise.all(NOMES.map(baixa));

// Lanterna com a foto no papel. `abre` vai de 0 (papel em branco) a 1 (foto acesa): a luz sobe da vela.
export function pintarLanterna(g, foto, tipo = 0, L = 256, abre = 1, acesa = 1) {
  const b = I['lanterna' + tipo], w = L * .94, h = w * b.height / b.width, x = (L - w) / 2, y = L - h;
  g.clearRect(0, 0, L, L); g.drawImage(b, x, y, w, h);
  const fx = x + w * .163, fy = y + h * .224, fw = w * .682, fh = h * .54;
  if (foto && abre > 0) {
    g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip(); g.beginPath(); const r = suave(abre) * hypot(fw, fh) * 1.12, cx = fx + fw / 2, cy = fy + fh;
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = 1 + (1 - abre) * .2 * sin(a * 5 + abre * 9) + (1 - abre) * .1 * sin(a * 11); g.lineTo(cx + cos(a) * r * k, cy + sin(a) * r * k); } g.clip();
    const iw = foto.naturalWidth || foto.width, ih = foto.naturalHeight || foto.height, k = max(fw / iw, fh / ih); g.imageSmoothingQuality = 'high'; g.drawImage(foto, fx + (fw - iw * k) / 2, fy + (fh - ih * k) / 2, iw * k, ih * k);
    g.globalCompositeOperation = 'soft-light'; let s = g.createRadialGradient(cx, cy, 0, cx, cy, fh * 1.25); s.addColorStop(0, 'rgba(255,196,84,.95)'); s.addColorStop(1, 'rgba(255,150,60,.15)'); g.fillStyle = s; g.fillRect(fx, fy, fw, fh);
    g.globalCompositeOperation = 'lighter'; s = g.createRadialGradient(cx, cy, 0, cx, cy, fh * .7); s.addColorStop(0, 'rgba(255,190,80,.42)'); s.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = s; g.fillRect(fx, fy, fw, fh);
    g.globalCompositeOperation = 'source-over'; s = g.createLinearGradient(fx, 0, fx + fw, 0); s.addColorStop(0, 'rgba(60,24,6,.34)'); s.addColorStop(.09, 'rgba(60,24,6,0)'); s.addColorStop(.91, 'rgba(60,24,6,0)'); s.addColorStop(1, 'rgba(60,24,6,.34)'); g.fillStyle = s; g.fillRect(fx, fy, fw, fh); g.restore();
  }
  if (acesa < 1) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(9,32,40,${.8 * (1 - acesa)})`; g.fillRect(0, 0, L, L); g.restore(); }
}

export async function criarCena(cv) {
  await carregar();
  const g = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let L, A, D, fundo = tela(1, 1), cima = tela(1, 1), chaveF = '', teto = 2;
  const Q = { x0: 0, y0: 0, x1: 1, y1: 1 }, alvo = { ...Q }; let nasceu = false;
  let ab = -1, tempo = 0, zoom = 0, querZoom = 0, cam = 0, querCam = 0, sinal = 0, virou = false, festaAte = 0, focado = null;
  const FIM = 4.3, ouvintes = { toque: [], quadro: [], pouso: [] }; let aoFim = null;
  const pessoas = new Map(); let ordem = [];
  const brancas = Array.from({ length: 140 }, (_, i) => ({ i, t: i * 7 % 3 ? 0 : 1, e: 0, f: random() * TAU, x: null, y: 0, s: 0, pulo: 0 }));
  const longe = Array.from({ length: 34 }, () => ({ u: random(), v: random(), f: random() * TAU, s: random() }));
  const garrafas = [.15, .5, .85].map((u, i) => ({ i, u, e: 1, some: false, pula: 0, f: i * 2.1, x: 0, y: 0, s: 0 }));

  // peças prontas
  const brilho = (() => { const c = tela(128, 128), q = c.getContext('2d'), s = q.createRadialGradient(64, 64, 0, 64, 64, 64); s.addColorStop(0, 'rgba(255,205,110,.9)'); s.addColorStop(.3, 'rgba(255,170,70,.38)'); s.addColorStop(1, 'rgba(255,140,40,0)'); q.fillStyle = s; q.fillRect(0, 0, 128, 128); return c; })();
  const vazias = [0, 1].map(t => { const c = tela(160, 160); pintarLanterna(c.getContext('2d'), null, t, 160); return c; });
  const apagada = tela(512, 512), acesa = tela(512, 512); pintarLanterna(apagada.getContext('2d'), null, 0, 512, 0, 0); pintarLanterna(acesa.getContext('2d'), null, 0, 512, 0, 1);
  const placa = (() => { const c = tela(I['2027'].width, I['2027'].height), q = c.getContext('2d'); q.drawImage(I['2027'], 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(12,52,62,.7)'; q.fillRect(0, 0, c.width, c.height); return c; })();
  // Mata ao longe: copas irregulares e algumas palmeiras finas.
  const mata = (() => { const c = tela(1400, 90), q = c.getContext('2d'), o = (x, k) => sin(x / 1400 * TAU * k); for (const [cor, y0, a, f] of [['#12505a', 56, 1, 0], ['#0a3036', 66, .8, 300]]) { q.fillStyle = cor; q.beginPath(); q.moveTo(0, 90); for (let x = 0; x <= 1400; x += 2) { const u = x + f; q.lineTo(x, y0 - a * (9 * o(u, 3) + 6 * o(u + 90, 7) + 4 * abs(o(u, 23)) + 3 * abs(o(u + 40, 41)) + 2 * abs(o(u, 97)))); } q.lineTo(1400, 90); q.fill(); q.strokeStyle = cor; for (let i = 0; i < 13; i++) { const x = 40 + (i * 397 + f) % 1320, y = y0 - 24 - (i * 7) % 13; q.lineWidth = 1.6; q.beginPath(); q.moveTo(x, 80); q.lineTo(x, y); q.stroke(); for (let k = 0; k < 7; k++) { const d = -PI + k / 6 * PI; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + cos(d) * 8, y + sin(d) * 8 - 3, x + cos(d) * 13, y + sin(d) * 6 + 5); q.stroke(); } } } return c; })();
  const astros = Array.from({ length: 46 }, () => [random(), random() * .8, random() * TAU, .5 + random() * 1.1]);

  function medir() { const r = cv.getBoundingClientRect(); L = r.width || innerWidth; A = r.height || innerHeight; D = min(teto, devicePixelRatio || 1); cv.width = round(L * D); cv.height = round(A * D); fundo = tela(L * D, A * D); cima = tela(L * D, A * D); chaveF = ''; if (!nasceu) Object.assign(alvo, { x0: 0, y0: 0, x1: L, y1: A }); }
  const fracao = q => mistura(.5, .38, prende((1.35 - (q.x1 - q.x0) / max(1, q.y1 - q.y0)) / .8));
  const horizonte = (q = Q) => q.y0 + (q.y1 - q.y0) * mistura(fracao(q), .46, zoom);
  function cidades() {
    const h = horizonte(), larg = Q.x1 - Q.x0, w = min(larg * .62, max(40, (h - Q.y0 * .3) * .74) / .38), wT = min(max(L * .8, 560), h * .8 / .38), vao = wT * 1.5;
    const wS = mistura(w, wT, zoom), wB = mistura(w * 1.1, wT * 1.15, zoom);
    return { h, wS, hS: wS * I.saoluis.height / I.saoluis.width, xS: mistura(Q.x0, -cam * vao, zoom), wB, hB: wB * I.belem.height / I.belem.width, xB: mistura(Q.x1 - wB, L - wB + (1 - cam) * vao, zoom) };
  }
  function pintaFundo(c) {
    const k = [c.h, c.wS, c.xS, c.xB, L, A].map(v => round(v * 2)).join(); if (k === chaveF) return; chaveF = k;
    const q = fundo.getContext('2d'); q.setTransform(D, 0, 0, D, 0, 0); q.clearRect(0, 0, L, A); const s = I.ceu, e = max((L + 80) / s.width, (c.h + 24) / s.height), w = s.width * e, h = s.height * e; q.drawImage(s, (L - w) / 2 - (cam - .5) * 60 * zoom, c.h + 20 - h, w, h);
    const mw = 900 * mistura(.7, 1.1, zoom), mh = mw * 90 / 1400; let mx = -((cam * 340 * zoom) % mw); for (; mx < L; mx += mw) q.drawImage(mata, mx, c.h - mh + 1, mw, mh);
    q.drawImage(I.belem, c.xB, c.h - c.hB, c.wB, c.hB); q.drawImage(I.saoluis, c.xS, c.h - c.hS, c.wS, c.hS);
  }

  // Lugares na água: cada lanterna nova vai para o ponto mais livre, sem mexer nas outras.
  let lugares = [], chaveL = '';
  function zona() { const h = horizonte(alvo), alt = alvo.y1 - h, sg = prende(min((alvo.x1 - alvo.x0) * .25, alt * .3), 30, 118); return { x0: alvo.x0, x1: alvo.x1, y0: h + alt * .2, y1: alvo.y1 - sg * .92, sg }; }
  function arruma(z) {
    const R = round((z.x1 - z.x0) / max(30, z.y1 - z.y0) * 4) / 4, k = String(R); if (k === chaveL) return; chaveL = k; lugares = []; const pts = []; for (let i = 0; i < 420; i++) pts.push([(.37 + i * .7548776662) % 1, (.55 + i * .5698402910) % 1]);
    const d = pts.map(() => 9), usado = new Set();
    for (let n = 0; n < 140; n++) { let m = -1, q = 0; for (let i = 0; i < pts.length; i++) { if (usado.has(i)) continue; const v = d[i] * (n ? 1 : i === 3 ? 2 : 1); if (v > m) { m = v; q = i; } } usado.add(q); const p = pts[q]; lugares.push({ u: p[0], v: p[1], d: m }); for (let i = 0; i < pts.length; i++) { const v = (pts[i][1] + p[1]) / 2; d[i] = min(d[i], hypot((pts[i][0] - p[0]) * R, (pts[i][1] - p[1]) * .82) / (.55 + .45 * v)); } }
  }
  function base(z, n) { const w = z.x1 - z.x0, h = max(10, z.y1 - z.y0); return min(w * .3, h * .55, 170, h * mistura(.94, 1.4, prende((w / h - 1) / 3)) * (lugares[min(139, max(6, n) - 1)]?.d || .3)); }
  function lugar(z, i, tam) { const p = lugares[i % 140], s = tam * (.55 + .45 * p.v), m = tam * .56; return { x: mistura(z.x0 + m, z.x1 - m, p.u), y: mistura(z.y0, z.y1, p.v), s }; }

  // ---------- fogos ----------
  const CORES = ['#ffd36b', '#ff7a59', '#7de0c3', '#8fb8ff', '#fff1cf', '#ffa53a']; let foguetes = [], faiscas = [], retratos = [], espuma = [];
  function lancar(o = {}) { const c = cidades(), be = o.cidade === 'be' || o.cidade == null && random() < .5; foguetes.push({ x: o.x ?? (be ? c.xB + c.wB * (.15 + .75 * random()) : c.xS + c.wS * (.1 + .75 * random())), y: c.h - 10, ax: o.ax ?? L * (.12 + .76 * random()), ay: o.ay ?? max(24, c.h * (o.foto ? .34 + .2 * random() : .12 + .4 * random())), t: 0, d: .75 + random() * .35, cor: o.cor ?? CORES[random() * 6 | 0], foto: o.foto, g: o.g ?? 1, tipo: random() * 3 | 0 }); }
  function estourar(f) {
    aoEstouro?.(f.foto ? 1 : .7); const n = calmo ? 14 : min(110, 60 + 40 * f.g) * (faiscas.length > 900 ? .35 : 1), F = min(L, A * .8) * .42 * f.g * (f.foto ? 1.15 : .75 + random() * .4), cor2 = CORES[random() * 6 | 0];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + random() * .1, r = f.tipo === 1 ? .82 + random() * .1 : sqrt(random()) * (f.tipo === 2 ? .9 : 1), d = f.tipo === 2 ? 2.4 : 1.5; faiscas.push({ x: f.ax, y: f.ay, vx: cos(a) * F * r * 2.1, vy: sin(a) * F * r * 2.1, t: 0, d: d * (.7 + random() * .5), c: i % 3 ? f.cor : cor2, r: 1.3 + random() * 1.3, p: f.tipo === 2 ? 62 : 34 }); }
    if (f.foto) retratos.push({ img: f.foto, x: f.ax, y: f.ay, t: 0, r: min(L * .15, A * .1, 92) });
  }
  let aoEstouro = null;
  function parte(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = (o.v || 90) * (.3 + random()); espuma.push({ x, y, vx: cos(a) * v, vy: sin(a) * v * .6 - v * .5, t: 0, d: (o.d || .9) * (.6 + random() * .6), r: (o.r || 2.4) * (.5 + random()), c: o.c || CORES[random() * 6 | 0] }); } }
  function fogos(q, dt) {
    q.save(); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
    foguetes = foguetes.filter(f => { f.t += dt / f.d; const k = 1 - (1 - min(1, f.t)) ** 2, x = mistura(f.x, f.ax, k), y = mistura(f.y, f.ay, k), k0 = max(0, k - .09); q.strokeStyle = f.cor; q.globalAlpha = .9; q.lineWidth = 2.2; q.beginPath(); q.moveTo(mistura(f.x, f.ax, k0), mistura(f.y, f.ay, k0)); q.lineTo(x, y); q.stroke(); q.globalAlpha = .7; q.drawImage(brilho, x - 14, y - 14, 28, 28); if (f.t >= 1) { estourar(f); return false; } return true; });
    faiscas = faiscas.filter(p => { p.t += dt; if (p.t >= p.d) return false; const at = exp(-2.4 * dt); p.vx *= at; p.vy = p.vy * at + p.p * dt; const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt; const v = 1 - p.t / p.d; q.globalAlpha = v < .4 ? v / .4 * (.55 + .45 * sin(p.t * 40 + ox)) : 1; q.strokeStyle = p.c; q.lineWidth = p.r * (.5 + v * .6); q.beginPath(); q.moveTo(ox - p.vx * .045, oy - p.vy * .045); q.lineTo(p.x, p.y); q.stroke(); return true; });
    q.restore();
    retratos = retratos.filter(r => { r.t += dt; if (r.t > 3.4) return false; const e = pulo(r.t / .7, 2.2), a = prende((3.4 - r.t) / .7), R = r.r * e, y = r.y + r.t * r.t * 2; q.save(); q.globalAlpha = a; q.globalCompositeOperation = 'lighter'; q.drawImage(brilho, r.x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8); q.globalCompositeOperation = 'source-over'; q.beginPath(); q.arc(r.x, y, max(.1, R), 0, TAU); q.save(); q.clip(); const w = r.img.naturalWidth || r.img.width, h = r.img.naturalHeight || r.img.height, k = R * 2 / min(w, h); q.drawImage(r.img, r.x - w * k / 2, y - h * k / 2, w * k, h * k); q.restore(); q.lineWidth = 3; q.strokeStyle = '#ffe2a0'; q.stroke(); q.restore(); return true; });
  }

  // ---------- desenho ----------
  const ondula = (x, y, f) => sin(tempo * 1.15 + f + x * .008) * .6 + sin(tempo * .72 + f * 1.7 + y * .02) * .4;
  function boia(img, x, y, s, f, a = 1, luz = 1, prop = 1) {
    if (s < 1 || a <= 0) return; const o = calmo ? 0 : ondula(x, y, f), yy = y + o * s * .035, giro = calmo ? 0 : sin(tempo * .9 + f) * .035, h = s * prop, tr = .86 + .14 * sin(tempo * 7 + f * 9) * sin(tempo * 3.1 + f);
    g.save(); g.globalAlpha = a; if (luz) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .34 * tr * luz; g.drawImage(brilho, x - s * .42, yy - s * .1, s * .84, s * 1.5); g.globalAlpha = a * .5 * tr * luz; g.drawImage(brilho, x - s * 1.15, yy - s * 1.6, s * 2.3, s * 2.3); g.globalCompositeOperation = 'source-over'; }
    g.translate(x, yy); g.save(); g.scale(1, -.62); g.rotate(-giro); g.globalAlpha = a * .26; g.drawImage(img, -s / 2 + (calmo ? 0 : sin(tempo * 2.1 + f) * s * .015), -h + s * .02, s, h); g.restore();
    g.rotate(giro); g.globalAlpha = a; g.drawImage(img, -s / 2, -h + s * .02, s, h);
    g.globalAlpha = a * .5; g.strokeStyle = 'rgba(255,214,140,.8)'; g.lineWidth = max(1, s * .012); g.beginPath(); g.moveTo(-s * .52, s * .02); g.lineTo(-s * .3, s * .035); g.moveTo(s * .25, s * .04); g.lineTo(s * .54, s * .02); g.stroke(); g.restore();
  }
  function placaPos(c) { const w = min((Q.x1 - Q.x0) * mistura(.34, .54, prende((900 - L) / 400)), 340, c.h * .9), h = w * .418, topo = Q.y0 + 6; return { x: (Q.x0 + Q.x1) / 2, y: topo + max(h / 2, (c.h - c.hS * .5 - topo) * .42), w, h, a: (1 - zoom) * prende((c.h - Q.y0 - 90) / 40) }; }
  let lento = 0, contaQ = 0, antes = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro); if (document.hidden) { antes = agora; return; }
    const bruto = (agora - antes) / 1000, dt = min(.05, max(.001, bruto)); antes = agora; tempo += dt;
    // Aparelho lento: baixa a nitidez uma vez e segue fluido.
    if (bruto < .2 && ab > FIM) { lento += bruto; if (++contaQ === 90) { if (lento / 90 > .03 && teto > 1.1) { teto = teto > 1.5 ? 1.4 : 1; medir(); } lento = contaQ = 0; } }
    const vel = 1 - exp(-dt * 5); for (const k in Q) Q[k] = abs(alvo[k] - Q[k]) < .3 ? alvo[k] : mistura(Q[k], alvo[k], vel);
    zoom = abs(querZoom - zoom) < .002 ? querZoom : mistura(zoom, querZoom, 1 - exp(-dt * 3)); cam = abs(querCam - cam) < .0005 ? querCam : mistura(cam, querCam, 1 - exp(-dt * 2.2)); sinal = mistura(sinal, virou ? 1 : 0, 1 - exp(-dt * 2));
    if (ab >= 0 && ab < 90) { const a0 = ab; ab += dt; for (const m of [2.3, 2.8, 3.2]) if (a0 < m && ab >= m) lancar({ cidade: m === 2.8 ? 'be' : 'sl' }); if (a0 < .3 && ab >= .3) ouvintes.pouso.forEach(f => f()); if (a0 < FIM && ab >= FIM) aoFim?.(); }
    if (festaAte > tempo) { if (random() < dt * 3.2) lancar(); if (random() < dt * .5 && ordem.length) { const b = ordem[random() * ordem.length | 0]; if (b.img) lancar({ foto: b.img, g: 1.1, ax: L * (.2 + .6 * random()) }); } }
    const c = cidades(); pintaFundo(c); const q = cima.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.drawImage(fundo, 0, 0); q.setTransform(D, 0, 0, D, 0, 0);
    q.fillStyle = '#fff3d2'; for (const [u, v, f, r] of astros) { q.globalAlpha = .25 + .7 * abs(sin(tempo * .8 + f)); const y = v * (c.h - c.hS * .9); if (y > 0) { q.beginPath(); q.arc(u * L, y, r, 0, TAU); q.fill(); } } q.globalAlpha = 1;
    const p = placaPos(c); if (p.a > 0) { const e = 1 + sinal * .16 + (sinal > .02 && sinal < .98 ? sin(sinal * PI) * .22 : 0) + (virou ? sin(tempo * 2) * .012 : 0), w = p.w * e, h = p.h * e; q.globalAlpha = p.a * .9; if (sinal < 1) q.drawImage(placa, p.x - w / 2, p.y - h / 2, w, h); if (sinal > .01) { q.globalAlpha = p.a * sinal; q.globalCompositeOperation = 'lighter'; q.drawImage(brilho, p.x - w, p.y - w * .7, w * 2, w * 1.4); q.globalCompositeOperation = 'source-over'; q.drawImage(I['2027'], p.x - w / 2, p.y - h / 2, w, h); } q.globalAlpha = 1; }
    fogos(q, dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(cima, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
    // água: o que está em cima volta em tiras que ondulam
    const h0 = c.h; g.fillStyle = '#06252d'; g.fillRect(0, h0, L, A - h0);
    for (let y = h0; y < A;) { const f = y - h0, s = 2.2 + f * .022, o = h0 - f * .92 - s; if (o < 0) break; const dx = calmo ? 0 : (sin(y * .11 - tempo * 1.9) + .6 * sin(y * .043 + tempo * 1.2)) * (.8 + f * .022); g.drawImage(cima, 0, o * D, cima.width, max(1, s * D), dx - 9, y, L + 18, s + .7); y += s; }
    const m = g.createLinearGradient(0, h0, 0, A); m.addColorStop(0, 'rgba(5,38,46,.3)'); m.addColorStop(.3, 'rgba(4,34,42,.66)'); m.addColorStop(1, 'rgba(3,20,26,.95)'); g.fillStyle = m; g.fillRect(0, h0, L, A - h0);
    g.fillStyle = 'rgba(3,20,26,.5)'; g.fillRect(0, h0 - .5, L, 2);
    g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const v = (i * .618) % 1, y = h0 + 5 + v * v * (A - h0), x = ((i * .387 + sin(tempo * .05 + i) * .02) % 1) * L, a = max(0, sin(tempo * (.7 + v) + i * 2.4)); g.globalAlpha = a * .32; g.strokeStyle = i % 3 ? '#ffcf86' : '#8fe0d0'; g.lineWidth = 1 + v * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + v * 34, y); g.stroke(); } g.globalAlpha = 1;
    // luzinhas ao longe
    const perto = 1 - zoom, z = zona(), alt = max(20, Q.y1 - h0); g.globalCompositeOperation = 'lighter'; for (const l of longe) { const s = (3 + l.s * 5) * prende(alt / 330, .4, 1.2), x = Q.x0 + ((l.u + tempo * .0016 * (l.s - .5)) % 1 + 1) % 1 * (Q.x1 - Q.x0), y = h0 + 5 + l.v * alt * .13; g.globalAlpha = perto * (.6 + .4 * sin(tempo * 2 + l.f)); g.drawImage(brilho, x - s * 2, y - s * 2, s * 4, s * 4); g.fillStyle = '#ffdc93'; g.fillRect(x - s * .28, y - s * .4, s * .56, s * .7); g.globalAlpha *= .4; g.drawImage(brilho, x - s * .6, y, s * 1.2, s * 5); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // lanternas, garrafas
    arruma(z); const n = ordem.length, tam = base(z, n), fila = [], poe = i => ab > 2.2 + (lugares[i]?.v || 0) * 1.5;
    for (const b of brancas) { const quer = b.i >= n && b.i < max(17, n + 8) && tam > 26 && poe(b.i); b.e = prende(b.e + (quer ? dt * 1.4 : -dt * 3)); if (b.e <= 0) { b.x = null; continue; } const l = lugar(z, b.i, tam); if (b.x === null) { b.x = l.x; b.y = l.y; } b.x = mistura(b.x, l.x, vel); b.y = mistura(b.y, l.y, vel); b.pulo = max(0, b.pulo - dt); b.s = l.s * .47 * pulo(b.e) * (1 + sin(b.pulo * 20) * b.pulo * .2); fila.push([b.y, () => boia(vazias[b.t], b.x, b.y, b.s, b.f, perto)]); }
    ordem.forEach((b, i) => {
      const l = lugar(z, i, tam); if (b.voo) { const v = b.voo; v.t += dt / 2.1; const t = prende(v.t), k = vaiVem(t); b.x = mistura(v.x, l.x, k); b.y = mistura(v.y, l.y, k) - sin(t * PI) * A * .1; b.s = mistura(v.s, l.s, k); b.e = 1; if (t >= 1) { b.voo = null; parte(b.x, b.y, 26, { v: 110, c: '#ffe0a0' }); lancar({ cidade: b.cidade, foto: b.img, g: 1.1, ax: prende(b.x, L * .2, L * .8) }); lancar({ cidade: b.cidade }); b.chegou?.(); } fila.push([A * 2, () => boia(b.c, b.x, b.y, b.s, b.f, 1)]); return; }
      if (!poe(i)) return; b.e = min(1, b.e + dt * 1.3); if (b.x == null) { b.x = l.x; b.y = l.y; b.s = l.s; } b.x = mistura(b.x, l.x, vel); b.y = mistura(b.y, l.y, vel); b.s = mistura(b.s, l.s, vel); b.some = mistura(b.some, focado === b.id ? 0 : 1, 1 - exp(-dt * 7)); fila.push([b.y, () => boia(b.c, b.x + (calmo ? 0 : sin(tempo * .23 + b.f) * b.s * .05), b.y, b.s * pulo(b.e), b.f, perto * b.some)]);
    });
    for (const b of garrafas) { b.e = mistura(b.e, b.some ? 0 : 1, 1 - exp(-dt * 5)); b.pula = max(0, b.pula - dt * 1.4); b.s = z.sg; b.x = mistura(Q.x0, Q.x1, b.u); b.y = Q.y1 - z.sg * .2 - sin(b.pula * PI) * 22; if (ab > 3 && z.sg > 31) fila.push([b.y + 500, () => boia(I.garrafa, b.x, b.y, b.s * (.5 + .5 * b.e), b.f, perto * b.e * prende((ab - 3) / .8), .3, I.garrafa.height / I.garrafa.width)]); }
    if (perto > .01) fila.sort((a, b) => a[0] - b[0]).forEach(f => f[1]());
    espuma = espuma.filter(e => { e.t += dt; if (e.t > e.d) return false; e.vy += 190 * dt; e.x += e.vx * dt; e.y += e.vy * dt; g.globalAlpha = 1 - e.t / e.d; g.fillStyle = e.c; g.beginPath(); g.arc(e.x, e.y, e.r, 0, TAU); g.fill(); return true; }); g.globalAlpha = 1;
    // abertura: tudo escuro até a primeira lanterna acender
    if (ab < FIM) {
      const luz = ab < 0 ? 0 : suave((ab - .3) / 2.9), s0 = min(L * .46, A * .27, 250), vai = vaiVem((ab - 1.7) / 2.5), x = L / 2, y = mistura(A * .83, h0 + 26, vai), s = mistura(s0, 16, vai), r = luz * hypot(L, A) * 1.25, ce = y - s * .4;
      if (luz < 1) { const e = g.createRadialGradient(x, ce, r * .35, x, ce, max(1, r)); e.addColorStop(0, `rgba(2,12,16,${.0})`); e.addColorStop(1, 'rgba(2,12,16,.9)'); g.fillStyle = r > 1 ? e : 'rgba(2,12,16,.9)'; g.fillRect(0, 0, L, A); }
      const lit = ab < 0 ? 0 : suave(ab / .7), some = prende((FIM - ab) / .5); boia(apagada, x, y, s, 1, (1 - lit) * some, 0); if (lit > 0) boia(acesa, x, y, s * (1 + .06 * sin(prende(ab / .6) * PI)), 1, lit * some, 1.4);
    }
    ouvintes.quadro.forEach(f => f(dt));
  }
  addEventListener('resize', medir); medir(); Object.assign(Q, alvo); requestAnimationFrame(t => { antes = t; quadro(t); });

  function acha(x, y) {
    if (ab < 0) return ['ceu']; if (zoom > .3) return [null];
    for (const b of garrafas) if (b.s > 31 && b.e > .6 && abs(x - b.x) < b.s * .5 && y < b.y + b.s * .15 && y > b.y - b.s * .85) return ['presente', b.i];
    for (const b of [...ordem].sort((a, b) => b.y - a.y)) if (b.x != null && b.e > .5 && abs(x - b.x) < max(20, b.s * .5) && y < b.y + b.s * .12 && y > b.y - max(34, b.s)) return ['bola', b.id];
    for (const b of brancas) if (b.e > .5 && abs(x - b.x) < max(16, b.s * .6) && y < b.y + 10 && y > b.y - max(30, b.s * 1.1)) return ['vazia', b];
    const c = cidades(), p = placaPos(c); if (p.a > .5 && abs(x - p.x) < p.w * .55 && abs(y - p.y) < p.h * .7) return ['estrela']; if (y < c.h) return ['cidade', x < (Q.x0 + Q.x1) / 2 ? 'sl' : 'be']; return ['agua'];
  }
  let ini = null; cv.addEventListener('pointerdown', e => ini = [e.clientX, e.clientY]);
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') cv.style.cursor = ['bola', 'presente', 'vazia', 'estrela', 'ceu', 'cidade'].includes(acha(e.clientX, e.clientY)[0]) ? 'pointer' : ''; });
  cv.addEventListener('pointerup', e => { if (!ini || hypot(e.clientX - ini[0], e.clientY - ini[1]) > 14) return; const [o, q] = acha(e.clientX, e.clientY); if (o === 'presente') garrafas[q].pula = 1; if (o === 'vazia') { q.pulo = 1; parte(q.x, q.y, 9, { v: 60 }); } if (o === 'agua') parte(e.clientX, e.clientY, 8, { v: 55, c: '#a8e6dc', r: 1.8, d: .6 }); if (o === 'cidade') lancar({ cidade: q, ax: e.clientX, ay: e.clientY }); if (o) ouvintes.toque.forEach(f => f(o, o === 'vazia' ? null : q)); });

  return {
    quadro(x0, y0, x1, y1) { Object.assign(alvo, { x0, y0, x1, y1 }); if (!nasceu) { nasceu = true; Object.assign(Q, alvo); } }, noCeu: () => ab < 0, pronta: () => ab >= FIM,
    descer() { if (ab >= 0) return Promise.resolve(); ab = calmo ? FIM - .01 : 0; return new Promise(ok => aoFim = ok); }, pular() { if (ab >= 0 && ab < FIM - .4) ab = FIM - .4; },
    aoPousar: f => ouvintes.pouso.push(f), aoTocar: f => ouvintes.toque.push(f), aCadaQuadro: f => ouvintes.quadro.push(f), aoEstourar: f => aoEstouro = f,
    tem: id => pessoas.has(id),
    por(id, img, novo, de, cidade) {
      let b = pessoas.get(id); if (!b) { b = { id, c: tela(320, 320), f: random() * TAU, e: 0, some: 1, x: null, y: 0, s: 0 }; pessoas.set(id, b); ordem.push(b); if (novo && ab >= FIM) b.voo = { t: 0, x: de?.x ?? L * (.1 + .8 * random()), y: de?.y ?? A + 60, s: de?.r ?? min(L, A) * .3 }; }
      b.img = img; b.cidade = cidade; pintarLanterna(b.c.getContext('2d'), img, tipoDe(cidade), 320); return new Promise(ok => { if (b.voo) b.chegou = ok; else ok(); });
    },
    tirar(id) { const b = pessoas.get(id); if (!b) return; pessoas.delete(id); ordem = ordem.filter(o => o !== b); if (b.x != null) parte(b.x, b.y, 14); },
    posTela(id) { const b = pessoas.get(id); return b && b.x != null && b.e > .3 ? { x: b.x, y: b.y - b.s * .5, r: b.s * .5 } : null; }, daVez: i => ordem.length ? ordem[(i + (tempo / 7 | 0)) % ordem.length].id : null,
    focar(id) { focado = id; }, desfocar() { focado = null; }, presente(i, v) { const b = garrafas[i]; if (b.some && !v) parte(b.x, b.y, 14, { c: '#a8e6dc' }); b.some = v; }, posPresente: i => ({ x: garrafas[i].x, y: garrafas[i].y - garrafas[i].s * .4 }), brilhar: (x, y, n) => parte(x, y, n),
    fogos(n = 6) { for (let i = 0; i < n; i++) setTimeout(() => lancar({ g: .8 + random() * .4 }), i * 260); }, festa(s = 45) { virou = true; festaAte = tempo + (calmo ? 4 : s); }, virar(v) { virou = v; }, viagem(k) { querZoom = k == null ? 0 : 1; if (k != null) { if (zoom < .05) cam = k; querCam = k; } }
  };
}
