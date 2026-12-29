"""Cena de abertura do catálogo. Uso: python heroi.py <artes> <saida.png> <larga|alta> <largura> <amostras>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]; sys.argv = ['x', args[0], '.', '1', '1']
from materiais import *
_, saida, corte, w, q = args; w, q = int(w), int(q)
limpar(); estudio('#0d3318', 1.5)
# balde ao centro
P = [(0, .02), (.56, .02), (.6, .06), (.78, 1.1)]; b = balde(P, mat('esmalte', '#1c6a2e', rug=.2, verniz=.9)); gelo = cubos_gelo(80, .56, .97, 3, .21)
antes = set(bpy.data.objects); garrafas([(-.3, .1, 6, -14), (.12, .28, -6, 4), (.38, -.06, 8, 15), (-.04, -.26, 13, -3), (-.1, .42, -8, -6)], .34); novos = [o for o in bpy.data.objects if o not in antes]
grupo([o for o in b + gelo + novos if o.parent is None], (0, 0, 0))
for (x, y, e) in ((1.12, -.72, 1.0), (-1.0, -.78, .86)):
    c = chopp(1.16 * e); gotas(c[0], 160, zmin=.08, zmax=1.05, dentro=lambda k, n: n.x * k.x + n.y * k.y > 0, r=(.003, .010)); 
    grupo([o for o in c], (x, y, 0))
# ombrelone ao fundo e bolachas na frente
ma, mb = mat('l1', '#f1ead6', rug=.8), mat('l2', '#1c6a2e', rug=.8); objs = []
for g in range(8):
    vs, fs, qn = [], [], 10; a0, a1 = 2 * math.pi * g / 8, 2 * math.pi * (g + 1) / 8
    for i in range(qn + 1):
        t = i / qn
        for j in range(qn + 1): a = a0 + (a1 - a0) * j / qn; r = 1.5 * t * math.cos(math.pi / 8) / math.cos(a - (a0 + a1) / 2); vs.append((r * math.cos(a), r * math.sin(a), 2.75 - .55 * t ** 1.35 - .06 * t * math.sin(math.pi * j / qn)))
    for i in range(qn):
        for j in range(qn): k = i * (qn + 1) + j; fs.append((k, k + 1, k + qn + 2, k + qn + 1))
    n0 = len(vs) - qn - 1; k0 = len(vs)
    for j in range(qn + 1): x, y, z = vs[n0 + j]; vs.append((x * 1.004, y * 1.004, z - .2))
    for j in range(qn): fs.append((n0 + j, n0 + j + 1, k0 + j + 1, k0 + j))
    o = obj('gomo', vs, fs, ma if g % 2 else mb); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .01; objs.append(o)
objs.append(reta((0, 0, 0), (0, 0, 2.85), .03, mat('haste', '#efece2', rug=.3))); grupo(objs, (1.35, 1.5, -.12), (7, -13, 9))
m = mat('b', img=arte('bolacha'), rug=.62); k = 96
for i, (x, y, z, r) in enumerate([(.06, -1.5, .036, 12), (.02, -1.48, .072, 40), (.62, -1.72, .036, -14)]):
    vs = [(0, 0, 0)] + [(.3 * math.cos(6.2832 * i / k), .3 * math.sin(6.2832 * i / k), 0) for i in range(k)]; us = [(.5, .5)] + [(.5 + .5 * math.cos(6.2832 * i / k), .5 + .5 * math.sin(6.2832 * i / k)) for i in range(k)]
    o = obj('disco', vs, [(0, i + 1, (i + 1) % k + 1) for i in range(k)], m, uvs=us); o.location = (x, y, z); o.rotation_euler.z = math.radians(r); bpy.ops.mesh.primitive_cylinder_add(vertices=k, radius=.3, depth=.03, location=(x, y, z - .016)); bpy.context.object.data.materials.append(mat('lat', '#d8c9a6', rug=.9))
if corte == 'larga': camera((-1.55, 0, 1.28), 13.6, 2.0, lente=62, foco=13, fstop=2.2); render(saida, w, w * 9 // 20, q)
else: camera((.34, 0, 1.5), 8.9, 1.9, lente=62, foco=8.3, fstop=3.2); render(saida, w, w * 11 // 10, q)
