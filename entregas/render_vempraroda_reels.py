#!/usr/bin/env python3
"""Reel Amstel - Nosso Tom no Vem pra Roda (Marambar, Marambaia, 08/12). 1080x1920 @30fps, ~50s."""
import sys, os, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

BASE = os.path.dirname(os.path.abspath(__file__))
AM = os.path.join(BASE, '..', 'amstel')
SRC = os.path.join(BASE, 'src', 'conv')
VSRC = os.path.join(BASE, 'src', 'Vem pra Roda')
BR = os.path.join(BASE, 'brand')
MUSIC_SRC = os.path.join(AM, 'src', 'Nosso tom pelas ruas', '28.mp4')
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(BASE, 'vpr.mp4')
PREVIEW = '--preview' in sys.argv
W, H, FPS = 1080, 1920, 30
B = 0.6665

VRED = (228, 29, 37)        # vermelho Vem pra Roda / Amstel
VRED_D = (160, 12, 20)
VWHITE = (251, 251, 251)
VGOLD = (212, 168, 50)
GOLD = (201, 160, 74)
INK = (19, 18, 17)
WHITE = (255, 255, 255)

F = lambda w, s: ImageFont.truetype(os.path.join(AM, 'fonts', f'BC{w}.ttf'), s)
LOGO = Image.open(os.path.join(BR, 'logo_amstel.png')).convert('RGBA')
NT = Image.open(os.path.join(BR, 'logo_nt.png')).convert('RGBA')
MRB = Image.open(os.path.join(BR, 'logo_marambar.png')).convert('RGBA')
PAND = Image.open(os.path.join(BR, 'vpr_pandeiro.png')).convert('RGBA')

def ease_out(t):
    t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def ease_inout(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def ease_back(t):
    t = max(0.0, min(1.0, t)); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2

# ---------------------------------------------------------------- image helpers (Lanczos, single resample)
def grade(im, sat=1.10, con=1.05, bri=1.0):
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(con)
    if bri != 1.0: im = ImageEnhance.Brightness(im).enhance(bri)
    return im

def crop_resize(im, box, size):
    return im.resize(size, Image.LANCZOS, box=tuple(float(v) for v in box))

def cover_frame(im, t, z0=1.0, z1=1.08, fx=0.5, fy=0.5, dx=0.0, dy=0.0, sharp=None):
    iw, ih = im.size
    s = max(W / iw, H / ih) * (z0 + (z1 - z0) * t)
    cw, ch = W / s, H / s
    cx = min(max(fx * iw + dx * iw * t, cw / 2), iw - cw / 2)
    cy = min(max(fy * ih + dy * ih * t, ch / 2), ih - ch / 2)
    fr = crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), (W, H))
    if sharp is None: sharp = s > 1.15
    if sharp: fr = fr.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=2))
    return fr

def card_frame(fg, t, z0=1.0, z1=1.03, cy=860):
    """Landscape image shown WHOLE at full width over a blurred copy of itself."""
    fw, fh = fg.size
    bgsrc = fg.resize((max(1, fw // 3), max(1, fh // 3)), Image.BILINEAR)
    s0 = max(W / bgsrc.width, H / bgsrc.height)
    bw, bh = W / s0, H / s0
    bg = bgsrc.resize((W, H), Image.BILINEAR, box=((bgsrc.width - bw) / 2, (bgsrc.height - bh) / 2, (bgsrc.width + bw) / 2, (bgsrc.height + bh) / 2))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(30))).enhance(0.5)
    cw_, ch_ = W, int(round(W * fh / fw))
    z = z0 + (z1 - z0) * t
    vw, vh = fw / z, fh / z
    card = crop_resize(fg, ((fw - vw) / 2, (fh - vh) / 2, (fw + vw) / 2, (fh + vh) / 2), (cw_, ch_))
    y0 = cy - ch_ // 2
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle((0, y0 - 10, W, y0 + ch_ + 22), fill=160)
    bg = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), bg, sh.filter(ImageFilter.GaussianBlur(22)))
    bg.paste(card, (0, y0))
    d = ImageDraw.Draw(bg)
    d.rectangle((0, y0 - 5, W, y0 - 1), fill=VGOLD); d.rectangle((0, y0 + ch_, W, y0 + ch_ + 4), fill=VGOLD)
    return bg

