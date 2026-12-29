// Modelos 3D neutros, um por categoria. Sem logos: só formas abstratas.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const C = { mata: '#2f6238', folha: '#7d9b6a', gelo: '#f1f0ea', areia: '#d9c7a3', ocre: '#cf9a3c', barro: '#b8603f', noite: '#1f2a26', mar: '#3f6f7d', ceu: '#a9c3c6', rosa: '#d9a491' }

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...o })
const malha = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x }
const caixa = (w, h, d, m, r = 0.02) => malha(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m)
const cil = (r1, r2, h, m, s = 96) => malha(new THREE.CylinderGeometry(r1, r2, h, s), m)
const torno = (pts, m) => malha(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 128), m)

// Artes abstratas impressas nas peças
function arte(w, h, tipo, [a, b, c, d]) {
  const k = 1400 / Math.max(w, h), cv = document.createElement('canvas')
  cv.width = Math.round(w * k); cv.height = Math.round(h * k)
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, m = Math.min(W, H)
  x.fillStyle = a; x.fillRect(0, 0, W, H)
  const disco = (cx, cy, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill() }
  if (tipo === 'sol') {
    disco(W * .5, H * .44, m * .36, b)
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? a : c; x.beginPath(); const y = H * (.56 + i * .08); x.moveTo(0, y); x.bezierCurveTo(W * .3, y - H * .06, W * .6, y + H * .07, W, y - H * .01); x.lineTo(W, H); x.lineTo(0, H); x.fill() }
    x.fillStyle = d; x.fillRect(W * .08, H * .9, W * .34, H * .022)
  } else if (tipo === 'arcos') {
    for (let i = 0; i < 6; i++) disco(W * .5, H * 1.0, m * (1.0 - i * .16), [b, a, c, a, d, a][i])
    x.fillStyle = d; x.fillRect(W * .08, H * .07, W * .5, H * .035); x.fillRect(W * .08, H * .125, W * .3, H * .018)
  } else if (tipo === 'blocos') {
    x.fillStyle = b; x.fillRect(0, 0, W * .5, H * .5); x.fillStyle = c; x.fillRect(W * .5, H * .5, W * .5, H * .5)
    x.fillStyle = d; x.beginPath(); x.arc(W * .5, H * .5, m * .36, Math.PI * .5, Math.PI * 1.5); x.fill()
    x.fillStyle = a; x.beginPath(); x.arc(W * .5, H * .5, m * .36, -Math.PI * .5, Math.PI * .5); x.fill()
  } else if (tipo === 'ondas') {
    const n = 9; for (let i = 0; i < n; i++) { x.fillStyle = [b, a, c, a][i % 4]; x.beginPath(); const y = H * (.12 + i * .1); x.moveTo(0, y); for (let t = 0; t <= 40; t++) x.lineTo(W * t / 40, y + Math.sin(t / 40 * Math.PI * 4 + i * .5) * H * .035); x.lineTo(W, H); x.lineTo(0, H); x.fill() }
  } else if (tipo === 'alvo') {
    [[.5, b], [.43, a], [.4, a], [.3, c], [.18, d], [.08, a]].forEach(([r, f]) => disco(W / 2, H / 2, m * r, f))
  } else if (tipo === 'faixa') {
    x.fillStyle = b; for (let i = -2; i < W / H + 2; i += 1) { x.beginPath(); const s = i * H; x.moveTo(s, H); x.lineTo(s + H * .5, H); x.lineTo(s + H, 0); x.lineTo(s + H * .5, 0); x.fill() }
    x.fillStyle = c; x.fillRect(W * .32, 0, W * .36, H); disco(W * .5, H * .5, H * .3, d)
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
const impresso = (w, h, t, p, o) => mat('#fff', { map: arte(w, h, t, p), roughness: .55, side: THREE.DoubleSide, ...o })

// Folha de papel com curvatura leve e ponta levantada
function folha(w, h, m, curva = .12, ponta = 0) {
  const g = new THREE.PlaneGeometry(w, h, 60, 60), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h
    let z = curva * (4 * x * x) * w * .5
    const c = Math.max(0, x + .5 - (y + .5) - .55); z += ponta * c * c * 6
    p.setZ(i, z)
  }
  g.computeVertexNormals(); return malha(g, m)
}

