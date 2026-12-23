// Trilha de caixinha de música tocada pelo próprio navegador (canções em domínio público) e efeitos.
let ctx, saida, musica, eco, tocando = false, faixa = 0, prox = 0, fila = [], timer;
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 440 * Math.pow(2, (NOTA[n[0]] + (+n.at(-1) + 1) * 12 + (n[1] === '#' ? 1 : 0) - 69) / 12);
const le = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n, +(d || 1)]; });
const FAIXAS = [
  { nome: 'Bate o sino', bpm: 176, tempos: 4, guizo: true,
    mel: `E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2
          E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4
          G4 E5 D5 C5 G4:3 G4:.5 G4:.5 G4 E5 D5 C5 A4:4 A4 F5 E5 D5 B4:4 G5 G5 F5 D5 E5:4
          G4 E5 D5 C5 G4:4 G4 E5 D5 C5 A4:3 A4 A4 F5 E5 D5 G5 G5 G5 G5 A5 G5 F5 D5 C5:2 G5:2`,
    har: 'C C C C F C D G C C C C F C G C C C C F F G G C C C C F F G G C' },
  { nome: 'Noite feliz', bpm: 92, tempos: 3,
    mel: `G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3
          A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6`,
    har: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  { nome: 'Um feliz Natal', bpm: 158, tempos: 3, guizo: true,
    mel: `-:2 G4 C5 C5:.5 D5:.5 C5:.5 B4:.5 A4 A4 A4 D5 D5:.5 E5:.5 D5:.5 C5:.5 B4 G4 G4 E5 E5:.5 F5:.5 E5:.5 D5:.5 C5 A4 G4:.5 G4:.5 A4 D5 B4 C5:2
          G4 C5 C5 C5 B4:2 B4 C5 B4 A4 G4:2 D5 E5 D5:.5 D5:.5 C5:.5 C5:.5 G5 G4 G4:.5 G4:.5 A4 D5 B4 C5:3`,
    har: '- C F D G E a G C C G D G C C G C' }
];
const ACORDE = { C: ['C3', 'E4', 'G4'], F: ['F3', 'A3', 'C4'], G: ['G3', 'B3', 'D4'], D: ['D3', 'F#3', 'A3'], E: ['E3', 'G#3', 'B3'], a: ['A3', 'C4', 'E4'] };

export function ligar() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    saida = ctx.createDynamicsCompressor(); saida.connect(ctx.destination);
    musica = ctx.createGain(); musica.gain.value = 0; musica.connect(saida);
    eco = ctx.createConvolver(); const n = ctx.sampleRate * 2.2, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    eco.buffer = b; const g = ctx.createGain(); g.gain.value = .3; eco.connect(g); g.connect(musica);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function sino(f, t, vol, dur, alvo) {
  for (const [m, v, d] of [[1, 1, 1], [2, .35, .6], [3.01, .16, .35], [5.42, .07, .16]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur * d);
    o.connect(g); g.connect(alvo); if (alvo === musica) g.connect(eco); o.start(t); o.stop(t + dur * d + .02);
  }
}
let chiado;
function guizo(t, v) {
  if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate * .09, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = chiado; f.type = 'bandpass'; f.frequency.value = 7800; f.Q.value = 3; g.gain.value = v; s.connect(f); f.connect(g); g.connect(musica); s.start(t);
}
function monta() {
  const F = FAIXAS[faixa++ % FAIXAS.length], b = 60 / F.bpm; let t = prox;
  for (const [n, d] of le(F.mel)) { if (n !== '-') fila.push([t, 'm', n]); t += d * b; }
  const fim = t; t = prox;
  for (const a of F.har.split(' ')) {
    if (a !== '-') for (let k = 0; k < F.tempos; k++) { const n = ACORDE[a][k === 0 ? 0 : k % 2 ? 1 : 2]; fila.push([t + k * b, null, n]); if (F.guizo) fila.push([t + k * b, 'g', k % 2 ? .1 : .2]); }
    t += F.tempos * b;
  }
  fila.sort((x, y) => x[0] - y[0]); prox = Math.max(fim, t) + 1.6;
}
function passo() {
  if (!tocando || ctx.state !== 'running') return;
  if (fila.length && fila[0][0] < ctx.currentTime - 1) { fila = []; prox = ctx.currentTime + .2; }
  if (!fila.length) { prox = Math.max(prox, ctx.currentTime + .2); monta(); }
  while (fila.length && fila[0][0] < ctx.currentTime + .35) { const [t, tipo, n] = fila.shift(), q = Math.max(t, ctx.currentTime); if (tipo === 'g') guizo(q, n); else if (tipo) sino(hz(n) * 2, q, .15, 1.7, musica); else sino(hz(n), q, .07, 1.3, musica); }
}
const vol = (v, s = .5) => { if (ctx) { musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setTargetAtTime(v, ctx.currentTime, s / 3); } };
let baixo = false;
export function musicaLigada(sim) { ligar(); tocando = sim; clearInterval(timer); if (sim) { timer = setInterval(passo, 90); passo(); } vol(sim ? (baixo ? .06 : .6) : 0); if (!sim) { fila = []; prox = 0; } }
export function abaixar(sim) { baixo = sim; if (tocando) vol(sim ? .06 : .6); }
const fx = f => { if (ctx?.state === 'running' && !baixo) f(ctx.currentTime); };
const PENTA = ['C6', 'D6', 'E6', 'G6', 'A6'];
export const toque = () => fx(t => sino(hz(PENTA[Math.random() * 5 | 0]), t, .12, 1.4, saida));
export const magia = () => fx(t => ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => sino(hz(n), t + .3 + i * .11, .1, 1.3, saida)));
export const queda = () => setTimeout(() => fx(t => ['C7', 'A6', 'G6', 'E6', 'D6', 'C6', 'A5', 'G5', 'E5', 'D5', 'C5'].forEach((n, i) => sino(hz(n), t + i * .19, .055, 1.6, saida))), 60);
export const revela = () => fx(t => ['E5', 'G5', 'C6'].forEach((n, i) => sino(hz(n), t + i * .13, .07, 1.5, saida)));
export const chegou = () => fx(t => { sino(hz('G5'), t, .1, .7, saida); sino(hz('C6'), t + .11, .1, .9, saida); });
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
