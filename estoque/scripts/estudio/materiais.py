"""Fotografa os 24 materiais fictícios. Uso: python materiais.py <artes> <saida> <largura> <amostras> <codigos...>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
ARTES, SAIDA, W, Q = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
arte = lambda n: f'{ARTES}/{n}.png'
VERDE, VINHO, AZUL, AREIA, GELO, CAFE, SOL = '#0f3a1b', '#4a0f10', '#0f2350', '#b98a52', '#1c5673', '#2e1a10', '#b8541c'
papel = lambda n, r=.38: mat(n, img=arte(n), rug=r, verniz=.25)
branco = lambda: mat('branco', '#f1efe8', rug=.45)
inox = lambda r=.24: mat('inox', '#d9dcd8', rug=r, metal=1)

def solta(o, z=0): o.location.z += z; return o
def rolo(comp, r, m, pos, rot):
    """Impresso enrolado em espiral."""
    vs, fs, us, n = [], [], [], 220
    for i in range(n + 1):
        t = i / n; a = t * 2 * math.pi * 3.4; q = r * (.72 + .28 * t)
        for k in (0, 1): vs.append((comp * (k - .5), q * math.cos(a), q * math.sin(a))); us.append((k, t))
    for i in range(n): fs.append((2*i, 2*i+1, 2*i+3, 2*i+2))
    o = obj('rolo', vs, fs, m, uvs=us); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .006; o.location = pos; o.rotation_euler = [math.radians(x) for x in rot]; return o

def cartaz(n, cor, prop=1.415, solo=False):
    estudio(cor, 1.3); h = 2.12; l = h / prop
    a = folha(l, h, papel(n), curva=.05, eixo='x', onda=.022, esp=.008, semente=1.3); a.rotation_euler = (math.radians(-7), 0, math.radians(9)); a.location = (-.05, .1, .0)
    if not solo:
        b = folha(l, h, papel(n), curva=.05, eixo='x', onda=.02, esp=.008, semente=4); b.rotation_euler = (math.radians(-9), 0, math.radians(-13)); b.location = (.5, .72, 0)
    rolo(1.5, .115, mat('verso', '#ece9df', rug=.5), (.42, -.75, .117), (0, 0, 24)); camera((.1, 0, .98), 7.3, 1.35, lado=-4)

def CT1001(): cartaz('happy', VERDE)
def CT1002(): cartaz('churrasco', VINHO)
def CT1003(): cartaz('verao', '#c9742a')

def balde(perfil, m, alcas=True, borda=None):
    e = .025; fora = arredonda(perfil, .06, 6); dentro = [(r - e, z + (e if z < .1 else 0)) for r, z in reversed(fora) if r > e]
    o = [torno(fora + [(fora[-1][0] + .035, fora[-1][1] + .015), (fora[-1][0] + .035, fora[-1][1] + .05), (fora[-1][0] - .01, fora[-1][1] + .05)] + dentro + [(0, e)], m, 160, 'balde')]
    if alcas:
        R, zt = fora[-1][0], fora[-1][1]
        for s in (1, -1):
            o.append(tubo([(s * (R - .02), -.17, zt - .2), (s * (R + .15), -.15, zt - .16), (s * (R + .2), 0, zt - .15), (s * (R + .15), .15, zt - .16), (s * (R - .02), .17, zt - .2)], .026, borda or inox(.18)))
    return o

def garrafas(lista, z, verde='#23a146', tampa='#d9d9d4', h=1.5):
    v = claro(mat('vv', verde, rug=.03, trans=.82, ior=1.42, sss=.1), hexa('#a5e0ae')); t = mat('tampa', tampa, rug=.28, metal=.85)
    for i, (x, y, rx, ry) in enumerate(lista): grupo(garrafa(v, t, h), (x, y, z), (rx, ry, i * 47))

def BD3001():
    estudio(VERDE, 1.5); P = [(0, .02), (.56, .02), (.6, .06), (.78, 1.1)]
    m = mat('esmalte', img=arte('balde'), rug=.2, verniz=.9); b = balde(P, m); b[0].rotation_euler.z = math.radians(-135);
    cubos_gelo(80, .56, .97, 3, .21); garrafas([(-.3, .1, 6, -14), (.12, .28, -6, 4), (.38, -.06, 8, 15), (-.04, -.26, 13, -3), (-.1, .42, -8, -6)], .34); camera((0, 0, .96), 6.2, 1.85)

def BD3002():
    estudio(VINHO, 1.4); P = [(0, .02), (.6, .02), (.64, .06), (.82, 1.05)]
    b = balde(P, mat('alu', '#d5d3cc', rug=.27, metal=1, relevo=.05, escala=90)); 
    for z in (.3, .82): torno([(.6 + .18 * z + .03, z - .02), (.6 + .18 * z + .062, z), (.6 + .18 * z + .03, z + .02)], inox(.15), 128)
    cubos_gelo(110, .59, .93, 6, .21); garrafas([(-.2, .1, 5, -16), (.24, .05, 7, 11)], .3, '#b0601c', '#c43a2e'); camera((0, 0, .9), 6.2, 1.9)

def BD3003():
    estudio(AREIA, 1.2); P = [(0, .02), (.62, .02), (.68, .08), (.76, 1.12)]
    balde(P, claro(mat('acrilico', '#e9fbff', rug=.05, trans=1, ior=1.3), hexa('#dff3f5')), False); cubos_gelo(90, .53, .9, 9, .21); cubos_gelo(60, .52, .66, 12, .21); cubos_gelo(60, .5, .42, 10, .21); cubos_gelo(50, .47, .19, 11, .21)
    garrafas([(-.24, .08, 5, -13), (.16, .2, -4, 6), (.26, -.18, 12, 13)], .26, '#f2e9c9', '#e9b32c'); camera((0, 0, .92), 6.2, 1.85)

def sombrinha(c1, c2, cor, r=1.18, n=8):
    estudio(cor, 1.3); ma, mb = mat('l1', c1, rug=.8, relevo=.15, escala=120), mat('l2', c2, rug=.8, relevo=.15, escala=120); h, zt, q = .5, 2.25, 10; objs = []
    for g in range(n):
        vs, fs = [], []; a0, a1 = 2 * math.pi * g / n, 2 * math.pi * (g + 1) / n
        for i in range(q + 1):
            t = i / q; 
            for j in range(q + 1):
                w = j / q; a = a0 + (a1 - a0) * w; corda = math.cos(math.pi / n) / math.cos(a - (a0 + a1) / 2); rr = r * t * corda; cava = .05 * t * math.sin(math.pi * w)
                vs.append((rr * math.cos(a), rr * math.sin(a), zt - h * t ** 1.35 - cava))
        for i in range(q):
            for j in range(q): b = i * (q + 1) + j; fs.append((b, b + 1, b + q + 2, b + q + 1))
        base = len(vs) - q - 1; k = len(vs)
        for j in range(q + 1): x, y, z = vs[base + j]; vs.append((x * 1.004, y * 1.004, z - .17 - .015 * math.cos(j / q * 6.283)))
        for j in range(q): fs.append((base + j, base + j + 1, k + j + 1, k + j))
        o = obj('gomo', vs, fs, ma if g % 2 else mb); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .008; objs.append(o)
        objs.append(reta((0, 0, zt - .03), (r * math.cos(a0) * .99, r * math.sin(a0) * .99, zt - h - .02), .009, inox()))
    m = mat('haste', '#efece2', rug=.3, metal=.2); objs += [reta((0, 0, .08), (0, 0, zt + .06), .027, m), reta((0, 0, zt + .04), (0, 0, zt + .1), .04, m)]
    grupo(objs, (0, 0, 0), (9, -9, 11)); torno(arredonda([(0, .0), (.36, .0), (.36, .1), (.1, .15), (.06, .34), (0, .34)], .03), mat('base', '#e8e4d8', rug=.55), 96); camera((-.08, 0, 1.16), 7.6, 1.15, lente=68)

def OB6001(): sombrinha('#f4e7c6', '#e0a02a', '#1e6a78')
def OB6002(): sombrinha('#b3123c', '#f3ead8', '#5a0c24', 1.26)

def bolacha(n, cor, quad=False):
    estudio(cor, 1.0); m = mat('b', img=arte(n), rug=.62); lat = mat('lat', '#d8c9a6', rug=.9); rnd = random.Random(5)
    def uma(pos, rot):
        if quad: o = folha(1.05, 1.05, m, esp=0, nx=1, ny=1); c = caixa((1.05, .034, 1.05), (0, .019, .525), lat, .008)
        else:
            k = 96; vs = [(0, 0, .55)] + [(.55 * math.cos(6.2832 * i / k), 0, .55 + .55 * math.sin(6.2832 * i / k)) for i in range(k)]; us = [(.5, .5)] + [(.5 + .5 * math.cos(6.2832 * i / k), .5 + .5 * math.sin(6.2832 * i / k)) for i in range(k)]
            o = obj('disco', vs, [(0, i + 1, (i + 1) % k + 1) for i in range(k)], m, uvs=us); bpy.ops.mesh.primitive_cylinder_add(vertices=k, radius=.549, depth=.034, location=(0, .0185, .55), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; c.data.materials.append(lat)
        grupo([o, c], pos, rot)
    for i in range(16): uma((rnd.uniform(-.02, .02) - .28, .72 + rnd.uniform(-.02, .02), .036 + i * .0365), (-90, 0, 0)) if not quad else uma((rnd.uniform(-.015, .015) - .28, .74, .036 + i * .0365), (-90, 0, rnd.uniform(-5, 5)))
    uma((.36, -.32, 0), (-14, 0, -10)); uma((-.72, -.92, .035), (-90, 0, 24)); camera((-.06, -.1, .5), 6.0, 2.35, lente=74)

def BC5001(): bolacha('bolacha', VERDE)
def BC5002(): bolacha('bolacha2', CAFE, True)

def BJ4001():
    estudio(VINHO, 1.2); k = 128; R = .98; P = arredonda([(0, .03), (R - .06, .03), (R, .13), (R + .03, .13), (R - .04, .0), (0, .0)], .03)
    a = torno(P, mat('aro', '#1c1a18', rug=.4), k); vs = [(0, 0, .034)] + [((R - .07) * math.cos(6.2832 * i / k), (R - .07) * math.sin(6.2832 * i / k), .034) for i in range(k)]; us = [(.5, .5)] + [(.5 + .5 * math.cos(6.2832 * i / k), .5 + .5 * math.sin(6.2832 * i / k)) for i in range(k)]
    d = obj('arte', vs, [(0, i + 1, (i + 1) % k + 1) for i in range(k)], mat('ba', img=arte('bandeja'), rug=.6, relevo=.12, escala=90), uvs=us); grupo([a, d], (0, .25, .98), (74, 0, 0)); camera((0, 0, .98), 6.6, 1.25)

def BJ4002():
    estudio(CAFE, 1.2); m = madeira(); o = [caixa((1.9, 1.2, .06), (0, 0, .03), m)] + [caixa((1.96, .06, .2), (0, s * .6, .1), m) for s in (1, -1)]
    for s in (1, -1):
        o += [caixa((.06, 1.2, .16), (s * .95, 0, .08), m), tubo([(s * .97, -.2, .17), (s * 1.07, -.17, .24), (s * 1.07, .17, .24), (s * .97, .2, .17)], .028, mat('lat', '#c79a4a', rug=.25, metal=1))]
    e = grupo(o, (0, .1, 0), (0, 0, 24)); c = chopp(1.0); cards = [x for x in c if x.name.startswith('cartao')]; grupo([x for x in c if x not in cards], (-.28, -.02, .062)); grupo(cards, (-.28, -.02, .062)); c = chopp(1.0); grupo(c, (.42, .3, .062)); camera((.04, 0, .5), 6.3, 2.2)

def CP1201():
    estudio(CAFE, 1.6); p = chopp(1.72); gotas(p[0], 300, zmin=.12, zmax=1.62, dentro=lambda c, n: n.x * c.x + n.y * c.y > 0); camera((0, 0, .92), 6.2, 1.35)

def CP1202():
    estudio(SOL, 1.5); v = claro(mat('v', '#ffffff', rug=0, trans=1, ior=1.47)); h, r = 1.8, .37
    torno(arredonda([(0, 0), (r * .95, 0), (r, .04), (r, h), (r - .025, h), (r - .025, .14), (0, .12)], .02), v, 128); hn = 1.5
    torno([(0, .121), (r - .024, .141), (r - .024, hn), (0, hn)], claro(mat('drink', '#ffb347', rug=0, trans=1, ior=1.33), hexa('#ffd08a')), 96); cartao_luz(3, 2.4, 1.1, -.2, '#e4461e', '#ffd257', 1.5)
    for i, (x, y, z) in enumerate([(-.12, .05, 1.42), (.13, -.02, 1.36), (.0, .1, 1.12), (-.1, -.08, 1.05), (.14, .06, .95)]): caixa((.25, .25, .25), (x, y, z), claro(mat('gelo', '#ffffff', rug=.08, trans=.85, ior=1.2)), .035, (i, i * 1.7, i * .6), seg=4)
    casca, polpa = mat('casca', '#3f9a2b', rug=.45), mat('polpa', '#cfe57a', rug=.4, sss=.3); bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.25, depth=.05); a = bpy.context.object; a.data.materials.append(casca); bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.226, depth=.054); b = bpy.context.object; b.data.materials.append(polpa)
    raios = [caixa((.008, .2, .058), (.11 * math.cos(q), .11 * math.sin(q), 0), mat('fibra', '#f2f7d4', rug=.5), 0, (0, 0, q + math.pi / 2)) for q in [i * math.pi / 4 for i in range(8)]]; grupo([a, b] + raios, (.33, -.1, h + .06), (72, 0, 22)); reta((-.1, .1, .3), (-.42, .16, 2.25), .028, mat('canudo', '#f6f1e2', rug=.4)); camera((0, 0, 1.12), 6.7, 1.45)

def geladeira(n, y0, y1, corpo, cor, frente=1.0):
    estudio(cor, 1.2); g = mat('gel', corpo, rug=.28, verniz=.4); pr = mat('preto', '#141614', rug=.35); o = [caixa((1.0, .8, 2.2), (0, .42, 1.13), g, .035), caixa((.9, .7, .1), (0, .42, .03), pr), caixa((.95, .05, 1.72), (0, -.005, 1.0), pr, .02), caixa((.95, .05, .28), (0, -.005, 2.05), g, .02)]
    p = folha(.9, y1 - y0, papel(n, .22), esp=0, nx=1, ny=1); p.location = (0, -.033 * frente, y0); o += [p, caixa((.028, .06, .7), (.42, -.065, 1.0), inox(.2), .012)]; return grupo(o, (0, 0, 0), (0, 0, 24))

def AG2001(): geladeira('porta', .17, 1.83, '#dfe3dd', VERDE); camera((.02, 0, 1.12), 7.2, 1.5)
def AG2002():
    e = geladeira('testeira', 1.93, 2.17, '#e6e9ec', AZUL); v = claro(mat('vp', '#eaf4ff', rug=.02, trans=1, ior=1.45)); camera((.02, 0, 1.62), 5.0, 1.8)

def DP9001():
    estudio(VERDE, 1.3); pr = mat('chapa', '#101a13', rug=.4, metal=.3); o = [caixa((.03, .62, 2.0), (s * .52, 0, 1.0), papel('lateral'), .006) for s in (1, -1)]; v = claro(mat('vv', '#23a146', rug=.03, trans=.8, ior=1.42, sss=.1), hexa('#a5e0ae')); t = mat('t', '#e4e2da', rug=.3, metal=.8)
    for z in (.12, .58, 1.04, 1.5):
        o += [caixa((1.02, .6, .035), (0, 0, z), pr, .006), caixa((1.02, .02, .1), (0, -.3, z + .03), mat('tag', '#2f7d3a', rug=.35), .004)]
        for i in range(6):
            for j in range(2): e = grupo(garrafa(v, t, .4), (-.4 + i * .16, -.16 + j * .2, z + .018)); o.append(e)
    a = folha(1.1, .46, papel('topo'), esp=.02, nx=1, ny=1); a.location = (0, -.3, 1.98); o += [a, caixa((1.02, .02, 2.0), (0, .3, 1.0), pr, .004)]; grupo(o, (0, 0, 0), (0, 0, 22)); camera((0, 0, 1.2), 7.6, 1.7)

def DP9002():
    estudio(GELO, 1.2); m = mat('pap', '#eef6fa', rug=.45); o = [caixa((1.5, .85, .1), (0, 0, .05), m), caixa((1.5, .03, .34), (0, -.42, .17), mat('fr', '#1b6a99', rug=.4)), caixa((.03, .85, .42), (.75, 0, .21), m), caixa((.03, .85, .42), (-.75, 0, .21), m)]
    a = folha(1.5, .9, papel('balcao'), esp=.03, nx=1, ny=1); a.location = (0, .4, .72); o += [a, caixa((1.5, .03, 1.0), (0, .43, .5), m)]; v = claro(mat('vv', '#dff1f7', rug=.03, trans=.72, ior=1.42, sss=.1)); t = mat('t', '#2a7fb0', rug=.3, metal=.8)
    for i in range(6):
        for j in range(2): o.append(grupo(garrafa(v, t, .84), (-.6 + i * .24, -.24 + j * .3, .1)))
    grupo(o, (0, 0, 0), (0, 0, 20)); camera((0, 0, .8), 6.4, 1.6)

def faixa(n, cor, a):
    estudio(cor, 1.1); br = mat('prat', '#e9ebe8', rug=.35); b = mat('embal', img=arte(n), rug=.35, verniz=.5); o = []
    for z in (.5, 1.42): o += [caixa((5, 1.0, .07), (0, .45, z), br, .01)]
    f = folha(4.4, a, papel(n, .3), esp=.012, nx=1, ny=1); f.location = (0, -.075, 1.42 - a / 2); o.append(f); f = folha(4.4, a, papel(n, .3), esp=.012, nx=1, ny=1); f.location = (.9, -.075, .5 - a / 2); o.append(f)
    v = claro(mat('vv', '#dcecf2' if n == 'faixa' else '#ffe9c2', rug=.03, trans=.72, ior=1.42, sss=.1)); t = mat('t', '#2a7fb0' if n == 'faixa' else '#e4572e', rug=.3, metal=.8)
    for z in (.536, 1.456):
        for i in range(17): o.append(grupo(garrafa(v, t, .8), (-2.2 + i * .27, .16 + (i % 2) * .02, z)))
    grupo(o, (0, 0, 0), (0, 0, -28)); camera((.0, 0, 1.22), 6.4, 1.75)

def FG8001(): faixa('faixa', GELO, .27)
def FG8002(): faixa('faixa2', SOL, .36)

def BN7001():
    estudio(AZUL, 1.3); o = []; a = folha(.92, 2.24, papel('rollup', .5), esp=.008, onda=.006); a.location = (0, 0, .09); o = [a, caixa((1.0, .2, .11), (0, .02, .055), inox(.3), .03), caixa((.94, .035, .035), (0, 0, 2.33), inox(.3), .01), caixa((.05, .5, .02), (-.36, 0, .012), inox(.3), .008), caixa((.05, .5, .02), (.36, 0, .012), inox(.3), .008), reta((0, .05, .1), (0, .05, 2.32), .012, inox())]
    grupo(o, (0, 0, 0), (0, 0, 17)); camera((0, 0, 1.2), 7.5, 1.45)

def BN7002():
    estudio('#c9742a', 1.2); a = folha(1.5, 1.95, papel('lona', .6), esp=.01, onda=.045, semente=2.2); a.location = (0, 0, .12); md = madeira('#8a5a30', '#c99a62', (9, 1, 9)); o = [a]
    for z in (.12, 2.07): o.append(reta((-.84, 0, z), (.84, 0, z), .042, md))
    o.append(tubo([(-.74, 0, 2.1), (0, .02, 2.5), (.74, 0, 2.1)], .009, mat('corda', '#efe3c4', rug=.9))); grupo(o, (0, 0, .0), (0, 0, -12)); camera((0, 0, 1.28), 7.5, 1.35)

def camisa(n, cor, gola, fundo, arteimg=None, polo=False):
    """Peça vista de cima: contorno preciso, volume de tecido e dobras que saem das axilas."""
    estudio(fundo, .6); m = mat('malha', cor, rug=.9, relevo=.12, escala=240, img=arteimg); m.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .15
    # meio contorno em curva: ombro, manga, axila, lateral, barra
    C = [(0, .97), (.2, 1.0), (.27, 1.1), (.44, 1.055), (.62, .97), (.76, .78), (.9, .55), (1.0, .37), (.79, .26), (.70, .43), (.60, .55), (.575, .3), (.565, -.3), (.59, -.98), (.3, -1.0), (0, -1.005)]
    dens = []
    for a, b in zip(C, C[1:]): k = max(2, int(math.dist(a, b) / .012)); dens += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]
    dens.append(C[-1]); suav = dens[:]
    for _ in range(9): suav = [suav[0]] + [((p[0] + 2 * q[0] + r[0]) / 4, (p[1] + 2 * q[1] + r[1]) / 4) for p, q, r in zip(suav, suav[1:], suav[2:])] + [suav[-1]]
    volta = suav + [(-x, y) for x, y in reversed(suav[1:-1])]; np_ = __import__('numpy'); V = np_.array(volta)
    bm = bmesh.new(); bs = [bm.verts.new((x, y, 0)) for x, y in volta]; bm.faces.new(bs); bmesh.ops.triangulate(bm, faces=bm.faces[:], ngon_method='EAR_CLIP')
    # grade regular por dentro, ligada ao contorno por remalha
    me = bpy.data.meshes.new('camisa'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('camisa', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    for k in range(-46, 47):
        bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(k * .0235, 0, 0), plane_no=(1, 0, 0)); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, k * .0245, 0), plane_no=(0, 1, 0))
    bpy.ops.object.mode_set(mode='OBJECT'); me = o.data; P = np_.array([v.co[:2] for v in me.vertices]); D = np_.sqrt(((P[:, None] - V[None]) ** 2).sum(2)).min(1)
    for v, d in zip(me.vertices, D):
        x, y = v.co.x, v.co.y; t = min(1, d / .16); puff = .105 * math.sqrt(1 - (1 - t) ** 2); ax = abs(x); f = 0
        q = math.atan2(.52 - y, .66 - ax + 1e-6); r = math.hypot(.52 - y, .66 - ax); f += .030 * math.exp(-r * 1.9) * math.sin(q * 11 + 2 * noise.noise(Vector((x * 2, y * 2, 3)))) * min(1, r * 5)
        f += .034 * noise.noise(Vector((x * 3.6 + y * .9, y * 1.15 - x * .5, 1.7))) + .014 * noise.noise(Vector((x * 8 + y * 3, y * 2.6, 6)))
        if ax > .6: f += .012 * math.sin((x * .75 - y * .65) * 24)
        v.co.z = .02 + puff + f * t
    uv = me.uv_layers.new()
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): c = me.vertices[vi].co; uv.data[li].uv = (c.x / 2.1 + .5, (c.y + 1.02) / 2.2)
    me.materials.append(m); me.shade_smooth(); z = lambda x, y: min(me.vertices, key=lambda v: (v.co.x - x) ** 2 + (v.co.y - y) ** 2).co.z
    mg = mat('gola', gola, rug=.88, relevo=.3, escala=200); arco = [(-.262 + .524 * i / 16, 1.075 - .20 * math.sin(math.pi * i / 16) ** .8) for i in range(17)]
    tubo([(x, y, z(x, y) + .012) for x, y in arco], .024, mg); tubo([(x, 1.085 + .02 * math.cos(x * 5), .07) for x, _ in arco], .022, mg)
    q = obj('dentro', [(x, y, .045) for x, y in arco] + [(x, 1.09, .045) for x, _ in reversed(arco)], [list(range(34))], mat('d', gola, rug=.95))
    for pts in ([(-.585 + i * .0585 * 2, -.955) for i in range(11)],) + tuple([(s * (.99 - .19 * i / 6), .42 - .11 * i / 6) for i in range(7)] for s in (1, -1)): tubo([(x, y, z(x, y) + .001) for x, y in pts], .0028, mg)
    if polo:
        for sx in (1, -1):
            pts = [(sx * .015, .845), (sx * .20, .78), (sx * .30, 1.05), (sx * .255, 1.10), (sx * .14, .93)]; q = obj('aba', [(x, y, z(x, y) + .035) for x, y in pts], [(0, 1, 2, 3, 4)], mg, False); b = q.modifiers.new('s', 'SOLIDIFY'); b.thickness = .028; b = q.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 4
        for y in (.76, .63, .5): bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.017, depth=.014, location=(0, y, z(0, y) + .008)); bpy.context.object.data.materials.append(mat('bot', '#f2efe6', rug=.25, verniz=.6))
        for sx in (1, -1): tubo([(sx * .045, y, z(sx * .045, y) + .001) for y in (.84, .7, .56, .44)], .0028, mg)
    for l in [x for x in bpy.data.objects if x.type == 'LIGHT']: bpy.data.objects.remove(l)
    luz((-3.8, 2.4, 1.7), (0, 0, 0), (1.2, 2.2), 420, '#fff6e8'); luz((3.6, 1.0, 3.2), (0, 0, 0), (2, 2), 60); luz((0, -3.6, 3.6), (0, 0, 0), (3, 3), 45)
    c = bpy.data.cameras.new('c'); c.lens = 62; co = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(co); co.location = (0, .05, 5.0); bpy.context.scene.camera = co

def CM1101(): camisa('a', '#a81f1a', '#7d1411', '#3a0b0c', arte('camisa'))
def CM1102(): camisa('b', '#12346e', '#0c2450', '#0b1a38', None, True)

if __name__ == '__main__':
  for cod in sys.argv[5:]:
    limpar(); globals()[cod.replace('-', '')](); render(f'{SAIDA}/{cod}.png', W, W * 5 // 4, Q); print('OK', cod, flush=True)