const F = {
  cartaz(v) {
    const g = new THREE.Group(), [w, h] = v.t
    const f = folha(w, h, impresso(w, h, v.arte, v.p), .16, .5); f.position.y = h / 2; f.rotation.x = -.1; g.add(f)
    const f2 = folha(w, h, impresso(w, h, v.arte, [...v.p].reverse()), .16); f2.position.set(w * .3, h / 2, -.42); f2.rotation.set(-.12, -.12, 0); g.add(f2)
    g.rotation.y = .38; return g
  },
  geladeira(v) {
    const g = new THREE.Group(), corpo = mat(C.gelo, { roughness: .4 })
    g.add(Object.assign(caixa(1.2, 2.5, 1, corpo, .05), {})); g.children[0].position.y = 1.33
    const pe = caixa(1.1, .1, .9, mat(C.noite)); pe.position.y = .05; g.add(pe)
    const tes = malha(new THREE.PlaneGeometry(1.1, .36), impresso(1.1, .36, v.testeira ? 'faixa' : 'liso', v.testeira ? v.p : [C.gelo, C.gelo, C.gelo, C.gelo])); tes.position.set(0, 2.35, .505); g.add(tes)
    const mold = caixa(1.1, 1.92, .06, mat(C.noite, { roughness: .35 }), .03); mold.position.set(0, 1.17, .5); g.add(mold)
    if (v.testeira) {
      const vid = malha(new THREE.PlaneGeometry(.98, 1.8), mat('#54625f', { roughness: .12, metalness: .3 })); vid.position.set(0, 1.17, .535); g.add(vid)
      for (let i = 0; i < 4; i++) { const s = caixa(.94, .02, .01, mat('#a9b5b0')); s.position.set(0, .5 + i * .42, .54); g.add(s) }
    } else { const ad = folha(.98, 1.8, impresso(.98, 1.8, v.arte, v.p), 0, .35); ad.position.set(0, 1.17, .537); g.add(ad) }
    const px = caixa(.045, .7, .07, mat('#c9cfca', { metalness: .8, roughness: .3 })); px.position.set(-.46, 1.2, .58); g.add(px)
    g.rotation.y = .5; return g
  },
  balde(v) {
    const g = new THREE.Group(), h = v.h ?? 1.1
    const m = v.acrilico ? new THREE.MeshPhysicalMaterial({ color: v.cor, roughness: .12, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }) : mat(v.cor, { metalness: v.metal ? .85 : .1, roughness: v.metal ? .33 : .38, side: THREE.DoubleSide })
    g.add(torno([[0, .02], [.56, .02], [.6, .05], [.78, h - .04], [.82, h - .02], [.83, h], [.81, h + .015], [.77, h - .01], [.575, .08], [0, .07]], m))
    const cinta = malha(new THREE.CylinderGeometry(.742, .66, h * .42, 128, 1, true), mat('#fff', { map: (() => { const t = arte(4.4, .5, 'faixa', v.p); return t })(), roughness: .5 })); cinta.position.y = h * .51
    if (!v.acrilico) { cinta.scale.set(1.006 * ( .6 + .18 * .3 + .0) / .654, 1, 1.006 * .654 / .654); cinta.geometry = new THREE.CylinderGeometry(.6 + .18 * .72 + .012, .6 + .18 * .3 + .012, h * .42, 128, 1, true); cinta.scale.set(1, 1, 1); cinta.rotation.y = -1.9; g.add(cinta) }
    const al = malha(new THREE.TorusGeometry(.8, .022, 20, 90, Math.PI), mat('#c7ccc6', { metalness: .9, roughness: .28 })); al.position.y = h - .05; al.rotation.x = .98; g.add(al)
    for (const s of [-1, 1]) { const b = malha(new THREE.SphereGeometry(.05, 24, 24), mat('#c7ccc6', { metalness: .9, roughness: .28 })); b.position.set(s * .81, h - .06, 0); g.add(b) }
    if (v.gelo) { const gm = mat('#eef5f5', { roughness: .15 }); let s = 3; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const c = caixa(.2, .2, .2, gm, .05), a = R() * 7, r = Math.sqrt(R()) * .56; c.position.set(Math.cos(a) * r, h - .16 + R() * .16, Math.sin(a) * r); c.rotation.set(R() * 3, R() * 3, R() * 3); g.add(c) } }
    g.rotation.y = .35; return g
  },
  bandeja(v) {
    const g = new THREE.Group()
    if (v.ret) {
      const s = (w, h, r) => { const q = new THREE.Shape(); q.moveTo(-w + r, -h); q.lineTo(w - r, -h); q.quadraticCurveTo(w, -h, w, -h + r); q.lineTo(w, h - r); q.quadraticCurveTo(w, h, w - r, h); q.lineTo(-w + r, h); q.quadraticCurveTo(-w, h, -w, h - r); q.lineTo(-w, -h + r); q.quadraticCurveTo(-w, -h, -w + r, -h); return q }
      const fora = s(1.2, .8, .2); fora.holes.push(s(1.1, .7, .14))
      const aro = malha(new THREE.ExtrudeGeometry(fora, { depth: .14, bevelSize: .015, bevelThickness: .015, bevelSegments: 4, curveSegments: 24 }), mat(v.cor, { roughness: .4 })); g.add(aro)
      const fg = new THREE.ShapeGeometry(s(1.12, .72, .15), 24), uv = fg.attributes.uv, po = fg.attributes.position
      for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / 2.24 + .5, po.getY(i) / 1.44 + .5)
      const fu = malha(fg, impresso(2.24, 1.44, v.arte, v.p)); fu.position.z = .04; g.add(fu)
      const base = malha(new THREE.ExtrudeGeometry(s(1.18, .78, .18), { depth: .02, bevelEnabled: false }), mat(v.cor)); g.add(base)
      g.rotation.x = -.32; const o = new THREE.Group(); g.position.y = .8; o.add(g); o.rotation.y = .42; return o
    }
    g.add(torno([[0, 0], [1, 0], [1.05, .03], [1.1, .17], [1.13, .18], [1.13, .2], [1.09, .2], [1.03, .05], [0, .04]], mat(v.cor, { roughness: .35, side: THREE.DoubleSide })))
    const f = malha(new THREE.CircleGeometry(1.02, 96), impresso(1, 1, v.arte, v.p)); f.rotation.x = -Math.PI / 2; f.position.y = .048; g.add(f)
    g.rotation.x = 1.22; const o = new THREE.Group(); g.position.y = 1.07; o.add(g); o.rotation.y = .42; return o
  },
  bolacha(v) {
    const g = new THREE.Group(), n = 9
    const um = (i) => {
      const o = new THREE.Group(), m = mat('#e9e2d2', { roughness: .85 })
      const c = v.quad ? caixa(1.3, .055, 1.3, m, .027) : cil(.7, .7, .055, m); o.add(c)
      const t = malha(v.quad ? new THREE.PlaneGeometry(1.2, 1.2) : new THREE.CircleGeometry(.665, 96), impresso(1, 1, v.arte, v.p, { roughness: .85 })); t.rotation.x = -Math.PI / 2; t.position.y = .0285; o.add(t); return o
    }
    for (let i = 0; i < n; i++) { const o = um(i); o.position.set(Math.sin(i * 2.3) * .025, .028 + i * .057, Math.cos(i * 1.7) * .025); o.rotation.y = v.quad ? Math.sin(i * 3.1) * .07 + .5 : i * .4 + (i === n - 1 ? .1 : 0); g.add(o) }
    const e = um(0), eh = v.quad ? .65 : .7; const gg = new THREE.Group(); e.rotation.x = Math.PI / 2 - .3; e.position.y = eh * Math.cos(.3) + .01; gg.add(e); gg.position.set(.42, 0, 1.02); gg.rotation.y = .28; g.add(gg)
    return g
  },
  ombrelone(v) {
    const g = new THREE.Group(), n = 8, R = v.r ?? 1.55, y0 = 2.35, y1 = 2.95
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, S = 14, pos = [], idx = []
      const P = (u, t) => { const r = R * t, a = a0 + (a1 - a0) * u, corda = 1 - .045 * Math.sin(u * Math.PI) * t; return [Math.cos(a) * r * corda, y1 - (y1 - y0) * Math.pow(t, 1.25) - .05 * Math.sin(u * Math.PI) * t * -1 * .6, Math.sin(a) * r * corda] }
      for (let j = 0; j <= S; j++) for (let k = 0; k <= S; k++) pos.push(...P(k / S, j / S))
      for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) { const q = j * (S + 1) + k; idx.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1) }
      const b = pos.length / 3; for (let k = 0; k <= S; k++) { const [x, y, z] = P(k / S, 1); pos.push(x, y, z, x * 1.005, y - .2, z * 1.005) }
      for (let k = 0; k < S; k++) { const q = b + k * 2; idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1) }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals()
      g.add(malha(ge, mat(v.p[i % 2], { side: THREE.DoubleSide, roughness: .85 })))
    }
    const pau = mat('#c9a878', { roughness: .5 }), p = cil(.035, .035, 2.95, pau); p.position.y = 1.5; g.add(p)
    const bola = malha(new THREE.SphereGeometry(.06, 24, 24), pau); bola.position.y = 3; g.add(bola)
    g.add(torno([[0, 0], [.42, 0], [.44, .03], [.42, .09], [.12, .14], [.075, .2], [.07, .42], [0, .42]], mat(C.noite, { roughness: .5 })))
    g.rotation.y = .2; return g
  },
  banner(v) {
    const g = new THREE.Group()
    if (v.lona) {
      const f = folha(1.5, 2, impresso(1.5, 2, v.arte, v.p), .05); f.position.y = 1.25; g.add(f)
      for (const y of [2.26, .24]) { const b = cil(.04, .04, 1.66, mat('#c9a878')); b.rotation.z = Math.PI / 2; b.position.set(0, y, .02); g.add(b); for (const s of [-1, 1]) { const q = malha(new THREE.SphereGeometry(.055, 20, 20), mat(C.noite)); q.position.set(s * .84, y, .02); g.add(q) } }
      const pts = [[-.7, 2.28, .02], [0, 2.72, .02], [.7, 2.28, .02]].map(p => new THREE.Vector3(...p)); for (let i = 0; i < 2; i++) g.add(malha(new THREE.TubeGeometry(new THREE.LineCurve3(pts[i], pts[i + 1]), 2, .011, 10), mat(C.noite)))
      g.rotation.y = .4; return g
    }
    const f = malha(new THREE.PlaneGeometry(1.15, 2.7), impresso(1.15, 2.7, v.arte, v.p)); f.position.y = 1.5; g.add(f)
    const alu = mat('#c9cfca', { metalness: .85, roughness: .32 }), b = caixa(1.26, .15, .24, alu, .06); b.position.y = .1; g.add(b)
    const t = caixa(1.2, .05, .06, alu); t.position.y = 2.87; g.add(t)
    for (const s of [-1, 1]) { const p = caixa(.1, .03, .75, alu, .014); p.position.set(s * .42, .02, 0); g.add(p) }
    g.rotation.y = .45; return g
  },
  gondola(v) {
    const g = new THREE.Group(), br = mat(C.gelo, { roughness: .45 })
    for (let i = 0; i < 2; i++) {
      const p = caixa(3, .07, .95, br, .015); p.position.y = .75 + i * 1.05; g.add(p)
      const f = malha(new THREE.PlaneGeometry(2.96, .3), impresso(2.96, .3, 'faixa', v.p)); f.position.set(0, .66 + i * 1.05, .5); g.add(f)
      const c = caixa(3, .32, .03, mat('#dfe4de', { roughness: .3 }), .01); c.position.set(0, .66 + i * 1.05, .478); g.add(c)
    }
    const fundo = caixa(3, 2.5, .05, mat('#e3e5df'), .01); fundo.position.set(0, 1.25, -.47); g.add(fundo)
    const base = caixa(3, .22, .95, br, .015); base.position.y = .11; g.add(base)
    let k = 0; for (const y of [.785, 1.835]) for (let x = -1.25; x < 1.3; x += .36) { const q = cil(.13, .13, .4 + (k % 3 === 1 ? .1 : 0), mat([C.areia, C.folha, C.gelo, C.rosa][(k++ >> 1) % 4], { roughness: .45 }), 48); q.position.set(x, y + q.geometry.parameters.height / 2, .1); g.add(q) }
    g.rotation.y = .48; return g
  },
  display(v) {
    const g = new THREE.Group(), pap = mat(v.cor, { roughness: .7 }), pr = v.n
    const H = pr * .62 + .2, W = 1.35, D = .8
    for (const s of [-1, 1]) { const l = caixa(.05, H, D, pap, .01); l.position.set(s * W / 2, H / 2, 0); g.add(l) }
    const f = caixa(W, H, .04, pap, .01); f.position.set(0, H / 2, -D / 2); g.add(f)
    for (let i = 0; i < pr; i++) {
      const y = .16 + i * .62, p = caixa(W, .04, D, pap, .01); p.position.y = y; g.add(p)
      const l = malha(new THREE.PlaneGeometry(W + .04, .2), impresso(W, .2, 'faixa', v.p)); l.position.set(0, y + .03, D / 2 + .022); g.add(l)
      const c = caixa(W + .04, .2, .03, pap, .01); c.position.set(0, y + .03, D / 2); g.add(c)
      for (let x = -.48; x < .5; x += .24) for (const z of [-.12, .16]) { const q = cil(.095, .095, .36, mat([C.areia, C.gelo][i % 2], { roughness: .4 }), 40); q.position.set(x, y + .2, z); g.add(q) }
    }
    const th = .66, t = folha(W + .05, th, impresso(W, th, v.arte, v.p), 0); t.position.set(0, H + th / 2 - .02, -D / 2 + .05); g.add(t)
    const tb = caixa(W + .05, th, .03, pap, .01); tb.position.set(0, H + th / 2 - .02, -D / 2 + .03); g.add(tb)
    g.rotation.y = .5; return g
  },
  camisa(v) {
    const s = new THREE.Shape()
    s.moveTo(-.62, 0); s.quadraticCurveTo(0, -.05, .62, 0); s.quadraticCurveTo(.58, .8, .63, 1.24)
    s.lineTo(.9, .98); s.quadraticCurveTo(1.05, 1.02, 1.16, 1.2); s.quadraticCurveTo(.9, 1.68, .62, 1.82); s.quadraticCurveTo(.42, 1.92, .26, 1.96)
    s.quadraticCurveTo(0, 1.7, -.26, 1.96); s.quadraticCurveTo(-.42, 1.92, -.62, 1.82); s.quadraticCurveTo(-.9, 1.68, -1.16, 1.2); s.quadraticCurveTo(-1.05, 1.02, -.9, .98); s.lineTo(-.63, 1.24); s.quadraticCurveTo(-.58, .8, -.62, 0)
    const g = new THREE.Group(), geo = new THREE.ExtrudeGeometry(s, { depth: .12, bevelSize: .05, bevelThickness: .06, bevelSegments: 10, curveSegments: 40 })
    const cor = mat(v.p[0], { roughness: .92 }), c = malha(geo, cor); g.add(c)
    // dobras do tecido, por relevo desenhado
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 1024); x.filter = 'blur(16px)'
    for (const [a, b, d, e, w, k] of [[300, 1000, 380, 500, 34, .5], [700, 1000, 640, 480, 38, .5], [500, 1000, 520, 640, 30, .35], [250, 420, 420, 560, 30, .5], [770, 420, 600, 560, 30, .5], [330, 700, 520, 760, 22, .3], [690, 720, 520, 800, 22, .3]]) { x.strokeStyle = `rgba(20,20,20,${k})`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + d) / 2 + 30, (b + e) / 2, d, e); x.stroke() }
    const bt = new THREE.CanvasTexture(cv); bt.wrapS = bt.wrapT = THREE.ClampToEdgeWrapping; bt.repeat.set(1 / 2.4, 1 / 2.1); bt.offset.set(.5, .02); cor.bumpMap = bt; cor.bumpScale = 3.5
    const gola = (z) => { const cu = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.27, 1.985, z), new THREE.Vector3(0, 1.66, z + .05), new THREE.Vector3(.27, 1.985, z)); return malha(new THREE.TubeGeometry(cu, 50, .042, 16), mat(v.p[1], { roughness: .9 })) }
    g.add(gola(.14))
    if (v.polo) { const pt = caixa(.17, .5, .03, mat(v.p[1], { roughness: .9 }), .012); pt.position.set(0, 1.55, .195); g.add(pt); for (let i = 0; i < 3; i++) { const b = cil(.022, .022, .02, mat(C.gelo)); b.rotation.x = Math.PI / 2; b.position.set(0, 1.7 - i * .15, .215); g.add(b) }
      for (const q of [-1, 1]) { const a = caixa(.34, .15, .04, mat(v.p[1], { roughness: .9 }), .018); a.position.set(q * .18, 1.88, .19); a.rotation.z = q * .75; g.add(a) } }
    else { const e = malha(new THREE.CircleGeometry(.27, 80), impresso(1, 1, 'alvo', v.p2, { roughness: .9 })); e.position.set(0, 1.12, .184); g.add(e) }
    g.position.y = .08; g.rotation.set(-.06, .32, 0); const o = new THREE.Group(); o.add(g); return o
  },
  copo(v) {
    const g = new THREE.Group(), vidro = () => new THREE.MeshPhysicalMaterial({ color: '#e6efeb', roughness: .05, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 })
    const um = (h, r0, r1) => { const o = new THREE.Group(); const r = y => r0 + (r1 - r0) * Math.pow(y / h, 1.3)
      const ext = [[0, 0], [r0 - .03, 0]]; for (let i = 0; i <= 20; i++) ext.push([r(h * i / 20), .03 + (h - .03) * i / 20]); for (let i = 20; i >= 2; i--) ext.push([r(h * i / 20) - .035, .03 + (h - .03) * i / 20]); ext.push([0, .14])
      const c = torno(ext, vidro()); c.renderOrder = 3; o.add(c)
      const l = []; l.push([0, .15]); for (let i = 3; i <= 16; i++) l.push([r(h * i / 20) - .045, h * i / 20]); l.push([0, h * .8]); const li = torno(l, mat(v.liq, { roughness: .2 })); o.add(li)
      const e = torno([[0, h * .8], [r(h * .8) - .045, h * .8], [r(h * .93) - .045, h * .93], [r(h * .93) - .1, h * .97], [0, h * .985]], mat('#fbf6ea', { roughness: .95 })); if (v.espuma) o.add(e)
      const an = malha(new THREE.CylinderGeometry(r(h * .55) + .006, r(h * .4) + .006, h * .15, 96, 1, true), mat(v.p[0], { roughness: .4 })); an.position.y = h * .475 + .01; o.add(an); return o }
    const a = um(...v.d); g.add(a); const b = um(...v.d); b.position.set(v.d[2] * 2.1, 0, -v.d[2] * 1.4); g.add(b); g.rotation.y = .1; return g
  },
}

