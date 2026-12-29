"""Cena de abertura: mesa de madeira, cervegelas e ombrelone. Uso: python heroi.py <artes> <saida.png> <larga|alta> <largura> <amostras>
Sem marca até chegarem os arquivos oficiais da logo."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]; sys.argv = ['x', args[0], '.', '1', '1']
from materiais import *
_, saida, corte, w, q = args; w, q = int(w), int(q)
limpar(); estudio('#0d3318', 1.7)
rnd = random.Random(8)

# ---------- mesa de ripas ----------
TOPO = .8
def pinho(esc):
    m = madeira('#8a5528', '#c98f52', esc); n = next(x for x in m.node_tree.nodes if x.type == 'MAPPING'); n.inputs['Location'].default_value = [rnd.uniform(-9, 9) for _ in range(3)]; return m
L, A, n = 2.2, 1.6, 8; lr = A / n; mesa = []
for i in range(n): mesa.append(caixa((L, lr - .022, .06), (0, -A / 2 + lr * (i + .5), TOPO - .03), pinho((.55, 7, 7)), .012))
for x in (-.82, .82):
    mesa.append(caixa((.1, A - .12, .07), (x, 0, TOPO - .095), pinho((7, .55, 7)), .01))
    for s in (-1, 1):  # pernas cruzadas
        c = TOPO - .1; ang = math.atan2(.95, c); mesa.append(caixa((.07, .1, math.hypot(c, .95)), (x + s * .04, 0, c / 2), pinho((7, 7, .55)), .012, (s * ang, 0, 0)))
mesa.append(caixa((1.6, .07, .07), (0, 0, TOPO / 2 - .05), pinho((.55, 7, 7)), .012))
grupo(mesa, (.12, -.1, 0), (0, 0, -9))

# ---------- cervegela: corpo afunilado com a boca em diagonal ----------
def cervegela(pos, giro, h=.92, sem=1):
    k, m_, vs, fs = 128, 26, [], []; r0, r1, e = .165, .272, .014
    boca = lambda a: h * (.865 + .135 * math.cos(a)); raio = lambda z: r0 + (r1 - r0) * (z / h) ** .92
    for i in range(k):
        a = 2 * math.pi * i / k; H = boca(a); linha = [(r0 - .05, 0), (r0 - .014, .003), (r0, .02)]
        linha += [(raio(z), z) for z in [.02 + (H - .02) * j / m_ for j in range(1, m_ + 1)]]
        linha += [(raio(H) + .006, H + .004), (raio(H) + .002, H + .014), (raio(H) - e, H + .008)] + [(raio(z) - e, z) for z in [.04 + (H - .04) * j / 12 for j in range(12, -1, -1)]] + [(.001, .04)]
        vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in linha]
    p = len(vs) // k
    for i in range(k):
        for j in range(p - 1): a, b = i * p + j, ((i + 1) % k) * p + j; fs.append((a, b, b + 1, a + 1))
    fs.append([i * p for i in reversed(range(k))])
    corpo = obj('cervegela', vs, fs, mat('pp', '#186c29', rug=.3, verniz=.55, sss=.04))
    g = garrafa(mat('vidro', '#0a4a1c', rug=.05, trans=.55, ior=1.5, verniz=.6), mat('tampa', '#1d8a3a', rug=.25, metal=.7), 1.2)
    gr = grupo(g, (-.02, .0, .06), (0, 5, 0)); gr.scale = (.9, .9, 1); gelo = cubos_gelo(40, r1 - .145, .655 * h, sem, .1)
    for o in gotas(g[0], 110, sem + 5, (.002, .005), .6, 1.2): o.parent = gr
    return grupo([corpo, gr] + gelo, (pos[0], pos[1], TOPO), (0, 0, giro))
cervegela((-.66, .0), 118, sem=2); cervegela((.0, -.12), 72, sem=5); cervegela((.68, .2), 98, sem=9)

# ---------- ombrelone de oito lados, com respiro e base de metal ----------
lona = mat('lona', '#176a2b', rug=1, relevo=.1, escala=300); lona.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .18; aco = mat('aco', '#c8ccc8', rug=.24, metal=1); objs = []
def cobertura(R, z, q_, m, bainha):
    for g in range(8):
        a0, a1 = 2 * math.pi * (g + .5) / 8, 2 * math.pi * (g + 1.5) / 8; vs, fs, u = [], [], 14
        for i in range(u + 1):
            t = i / u
            for j in range(u + 1):
                a = a0 + (a1 - a0) * j / u; c = math.sin(math.pi * j / u); r = R * t * math.cos(math.pi / 8) / math.cos(a - (a0 + a1) / 2) * (1 - .022 * c * t)
                vs.append((r * math.cos(a), r * math.sin(a), z - q_ * t ** 1.25 - .035 * t * c * R / 1.9))
        for i in range(u):
            for j in range(u): b = i * (u + 1) + j; fs.append((b, b + u + 1, b + u + 2, b + 1))
        o = obj('gomo', vs, fs, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .012; objs.append(o)
        borda = [vs[u * (u + 1) + j] for j in range(u + 1)]; objs.append(tubo(borda, bainha, m, res=3))
        objs.append(tubo([vs[i * (u + 1)] for i in range(1, u + 1, 4)] + [vs[u * (u + 1)]], bainha * .6, m, res=3))
        f = vs[u * (u + 1)]; objs.append(reta((0, 0, z - .16), (f[0] * .95, f[1] * .95, f[2] - .005), .014, aco))
cobertura(1.9, 3.5, .5, lona, .011); cobertura(.48, 3.6, .11, lona, .008)
objs.append(reta((0, 0, 0), (0, 0, 3.62), .042, aco)); objs.append(torno(arredonda([(0, 3.7), (.035, 3.68), (.05, 3.62), (.03, 3.58), (0, 3.58)], .01, 4), aco, 48))
grupo(objs, (.35, 1.45, -.02), (9, 0, 8))
grupo([torno(arredonda([(0, .12), (.07, .12), (.09, .05), (.42, .035), (.45, 0), (0, 0)], .02, 5), aco, 96)], (.35, 1.45, 0))
# luz quente rasante na madeira e recorte no ombrelone
luz((-3.4, -1.0, 2.0), (0, -.2, 1.0), (1.4, .8), 95, '#ffd9a0')
c = luz((2.9, 2.6, 4.6), (.5, 1.2, 3.1), (1.6, 1.6), 150, '#f0fff2'); c.data.spread = 1.9
if corte == 'larga': camera((-1.7, 0, 1.95), 13.8, 3.3, lente=62, foco=13, fstop=2.0); render(saida, w, w * 9 // 20, q)
else: camera((.22, 0, 2.05), 9.2, 3.2, lente=62, foco=8.8, fstop=3); render(saida, w, w * 11 // 10, q)
