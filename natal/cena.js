// Cena 3D: árvore, luzes, neve, estrela, presentes e as bolinhas com foto.
import * as T from './vendor/three.module.min.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ALT = 9.4, BASE = 1.25, RAIO = 3.9;               // medidas da árvore
const PASTEIS = [['#fff0bd', '#d9992b', '#7a4a0c'], ['#ffc9bf', '#c22c35', '#5c0c14'], ['#ffffff', '#b9c4cc', '#5c6a75'], ['#c9f2d9', '#2c8a5c', '#0c3f2a']];

function sorteio(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const raioEm = h => RAIO * Math.pow(1 - h, 0.92) * (1.04 - 0.2 * ((h * 8) % 1)) + 0.1;
// Soma luz sem escurecer o que está atrás do canvas transparente.
const luz = de => ({ blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: de, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function texturaGalho() {
  const [c, g] = tela(512, 256), r = sorteio(5);
  g.lineCap = 'round';
  const agulhas = (x, y, ang, comp, n) => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    g.strokeStyle = '#4b3a22'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * comp, y + dy * comp); g.stroke();
    for (let i = 0; i < n; i++) {
      const p = i / n, px = x + dx * comp * p, py = y + dy * comp * p, l = (34 - 14 * p) * (.7 + r() * .5);
      for (const s of [-1, 1]) {
        const a = ang + s * (.55 + r() * .5), v = 95 + r() * 85;
        g.strokeStyle = `rgb(${v * .45},${v},${v * .62})`; g.lineWidth = 3.4;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
      }
    }
  };
  agulhas(6, 128, 0, 470, 74);
  for (const [x, a, l] of [[90, .62, 150], [90, -.62, 150], [190, .56, 150], [190, -.56, 150], [290, .5, 120], [290, -.5, 120], [380, .45, 70], [380, -.45, 70]]) agulhas(x, 128, a, l, 26);
  // neve pousada nas pontas
  for (let i = 0; i < 46; i++) { const x = 230 + r() * 300, y = 128 + (r() - .5) * 190 * (1.1 - x / 640); g.fillStyle = `rgba(236,246,250,${.35 + r() * .5})`; g.beginPath(); g.arc(x, y, 2 + r() * 5, 0, 7); g.globalCompositeOperation = 'source-atop'; g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

function texturaBrilho(raios) {
  const [c, g] = tela(256, 256);
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgba(255,244,205,.95)'); d.addColorStop(.16, 'rgba(255,214,120,.45)'); d.addColorStop(.5, 'rgba(255,180,70,.1)'); d.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = d; g.fillRect(0, 0, 256, 256);
  if (raios) { g.translate(128, 128); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); const l = g.createLinearGradient(0, 0, i % 2 ? 80 : 124, 0); l.addColorStop(0, 'rgba(255,240,190,.55)'); l.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(0, -4); g.lineTo(124, 0); g.lineTo(0, 4); g.fill(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

// Desenha a bolinha: aro metálico, foto dentro do vidro, reflexos e a tampinha dourada.
export function pintarBolinha(g, img, cor, L = 384) {
  const e = L / 384, cx = 192, cy = 264, R = 114, [cl, md, es] = PASTEIS[cor % PASTEIS.length];
  g.save(); g.clearRect(0, 0, L, L); g.scale(e, e);
  g.strokeStyle = '#e8c169'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 112, 15, 0, 7); g.stroke();
  let q = g.createLinearGradient(cx - 26, 0, cx + 26, 0); q.addColorStop(0, '#8a5a12'); q.addColorStop(.35, '#ffeeb0'); q.addColorStop(.6, '#d79a30'); q.addColorStop(1, '#6d430a');
  g.fillStyle = q; g.beginPath(); g.roundRect(cx - 26, 126, 52, 34, 6); g.fill();
  g.strokeStyle = 'rgba(80,45,5,.45)'; g.lineWidth = 2; for (let x = -18; x <= 18; x += 9) { g.beginPath(); g.moveTo(cx + x, 129); g.lineTo(cx + x, 156); g.stroke(); }
  q = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); q.addColorStop(0, cl); q.addColorStop(.38, md); q.addColorStop(.55, cl); q.addColorStop(.72, md); q.addColorStop(1, es);
  g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, R - 11, 0, 7); g.clip();
  if (img) g.drawImage(img, cx - R + 11, cy - R + 11, 2 * R - 22, 2 * R - 22); else { g.fillStyle = es; g.fillRect(0, 0, 400, 400); }
  q = g.createRadialGradient(cx - 18, cy - 24, R * .5, cx, cy, R); q.addColorStop(0, 'rgba(10,15,30,0)'); q.addColorStop(.75, 'rgba(10,15,30,.1)'); q.addColorStop(1, 'rgba(10,15,30,.55)');
  g.fillStyle = q; g.fillRect(0, 0, 400, 400);
  g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(cx - 50, cy - 62, 36, 15, -.72, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - 62, cy - 58, 9, 5, -.8, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,214,140,.5)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R - 20, .35, 1.25); g.stroke();
  g.restore(); g.restore();
}
export const corDe = id => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PASTEIS.length;

export function criarCena(canvas, fundo) {
  const leve = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 120), arv = new T.Group();
  cena.add(arv);
  const r = sorteio(2512), tempo = { value: 0 }, M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), C = new T.Color();

  // ambiente para os reflexos das bolas
  {
    const s = new T.Scene(), cx = (cor, f, x, y, z, a, b) => { const m = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color('#0c2233');
    cx('#ffd9a0', 7, -4, 3, 4, 2, 3); cx('#ffb45c', 4, 5, -1, 3, 2, 2); cx('#bfe0ff', 4, 2, 6, -1, 5, 2); cx('#dfeeff', .8, 0, -5, 0, 12, 12); cx('#ffcf8a', 5, 0, 1, -6, 4, 2);
    const p = new T.PMREMGenerator(ren); cena.environment = p.fromScene(s, .03).texture; cena.environmentIntensity = .75; p.dispose();
  }
  cena.add(new T.HemisphereLight('#a8d0ea', '#2a3a30', 1.1));
  const lua = new T.DirectionalLight('#cfe4ff', 1.5); lua.position.set(-8, 14, 9); cena.add(lua);
  const quente = new T.PointLight('#ffb866', 95, 24, 1.8); quente.position.set(4.5, 5, 8.5); cena.add(quente);

  // galhos
  {
    const g = new T.PlaneGeometry(1, .72, 4, 1), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .5, y = p.getY(i); p.setXYZ(i, x, -.42 * x * x - Math.abs(y) * .16, y); n.setXYZ(i, .5, .82, y * .5); }
    const mat = new T.MeshStandardMaterial({ map: texturaGalho(), alphaTest: .3, side: T.DoubleSide, roughness: .85, envMapIntensity: .35 });
    mat.onBeforeCompile = s => {
      s.uniforms.uT = tempo;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(uT*1.2 + instanceMatrix[3].x*1.7 + instanceMatrix[3].y)*.035*position.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'));
    };
    const N = leve ? 2300 : 3400, m = new T.InstancedMesh(g, mat, N), eu = new T.Euler(0, 0, 0, 'YZX');
    for (let i = 0; i < N; i++) {
      const h = Math.min(.985, 1 - Math.sqrt(1 - r() * .999)), fora = i % 4 ? .84 + r() * .2 : .45 + r() * .3;
      const L = (.62 + 1.05 * (1 - h)) * (.8 + r() * .4), a = r() * 6.2832, R = Math.max(0, raioEm(h) * fora - L * .82);
      eu.set((r() - .5) * .9, a, .5 * h - .1 + (r() - .5) * .3);
      V.set(Math.cos(a) * R, BASE + h * ALT + .25, -Math.sin(a) * R);
      M.compose(V, Q.setFromEuler(eu), new T.Vector3(L, L, L * 1.1)); m.setMatrixAt(i, M);
      const f = (i % 4 ? .34 + r() * .42 : .14); m.setColorAt(i, C.setRGB(f * (.85 + r() * .3), f, f * (.66 + r() * .2)));
    }
    m.frustumCulled = false; arv.add(m);
    const miolo = new T.Mesh(new T.ConeGeometry(RAIO * .66, ALT * .92, 24, 1), new T.MeshBasicMaterial({ color: '#06160f' })); miolo.position.y = BASE + ALT * .47; arv.add(miolo);
    const tronco = new T.Mesh(new T.CylinderGeometry(.42, .55, 2, 14), new T.MeshStandardMaterial({ color: '#4a2f1c', roughness: 1 })); tronco.position.y = .8; arv.add(tronco);
  }

  // cordão de contas douradas e bolas lisas
  {
    const ouro = new T.MeshStandardMaterial({ color: '#ffd27a', metalness: .8, roughness: .3, emissive: '#6b4310' }), N = 620;
    const m = new T.InstancedMesh(new T.SphereGeometry(.055, 8, 6), ouro, N);
    for (let i = 0; i < N; i++) { const h = Math.pow(i / N, .82) * .93, a = i / N * 6.2832 * 7, R = raioEm(h) * .98 + .1; m.setMatrixAt(i, M.makeTranslation(Math.cos(a) * R, BASE + h * ALT + .1 + Math.sin(a * 6) * .11, Math.sin(a) * R)); }
    m.frustumCulled = false; arv.add(m);
    const B = 84, b = new T.InstancedMesh(new T.SphereGeometry(1, 24, 18), new T.MeshStandardMaterial({ metalness: .85, roughness: .2 }), B);
    for (let i = 0; i < B; i++) {
      const h = 1 - Math.sqrt(1 - (i + .5) / B * .97), a = i * 2.39996, R = raioEm(h) * .97, s = .13 + .12 * (1 - h) + r() * .04;
      M.makeScale(s, s, s).setPosition(Math.cos(a) * R, BASE + h * ALT, Math.sin(a) * R); b.setMatrixAt(i, M); b.setColorAt(i, C.set(['#c3182b', '#e7a93a', '#c3182b', '#f3dfc0'][i % 4]));
    }
    b.frustumCulled = false; arv.add(b);
  }

  const pontos = (n, enche, vert, frag, unis, soma) => {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3), d = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) enche(i, p, d);
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('d', new T.BufferAttribute(d, 4));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { uT: tempo, uP: escalaPonto, ...unis }, vertexShader: 'attribute vec4 d; uniform float uT,uP; varying vec4 vC;' + vert, fragmentShader: 'varying vec4 vC;' + frag, transparent: true, depthWrite: false, ...(soma ? luz(T.OneFactor) : {}) }));
    m.frustumCulled = false; return m;
  };
  const escalaPonto = { value: 800 };

  // pisca-pisca
  const cores = ['#ffd08a', '#ffd08a', '#ffe4b8', '#ff6a55', '#ffd08a', '#ffbe5c'].map(c => new T.Color(c));
  arv.add(pontos(leve ? 420 : 560, (i, p, d) => {
    const n = leve ? 420 : 560, h = Math.pow(i / n, .85) * .97, a = i * .285 + r() * .15, R = raioEm(h) * (.96 + r() * .1) + .06, c = cores[i % 6];
    p.set([Math.cos(a) * R, BASE + h * ALT + (r() - .5) * .3, Math.sin(a) * R], i * 3); d.set([c.r, c.g, c.b, r() * 6.28], i * 4);
  }, 'void main(){ vec4 m=modelViewMatrix*vec4(position,1.); float k=.45+.55*pow(.5+.5*sin(uT*1.9+d.w),2.); vC=vec4(d.rgb,k); gl_Position=projectionMatrix*m; gl_PointSize=uP*(.5+.28*k)/-m.z; }',
    'void main(){ float r=length(gl_PointCoord-.5)*2.; float b=smoothstep(.2,.04,r)*1.3+pow(max(0.,1.-r),2.6)*.6; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.96,.86),smoothstep(.2,.0,r))*b*vC.a,1.); }', {}, true));

  // estrela
  const brilhoT = texturaBrilho(true), estrela = new T.Group();
  {
    const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .27 : .66; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .15, bevelSize: .09, bevelSegments: 1 }); g.translate(0, 0, -.025);
    estrela.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: '#ffc648', metalness: .7, roughness: .25, emissive: '#ff9d1e', emissiveIntensity: .75, flatShading: true })));
    estrela.position.y = BASE + ALT + .75; arv.add(estrela);
  }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: brilhoT, ...luz(T.SrcAlphaFactor), depthWrite: false, transparent: true })); halo.position.y = estrela.position.y; cena.add(halo);

  // chão de neve com borda que some no fundo pintado
  {
    const g = new T.CircleGeometry(17, 64, 0); const rg = new T.RingGeometry(.01, 17, 72, 26); g.dispose(); rg.rotateX(-Math.PI / 2);
    const p = rg.attributes.position, c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z); p.setY(i, .5 * Math.exp(-q * q / 14) + .12 * Math.sin(x * .7) * Math.cos(z * .6)); c.set([1, 1, 1, 1 - T.MathUtils.smoothstep(q, 8, 16.5)], i * 4); }
    rg.setAttribute('color', new T.BufferAttribute(c, 4)); rg.computeVertexNormals();
    cena.add(new T.Mesh(rg, new T.MeshStandardMaterial({ color: '#c4dcea', roughness: 1, vertexColors: true, transparent: true, envMapIntensity: .3 })));
    const l = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: texturaBrilho(false), transparent: true, opacity: .5, ...luz(T.SrcAlphaFactor), depthWrite: false })); l.rotation.x = -Math.PI / 2; l.position.y = .62; cena.add(l);
  }

  // presentes
  [[2.7, .4, 1.25, .95, '#b3202c', '#f6e3bd'], [2.2, 1.35, .95, 1.25, '#f3e4c8', '#b3202c'], [3, 2.25, 1.05, .7, '#1f6b5a', '#f0c264'], [2.4, 3.2, 1.2, 1, '#e0a63c', '#8c1420'], [2.8, 4.1, .9, .9, '#b3202c', '#f0c264'], [2.3, 4.9, 1.1, 1.2, '#1f6b5a', '#f6e3bd'], [3, 5.65, 1, .65, '#f3e4c8', '#1f6b5a']].forEach(([d, a, l, h, cor, fita]) => {
    const g = new T.Group(), cx = new T.MeshStandardMaterial({ color: cor, roughness: .55 }), ft = new T.MeshStandardMaterial({ color: fita, roughness: .3, metalness: .25 });
    const bx = (x, y, z, m, py) => { const k = new T.Mesh(new T.BoxGeometry(x, y, z), m); k.position.y = py; g.add(k); };
    bx(l, h, l, cx, h / 2); bx(l * 1.06, h * .2, l * 1.06, cx, h * .92); bx(l * .17, h * 1.03, l * 1.075, ft, h * .52); bx(l * 1.075, h * 1.03, l * .17, ft, h * .52);
    for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(l * .17, l * .05, 8, 20), ft); t.position.set(s * l * .17, h * 1.08 + l * .1, 0); t.scale.z = 1.6; t.rotation.z = s * .4; g.add(t); }
    g.position.set(Math.cos(a) * d, .22, Math.sin(a) * d); g.rotation.y = a * 1.7; arv.add(g);
  });

  // neve
  const rajada = { value: 0 }, nNeve = calmo ? 250 : leve ? 900 : 1500;
  const neve = pontos(nNeve, (i, p, d) => { p.set([(r() - .5) * 34, r() * 22, (r() - .5) * 34], i * 3); d.set([.5 + r() * .9, r() * 6.28, .05 + r() * r() * .16, r()], i * 4); },
    'uniform float uG,uQ; void main(){ vec3 p=position; p.y=mod(p.y-uQ*d.x,22.)-2.5; p.x+=sin(uT*.6*d.x+d.y)*.9+uG*sin(uT*2.4+d.y+p.y*.5)*2.2; p.z+=cos(uT*.5*d.x+d.y)*.7; vec4 m=modelViewMatrix*vec4(p,1.); vC=vec4(1.,1.,1.,(.5+.5*d.w)*smoothstep(3.,7.,-m.z)); gl_Position=projectionMatrix*m; gl_PointSize=min(26.,uP*d.z*2.2/-m.z); }',
    'void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r)*vC.a; if(a<.01) discard; gl_FragColor=vec4(.95,.98,1.,a); }', { uG: rajada, uQ: { value: 0 } }, false);
  cena.add(neve);

  // faíscas
  const NF = 420, fa = Array.from({ length: NF }, () => ({ v: 0, p: new T.Vector3(0, -99, 0), d: new T.Vector3(), c: 0 })); let fi = 0;
  const faiscas = pontos(NF, (i, p, d) => { p[i * 3 + 1] = -99; }, 'void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vC=d; gl_Position=projectionMatrix*m; gl_PointSize=uP*.62*d.a/-m.z; }',
    'void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float r=length(q); float b=pow(max(0.,1.-r),2.)+max(0.,1.-q.x*q.y*60.)*pow(max(0.,1.-r),1.5)*.7; gl_FragColor=vec4(vC.rgb*b*vC.a*1.5,1.); }', {}, true);
  cena.add(faiscas);
  const solta = (pos, n, f) => { for (let i = 0; i < n; i++) { const k = fa[fi++ % NF]; k.v = 1; k.p.copy(pos); k.d.set(Math.random() - .5, Math.random() - .35, Math.random() - .5).normalize().multiplyScalar(f * (.3 + Math.random())); k.c = i % 4; } };

  // lugares das bolinhas com foto: cada um o mais longe possível dos anteriores
  const lugares = [];
  for (let i = 0; i < 120; i++) {
    let m = null, md = -1;
    for (let k = 0; k < 70; k++) {
      const h = .05 + .8 * (1 - Math.sqrt(1 - r() * .97)), a = r() * 6.2832, R = raioEm(h) + .3, p = new T.Vector3(Math.cos(a) * R, BASE + h * ALT, Math.sin(a) * R);
      const d = Math.min(9, ...lugares.map(q => q.distanceTo(p))); if (d > md) { md = d; m = p; }
    }
    lugares.push(m);
  }

  const bolas = new Map();
  let tam = 1.5, giro = .5, alvoGiro = null, vel = 0, zoom = 1, alvoZoom = 1, arrasta = null, foco = null, w = 1, h = 1, dist = 30;
  const desl = { x: 0, y: 0, ax: 0, ay: 0, z: 1, az: 1 }, aoTocar = [];
  const mundo = (b, v) => v.copy(b.lugar).applyAxisAngle(T.Object3D.DEFAULT_UP, arv.rotation.y);

  let nitidez = leve ? 1.7 : 2, lento = 0, quadros = 0;
  function medidas() {
    const l = canvas.clientWidth, a = canvas.clientHeight; if (!l || !a) return;
    w = l; h = a; ren.setPixelRatio(Math.min(devicePixelRatio || 1, nitidez)); ren.setSize(w, h, false);
    cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(15.4 / (2 * t), 9.6 / (2 * t * cam.aspect)); escalaPonto.value = h * ren.getPixelRatio() / (2 * t); fundo?.();
  }
  new ResizeObserver(medidas).observe(canvas); medidas();

  const toques = new Map(); let pinca = 0;
  canvas.addEventListener('pointerdown', e => { toques.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); arrasta = { x: e.clientX, y: e.clientY, t: performance.now(), and: 0 }; alvoGiro = null; vel = 0; });
  canvas.addEventListener('pointermove', e => {
    if (!toques.has(e.pointerId)) { if (e.pointerType === 'mouse') canvas.style.cursor = achar(e) ? 'pointer' : 'grab'; return; }
    toques.set(e.pointerId, e);
    if (toques.size === 2) { const [a, b] = [...toques.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinca) alvoZoom = T.MathUtils.clamp(alvoZoom * d / pinca, .8, 2.4); pinca = d; arrasta.and = 99; return; }
    const dx = e.clientX - arrasta.x; arrasta.and += Math.abs(dx) + Math.abs(e.clientY - arrasta.y); arrasta.x = e.clientX; arrasta.y = e.clientY; giro += dx * .0065; vel = dx * .0065;
  });
  const solto = e => { if (!toques.delete(e.pointerId)) return; pinca = 0; if (e.type === 'pointerup' && arrasta && arrasta.and < 9 && !toques.size) { const b = achar(e); aoTocar.forEach(f => f(b?.id || null)); } if (!toques.size) arrasta = null; };
  canvas.addEventListener('pointerup', solto); canvas.addEventListener('pointercancel', solto);
  canvas.addEventListener('wheel', e => { e.preventDefault(); alvoZoom = T.MathUtils.clamp(alvoZoom * Math.exp(-e.deltaY * .001), .8, 2.4); }, { passive: false });

  function posTela(id) {
    const b = bolas.get(id); if (!b || b.voo) return null;
    mundo(b, V); const frente = V.z / Math.hypot(V.x, V.z); V.project(cam);
    return { x: (V.x + 1) / 2 * w, y: (1 - V.y) / 2 * h, r: tam * .31 * h / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z), frente };
  }
  function achar(e) {
    const q = canvas.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; let m = null, mf = .05;
    for (const b of bolas.values()) { const p = posTela(b.id); if (p && p.frente > mf && Math.hypot(p.x - x, p.y - y) < Math.max(p.r, 20)) { m = b; mf = p.frente; } }
    return m;
  }

  function ajustaTamanho() { const n = bolas.size; tam = n <= 12 ? 2.05 : n <= 30 ? 1.7 : n <= 60 ? 1.35 : 1.05; }
  function por(id, img, novo) {
    let b = bolas.get(id);
    if (!b) {
      const usados = new Set([...bolas.values()].map(x => x.i)); let i = 0; while (usados.has(i)) i++;
      const [c, g] = tela(384, 384), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, alphaTest: .04, toneMapped: false })); s.center.set(.5, 1 - 100 / 384); cena.add(s);
      b = { id, i, lugar: lugares[i % 120], g, tx, s, fase: Math.random() * 6, bal: 0, nasce: calmo ? 1 : 0, voo: null }; bolas.set(id, b); ajustaTamanho();
      if (novo && !calmo) { b.voo = { t: 0, de: new T.Vector3(desl.x ? 5 : 0, 2.5, dist * .62) }; b.nasce = 1; focar(id, 1); }
    }
    pintarBolinha(b.g, img, corDe(id)); b.tx.needsUpdate = true;
  }
  function tirar(id) { const b = bolas.get(id); if (!b) return; cena.remove(b.s); b.tx.dispose(); b.s.material.dispose(); bolas.delete(id); ajustaTamanho(); if (foco === id) desfocar(); }
  function focar(id, z = 1.55) {
    const b = bolas.get(id); if (!b) return; foco = z > 1 ? id : null; alvoZoom = z; b.bal = 1;
    const a = Math.atan2(b.lugar.x, b.lugar.z); alvoGiro = -a + .12; while (alvoGiro - giro > Math.PI) alvoGiro -= 2 * Math.PI; while (alvoGiro - giro < -Math.PI) alvoGiro += 2 * Math.PI;
  }
  function desfocar() { foco = null; alvoZoom = 1; alvoGiro = null; }

  let ant = performance.now(), rj = 0, olhoY = 5.9; const quadro = [];
  function anima(agora) {
    requestAnimationFrame(anima); const dt = Math.min(.05, (agora - ant) / 1000); if (!document.hidden && nitidez > .8) { lento += Math.min(200, agora - ant); if (++quadros === 90) { if (lento / 90 > 30) { nitidez = Math.max(.8, Math.min(nitidez, devicePixelRatio || 1) * .75); medidas(); } lento = quadros = 0; } } // aparelho lento: menos resolução, mesma cena
    ant = agora; if (document.hidden) return;
    const t = tempo.value += dt;
    if (alvoGiro !== null) { giro += (alvoGiro - giro) * (1 - Math.exp(-dt * 3.2)); if (!foco && Math.abs(alvoGiro - giro) < .01) alvoGiro = null; }
    else if (!arrasta) { giro += vel; vel *= Math.exp(-dt * 3); if (!calmo) giro += dt * .11; }
    arv.rotation.y = giro; const k = 1 - Math.exp(-dt * 3.5);
    zoom += (alvoZoom - zoom) * k; desl.x += (desl.ax - desl.x) * k; desl.y += (desl.ay - desl.y) * k; desl.z += (desl.az - desl.z) * k;
    const fy = foco && bolas.get(foco) ? bolas.get(foco).lugar.y : 5.9; olhoY += ((zoom > 1.05 ? T.MathUtils.lerp(5.9, fy, Math.min(1, (zoom - 1) * 1.6)) : 5.9) - olhoY) * k;
    cam.position.set(Math.sin(t * .13) * .5, olhoY + .5, dist / (zoom * desl.z)); cam.lookAt(0, olhoY, 0);
    cam.setViewOffset(w, h, -desl.x, -desl.y, w, h);
    rj = Math.max(0, rj - dt * .16); rajada.value = Math.min(1, rj * 1.6); neve.material.uniforms.uQ.value += dt * (1.15 + rajada.value * 5);
    if (fundo) { const hz = z => h / 2 / Math.tan(cam.fov * Math.PI / 360) * 5.9 / (dist / z + 16); fundo.mover(desl.x * .45, desl.y + hz(desl.z) - hz(1), zoom); }
    estrela.rotation.y = -giro + Math.sin(t * .8) * .35; const s = 5.4 + Math.sin(t * 1.7) * .35; halo.scale.set(s, s, 1); halo.material.rotation = t * .06;
    for (const b of bolas.values()) {
      b.nasce = Math.min(1, b.nasce + dt * 1.6); b.bal *= Math.exp(-dt * .9); mundo(b, V);
      let e = tam * (1 - Math.pow(1 - b.nasce, 3)) + .001; const fr = V.z / Math.hypot(V.x, V.z);
      if (b.voo) {
        b.voo.t += dt / 2.5; const p = suave(Math.min(1, b.voo.t)), al = b.voo.de.clone().lerp(V, p); al.y += Math.sin(p * Math.PI) * 2.6; al.x += Math.sin(p * Math.PI * 2) * 1.2; V.copy(al); e *= 1 + .1 * Math.sin(p * Math.PI);
        solta(V, 2, .7); if (b.voo.t >= 1) { b.voo = null; b.bal = 2.2; solta(V, 130, 4.2); }
      }
      // some atrás da árvore, sem aparecer pela metade no meio dos galhos
      b.s.visible = b.voo || fr > -.25; b.s.position.copy(V); if (!b.voo) b.s.position.z += 1.15 * T.MathUtils.smoothstep(fr, -.1, .45); b.s.position.y += e * .43; b.s.scale.set(e, e, 1);
      b.s.material.rotation = calmo ? 0 : Math.sin(t * 1.1 + b.fase) * .035 + Math.sin(t * 5 + b.fase) * .2 * Math.min(1.3, b.bal);
    }
    const fp = faiscas.geometry.attributes.position, fd = faiscas.geometry.attributes.d;
    fa.forEach((q, i) => { if (q.v > 0) { q.v -= dt * .75; q.d.y -= dt * 2.4; q.d.multiplyScalar(Math.exp(-dt * 1.3)); q.p.addScaledVector(q.d, dt); const v = Math.max(0, q.v); fp.setXYZ(i, q.p.x, q.p.y, q.p.z); fd.setXYZW(i, 1, q.c ? .78 : .45, q.c ? .35 : .3, v); } });
    fp.needsUpdate = fd.needsUpdate = true;
    ren.render(cena, cam); quadro.forEach(f => f(dt));
  }
  requestAnimationFrame(anima);

  return {
    por, tirar, focar, desfocar, posTela, tem: id => bolas.has(id),
    aoTocar: f => aoTocar.push(f), aCadaQuadro: f => quadro.push(f),
    deslocar(x, y, z = 1) { desl.ax = x; desl.ay = y; desl.az = z; },
    nevasca() { rj = 1; },
    festa() { rj = 1; for (let i = 0; i < 4; i++) setTimeout(() => solta(new T.Vector3((Math.random() - .5) * 7, 6 + Math.random() * 6, 3), 90, 6), i * 350); },
    daVez(n) { return [...bolas.keys()].map(id => [id, posTela(id)]).filter(([, p]) => p && p.frente > .72 && p.x > 30 && p.x < w - 30).map(([id]) => id)[n] ?? null; }
  };
}