export const PECAS = {
  'CT-1001': ['cartaz', { t: [1.4, 1.98], arte: 'arcos', p: [C.mata, C.folha, C.areia, C.gelo] }],
  'CT-1002': ['cartaz', { t: [1.4, 1.98], arte: 'blocos', p: [C.ocre, C.barro, C.gelo, C.noite] }],
  'CT-1003': ['cartaz', { t: [1.4, 1.98], arte: 'sol', p: [C.ceu, C.ocre, C.mar, C.gelo] }],
  'AG-2001': ['geladeira', { arte: 'ondas', p: [C.mata, C.folha, C.areia, C.gelo] }],
  'AG-2002': ['geladeira', { testeira: 1, p: [C.barro, C.ocre, C.gelo, C.noite] }],
  'BD-3001': ['balde', { cor: C.mata, p: [C.mata, C.folha, C.gelo, C.mata], gelo: 1 }],
  'BD-3002': ['balde', { cor: '#c4cac5', metal: 1, h: 1.3, p: [C.barro, C.rosa, C.gelo, C.barro] }],
  'BD-3003': ['balde', { cor: '#9fc3c2', acrilico: 1, h: 1.0, p: [C.mar, C.ceu, C.gelo, C.mar], gelo: 1 }],
  'BJ-4001': ['bandeja', { cor: C.noite, arte: 'alvo', p: [C.areia, C.barro, C.ocre, C.gelo] }],
  'BJ-4002': ['bandeja', { ret: 1, cor: '#7a5636', arte: 'sol', p: [C.areia, C.barro, C.noite, C.gelo] }],
  'BC-5001': ['bolacha', { arte: 'alvo', p: [C.gelo, C.mata, C.folha, C.mata] }],
  'BC-5002': ['bolacha', { quad: 1, arte: 'blocos', p: [C.gelo, C.areia, C.barro, C.noite] }],
  'OB-6001': ['ombrelone', { p: [C.gelo, C.mar] }],
  'OB-6002': ['ombrelone', { p: [C.ocre, C.gelo], r: 1.75 }],
  'BN-7001': ['banner', { arte: 'arcos', p: [C.noite, C.ocre, C.barro, C.gelo] }],
  'BN-7002': ['banner', { lona: 1, arte: 'ondas', p: [C.gelo, C.rosa, C.ceu, C.barro] }],
  'FG-8001': ['gondola', { p: [C.mar, C.ceu, C.gelo, C.mar] }],
  'FG-8002': ['gondola', { p: [C.barro, C.rosa, C.gelo, C.ocre] }],
  'DP-9001': ['display', { n: 4, cor: C.mata, arte: 'arcos', p: [C.gelo, C.mata, C.folha, C.areia] }],
  'DP-9002': ['display', { n: 2, cor: '#d9ddd6', arte: 'ondas', p: [C.ceu, C.mar, C.gelo, C.mar] }],
  'CM-1101': ['camisa', { p: [C.gelo, C.barro], p2: [C.gelo, C.barro, C.ocre, C.gelo] }],
  'CM-1102': ['camisa', { polo: 1, p: ['#34433c', C.ocre] }],
  'CP-1201': ['copo', { d: [1.7, .42, .6], liq: '#c98a24', espuma: 1, p: [C.barro] }],
  'CP-1202': ['copo', { d: [2, .4, .47], liq: '#c96d5a', p: [C.gelo] }],
}