def pair_frame(a, b, t, fya=0.45, fyb=0.45):
    fr = Image.new('RGB', (W, H), VRED_D)
    half = (H - 14) // 2
    for k, (im, fy, y0) in enumerate([(a, fya, 0), (b, fyb, half + 14)]):
        iw, ih = im.size
        z = 1.0 + 0.06 * (t if k == 0 else 1 - t)
        s = max(W / iw, half / ih) * z
        cw, ch = W / s, half / s
        cx = iw / 2; cy = min(max(fy * ih, ch / 2), ih - ch / 2)
        fr.paste(crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), (W, half)), (0, y0))
    d = ImageDraw.Draw(fr)
    d.rectangle((0, half, W, half + 14), fill=VWHITE); d.rectangle((0, half + 4, W, half + 10), fill=VGOLD)
    return fr

def vignette_bottom(frame, strength=0.55, start=0.55):
    g = np.clip((np.linspace(0, 1, H) - start) / (1 - start), 0, 1) ** 1.6 * strength
    m = Image.fromarray(np.repeat((g * 255).astype(np.uint8)[:, None], W, 1))
    return Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), frame, m)

def vignette_top(frame, strength=0.45, end=0.22):
    g = np.clip((end - np.linspace(0, 1, H)) / end, 0, 1) ** 1.4 * strength
    m = Image.fromarray(np.repeat((g * 255).astype(np.uint8)[:, None], W, 1))
    return Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), frame, m)

# ---------------------------------------------------------------- Vem pra Roda sunburst (procedural, matches key art colours)
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
_SB_CACHE = {}
def sunburst(rot, cx=540, cy=1000, n=24, line=15):
    key = (cx, cy)
    if key not in _SB_CACHE:
        dx, dy = XX - cx, YY - cy
        _SB_CACHE[key] = (np.arctan2(dy, dx), np.hypot(dx, dy))
    th, rr = _SB_CACHE[key]
    seg = 2 * np.pi / n
    a = (th + rot) % (2 * np.pi)
    idx = (a // seg).astype(np.int32)
    dist = np.minimum(a % seg, seg - a % seg) * rr          # px distance to nearest ray edge
    out = np.where((idx % 2 == 0)[..., None], np.array(VRED, np.float32), np.array(VWHITE, np.float32))
    shade = 1 - 0.10 * np.clip(rr / 1300, 0, 1)[..., None]  # gentle depth toward the edges
    out = out * shade
    g = np.clip((line / 2 + 1 - dist), 0, 1)[..., None]     # anti-aliased gold separators
    out = out * (1 - g) + np.array(VGOLD, np.float32) * g
    return Image.fromarray(out.astype(np.uint8))

def pandeiro(width, rot=0.0, shadow=True):
    p = PAND.resize((width, int(width * PAND.height / PAND.width)), Image.LANCZOS)
    if rot: p = p.rotate(rot, resample=Image.BICUBIC, expand=True)
    if not shadow: return p, None
    pad = 60
    sh = Image.new('L', (p.width + 2 * pad, p.height + 2 * pad), 0)
    sh.paste(p.getchannel('A').point(lambda v: int(v * 0.55)), (pad, pad + 18))
    return p, sh.filter(ImageFilter.GaussianBlur(22))

def place_pandeiro(fr, width, cx, cy, rot=0.0):
    p, sh = pandeiro(width, rot)
    pad = 60
    fr.paste(Image.new('RGB', sh.size, (60, 0, 0)), (int(cx - p.width / 2 - pad), int(cy - p.height / 2 - pad)), sh)
    fr.paste(p, (int(cx - p.width / 2), int(cy - p.height / 2)), p)
    return fr

def iris(fr_new, lt, dur=0.42, rot=0.0):
    """Branded transition: the sunburst opens like a pandeiro skin, revealing the new shot."""
    if lt >= dur: return fr_new
    k = ease_inout(lt / dur)
    R = 20 + k * 1150
    sb = sunburst(rot + lt * 1.2)
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    d.ellipse((540 - R, 960 - R, 540 + R, 960 + R), fill=255)
    out = Image.composite(fr_new, sb, m)
    d2 = ImageDraw.Draw(out)
    d2.ellipse((540 - R, 960 - R, 540 + R, 960 + R), outline=VGOLD, width=16)
    d2.ellipse((540 - R - 8, 960 - R - 8, 540 + R + 8, 960 + R + 8), outline=(140, 100, 20), width=3)
    return out

# ---------------------------------------------------------------- typography (Amstel box style, VPR colour logic)
def text_size(font, s):
    b = font.getbbox(s); return b[2] - b[0], b

def label_lines(frame, lines, y, t_in, gap=10):
    """lines: (text, style, size). styles: 'red' white-on-red + gold rule | 'wred' red-on-white | 'white' ink-on-white | 'plain'."""
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    cur = y
    for i, (s, style, size) in enumerate(lines):
        tt = ease_out((t_in - i * 0.09) / 0.32)
        font = F(900, size)
        tw, bb = text_size(font, s)
        padx, pady = int(size * 0.22), int(size * 0.13)
        bw, bh = tw + 2 * padx, (bb[3] - bb[1]) + 2 * pady
        if tt <= 0: cur += bh + gap; continue
        bx = (W - bw) // 2; by = int(cur) + int((1 - tt) * 60); a = int(255 * tt)
        if style == 'plain':
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(sh).text((bx + padx - bb[0], by + pady - bb[1] + 4), s, font=font, fill=(0, 0, 0, int(a * 0.8)))
            ov.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8))); d = ImageDraw.Draw(ov)
            d.text((bx + padx - bb[0], by + pady - bb[1]), s, font=font, fill=(255, 255, 255, a))
        else:
            shb = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(shb).rectangle((bx + 4, by + 10, bx + bw + 4, by + bh + 10), fill=(40, 0, 0, int(a * 0.55)))
            ov.alpha_composite(shb.filter(ImageFilter.GaussianBlur(10))); d = ImageDraw.Draw(ov)
            box = {'red': VRED, 'wred': VWHITE, 'white': WHITE}[style]
            tc = {'red': WHITE, 'wred': VRED, 'white': INK}[style]
            d.rectangle((bx, by, bx + bw, by + bh), fill=box + (a,))
            d.text((bx + padx - bb[0], by + pady - bb[1]), s, font=font, fill=tc + (a,))
            if style == 'red': d.rectangle((bx, by + bh - 7, bx + bw, by + bh), fill=VGOLD + (a,))
        cur += bh + gap
    frame.paste(ov, (0, 0), ov)
    return frame

