"""Peças do estúdio 3D (Blender/Cycles): luz, fundo, materiais e formas básicas."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise

def hexa(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (a,)

def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.cycles.use_denoising = True; s.cycles.max_bounces = 10; s.cycles.transmission_bounces = 10; s.cycles.transparent_max_bounces = 12
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 6
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError: pass
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .10
    return s

def mat(nome='m', cor='#ffffff', rug=.5, metal=0, trans=0, ior=1.45, verniz=0, img=None, sss=0, relevo=0, escala=40, alfa=False, brilho=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; i = p.inputs
    i['Base Color'].default_value = hexa(cor) if isinstance(cor, str) else cor
    i['Roughness'].default_value = rug; i['Metallic'].default_value = metal; i['Transmission Weight'].default_value = trans; i['IOR'].default_value = ior
    i['Coat Weight'].default_value = verniz; i['Coat Roughness'].default_value = .08; i['Subsurface Weight'].default_value = sss
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img, check_existing=True); t.interpolation = 'Cubic'
        nt.links.new(t.outputs[0], i['Base Color'])
        if alfa: nt.links.new(t.outputs[1], i['Alpha'])
        if brilho: nt.links.new(t.outputs[0], i['Emission Color']); i['Emission Strength'].default_value = brilho
    if relevo:
        c = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = 5
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = relevo; b.inputs['Distance'].default_value = .02
        nt.links.new(c.outputs['Object'], n.inputs[0]); nt.links.new(n.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], i['Normal'])
    return m

def claro(m, cor=(1, 1, 1, 1)):
    """Deixa a luz atravessar vidro e líquido sem precisar calcular cáusticas."""
    nt = m.node_tree; p = nt.nodes['Principled BSDF']; sai = nt.nodes['Material Output']; lp = nt.nodes.new('ShaderNodeLightPath'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = cor
    mx = nt.nodes.new('ShaderNodeMixShader'); mt = nt.nodes.new('ShaderNodeMath'); mt.operation = 'MAXIMUM'; L = nt.links.new
    L(lp.outputs['Is Shadow Ray'], mt.inputs[0]); L(lp.outputs['Is Diffuse Ray'], mt.inputs[1]); L(mt.outputs[0], mx.inputs[0]); L(p.outputs[0], mx.inputs[1]); L(t.outputs[0], mx.inputs[2]); L(mx.outputs[0], sai.inputs[0]); return m

def cartao_luz(l, a, y, z, baixo='#b87408', alto='#ffe48a', forca=1.0):
    """Cartão dourado atrás da bebida: só aparece através do vidro."""
    m = bpy.data.materials.new('cartao'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    c = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    r.color_ramp.elements[0].color = hexa(baixo); r.color_ramp.elements[1].color = hexa(alto); r.color_ramp.interpolation = 'EASE'; e.inputs[1].default_value = forca
    L(c.outputs['UV'], sp.inputs[0]); L(sp.outputs[1], r.inputs[0]); L(r.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
    q = obj('cartao', [(-l/2, y, z), (l/2, y, z), (l/2, y, z + a), (-l/2, y, z + a)], [(0, 1, 2, 3)], m, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    q.visible_camera = q.visible_diffuse = q.visible_shadow = q.visible_glossy = False; return q

def madeira(cor1='#6b4022', cor2='#a86f3d', esc=(1, 9, 1)):
    m = mat('madeira', rug=.42, verniz=.15); nt = m.node_tree; p = nt.nodes['Principled BSDF']
    c = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = esc
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.2; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = 1.1
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = hexa(cor1); r.color_ramp.elements[1].color = hexa(cor2); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .68
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .12
    L = nt.links.new; L(c.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], n.inputs[0]); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color']); L(n.outputs[0], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal'])
    return m

def obj(nome, verts, faces, m=None, liso=True, uvs=None):
    me = bpy.data.meshes.new(nome); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
    if uvs:
        l = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): l.data[li].uv = uvs[li] if isinstance(uvs, dict) else uvs[vi]
    if m: me.materials.append(m)
    if liso: me.shade_smooth()
    return o

def torno(perfil, m, n=128, nome='torno', ang=None, x0=0, uv=True):
    """Gira um perfil [(raio, z)] em torno do eixo Z, com UV cilíndrico."""
    vs, fs, us = [], [], []; k = len(perfil); fecha = ang is None; ang = ang or 2 * math.pi
    zs = [p[1] for p in perfil]; z0, z1 = min(zs), max(zs)
    for i in range(n + 1):
        a = x0 + ang * i / n
        for r, z in perfil: vs.append((r * math.cos(a), r * math.sin(a), z)); us.append((i / n, (z - z0) / max(1e-6, z1 - z0)))
    for i in range(n):
        for j in range(k - 1):
            a = i * k + j; fs.append((a, a + k, a + k + 1, a + 1))
    o = obj(nome, vs, fs, m, uvs=us)
    if fecha:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth()
    return o

def arredonda(pts, r=.04, seg=5):
    """Suaviza os cantos de um perfil."""
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c); u, v = (a - b), (c - b); d = min(r, u.length * .45, v.length * .45)
        p, q = b + u.normalized() * d, b + v.normalized() * d
        for i in range(seg + 1): t = i / seg; out.append(tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q))
    return out + [pts[-1]]

def caixa(t, pos=(0, 0, 0), m=None, chanfro=.02, rot=(0, 0, 0), nome='caixa', seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot); o = bpy.context.object; o.name = nome; o.scale = t
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if chanfro: b = o.modifiers.new('b', 'BEVEL'); b.width = chanfro; b.segments = seg; b.limit_method = 'ANGLE'
    if m: o.data.materials.append(m)
    o.data.shade_smooth(); w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return o

def folha(l, a, m, curva=0, nx=24, ny=24, esp=.006, onda=0, nome='folha', eixo='y', semente=0):
    """Folha em pé (plano XZ), base em z=0. curva dobra; onda dá vida de papel ou tecido."""
    vs, us, fs = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny; x, z = (u - .5) * l, v * a
            y = curva * ((u - .5) ** 2 if eixo == 'x' else (v - .5) ** 2) * 4
            if onda: y += onda * noise.noise(Vector((x * 1.6 + semente, z * 1.1, semente))) + onda * .5 * math.sin(x * 5 + z * 1.4 + semente)
            vs.append((x, y, z)); us.append((u, v))
    for j in range(ny):
        for i in range(nx): a0 = j * (nx + 1) + i; fs.append((a0, a0 + 1, a0 + nx + 2, a0 + nx + 1))
    o = obj(nome, vs, fs, m, uvs=us)
    if esp: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = esp; s.offset = 1
    return o

def tubo(pts, r, m, nome='tubo', fechado=False, res=8):
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = fechado
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(nome, c); bpy.context.collection.objects.link(o); c.materials.append(m); return o

def reta(a, b, r, m, res=8):
    c = bpy.data.curves.new('reta', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(1); s.points[0].co = (*a, 1); s.points[1].co = (*b, 1)
    o = bpy.data.objects.new('reta', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o

def grupo(objs, pos=(0, 0, 0), rot=(0, 0, 0), esc=1):
    e = bpy.data.objects.new('grupo', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = pos; e.rotation_euler = [math.radians(x) for x in rot]; e.scale = (esc,) * 3
    return e

def luz(pos, alvo, tam, forca, cor='#ffffff', forma=None, visivel=False):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = forca; l.color = hexa(cor)[:3]; l.shape = 'RECTANGLE'; l.size, l.size_y = tam if isinstance(tam, tuple) else (tam, tam)
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = visivel; o.visible_transmission = False; return o

def estudio(cor='#123c1c', clarao=1.0, chao=.5):
    """Fundo infinito com um clarão atrás da peça, luz principal, contraluz e recorte."""
    n, perfil = 24, [(-7, 0), (3.2, 0)]
    for i in range(1, n + 1): a = math.pi / 2 * i / n; perfil.append((3.2 + 1.8 * math.sin(a), 1.8 - 1.8 * math.cos(a)))
    perfil.append((5.0, 12)); vs, fs = [], []
    for y, z in perfil: vs += [(-14, y, z), (14, y, z)]
    for i in range(len(perfil) - 1): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    obj('fundo', vs, fs, mat('fundo', cor, rug=chao))
    luz((-3.6, -3.4, 5.2), (0, 0, .9), (2.6, 2.6), 330, '#fff6e8')          # principal
    r = luz((3.4, .9, 3.0), (0, -.2, 1.0), (.7, 3.2), 190, '#eafff0'); r.data.spread = 1.6  # recorte direito
    r = luz((-3.2, 1.3, 2.6), (0, -.2, 1.2), (.5, 2.8), 90); r.data.spread = 1.6  # recorte esquerdo
    luz((2.8, -4.2, 1.8), (0, 0, .9), (3, 3), 42, '#ffffff')                # preenchimento
    c = luz((0, 1.7, 3.1), (0, 5, 1.7), (3.4, 2.2), 105 * clarao); c.visible_glossy = False  # clarão no fundo

def camera(alvo=(0, 0, 1), dist=7.4, altura=1.7, lado=0, lente=70, foco=None, fstop=5.6):
    c = bpy.data.cameras.new('c'); c.lens = lente; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    a = math.radians(lado); o.location = (alvo[0] + dist * math.sin(a), alvo[1] - dist * math.cos(a), altura)
    o.rotation_euler = (Vector(alvo) - o.location).to_track_quat('-Z', 'Y').to_euler()
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = foco or (Vector(alvo) - o.location).length
    bpy.context.scene.camera = o; return o

def render(arq, w=960, h=1200, amostras=96, transparente=False):
    r = bpy.context.scene.render; r.resolution_x, r.resolution_y = w, h; r.resolution_percentage = 100; r.film_transparent = transparente
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if transparente else 'RGB'; r.filepath = arq
    bpy.context.scene.cycles.samples = amostras; bpy.ops.render.render(write_still=True)

# ---------- peças que se repetem ----------
def cubos_gelo(n, raio, z, semente=1, tam=.17):
    g = claro(mat('gelo', '#f7fdff', rug=.12, trans=.72, ior=1.31, relevo=.5, escala=7, sss=.2)); rnd = random.Random(semente); r = []
    for i in range(n):
        a, d = rnd.random() * 6.283, raio * math.sqrt(rnd.random()); t = tam * rnd.uniform(.85, 1.15)
        r.append(caixa((t, t, t * .92), (d * math.cos(a), d * math.sin(a), z + rnd.uniform(-.06, .09) + .1 * (1 - d / raio)), g, t * .16, [rnd.random() * 3 for _ in range(3)], seg=4))
    return r

def garrafa(vidro, tampa, h=1.0):
    e = h; p = [(0, .02), (.118, .02), (.135, .05), (.135, .56), (.13, .62), (.075, .74), (.05, .80), (.046, .94), (.055, .945), (.055, .975), (.046, .98)]
    fora = arredonda([(r * e, z * e) for r, z in p], .035 * e, 6)
    dentro = [(max(0, r - .012 * e), z + (.012 * e if z < .1 * e else 0)) for r, z in reversed(fora)]
    g = torno(fora + dentro, vidro, 64, 'garrafa')
    liq = torno(arredonda([(0, .035 * e), (.12 * e, .035 * e), (.121 * e, .56 * e), (.115 * e, .615 * e), (.062 * e, .735 * e), (0, .735 * e)], .03 * e, 5), claro(mat('cerveja', '#e8a320', rug=.02, trans=1, ior=1.34)), 48, 'liq'); liq.hide_render = True
    vs = []; n = 84
    c = torno(arredonda([(0, 1.005 * e), (.052 * e, 1.0 * e), (.063 * e, .985 * e), (.066 * e, .955 * e)], .012 * e, 4), tampa, n, 'tampa')
    for v in c.data.vertices:  # serrilha
        if v.co.z < .985 * e: a = math.atan2(v.co.y, v.co.x); f = 1 + .045 * math.sin(a * 21); v.co.x *= f; v.co.y *= f
    return [g, liq, c]

def chopp(h=1.5, cor='#ffc94a', espuma=.2, afina=.8, vidro=None):
    """Copo caldereta com cerveja, bolhas e colarinho."""
    r1, r0 = .36 * h, .36 * h * afina * .78; e = .018 * h
    vidro = vidro or claro(mat('vidro', '#ffffff', rug=0, trans=1, ior=1.47))
    fora = [(0, 0), (r0 * .96, 0), (r0, .03 * h), (r0 * 1.04, .2 * h), (r1 * .97, .72 * h), (r1, h)]
    dentro = [(r1 - e, h), (r1 * .97 - e, .72 * h), (r0 * 1.04 - e, .2 * h), (r0 - e * 1.3, .085 * h), (0, .075 * h)]
    copo = torno(arredonda(fora + dentro, .03 * h, 6), vidro, 160, 'copo')
    hn = h * (1 - espuma) - .03 * h
    def raio(z): z /= h; pts = [(x[0], x[1] / h) for x in reversed(dentro)]; pts = [(q, w) for q, w in pts]; \
        return next((a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(pts, pts[1:]) if a[1] <= z <= b[1]), r1 - e)
    zs = [.08 * h + (hn - .08 * h) * i / 24 for i in range(25)]
    liq = torno([(0, .0765 * h)] + [(raio(z) + .0015 * h, z) for z in zs] + [(0, hn)], claro(mat('cerveja', cor, rug=0, trans=1, ior=1.34), hexa('#ffd98a')), 128, 'cerveja')
    me = mat('espuma', '#fff6df', rug=.85, sss=.35, relevo=.45, escala=38)
    zt = h * 1.035; esp = [(0, hn + .001)] + [(raio(z) - .003 * h, z) for z in [hn + (h * .985 - hn) * i / 12 for i in range(13)]] + [(r1 * .93, zt), (r1 * .7, zt + .025 * h), (0, zt + .035 * h)]
    esp = torno(arredonda(esp, .04 * h, 5), me, 128, 'espuma')
    rnd = random.Random(4); bol = []
    mb = mat('bolha', '#fff3d0', rug=.05, trans=1, ior=1.0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1); base = bpy.context.object; base.data.materials.append(mb); base.data.shade_smooth(); base.scale = (0, 0, 0)
    for i in range(170):
        z = rnd.uniform(.1 * h, hn); a = rnd.random() * 6.283; d = raio(z) * rnd.uniform(.72, .97); o = base.copy(); bpy.context.collection.objects.link(o)
        o.location = (d * math.cos(a), d * math.sin(a), z); s = h * rnd.uniform(.0022, .0062); o.scale = (s, s, s); bol.append(o)
    return [copo, liq, esp, cartao_luz(2.2 * h, 1.25 * h, .62 * h, -.1 * h, forca=1.7)] + bol

def gotas(o, n, semente=2, r=(.004, .013), zmin=-9, zmax=9, dentro=lambda c, nn: True):
    """Condensação: gotinhas na superfície de um objeto."""
    rnd = random.Random(semente); m = mat('agua', '#ffffff', rug=0, trans=1, ior=1.33); me = o.data; ps = [p for p in me.polygons if zmin < p.center.z < zmax and dentro(p.center, p.normal)]; out = []
    if not ps: return out
    pesos = [p.area for p in ps]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=1); base = bpy.context.object; base.data.materials.append(m); base.data.shade_smooth(); base.scale = (0, 0, 0)
    for p in rnd.choices(ps, pesos, k=n):
        v = [me.vertices[i].co for i in p.vertices]; a, b = rnd.random(), rnd.random(); c = v[0].lerp(v[1], a).lerp(v[-1].lerp(v[-2], a), b)
        g = base.copy(); bpy.context.collection.objects.link(g); s = rnd.uniform(*r) * (rnd.random() ** 1.5 + .45); g.location = c; g.rotation_euler = p.normal.to_track_quat('Z', 'Y').to_euler(); g.scale = (s, s * rnd.uniform(1, 1.3), s * .55); out.append(g)
    return out
