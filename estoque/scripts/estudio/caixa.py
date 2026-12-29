"""Animação do pedido fechado. Uso: python caixa.py <artes> <pasta> <largura> <amostras> <inicio> <fim> [passo]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]; sys.argv = ['x', args[0], '.', '1', '1']
from materiais import *
ini, fim = int(args[4]), int(args[5]); passo = int(args[6]) if len(args) > 6 else 1; w, q = int(args[2]), int(args[3])
s = limpar(); estudio('#0d3318', 1.5); s.cycles.max_bounces = 6; s.cycles.transmission_bounces = 6
C, L, H, e = 1.5, 1.1, .92, .024; fora, dentro = mat('cx', '#efe9da', rug=.62, relevo=.05, escala=70), mat('dt', '#1c6a2e', rug=.7)
corpo = [caixa((C, L, e), (0, 0, e / 2), fora, .004)] + [caixa((C, e, H), (0, y * (L / 2 - e / 2), H / 2), fora, .004) for y in (1, -1)] + [caixa((e, L - 2 * e, H), (x * (C / 2 - e / 2), 0, H / 2), fora, .004) for x in (1, -1)]
corpo += [caixa((C - 2 * e, .003, H - e), (0, y * (L / 2 - e - .002), H / 2), dentro, 0) for y in (1, -1)] + [caixa((.003, L - 2 * e, H - e), (x * (C / 2 - e - .002), 0, H / 2), dentro, 0) for x in (1, -1)]
abas = []
for lado, tam, z in (('x', L - .012, .0), ('y', C, .012)):
    for d in (1, -1):
        prof = (C / 2 if lado == 'x' else L / 2) - .004 if lado == 'y' else .44
        g = bpy.data.objects.new('dob', None); bpy.context.collection.objects.link(g)
        t = (prof, tam, .022) if lado == 'x' else (tam, prof, .026)
        for esp, mt in ((0, fora), (-.0115, dentro)):
            p = caixa(t if not esp else (t[0] * .985, t[1] * .985, .003), (0, 0, esp), mt, .004 if not esp else 0); p.parent = g; p.location = ((-d * prof / 2, 0, esp) if lado == 'x' else (0, -d * prof / 2, esp))
        g.location = (d * (C / 2 - .004), 0, H + z + .004) if lado == 'x' else (0, d * (L / 2 - .004), H + z + .013); abas.append((g, lado, d))
fita = [caixa((.17, L + .012, .006), (0, 0, H + .047), dentro, 0), caixa((.17, .006, .40), (0, -L / 2 - .006, H + .05 - .2), dentro, 0)]
# selo com check, carimbado na frente
k = 96; sel = [obj('selo', [(0, 0, 0)] + [(.21 * (1 + .035 * math.cos(i * 24 * 6.2832 / 192)) * math.cos(6.2832 * i / 192), 0, .21 * (1 + .035 * math.cos(i * 24 * 6.2832 / 192)) * math.sin(6.2832 * i / 192)) for i in range(192)], [(0, i + 1, (i + 1) % 192 + 1) for i in range(192)], mat('selo', '#f4efe2', rug=.4), False)]
sd = sel[0].modifiers.new('s', 'SOLIDIFY'); sd.thickness = .02; sd.offset = 1; ch = tubo([(-.09, -.026, .0), (-.03, -.026, -.062), (.1, -.026, .075)], .017, mat('ck', '#1c6a2e', rug=.35))
for p in ch.data.splines[0].bezier_points: p.handle_left_type = p.handle_right_type = 'VECTOR'
sel.append(ch); selo_ = grupo(sel, (0, -L / 2 - .012, .47))
c = chopp(.86); copo = grupo(c); r1 = rolo(.98, .085, papel('happy'), (0, 0, 0), (0, -90, 0)); r1g = grupo([r1]); r2 = rolo(.9, .075, papel('verao'), (0, 0, 0), (0, -90, 0)); r2g = grupo([r2])
pilha = []; m = mat('b', img=arte('bolacha'), rug=.62)
for i in range(7):
    bpy.ops.mesh.primitive_cylinder_add(vertices=80, radius=.27, depth=.032, location=(0, 0, i * .035)); bpy.context.object.data.materials.append(mat('lat', '#d8c9a6', rug=.9) if i < 6 else mat('v', '#1c6a2e', rug=.6)); pilha.append(bpy.context.object)
pil = grupo(pilha); quedas = [(pil, (.38, -.12, .05), 0, (8, -10, 0)), (copo, (-.36, -.1, .05), 4, (-10, 9, 0)), (r1g, (.1, .3, .52), 8, (16, 8, 0)), (r2g, (-.12, .26, .5), 11, (-12, -14, 0))]
# papel laminado que sobe no fechamento
rnd = random.Random(11); cores = [mat('c%d' % i, h, rug=r, metal=mt) for i, (h, r, mt) in enumerate([('#2f8f41', .25, .7), ('#f4efe2', .4, 0), ('#cfd6cc', .15, 1), ('#1c6a2e', .3, .6), ('#e9c25a', .22, .9)])]; conf = []
for i in range(230):
    a, b = rnd.uniform(.028, .062), rnd.uniform(.014, .03); o = obj('c', [(-a, -b, 0), (0, -b, .012), (a, -b, 0), (a, b, 0), (0, b, .012), (-a, b, 0)], [(0, 1, 4, 5), (1, 2, 3, 4)], rnd.choices(cores, (4, 4, 3, 3, 1.2))[0]); d = rnd.choice((-1, 1))
    conf.append((o, Vector((d * rnd.uniform(.0, .8), rnd.uniform(.56, .7), rnd.uniform(.3, .9))), Vector((d * 3.6 * rnd.random() ** .8, rnd.uniform(-2.6, .9), rnd.uniform(2.6, 7.0))), [rnd.uniform(-9, 9) for _ in range(3)], rnd.random() * 6, rnd.uniform(0, .10)))
cam = camera((0, 0, .8), 8, 2.9, lente=62, fstop=6.3); suave = lambda t: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, t))); sai = lambda t: 1 - (1 - max(0, min(1, t))) ** 3
bate = lambda t: 0 if t < 0 else math.exp(-t * 7) * math.sin(t * 26)
def quadro(f):
    for o, p, t0, r in quedas:
        t = max(0, min(1, (f - t0) / 15)); k = t * t; pul = .0 if t < 1 else .035 * abs(bate((f - t0 - 15) / 30)); o.location = (p[0], p[1], p[2] + 2.9 * (1 - k) + pul); o.rotation_euler = [math.radians(x * (1 - k)) for x in r]
        for x in [o] + list(o.children_recursive): x.hide_render = f < t0 or f > 52
    for i, (g, lado, d) in enumerate(abas):
        t0 = (25, 27, 32, 35)[i]; t = suave((f - t0) / 12); ang = math.radians(118 * (1 - t) - (2 * bate((f - t0 - 12) / 30) if t >= 1 else 0)); g.rotation_euler = (0, d * ang, 0) if lado == 'x' else (-d * ang, 0, 0)
    t = suave((f - 46) / 6); fita[0].scale.y = max(.001, t); fita[0].location.y = (L / 2) * (1 - t); t2 = suave((f - 51) / 4); fita[1].scale.z = max(.001, t2); fita[1].location.z = H + .05 - .2 * t2; fita[0].hide_render = f < 46; fita[1].hide_render = f < 51
    t = (f - 55) / 5; z = 1 + 1.6 * (1 - sai(t)); selo_.scale = (z,) * 3; selo_.location.y = -L / 2 - .012 - 1.1 * (1 - sai(t)) ** 2; selo_.rotation_euler.y = math.radians(-9 - 40 * (1 - sai(t)))
    for x in sel: x.hide_render = f < 55
    a = .05 * bate((f - 59) / 30) + .02 * bate((f - 47) / 30)
    raiz.scale = (1 + a * .5, 1 + a * .5, 1 - a)
    for o, p, v, g, fase, at in conf:
        t = (f - 58) / 30 - at; o.hide_render = t <= 0
        if t > 0: arr = 1.7; k = (1 - math.exp(-arr * t)) / arr; pz = p.z + (v.z + 3.1) * k - 3.1 * t; o.location = (p.x + v.x * k + .09 * math.sin(t * 5 + fase), p.y + v.y * k, max(.012, pz)); g2 = t if pz > .012 else 9; o.rotation_euler = [x * t + fase for x in g] if pz > .012 else (0, 0, fase)
    c = suave(f / 100); d = 8.1 - 1.15 * c; ang = math.radians(-16 + 16 * suave(f / 66)); alt = 3.5 - 1.55 * suave((f - 14) / 50); alvo = Vector((0, 0, .92 - .0 * c)); cam.location = (d * math.sin(ang), -d * math.cos(ang), alt); cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.focus_distance = d - .4
raiz = grupo(corpo + [g for g, _, _ in abas] + fita + [selo_])
for f in range(ini, fim, passo): quadro(f); render(f'{args[1]}/{f:03d}.png', w, w * 5 // 4, q)
