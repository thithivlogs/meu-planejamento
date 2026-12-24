// Cena em aquarela: céu, vale, árvore, estrela, bolinhas e presentes desenhados num canvas só.
const TAU = Math.PI * 2, { sin, cos, min, max, abs, PI, random, hypot } = Math;
const prende = (v, a = 0, b = 1) => max(a, min(b, v)), mistura = (a, b, t) => a + (b - a) * t;
const suave = t => (t = prende(t)) * t * (3 - 2 * t), sai = t => 1 - (1 - prende(t)) ** 3, vaiVem = t => (t = prende(t)) < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const pulo = (t, c = 1.7) => { t = prende(t); return t === 0 ? 0 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const quica = t => { t = prende(t); const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, Math.round(w)), height: max(1, Math.round(h)) });
export const corDe = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 6; };

const NOMES = ['ceu', 'arvore', 'estrela', 'presente1', 'presente2', 'presente3', 'treno', 'bola0', 'bola1', 'bola2', 'bola3', 'bola4', 'bola5'], I = {};
const baixa = n => new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(I[n] = i); i.onerror = () => nao(Error('imagem ' + n)); i.src = `arte/${n}.webp`; });
let prontas; export const carregar = () => prontas ||= Promise.all([...NOMES.map(baixa), baixa(innerWidth / innerHeight < .8 ? 'vale-alto' : 'vale')]);

// Mancha de aquarela: contorno irregular que vai se acalmando conforme abre.
export function mancha(g, x, y, r, semente, agito) {
  const N = 44, p = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, k = 1 + agito * (.5 * sin(a * 3 + semente) + .32 * sin(a * 5 - semente * 2.3) + .22 * sin(a * 9 + semente * 4.1)); p.push([x + cos(a) * r * k, y + sin(a) * r * k]); }
  g.beginPath(); for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.quadraticCurveTo(p[0][0], p[0][1], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); g.closePath();
}
// Bolinha pintada com a foto por dentro. `abre` vai de 0 (só a pintura) a 1 (foto inteira).
export function pintarBolinha(g, foto, cor = 0, L = 384, abre = 1, semente = cor * 1.7 + 1) {
  const b = I['bola' + cor], w = L * .8, h = w * b.height / b.width, x = (L - w) / 2, y = (L - h) / 2, R = w * .492, cx = L / 2, cy = y + h - R - w * .008;
  g.clearRect(0, 0, L, L); g.drawImage(b, x, y, w, h); if (!foto || abre <= 0) return;
  const r = R * .84 * sai(abre), ag = mistura(.3, .022, suave(abre));
  g.save(); mancha(g, cx, cy, r, semente, ag); g.fillStyle = '#fffaf0'; g.fill(); g.clip();
  const fw = foto.naturalWidth || foto.width, fh = foto.naturalHeight || foto.height, k = R * 1.74 / min(fw, fh); g.imageSmoothingQuality = 'high'; g.drawImage(foto, cx - fw * k / 2, cy - fh * k / 2, fw * k, fh * k);
  let s = g.createRadialGradient(cx - R * .25, cy - R * .3, R * .3, cx, cy, R * .9); s.addColorStop(0, 'rgba(255,250,235,.1)'); s.addColorStop(.62, 'rgba(60,20,40,0)'); s.addColorStop(1, 'rgba(60,20,40,.34)'); g.fillStyle = s; g.fillRect(0, 0, L, L); g.restore();
  mancha(g, cx, cy, r, semente, ag); g.lineWidth = L * .006; g.strokeStyle = 'rgba(255,246,226,.75)'; g.stroke();
  if (abre < 1) for (let i = 0; i < 9; i++) { const a = i * 2.4 + semente, d = r * (1.02 + .22 * sin(i * 3.1)); if (d < R * .95) { g.fillStyle = `rgba(255,250,240,${.8 * (1 - abre)})`; g.beginPath(); g.arc(cx + cos(a) * d, cy + sin(a) * d, L * .008 * (1 + i % 3), 0, TAU); g.fill(); } }
  g.save(); g.translate(cx - R * .5, cy - R * .56); g.rotate(-.72); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(0, 0, R * .2, R * .075, 0, 0, TAU); g.fill(); g.restore();
}

const brilho = (cor, L = 64, meio = .12) => { const c = tela(L, L), g = c.getContext('2d'), r = g.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2); r.addColorStop(0, `rgba(${cor},1)`); r.addColorStop(meio, `rgba(${cor},.85)`); r.addColorStop(meio + .16, `rgba(${cor},.3)`); r.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = r; g.fillRect(0, 0, L, L); return c; };
function faisca() { const c = tela(48, 48), g = c.getContext('2d'); g.translate(24, 24); g.fillStyle = '#ffe9a8'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 22, a = i / 8 * TAU; g.lineTo(cos(a) * r, sin(a) * r); } g.fill(); return c; }