// Fundo pintado: céu, lua, montanhas, pinheiros e a vila com janelas acesas.
export function criarFundo(cv) {
  const pinta = () => {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return; cv.width = W * d; cv.height = H * d;
    const g = cv.getContext('2d'), r = sorteio(77); g.scale(d, d);
    let q = g.createLinearGradient(0, 0, 0, H * .72); q.addColorStop(0, '#061527'); q.addColorStop(.5, '#0e3350'); q.addColorStop(.85, '#2c6a80'); q.addColorStop(1, '#79aeb4');
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 5200; i++) { g.fillStyle = `rgba(255,255,255,${.2 + r() * .7})`; g.beginPath(); g.arc(r() * W, r() * r() * H * .58, .4 + r() * 1.1, 0, 7); g.fill(); }
    const u = Math.min(W, H * .8), mx = W * .79, my = H * .235, mr = u * .062;
    q = g.createRadialGradient(mx, my, mr * .6, mx, my, mr * 5); q.addColorStop(0, 'rgba(255,240,205,.5)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    q = g.createRadialGradient(mx - mr * .3, my - mr * .3, 0, mx, my, mr); q.addColorStop(0, '#fffaf0'); q.addColorStop(1, '#f1dcb0'); g.fillStyle = q; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.fillStyle = 'rgba(205,180,135,.3)'; for (const [x, y, s] of [[-.3, .2, .22], [.35, -.25, .16], [.15, .45, .13], [-.15, -.45, .1]]) { g.beginPath(); g.arc(mx + x * mr, my + y * mr, s * mr, 0, 7); g.fill(); }
    const morro = (y, amp, f, fase, c1, c2) => { const Y = x => y * H + Math.sin(x / u * f + fase) * amp * u + Math.sin(x / u * f * 2.3 + fase * 2) * amp * u * .4; q = g.createLinearGradient(0, y * H - amp * u, 0, y * H + H * .2); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, Y(x)); g.lineTo(W, H); g.fill(); return Y; };
    const pinho = (x, y, s, c, nv) => { for (let k = 0; k < 4; k++) { const l = s * (.2 + k * .085), t = y - s + k * s * .21; g.fillStyle = c; g.beginPath(); g.moveTo(x, t - s * .1); g.quadraticCurveTo(x + l * .4, t + s * .17, x + l, t + s * .24); g.quadraticCurveTo(x, t + s * .3, x - l, t + s * .24); g.quadraticCurveTo(x - l * .4, t + s * .17, x, t - s * .1); g.fill(); g.fillStyle = nv; g.beginPath(); g.moveTo(x, t - s * .1); g.quadraticCurveTo(x - l * .4, t + s * .15, x - l * .92, t + s * .225); g.quadraticCurveTo(x - l * .35, t + s * .16, x, t - s * .1); g.fill(); } };
    morro(.55, .045, 2.6, 1, '#3f7f92', '#6ea5b0');
    let Y = morro(.6, .03, 3.4, 4, '#5f9dab', '#8fc0c8'); for (let x = r() * 20; x < W; x += u * (.018 + r() * .04)) pinho(x, Y(x) + 4, u * (.05 + r() * .035), '#2b6472', 'rgba(200,228,232,.45)');
    Y = morro(.655, .02, 2.4, 2, '#9fcbd4', '#c4dcea');
    const casa = (x, s, esp) => { const y = Y(x) + s * .3, p = esp ? 1 : -1; q = g.createRadialGradient(x, y - s * .2, 0, x, y - s * .2, s * 1.7); q.addColorStop(0, 'rgba(255,190,95,.55)'); q.addColorStop(1, 'rgba(255,190,95,0)'); g.fillStyle = q; g.fillRect(x - s * 2, y - s * 2, s * 4, s * 3.4);
      g.fillStyle = '#5a2c22'; g.fillRect(x - s * .5, y - s * .5, s, s * .5); g.fillStyle = '#44201a'; g.fillRect(x + p * s * .5 - (p > 0 ? s * .18 : 0), y - s * .5, s * .18, s * .5);
      g.fillStyle = '#7a3b2c'; g.fillRect(x + p * s * .25 - s * .07, y - s * 1.05, s * .14, s * .35);
      g.fillStyle = '#f2fafc'; g.beginPath(); g.moveTo(x - s * .66, y - s * .44); g.quadraticCurveTo(x - s * .3, y - s * .72, x, y - s * .98); g.quadraticCurveTo(x + s * .3, y - s * .72, x + s * .66, y - s * .44); g.quadraticCurveTo(x, y - s * .56, x - s * .66, y - s * .44); g.fill();
      g.fillStyle = '#ffd37a'; for (const k of [-.32, .14]) g.fillRect(x + k * s, y - s * .38, s * .18, s * .19); g.fillStyle = '#3a1712'; g.fillRect(x - s * .07, y - s * .3, s * .14, s * .3); };
    for (let x = r() * 30; x < W; x += u * (.05 + r() * .09)) pinho(x, Y(x) + 8, u * (.09 + r() * .05), '#16454d', 'rgba(232,246,248,.8)');
    casa(W * .13, u * .085, 1); casa(W * .27, u * .06, 0); casa(W * .87, u * .09, 0); casa(W * .73, u * .055, 1);
    q = g.createLinearGradient(0, H * .66, 0, H); q.addColorStop(0, 'rgba(196,220,234,0)'); q.addColorStop(.12, '#b4d0de'); q.addColorStop(1, '#7fa9bf'); g.fillStyle = q; g.fillRect(0, H * .66, W, H);
  };
  pinta.mover = (x, y, z) => { cv.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(1 + (z - 1) * .12).toFixed(3)})`; };
  return pinta;
}