export function montar(lado) {
  const r = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true }); r.setSize(lado, lado, false)
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0)
  const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture
  const alvo = new THREE.WebGLRenderTarget(lado, lado, { type: THREE.FloatType, colorSpace: THREE.LinearSRGBColorSpace })
  const buf = new Float32Array(lado * lado * 4)

  return function renderizar(codigo, N) {
    const [tipo, v] = PECAS[codigo], cena = new THREE.Scene(); cena.environment = env; cena.environmentIntensity = .34
    const obj = F[tipo](v); cena.add(obj)
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#0c1a10', opacity: .5 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao)
    const cam = new THREE.PerspectiveCamera(20, 1, .1, 200), dir = new THREE.Vector3(0, tipo === 'bolacha' ? .72 : tipo === 'balde' ? .42 : tipo === 'ombrelone' ? .1 : .24, 1).normalize()
    // enquadra pela projeção real dos vértices
    obj.updateMatrixWorld(true); const pts = []; obj.traverse(o => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += Math.max(1, p.count / 500 | 0)) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)) } })
    const cx = new THREE.Box3().setFromPoints(pts), alvoC = cx.getCenter(new THREE.Vector3()), raio = cx.getSize(new THREE.Vector3()).length() / 2; let dist = 12
    for (let k = 0; k < 14; k++) {
      cam.position.copy(alvoC).addScaledVector(dir, dist); cam.lookAt(alvoC); cam.updateMatrixWorld()
      let a = 9, b = -9, c = 9, d = -9; for (const p of pts) { const q = p.clone().project(cam); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y) }
      const s = Math.max(b - a, d - c) / 2, m = dist * Math.tan(Math.PI / 18)
      alvoC.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), (a + b) / 2 * m).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), (c + d) / 2 * m); dist *= s / .77
    }
    const luz = new THREE.DirectionalLight('#fff', 1); luz.castShadow = true; luz.shadow.mapSize.set(1536, 1536); luz.shadow.bias = -.0006; luz.shadow.normalBias = .012
    const sc = luz.shadow.camera, e = raio * 1.35; Object.assign(sc, { left: -e, right: e, top: e, bottom: -e, near: .1, far: 40 }); sc.updateProjectionMatrix(); cena.add(luz, luz.target)
    const soma = new Float32Array(lado * lado * 4), centro = cx.getCenter(new THREE.Vector3()); luz.target.position.copy(centro)
    const chave = new THREE.Vector3(-.75, 1.15, .85).normalize()
    for (let i = 0; i < N; i++) {
      const u = (i + .5) / N, g = i * 2.399963, d = new THREE.Vector3()
      if (i % 5 < 2) { const r = .34 * Math.sqrt(u); d.copy(chave).add(new THREE.Vector3(Math.cos(g) * r, Math.sin(g) * r, Math.sin(g * 1.7) * r)).normalize(); luz.intensity = 4.0; luz.color.set('#fff6e8') }
      else { const y = Math.sqrt(.03 + u * .97), h = Math.sqrt(1 - y * y); d.set(Math.cos(g) * h, y, Math.sin(g) * h); luz.intensity = 2.1; luz.color.set('#eef4ff') }
      luz.position.copy(centro).addScaledVector(d, 18)
      cam.setViewOffset(lado, lado, ((i * .7549) % 1) - .5, ((i * .5698) % 1) - .5, lado, lado)
      r.setRenderTarget(alvo); r.clear(); r.render(cena, cam); r.readRenderTargetPixels(alvo, 0, 0, lado, lado, buf)
      for (let k = 0; k < buf.length; k++) soma[k] += buf[k]
    }
    const cv = document.createElement('canvas'); cv.width = cv.height = lado; const c2 = cv.getContext('2d'), im = c2.createImageData(lado, lado)
    const tom = x => { x = Math.max(0, x) * 1.02; x = x < .7 ? x : .7 + .3 * (1 - Math.exp(-(x - .7) / .3)); return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055) }
    // a sombra some antes de chegar na borda do quadro
    const borda = v => { const t = Math.min(1, Math.max(0, Math.min(v, lado - v) / lado - .01) / .17); return t * t * (3 - 2 * t) }
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) { const s = ((lado - 1 - y) * lado + x) * 4, t = (y * lado + x) * 4, b = Math.min(1, soma[s + 3] / N), a = b > .97 ? b : Math.max(0, b - .012) * borda(x) * borda(y); for (let k = 0; k < 3; k++) im.data[t + k] = a > .002 ? tom(soma[s + k] / N / b) : 0; im.data[t + 3] = a * 255 }
    c2.putImageData(im, 0, 0); return cv.toDataURL('image/png')
  }
}
window.PECAS = PECAS; window.montar = montar