export async function criarCena(cv) {
  await carregar();
  const g = cv.getContext('2d'), parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let L = 1, A = 1, D = 1, teto = 2, vale = null;

  // ---------- árvore em andares ----------
  const arv = I.arvore, aw = arv.width, ah = arv.height, RAZ = aw / ah;
  const MEIO = [.133, .188, .274, .379, .506, .653, .787], PONTA = [.105, .17, .25, .335, .456, .583, .716];
  const corta = (i, u) => MEIO[i] - (MEIO[i] - PONTA[i]) * min(1, abs(u - .5) * 2 / (.18 + MEIO[i] * .9)) + .008 * sin(u * 90 + i * 2) + .006 * sin(u * 47 + i);
  const andares = Array.from({ length: 8 }, (_, i) => {
    const y0 = i ? max(0, PONTA[i - 1] - .045) : 0, y1 = i < 7 ? min(1, MEIO[i] + .02) : 1, h = Math.round((y1 - y0) * ah), c = tela(aw, h), q = c.getContext('2d'), oy = -y0 * ah;
    q.beginPath(); if (i) for (let x = 0; x <= aw; x += 6) q.lineTo(x, (corta(i - 1, x / aw) - .022) * ah + oy); else { q.moveTo(0, -5); q.lineTo(aw, -5); }
    if (i < 7) for (let x = aw; x >= 0; x -= 6) q.lineTo(x, corta(i, x / aw) * ah + oy); else { q.lineTo(aw, h + 5); q.lineTo(0, h + 5); }
    q.closePath(); q.clip(); q.drawImage(arv, 0, oy);
    const n = tela(aw, h), m = n.getContext('2d'); m.drawImage(c, 0, 0); m.globalCompositeOperation = 'multiply'; m.fillStyle = '#7f86cf'; m.fillRect(0, 0, aw, h); m.globalCompositeOperation = 'destination-in'; m.drawImage(c, 0, 0);
    return { c, n, y0, y1, pe: i < 7 ? MEIO[i] : .93 };
  });
  const meia = (() => { const c = tela(90, 128), q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(arv, 0, 0, 90, 128); const d = q.getImageData(0, 0, 90, 128).data, o = []; for (let y = 0; y < 128; y++) { let a = 45, b = 45; for (let x = 0; x < 90; x++) if (d[(y * 90 + x) * 4 + 3] > 90) { a = min(a, x); b = max(b, x); } o.push(min(45 - a, b - 45) / 90); } return v => { const y = prende(v, 0, .999) * 128 | 0; return (o[max(0, y - 2)] + o[y] + o[min(127, y + 2)]) / 3; }; })();
  const andarDe = (u, v) => { for (let i = 0; i < 7; i++) if (v < corta(i, u)) return i; return 7; };

  // Lugares das bolinhas: qualquer quantidade fica espalhada por igual.
  const acum = [0]; for (let i = 0; i < 100; i++) acum.push(acum[i] + meia(.15 + .71 * i / 100));
  const vagas = Array.from({ length: 140 }, (_, i) => { const a = (.31 + (i + 1) * .7548776662) % 1, b = (.62 + (i + 1) * .5698402910) % 1; let k = 0; while (acum[k + 1] < a * acum[100]) k++; const v = .15 + .71 * k / 100, u = .5 + (b * 2 - 1) * .8 * meia(v) + .004; return { u, v, i: andarDe(u, v) }; });
  const espaco = [1, 1]; for (let n = 2; n <= 140; n++) { let m = espaco[n - 1]; for (let j = 0; j < n - 1; j++) m = min(m, hypot((vagas[j].u - vagas[n - 1].u) * RAZ, vagas[j].v - vagas[n - 1].v)); espaco[n] = m; }
  const luzes = Array.from({ length: 74 }, (_, i) => { const v = .1 + .78 * ((i * .7548 + .1) % 1) ** .72, u = .5 + (((i * .5698 + .4) % 1) * 2 - 1) * .9 * meia(v); return { u, v, i: andarDe(u, v), f: random() * TAU, q: .7 + random() * .7 }; });
  const contas = []; [[.21, 1], [.315, -1], [.43, 1], [.57, -1], [.715, 1]].forEach(([v, s], f) => { const n = 12 + f * 7; for (let k = 0; k <= n; k++) { const t = k / n * 2 - 1, vv = v + s * t * .028 + .034 * (1 - t * t), u = .5 + t * .9 * meia(v + s * t * .028); contas.push({ u, v: vv, i: andarDe(u, vv), o: f / 5 + k / n / 5 }); } });

  const LUZ = brilho('255,214,130'), LUZ2 = brilho('255,170,120'), NEVE = brilho('255,255,255', 32, .3), HALO = brilho('255,226,150', 256, .02), FUMACA = brilho('236,232,250', 64, .05), FAISCA = faisca();
  const CONTA = (() => { const c = tela(24, 24), q = c.getContext('2d'), r = q.createRadialGradient(9, 8, 1, 12, 12, 11); r.addColorStop(0, '#ff9a92'); r.addColorStop(.3, '#d22b38'); r.addColorStop(1, '#8a1020'); q.fillStyle = r; q.beginPath(); q.arc(12, 12, 10, 0, TAU); q.fill(); return c; })();

  // ---------- fundo ----------
  let fundoDia, fundoNoite, janelas;
  function pintaVale() {
    const alto = L / A < .8, n = alto ? 'vale-alto' : 'vale'; if (vale === n && fundoDia) return; if (!I[n]) { baixa(n).then(() => { pintaVale(); }).catch(() => {}); if (fundoDia) return; }
    const im = I[n] || I.vale || I['vale-alto'], w = im.width, h = im.height; vale = n; janelas = alto ? [[.12, .583], [.873, .583]] : [[.172, .53], [.836, .535]];
    const faz = noite => { const c = tela(w, h), q = c.getContext('2d'); q.drawImage(im, 0, 0);
      if (noite) { q.globalCompositeOperation = 'multiply'; const d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#4a4fa8'); d.addColorStop(.42, '#6a5cae'); d.addColorStop(1, '#7d83cc'); q.fillStyle = d; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(255,250,235,${.25 + random() * .6})`; q.beginPath(); q.arc(random() * w, random() ** 1.4 * h * .36, .6 + random() * 1.3, 0, TAU); q.fill(); } }
      q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, 0, 0, h * .34); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); q.fillStyle = m; q.fillRect(0, 0, w, h); return c; };
    fundoDia = faz(false); fundoNoite = faz(true);
  }
  function mede() { L = innerWidth; A = innerHeight; D = min(devicePixelRatio || 1, teto, Math.sqrt(3.6e6 / (L * A))); cv.width = Math.round(L * D); cv.height = Math.round(A * D); pintaVale(); }
  addEventListener('resize', mede); mede();

  // ---------- estado ----------
  const ST = 5.1, FIM = 8.2;                       // instante em que a estrela pousa e fim da abertura
  let T = 0, ab = -1, avisos = [], noite = 0, querNoite = (h => h >= 18 || h < 6)(new Date().getHours()) ? 1 : 0, forca = 0, rajada = 0;
  const alvo = { cx: L / 2, base: A * .82, h: A * .62 }, at = { ...alvo }, foco = { id: null, k: 0, x: L / 2, y: A / 2 }, rato = { x: 0, y: 0, ax: 0, ay: 0 };
  const bolas = new Map(), brancas = Array.from({ length: 140 }, (_, i) => ({ vaga: i, cor: 0, a: 0, va: 0, e: 0, f: random() * TAU })), presentes = [{ n: 'presente1', x: -.31, s: .15, z: 1 }, { n: 'presente2', x: .29, s: .165, z: 0 }, { n: 'presente3', x: .12, s: .125, z: 2 }].map(p => ({ ...p, abre: 0, quer: 0, pula: 0 }));
  let ordem = 0; const estrela = { gira: 0, pulsa: 0 }, chuva = [], neve = Array.from({ length: L < 700 ? 90 : 170 }, () => ({ x: random(), y: random(), z: .25 + random() ** 1.7, f: random() * TAU, v: .6 + random() * .8 }));
  const parte = (x, y, n, o = {}) => { for (let i = 0; i < n && chuva.length < 420; i++) { const a = o.a ?? random() * TAU, v = (o.v || 120) * (.3 + random()); chuva.push({ x, y, vx: cos(a + (random() - .5) * (o.leque || 0)) * v, vy: sin(a + (random() - .5) * (o.leque || 0)) * v - (o.sobe || 0), t: 0, d: (o.d || .9) * (.6 + random() * .8), r: (o.r || 5) * (.5 + random()), g: o.g ?? 160, n: o.neve, c: o.cor }); } };

  const H = () => at.h, topo = () => at.base - at.h, balanco = v => H() * (1 - v) ** 1.6 * (.0065 * sin(T * .8) + .004 * sin(T * 1.7 + 1)) * (1 + forca * 5) * (parado ? 0 : 1);
  const cresce = i => ab < 0 ? 0 : pulo((ab - 2.05 - (7 - i) * .27) / .75, 1.5);
  function noAndar(i, f) { const a = andares[i], s = cresce(i); if (s <= 0) return; g.save(); g.translate(at.cx + balanco(a.pe), topo() + a.pe * H()); g.rotate((parado ? 0 : 1) * (.006 * sin(T * 1.15 + i * .7) * (1 + forca * 3))); g.scale(mistura(.55, 1, s), s); f(a); g.restore(); }
  function ponto(u, v, i) { const a = andares[i], s = cresce(i), r = (parado ? 0 : 1) * .006 * sin(T * 1.15 + i * .7) * (1 + forca * 3), x = (u - .5) * H() * RAZ * mistura(.55, 1, s), y = (v - a.pe) * H() * s; return [at.cx + balanco(a.pe) + x * cos(r) - y * sin(r), topo() + a.pe * H() + x * sin(r) + y * cos(r)]; }
  // Bolinha de enfeite cresce até onde dá sem encostar nas fotos nem nas outras. Devolve 0 se não couber.
  const longe = (a, b) => hypot((vagas[a].u - vagas[b].u) * RAZ, vagas[a].v - vagas[b].v);
  // Cores bem misturadas: cada bolinha usa a cor que está mais longe dela.
  brancas.forEach((b, i) => { let melhor = -1; for (let c = 0; c < 6; c++) { let d = 9; for (let j = 0; j < i; j++) if (brancas[j].cor === c) d = min(d, longe(i, j)); d *= c === 0 || c === 5 ? 1.25 : 1; if (d > melhor) { melhor = d; b.cor = c; } } });
  let folgas = [], chaveF = '';
  function folga(vaga) {
    const fotos = [...bolas.values()].map(b => b.vaga), k = fotos.join();
    if (k !== chaveF || !folgas.length) {
      chaveF = k; const dona = new Set(fotos), rf = raio() / H(), total = min(140, max(64, fotos.length + 26)), postas = []; folgas = Array(140).fill(0);
      for (let i = 0; i < total; i++) { if (dona.has(i)) continue; let r = .029 - .008 * ((i * 7 % 5) / 4); for (const f of fotos) r = min(r, longe(i, f) - rf * 1.04); for (const j of postas) r = min(r, longe(i, j) - folgas[j]); if (r > .0125) { folgas[i] = r; postas.push(i); } }
    }
    return folgas[vaga] * H();
  }
  const raio = () => H() * min(.068, .57 * espaco[max(13, bolas.size)]);

  function bolinha(b, r, sprite, foto) {
    const v = vagas[b.vaga], [x, y] = ponto(v.u, v.v, v.i), s = pulo(b.e, 2.2); b.x = x; b.y = y; b.r = r * s; if (s <= 0) return;
    const an = b.a + (parado ? 0 : .05 * sin(T * 1.6 + b.f)); g.save(); g.translate(x, y - r * 1.02); g.rotate(an); g.scale(s, s); const w = r * (foto ? 2.5 : 2), h = foto ? w : w * sprite.height / sprite.width; g.drawImage(sprite, -w / 2, foto ? -r * .28 : 0, w, h); g.restore();
  }
  function solta(b, dt) { b.va += (-26 * b.a - 1.9 * b.va + forca * 3 * sin(T * 3 + b.f)) * dt; b.a = prende(b.a + b.va * dt, -.9, .9); }

  // ---------- estrela ----------
  const estTam = () => H() * .155;
  function ondeEstrela() {
    const bx = L / 2, by = A * (L < 700 ? .25 : .27), bs = min(L * .44, A * .3), px = at.cx + balanco(0) , py = topo() - estTam() * .18, s = estTam();
    if (ab < 0) return { x: bx + 5 * sin(T * .9), y: by, s: bs * (1 + .012 * sin(T * 2)), r: .05 * sin(T * .9), fio: 1 };
    const espera = [mistura(bx, px, suave(ab / 3)), mistura(by, max(A * .13, py - A * .1), suave(ab / 3.6))];
    if (ab < ST) { const k = prende((ab - ST + .75) / .75), q = k * k * k - .35 * sin(k * PI) * (1 - k); return { x: mistura(espera[0] + sin(ab * 3) * 14 * (1 - k), px, suave(k)), y: mistura(espera[1], py, q), s: mistura(mistura(bs, s * 1.5, suave(ab / 2.6)), s, k), r: .22 * sin(ab * 2.6) * prende(ab * 2) * (1 - k) + k * k * TAU * .4 * 0, fio: 1 - prende(ab * 2.4) }; }
    const p = prende((ab - ST) / .7), sq = sin(p * PI * 3) * (1 - p) * .2; return { x: px, y: py, s: s * (1 + sq + .03 * estrela.pulsa), r: .03 * sin(T * .8 + 1) + estrela.gira, fio: 0 };
  }
  function desenhaEstrela(e, dia) {
    const f = ab < 0 ? 1 : ab < ST ? .8 : 1 + max(0, 1.4 - (ab - ST)) * 1.3; g.save(); g.translate(e.x, e.y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = prende(.5 * f * (1 - .3 * dia)); const R = e.s * 1.5 * f; g.drawImage(HALO, -R, -R, R * 2, R * 2);
    g.fillStyle = '#ffdf94'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + T * .05, c = e.s * (i % 2 ? 1.05 : .8) * (1 + .16 * sin(T * 1.3 + i * 2.1)) * Math.sqrt(f), w = e.s * .018; g.globalAlpha = .16 + .1 * sin(T * 1.7 + i); for (const z of [1, .72]) { g.beginPath(); g.moveTo(cos(a + PI / 2) * w, sin(a + PI / 2) * w); g.lineTo(cos(a) * c * z, sin(a) * c * z); g.lineTo(cos(a - PI / 2) * w, sin(a - PI / 2) * w); g.fill(); } } g.restore();
    if (e.fio > 0) { g.globalAlpha = e.fio; g.strokeStyle = '#e8c878'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(L / 2, -10); g.quadraticCurveTo(mistura(L / 2, e.x, .6), e.y * .5, e.x + sin(e.r) * e.s * .5, e.y - cos(e.r) * e.s * .49); g.stroke(); g.globalAlpha = 1; }
    g.save(); g.translate(e.x, e.y); g.rotate(e.r); g.drawImage(I.estrela, -e.s / 2, -e.s * .5, e.s, e.s * I.estrela.height / I.estrela.width); g.restore();
  }

  function treno() { const p = (T % 46 - 6) / 15; if (parado || p < 0 || p > 1 || ab < FIM) return; const w = prende(L * .3, 170, 380), h = w * I.treno.height / I.treno.width, x = mistura(-w, L + w * .3, p), y = A * (.3 - .13 * sin(p * PI)) + 5 * sin(T * 2.4); g.save(); g.translate(x + w / 2, y); g.rotate(-.12 * cos(p * PI)); g.drawImage(I.treno, -w / 2, -h / 2, w, h); g.restore(); if (random() < .5) parte(x + w * .06, y + h * .35, 1, { v: 22, g: 24, d: 1.5, r: 4 }); }

  // ---------- quadro ----------
  const porQuadro = []; let antes = performance.now(), lentos = 0, quadros = 0, festaAte = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro); if (document.hidden) { antes = agora; return; }
    const real = (agora - antes) / 1000, dt = min(.05, real); antes = agora; T += dt; quadros++;
    if (real > .034) lentos++; if (quadros >= 90) { if (lentos > 55 && teto > 1) { teto = max(1, teto * .8); mede(); } quadros = lentos = 0; }
    const eraA = ab; if (ab >= 0 && ab < 60) ab += dt; avisos = avisos.filter(a => ab >= a.t ? (a.f(), false) : true);
    const k = 1 - Math.exp(-dt * 4.2); for (const c in alvo) at[c] += (alvo[c] - at[c]) * k; noite += (querNoite - noite) * (1 - Math.exp(-dt * 1.6)); rajada = max(0, rajada - dt); forca += ((rajada > 0 ? 1 : 0) - forca) * (1 - Math.exp(-dt * 1.4));
    rato.ax += (rato.x - rato.ax) * k * .5; rato.ay += (rato.y - rato.ay) * k * .5; estrela.gira *= Math.exp(-dt * 2.2); estrela.pulsa = max(0, estrela.pulsa - dt);
    const cam = ab < 0 ? 1 : 1 - vaiVem(ab / 3), dx = parado ? 0 : rato.ax * 12 + sin(T * .11) * 6, dy = parado ? 0 : rato.ay * 7;
    foco.k += ((foco.id ? 1 : 0) - foco.k) * (1 - Math.exp(-dt * 5)); const fb = foco.id && bolas.get(foco.id); if (fb?.x) { foco.x += (fb.x - foco.x) * k * 1.5; foco.y += (fb.y - foco.y) * k * 1.5; }
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'medium';
    const zoom = 1 + foco.k * .75 + cam * cam * .0; if (foco.k > .002) { g.translate(foco.x, foco.y); g.scale(zoom, zoom); g.translate(-foco.x, -foco.y); }

    // céu e vale
    const e = max(L * 1.05 / fundoDia.width, A * 1.04 / fundoDia.height), vw = fundoDia.width * e, vh = fundoDia.height * e, desce = cam * A * 1.32, sobe = min(0, at.base - A * .8), vy = A - vh + 4 + desce + dy * .4 + sobe * .95, puxa = (at.cx - L / 2) * .16, vx = (L - vw) / 2 + prende(-dx + puxa, -(vw - L) / 2, (vw - L) / 2);
    const ch = max(A * 1.75, L * .75 * 1.05), cw = max(L * 1.05, ch * 4 / 3), cy = vy - ch + vh * .34; g.drawImage(I.ceu, (L - cw) / 2 - dx * .5, cy, cw, ch); if (cy + ch < A) { g.fillStyle = '#86a0e4'; g.fillRect(-5, cy + ch - 1, L + 10, A); }
    if (vy < A) {
      if (vy + vh < A) { g.fillStyle = noite > .5 ? '#5a5cb4' : '#a9b2ee'; g.fillRect(-5, vy + vh - 2, L + 10, A); }
      g.drawImage(fundoDia, vx, vy, vw, vh); if (noite > .01) { g.globalAlpha = noite; g.drawImage(fundoNoite, vx, vy, vw, vh); g.globalAlpha = 1; }
      g.globalCompositeOperation = 'lighter'; for (const [i, j] of janelas) { const r = vw * .05 * (1 + .05 * sin(T * 3 + i * 9)); g.globalAlpha = .28 + .5 * noite; g.drawImage(LUZ, vx + i * vw - r, vy + j * vh - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over';
      for (const [i, j] of janelas) for (let q = 0; q < 4; q++) { const p = (T * .09 + q / 4) % 1, r = vw * (.008 + p * .02); g.globalAlpha = .4 * sin(p * PI); g.drawImage(FUMACA, vx + (i + .012 + p * .016 + .004 * sin(T + q)) * vw - r, vy + (j - .045 - p * .1) * vh - r, r * 2, r * 2); } g.globalAlpha = 1;
    }
    if (ab < 3) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 34; i++) { const x = (i * .618 % 1) * L, y = (i * .377 % 1) * A * 1.1 + desce - A * 1.32, s = 3 + 7 * max(0, sin(T * (.7 + i % 5 * .2) + i * 2)); g.globalAlpha = .8 * s / 10; g.drawImage(NEVE, x - s / 2, y - s / 2, s, s); } g.restore(); }
    treno(); flocos(0, dt, cam);

    // árvore
    const mundo = desce; g.save(); g.translate(dx * .25, mundo);
    if (ab > 1.6) {
      const q = suave((ab - 1.6) / 2), rw = H() * RAZ * .56 * q; g.save(); g.translate(at.cx, at.base - H() * .012); g.scale(1, .16); const s = g.createRadialGradient(0, 0, 0, 0, 0, rw); s.addColorStop(0, `rgba(52,54,130,${.5 + .15 * noite})`); s.addColorStop(.6, 'rgba(66,70,150,.26)'); s.addColorStop(1, 'rgba(80,84,170,0)'); g.fillStyle = s; g.fillRect(-rw, -rw, rw * 2, rw * 2); g.restore();
      const acesa = prende((ab - 5.5) / .5); if (acesa) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (.2 + .42 * noite) * acesa; const r = H() * .72; g.drawImage(HALO, at.cx - r, topo() + H() * .5 - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      for (let i = 7; i >= 0; i--) noAndar(i, a => { const w = H() * RAZ, y = (a.y0 - a.pe) * H(), h = (a.y1 - a.y0) * H(); g.drawImage(a.c, -w / 2, y, w, h); if (noite > .02) { g.globalAlpha = noite * .6; g.drawImage(a.n, -w / 2, y, w, h); g.globalAlpha = 1; } });
      const pg = prende((ab - 5.15) / 1.25), cr = H() * .0125; if (pg) for (const c of contas) { if (c.o > pg) break; const [x, y] = ponto(c.u, c.v, c.i), r = cr * pulo((pg - c.o) * 9); g.drawImage(CONTA, x - r / 2, y - r / 2, r, r); }
      const susto = 1 + 2.2 * max(0, 1 - abs(ab - 5.75) / .35); if (acesa) { g.globalCompositeOperation = 'lighter'; luzes.forEach((l, i) => { if (acesa * luzes.length < i) return; const [x, y] = ponto(l.u, l.v, l.i), p = .55 + .45 * sin(T * 1.9 * l.q + l.f), r = H() * .024 * l.q * (.8 + .35 * p) * susto; g.globalAlpha = prende((.45 + .55 * p) * (.75 + .25 * noite)); g.drawImage(i % 5 ? LUZ : LUZ2, x - r, y - r, r * 2, r * 2); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      const r = raio(), n = bolas.size, vez = v => 5.95 + vagas[v].v * 1.7;
      for (const b of brancas) { const fr = folga(b.vaga), some = !fr; if (fr) b.rq = fr; if (!some && ab > vez(b.vaga)) b.e = min(1, b.e + dt * 1.8); else if (some) b.e = max(0, b.e - dt * 3); solta(b, dt); if (b.e > 0) bolinha(b, b.rq, I['bola' + b.cor]); }
      for (const b of bolas.values()) {
        if (b.voo) continue; if (ab < vez(b.vaga)) continue; const era = b.e; b.e = min(1, b.e + dt * 1.6); if (!era && ab < FIM + 1) parte(...ponto(vagas[b.vaga].u, vagas[b.vaga].v, vagas[b.vaga].i), 5, { v: 70, r: 4, d: .6 });
        if (b.e >= 1 && b.abre < 1) { b.abre = min(1, b.abre + dt * 1.15); pintarBolinha(b.q, b.img, b.cor, 256, b.abre, b.f); } solta(b, dt); bolinha(b, r * 1.02, b.c, true);
      }
    }
    if (ab > 6.3) presentes.slice().sort((a, b) => a.z - b.z).forEach((p, i) => {
      const t = prende((ab - 6.4 - presentes.indexOf(p) * .22) / .75); if (!t) return; const im = I[p.n], w = H() * p.s, h = w * im.height / im.width, x = at.cx + p.x * H() * RAZ, y = at.base + H() * (.012 + .02 * p.z) - (1 - quica(t)) * H() * .7; if (t > .36 && !p.caiu) { p.caiu = 1; parte(x, at.base + H() * .02, 14, { v: 70, sobe: 50, neve: 1, r: 6, d: .7 }); }
      p.abre += (p.quer - p.abre) * (1 - Math.exp(-dt * 7)); p.pula = max(0, p.pula - dt * 1.6); const cor = h * (i || 1 ? { presente1: .425, presente2: .36, presente3: .425 }[p.n] : 0), sq = 1 + .07 * sin(p.pula * PI * 4) * p.pula; p.cx = x; p.cy = y - h / 2; p.r = w * .6;
      g.save(); g.globalAlpha = .34; g.fillStyle = '#454a9c'; g.beginPath(); g.ellipse(x + w * .06, y - h * .005, w * .55, w * .07, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.translate(x, y); g.scale(2 - sq, sq); const k = im.height / h;
      if (p.abre > .02) { g.fillStyle = '#3c1626'; g.beginPath(); g.ellipse(0, -h + cor, w * .455, w * .05, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.abre * .8; g.drawImage(HALO, -w, -h + cor - w * 1.2, w * 2, w * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      g.drawImage(im, 0, cor * k, im.width, im.height - cor * k, -w / 2, -h + cor, w, h - cor);
      g.save(); g.translate(-w * .46 * p.abre, -h + cor - p.abre * h * .3); g.rotate(-.5 * p.abre); g.drawImage(im, 0, 0, im.width, cor * k, -w / 2, -cor, w, cor); g.restore(); g.restore();
    });
    g.restore();
    // montinho de neve no pé da árvore
    const es = ondeEstrela(); g.save(); g.translate(ab < 0 ? 0 : dx * .25 * prende(ab / 3), 0); desenhaEstrela(es, 1 - noite); g.restore(); estrela.x = es.x; estrela.y = es.y; estrela.r = es.s * .55; if (ab > 0 && ab < ST && random() < .75) parte(es.x, es.y, 1, { v: 40, g: 60, d: 1.1, r: 6 });

    // bolinha nova voando até a árvore
    for (const b of bolas.values()) if (b.voo) {
      const v = b.voo; v.t += dt / 1.9; const t = prende(v.t), q = vaiVem(t), z = vagas[b.vaga], [ax, ay] = ponto(z.u, z.v, z.i), r = mistura(v.r, raio(), suave(t * 1.1)), mx = mistura(v.x, ax, q), my = mistura(v.y, ay, q) - sin(t * PI) * A * .16, s = min(1, .4 + v.t * 4); b.x = ax; b.y = ay; b.r = raio();
      g.save(); g.translate(mx, my); g.rotate(sin(t * PI * 3) * .35 * (1 - t)); g.scale(s, s); g.drawImage(b.c, -r * 1.25, -r * 1.3, r * 2.5, r * 2.5); g.restore(); parte(mx, my, 2, { v: 45, g: 90, d: 1, r: 6 });
      if (t >= 1) { b.voo = null; b.e = 1; b.va = 5; parte(ax, ay, 46, { v: 230, d: 1.2, r: 8 }); for (const o of [...bolas.values(), ...brancas]) if (o !== b && o.x) { const d = hypot(o.x - ax, o.y - ay); o.va += 3.4 * Math.sign(o.x - ax || 1) * Math.exp(-d / (H() * .2)); } b.chegou?.(); }
    }
    flocos(1, dt, cam);
    for (let i = chuva.length - 1; i >= 0; i--) { const p = chuva[i]; p.t += dt; if (p.t > p.d) { chuva[i] = chuva[chuva.length - 1]; chuva.pop(); continue; } p.vy += p.g * dt; p.vx *= 1 - dt * 1.4; p.vy *= 1 - dt * .9; p.x += p.vx * dt; p.y += p.vy * dt; const q = 1 - p.t / p.d, r = p.r * (p.n ? 1 : .5 + q); g.globalAlpha = q; if (p.n) g.drawImage(NEVE, p.x - r, p.y - r, r * 2, r * 2); else if (p.c) { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, r * .5, 0, TAU); g.fill(); } else g.drawImage(FAISCA, p.x - r, p.y - r, r * 2, r * 2); } g.globalAlpha = 1;
    if (T < festaAte && random() < dt * 2.2) { const c = ['#f3c25a', '#e2485a', '#f7b2bd', '#9fb7f2', '#fff3d6'][random() * 5 | 0], x = L * (.12 + random() * .76), y = A * (.1 + random() * .3); parte(x, y, 34, { v: 260, d: 1.5, r: 7, cor: c, g: 90 }); parte(x, y, 10, { v: 180, d: 1.2, r: 8, g: 90 }); }
    if (eraA < ST && ab >= ST) { parte(es.x, es.y, 50, { v: 300, d: 1.2, r: 9 }); for (const f of pousou) f(); }
    for (const f of porQuadro) f(dt);
  }
  function flocos(frente, dt, cam) {
    if (parado && T > 1) return; const m = neve.length; for (let i = 0; i < m; i++) { const f = neve[i]; if ((f.z > .62) !== !!frente) continue; if (i > m * (.6 + .4 * forca)) continue;
      f.y += dt * f.v * f.z * (.075 + forca * .16) - (ab > 0 && ab < 3 ? dt * .28 * f.z * sin(ab / 3 * PI) : 0); f.x += dt * (.012 * sin(T * .7 + f.f) + forca * .34 * f.z); if (f.y > 1.03) f.y -= 1.06; if (f.y < -.05) f.y += 1.07; if (f.x > 1.03) f.x -= 1.06;
      const r = 1.3 + f.z * f.z * (frente ? 5.2 : 3.4); g.globalAlpha = frente ? .8 : .7; g.drawImage(NEVE, f.x * L - r, f.y * A - r, r * 2, r * 2); } g.globalAlpha = 1;
  }

  // ---------- toque ----------
  let toca = () => {}; const pousou = []; let ini = null, ult = null;
  const acha = (x, y) => {
    if (ab < 0) return ['ceu']; if (ab < FIM - 1.2) return ['pular']; if (hypot(x - estrela.x, y - estrela.y) < max(26, estrela.r)) return ['estrela'];
    const rx = dxT(); let m = null, d = 1e9; for (const [id, b] of bolas) { if (!b.x) continue; const q = hypot(x - b.x - rx, y - b.y) / max(20, b.r * 1.25); if (q < 1 && q < d) { d = q; m = id; } } if (m) return ['bola', m];
    for (const p of presentes) if (p.cx && hypot(x - p.cx - rx, y - p.cy) < p.r) return ['presente', presentes.indexOf(p)];
    for (const b of brancas) if (b.e > .5 && hypot(x - b.x - rx, y - b.y) < max(16, b.r * 1.2)) return ['vazia', b];
    return y > A * .45 && y < A * .68 ? ['vale'] : ['nada'];
  };
  const dxT = () => (parado ? 0 : rato.ax * 12 + sin(T * .11) * 6) * .25;
  cv.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, T]; ult = [e.clientX, e.clientY]; });
  addEventListener('pointermove', e => { rato.x = e.clientX / L * 2 - 1; rato.y = e.clientY / A * 2 - 1; if (e.target !== cv) return; const vx = ult ? e.clientX - ult[0] : 0; ult = [e.clientX, e.clientY]; if (ab > FIM) for (const b of [...bolas.values(), ...brancas]) if (b.x && hypot(b.x - e.clientX, b.y - e.clientY) < b.r + 26) b.va = prende(b.va - vx * .05, -6, 6); cv.style.cursor = ['nada'].includes(acha(e.clientX, e.clientY)[0]) ? '' : 'pointer'; });
  cv.addEventListener('pointerup', e => { if (!ini || hypot(e.clientX - ini[0], e.clientY - ini[1]) > 14) return; const [o, q] = acha(e.clientX, e.clientY); if (o === 'vazia') { q.va = 6; parte(q.x, q.y, 10, { v: 90, r: 5, d: .7 }); } if (o === 'estrela') { estrela.gira = TAU; estrela.pulsa = 1; parte(estrela.x, estrela.y, 30, { v: 220, r: 8 }); } if (o === 'presente') presentes[q].pula = 1; if (o === 'vale') querNoite = 1 - querNoite; toca(o, o === 'vazia' ? null : q); });
  requestAnimationFrame(quadro);

  const marca = (t, f) => ab >= t ? f() : avisos.push({ t, f });
  return {
    descer: () => new Promise(ok => { if (ab < 0) ab = parado ? 60 : 0; marca(7.1, ok); }), pular: () => { if (ab < FIM) { ab = FIM; for (const p of presentes) p.caiu = 1; } },
    em: marca, aoPousar: f => pousou.push(f), noCeu: () => ab < 0, pronta: () => ab >= FIM,
    por(id, img, novo, de) { let b = bolas.get(id); if (!b) { const c = tela(256, 256); b = { c, q: c.getContext('2d'), a: 0, va: 0, e: 0, abre: 0, f: random() * TAU, vaga: ordem < 140 ? ordem++ : random() * 140 | 0 }; const livres = new Set([...bolas.values()].map(o => o.vaga)); for (let i = 0; i < 140; i++) if (!livres.has(i)) { b.vaga = i; break; } bolas.set(id, b); if (novo && ab >= FIM) { b.abre = 1; b.voo = { t: 0, x: de?.x ?? L * (.15 + .7 * random()), y: de?.y ?? A + 90, r: de?.r ?? min(L, A) * .16 }; } } b.img = img; b.cor = corDe(id); if (b.abre >= 1 && !b.voo) b.abre = 0; pintarBolinha(b.q, img, b.cor, 256, b.abre, b.f); return new Promise(ok => { if (b.voo) b.chegou = ok; else ok(); }); },
    tirar(id) { const b = bolas.get(id); if (b?.x) parte(b.x, b.y, 16, { neve: 1, v: 90, r: 5 }); bolas.delete(id); }, tem: id => bolas.has(id),
    focar(id) { const b = bolas.get(id); if (!b) return; if (!foco.id) { foco.x = b.x || L / 2; foco.y = b.y || A / 2; } foco.id = id; }, desfocar() { foco.id = null; },
    posTela(id) { const b = bolas.get(id); return b?.x && !b.voo && b.e >= 1 ? { x: b.x + dxT(), y: b.y, r: b.r } : null; }, aoTocar: f => toca = f, aCadaQuadro: f => porQuadro.push(f),
    quadro(x0, y0, x1, y1) { const h = max(90, min((y1 - y0) / 1.15, (x1 - x0) / RAZ * .97)); alvo.cx = (x0 + x1) / 2; alvo.h = h; alvo.base = y1 - h * .03; if (ab < 0) Object.assign(at, alvo); },
    presente(i, v) { presentes[i].quer = v ? 1 : 0; if (v) parte(presentes[i].cx, presentes[i].cy - presentes[i].r, 26, { v: 190, sobe: 160, r: 7, a: -PI / 2, leque: 1.6 }); }, posPresente: i => ({ x: presentes[i].cx, y: presentes[i].cy }), posEstrela: () => ({ x: estrela.x, y: estrela.y }),
    nevasca() { rajada = 7; }, festa() { festaAte = T + 14; }, brilhar: (x, y, n = 30) => parte(x, y, n, { v: 220, r: 8 }), noite: v => { if (v != null) querNoite = v; return querNoite; }, daVez: () => { const v = [...bolas].filter(([, b]) => b.e >= 1 && !b.voo); return v.length ? v[random() * v.length | 0][0] : null; }
  };
}