LOGO_BUG = LOGO.resize((150, int(150 * LOGO.height / LOGO.width)), Image.LANCZOS)
def pill():
    p = Image.new('RGBA', (430, 72), (0, 0, 0, 0)); d = ImageDraw.Draw(p)
    d.rounded_rectangle((2, 2, 427, 69), 34, outline=(255, 255, 255, 235), width=4, fill=(0, 0, 0, 95))
    f = F(800, 34); s = 'BEBA COM MODERAÇÃO'; tw, bb = text_size(f, s)
    d.ellipse((22, 18, 58, 54), outline=(255, 255, 255, 235), width=4)
    d.pieslice((22, 18, 58, 54), 90, 270, fill=(255, 255, 255, 235))
    d.text((76 - bb[0], 36 - (bb[3] + bb[1]) / 2), s, font=f, fill=(255, 255, 255, 240))
    return p.rotate(90, expand=True)
PILL = pill()
def brand_layer(frame, bug=True):
    if bug: frame.paste(LOGO_BUG, (W - 150 - 54, 150), LOGO_BUG)
    frame.paste(PILL, (40, 560), PILL)
    return frame

# ---------------------------------------------------------------- sources
print('loading sources...', flush=True)
PHOTOS = ['IMG_1908', 'IMG_1921', 'IMG_1927', 'IMG_1928', 'IMG_1930', 'IMG_1933', 'IMG_2051', 'IMG_2054', 'IMG_2056',
          'IMG_2058', 'IMG_3770', 'IMG_3857', 'V1', 'V2', 'V3', 'V4', 'V8', 'V9', 'V10', 'V11', 'V12', 'V13', 'V14', 'V15',
          'V16', 'V17', 'V18', 'V19', 'V20', 'V21', 'V22']
P = {n: grade(Image.open(os.path.join(SRC, n + '.jpg')).convert('RGB')) for n in PHOTOS}
P['V8b'] = P['V8'].crop((0, int(P['V8'].height * 0.47), P['V8'].width, P['V8'].height))   # only the toast half of the story

def video_frames(name, start, dur):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', os.path.join(VSRC, name),
           '-vf', f'fps={FPS},scale=in_color_matrix=bt709:in_range=tv:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (W * H * 3)
    arr = np.frombuffer(raw[:n * W * H * 3], np.uint8).reshape(n, H, W, 3)
    return [grade(Image.fromarray(a), 1.08, 1.04) for a in arr]
V = {
    'marambar_led': video_frames('IMG_3842.MOV', 0.0, 5 * B),
    'stage_led': video_frames('IMG_3841.MOV', 13.6, 6 * B),
    'backdrop': video_frames('IMG_3842.MOV', 7.9, 4 * B),
    'roundel': video_frames('IMG_3842.MOV', 4.0, 2 * B),
}
print({k: len(v) for k, v in V.items()}, flush=True)
def pick(frames, t): return frames[min(len(frames) - 1, int(t * (len(frames) - 1)))]

# ---------------------------------------------------------------- shot list
shots = []
def add(beats, iris_in=False, bug=True, iris_out=False):
    def deco(fn): shots.append(dict(beats=beats, fn=fn, iris=iris_in, bug=bug, iris_out=iris_out)); return fn
    return deco
def text(fr, lines, y, lt): return label_lines(fr, lines, y, lt)

# ---- A. abertura
@add(6, bug=False)
def intro(lt, d):
    fr = sunburst(lt * 0.25, cy=1010)
    k = ease_back(lt / 0.55)
    w = max(4, int(900 * k))
    fr = place_pandeiro(fr, w, 540, 1010, rot=(1 - ease_out(lt / 0.7)) * -35)
    a = ease_back((lt - 0.25) / 0.45)
    if a > 0:
        sz = max(4, int(200 * a)); nt = NT.resize((sz, sz), Image.LANCZOS)
        fr.paste(nt, (540 - sz // 2, 165 - sz // 2), nt)
    fr = text(fr, [('NOSSO TOM NO', 'red', 140)], 292, lt - 0.35)
    fr = text(fr, [('MARAMBAR  ·  08 DE DEZEMBRO', 'wred', 64)], 1650, lt - 0.8)
    return fr

# ---- B. preparação / local
@add(5, iris_in=True)
def marambar_led(lt, d):
    t = lt / d
    fr = vignette_bottom(vignette_top(cover_frame(pick(V['marambar_led'], t), t, 1.0, 1.04)), 0.6, 0.5)
    fr = text(fr, [('TUDO PRONTO', 'red', 116), ('NO MARAMBAR', 'wred', 116)], 1290, lt - 0.15)
    a = ease_back((lt - 0.5) / 0.45)
    if a > 0:
        s = max(4, int(250 * a)); m = MRB.resize((s, s), Image.LANCZOS)
        fr.paste(m, (540 - s // 2, 330 - s // 2), m)
    return fr

@add(6)
def stage_led(lt, d):
    t = lt / d
    fr = vignette_bottom(vignette_top(cover_frame(pick(V['stage_led'], t), t, 1.0, 1.05)), 0.6, 0.5)
    return text(fr, [('MARAMBAIA, BELÉM', 'red', 104), ('8 DE DEZEMBRO', 'wred', 104)], 1330, lt)

# ---- C. a rua
@add(2)
def flag20(lt, d):
    fr = vignette_bottom(cover_frame(P['V20'], lt / d, 1.0, 1.08, fy=0.45), 0.6, 0.5)
    return text(fr, [('A RUA INTEIRA', 'red', 112), ('ENTROU NA RODA', 'wred', 112)], 1330, lt)
@add(1)
def flag2(lt, d):
    fr = vignette_bottom(cover_frame(P['V2'], lt / d, 1.06, 1.0, fy=0.4), 0.6, 0.5)
    return text(fr, [('A RUA INTEIRA', 'red', 112), ('ENTROU NA RODA', 'wred', 112)], 1330, 2.0)
@add(1)
def flag21(lt, d):
    fr = vignette_bottom(cover_frame(P['V21'], lt / d, 1.0, 1.06, fy=0.4), 0.6, 0.5)
    return text(fr, [('A RUA INTEIRA', 'red', 112), ('ENTROU NA RODA', 'wred', 112)], 1330, 2.0)
@add(1)
def flag3(lt, d):
    fr = vignette_bottom(cover_frame(P['V3'], lt / d, 1.06, 1.0, fy=0.45), 0.6, 0.5)
    return text(fr, [('A RUA INTEIRA', 'red', 112), ('ENTROU NA RODA', 'wred', 112)], 1330, 2.0)
@add(3)
def street10(lt, d):
    return card_frame(P['V10'], lt / d, cy=900)

# ---- D. a roda
@add(4)
def backdrop(lt, d):
    t = lt / d
    fr = vignette_bottom(cover_frame(pick(V['backdrop'], t), t, 1.0, 1.04), 0.6, 0.5)
    return text(fr, [('CHEGA MAIS,', 'red', 120), ('VEM PRA RODA!', 'wred', 120)], 1310, lt)
@add(2)
def wide1(lt, d):
    return card_frame(P['V1'], lt / d, cy=900)
@add(2)
def bucket(lt, d):
    fr = vignette_bottom(cover_frame(P['V9'], lt / d, 1.0, 1.07, fy=0.5), 0.6, 0.5)
    return text(fr, [('BRINDE ENTRE AMIGOS', 'red', 104), ('COM AMSTEL', 'wred', 104)], 1360, lt)
@add(1)
def cup22(lt, d):
    fr = vignette_bottom(cover_frame(P['V22'], lt / d, 1.06, 1.0, fy=0.45), 0.6, 0.5)
    return text(fr, [('BRINDE ENTRE AMIGOS', 'red', 104), ('COM AMSTEL', 'wred', 104)], 1360, 2.0)
@add(2)
def cup19(lt, d):
    fr = vignette_bottom(cover_frame(P['V19'], lt / d, 1.0, 1.07, fy=0.45), 0.6, 0.5)
    return text(fr, [('BRINDE ENTRE AMIGOS', 'red', 104), ('COM AMSTEL', 'wred', 104)], 1360, 2.0)
@add(2)
def toast8(lt, d):
    fr = vignette_bottom(cover_frame(P['V8b'], lt / d, 1.0, 1.06, fy=0.5), 0.6, 0.5)
    return text(fr, [('BRINDE ENTRE AMIGOS', 'red', 104), ('COM AMSTEL', 'wred', 104)], 1360, 2.0)

# ---- E. painel (montagem no beat)
MONTAGE = [  # single (name, fx, fy) or pair ((a, fya), (b, fyb))
    ('IMG_3857', .5, .5), ('IMG_1908', .5, .45), (('IMG_1928', .42), ('IMG_2056', .4)), ('IMG_1927', .5, .5),
    (('IMG_1933', .4), ('IMG_2054', .42)), ('IMG_1921', .55, .5), (('IMG_1930', .4), ('IMG_2051', .38)),
    ('IMG_2058', .5, .45), ('IMG_3770', .5, .62),
]
@add(len(MONTAGE) + 3, iris_out=True)
def friends(lt, d):
    # first slot holds 4 beats (with text), the rest one beat each
    if lt < 4 * B: i, l = 0, lt / (4 * B)
    else: i = min(len(MONTAGE) - 1, 1 + int((lt - 4 * B) / B)); l = ((lt - 4 * B) % B) / B
    slot = MONTAGE[i]
    if isinstance(slot[0], tuple):
        (a, fa), (b, fb) = slot; fr = pair_frame(P[a], P[b], l, fa, fb)
    else:
        n, fx, fy = slot
        fr = cover_frame(P[n], l, 1.0 + 0.08 * (i % 2 == 0), 1.08 - 0.08 * (i % 2 == 0) + 0.03, fx=fx, fy=fy)
        fr = vignette_bottom(fr, 0.6, 0.5)
    if i > 0 and l < 0.12:
        fr = Image.blend(fr, Image.new('RGB', (W, H), WHITE), 0.3 * (1 - l / 0.12))
    if i == 0:
        fr = text(fr, [('QUEM CHEGOU,', 'red', 120), ('ENTROU NA RODA', 'wred', 120)], 1330, lt)
    return fr

# ---- F. o show
@add(4, bug=False)
def show_card(lt, d):
    fr = sunburst(0.8 + lt * 0.25, cy=980)
    a = ease_back((lt - 0.15) / 0.5)
    if a > 0:
        s = max(4, int(560 * a)); nt = NT.resize((s, s), Image.LANCZOS)
        sh = Image.new('L', (s + 120, s + 120), 0); sh.paste(nt.getchannel('A').point(lambda v: int(v * 0.6)), (60, 78))
        fr.paste(Image.new('RGB', sh.size, (60, 0, 0)), (540 - s // 2 - 60, 980 - s // 2 - 60), sh.filter(ImageFilter.GaussianBlur(20)))
        fr.paste(nt, (540 - s // 2, 980 - s // 2), nt)
    fr = text(fr, [('E O SHOW DA NOITE', 'wred', 104)], 420, lt - 0.1)
    fr = text(fr, [('FOI DO NOSSO TOM', 'red', 120)], 1360, lt - 0.45)
    return fr
@add(3)
def singer12(lt, d):
    fr = vignette_bottom(cover_frame(P['V12'], lt / d, 1.0, 1.07, fx=0.55, fy=0.45), 0.6, 0.5)
    return text(fr, [('SAMBA DE RAIZ', 'red', 112), ('NA MARAMBAIA', 'wred', 112)], 1360, lt)
@add(2)
def drums14(lt, d):
    return vignette_bottom(cover_frame(P['V14'], lt / d, 1.07, 1.0, fy=0.45), 0.45, 0.6)
@add(3)
def pandeiro17(lt, d):
    fr = vignette_bottom(cover_frame(P['V17'], lt / d, 1.0, 1.07, fx=0.55, fy=0.42), 0.6, 0.5)
    return text(fr, [('PANDEIRO NA MÃO', 'red', 112), ('E A RODA NO PÉ', 'wred', 112)], 1360, lt)
@add(1)
def s11(lt, d):
    return vignette_bottom(cover_frame(P['V11'], lt / d, 1.0, 1.06, fy=0.4), 0.45, 0.6)
@add(1)
def s16(lt, d):
    return vignette_bottom(cover_frame(P['V16'], lt / d, 1.06, 1.0, fy=0.45), 0.45, 0.6)
@add(1)
def s15(lt, d):
    return vignette_bottom(cover_frame(P['V15'], lt / d, 1.0, 1.06, fy=0.45), 0.45, 0.6)
@add(3)
def s13(lt, d):
    fr = vignette_bottom(cover_frame(P['V13'], lt / d, 1.0, 1.07, fy=0.45), 0.6, 0.5)
    return text(fr, [('A MARAMBAIA', 'red', 112), ('CANTOU JUNTO', 'wred', 112)], 1360, lt)
@add(3, iris_out=True)
def s18(lt, d):
    return vignette_bottom(cover_frame(P['V18'], lt / d, 1.06, 1.0, fy=0.5), 0.45, 0.6)

# ---- G. fechamento
@add(8, bug=False)
def end(lt, d):
    fr = sunburst(1.6 + lt * 0.2, cy=760)
    k = ease_back(lt / 0.55)
    fr = place_pandeiro(fr, max(4, int(760 * k)), 540, 760)
    fr = text(fr, [('VALEU, MARAMBAIA!', 'red', 112)], 1200, lt - 0.4)
    # logo row on a white plate: Nosso Tom + Marambar
    a = ease_out((lt - 0.8) / 0.4)
    if a > 0:
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d0 = ImageDraw.Draw(ov)
        y0 = 1370 + int((1 - a) * 40)
        d0.rounded_rectangle((300, y0, 780, y0 + 200), 100, fill=VWHITE + (int(245 * a),))
        for lg, cx in ((NT, 430), (MRB, 650)):
            l = lg.resize((170, 170), Image.LANCZOS)
            if a < 1: l.putalpha(l.getchannel('A').point(lambda v: int(v * a)))
            ov.alpha_composite(l, (cx - 85, y0 + 15))
        fr.paste(ov, (0, 0), ov)
    # legal band
    d1 = ImageDraw.Draw(fr)
    d1.rectangle((0, 1660, W, H), fill=VRED_D); d1.rectangle((0, 1660, W, 1666), fill=VGOLD)
    f = F(800, 44); s2 = 'BEBA COM MODERAÇÃO'; tw, bb = text_size(f, s2)
    d1.text(((W - tw) // 2 - bb[0], 1712), s2, font=f, fill=WHITE)
    f2 = F(500, 31); s3 = 'VENDA E CONSUMO PROIBIDOS PARA MENORES DE 18 ANOS'; tw, bb = text_size(f2, s3)
    d1.text(((W - tw) // 2 - bb[0], 1776), s3, font=f2, fill=(255, 225, 225))
    return fr

# ---------------------------------------------------------------- timeline
starts = []; acc = 0
for s in shots: starts.append((acc * B, s['beats'] * B, s)); acc += s['beats']
DUR = acc * B; NFR = int(round(DUR * FPS))
print('beats', acc, 'duration %.2fs' % DUR, 'frames', NFR, flush=True)

def frame_at(gt):
    for i, (st, d, s) in enumerate(starts):
        if gt < st + d or i == len(starts) - 1:
            lt = gt - st
            fr = s['fn'](lt, d)
            if s['fn'] not in (intro, end, show_card): fr = brand_layer(fr, s['bug'])
            elif s['fn'] is intro: fr = brand_layer(fr, bug=False)
            if s['iris']: fr = iris(fr, lt, rot=gt * 0.25)
            elif s['iris_out'] and d - lt < 0.42: fr = iris(fr, 0.42 - (d - lt), rot=gt * 0.25)
            elif i > 0 and lt < 3 / FPS and s['fn'] is not friends:
                k = 1.035 - 0.0117 * (lt * FPS); cw, ch = W / k, H / k
                fr = crop_resize(fr, ((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2), (W, H))
            return fr

if PREVIEW:
    sel = sys.argv[sys.argv.index('--preview') + 1:] if len(sys.argv) > sys.argv.index('--preview') + 1 else None
    for i, (st, d, s) in enumerate(starts):
        name = s['fn'].__name__
        if sel and name not in sel: continue
        for frac in ([0.25, 0.75] if not sel else [0.05, 0.15, 0.3, 0.6, 0.95]):
            frame_at(st + d * frac).convert('RGB').save(os.path.join(BASE, 'prev', f'{i:02d}_{name}_{int(frac*100):02d}.jpg'), quality=85)
    sys.exit()

# ---------------------------------------------------------------- audio: Nosso Tom samba bed, beat-locked
SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MUSIC_SRC, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
music = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
PH = 0.3555; LAST_BEAT = 69; WRAP_TO = 37
out = np.zeros((int(DUR * SR) + SR, 2), np.float32)
XF = int(0.03 * SR); ramp = np.linspace(0, 1, XF)[:, None]
mbeat = 0
for j in range(acc):
    if mbeat >= LAST_BEAT: mbeat = WRAP_TO
    a0 = int((PH + mbeat * B) * SR); seg = music[a0:a0 + int(B * SR) + XF].copy()
    seg[:XF] *= ramp; seg[-XF:] *= ramp[::-1]
    at = int(j * B * SR); out[at:at + len(seg)] += seg[:len(out) - at]; mbeat += 1
out = out[:int(DUR * SR)]
fade = int(1.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
tmpa = os.path.join(BASE, '_a.f32'); out.astype(np.float32).tofile(tmpa)

tmpv = os.path.join(BASE, '_v.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow',
                       '-crf', '16', '-profile:v', 'high', '-level', '4.2', '-colorspace', 'bt709', '-color_primaries', 'bt709',
                       '-color_trc', 'bt709', '-color_range', 'tv', tmpv], stdin=subprocess.PIPE)
for n in range(NFR):
    ff.stdin.write(frame_at(n / FPS).convert('RGB').tobytes())
    if n % 150 == 0: print('frame', n, '/', NFR, flush=True)
ff.stdin.close(); ff.wait()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmpv, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', tmpa,
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-movflags', '+faststart', '-shortest', OUT], check=True)
os.remove(tmpv); os.remove(tmpa)
print('done', OUT)
