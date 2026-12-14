#!/usr/bin/env python3
"""Reel v2 - Nosso Tom Pelas Ruas, com Amstel. Recap completo do evento (~58s), 1080x1920 @30fps."""
import sys, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from amstel_lib import *  # noqa: helpers, fonts, colours, logos, W/H/FPS/BEAT

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(BASE, 'amstel_v5.mp4')
PREVIEW = '--preview' in sys.argv
B = 60 / 92.96   # beat of the full 'Homem da Amazônia' (93 BPM)
SONG = '/root/.claude/uploads/49696f63-7887-58b8-a6eb-82eab8885431/a7d673ce-HOMEM_DA_AMAZ_NIA_-_Nosso_Tom_Pelas_Ruas_de_Bel_m_Vol._3_Ao_VivoM4A_128K.m4a.mp4'
DRONE = '28.mp4'
LIVE = 'WhatsApp Video 2026-12-14 at 15.17.09.mp4'
CUP = 'WhatsApp Video 2026-12-14 at 15.17.08.mp4'
WA_IMG = 'WhatsApp Image 2026-12-14 at 15.17.09.jpeg'
DCROP = (478, 270, 0, 290)


# ---------------------------------------------------------------- v3: Lanczos sampling + full-frame cards
def crop_resize(im, box, size):
    """Sub-pixel crop + single Lanczos resample (sharper than affine bicubic)."""
    return im.resize(size, Image.LANCZOS, box=tuple(float(v) for v in box))

def cover_frame(im, t, z0=1.0, z1=1.08, fx=0.5, fy=0.5, dx=0.0, dy=0.0):
    iw, ih = im.size
    s = max(W / iw, H / ih) * (z0 + (z1 - z0) * t)
    cw, ch = W / s, H / s
    cx = min(max(fx * iw + dx * iw * t, cw / 2), iw - cw / 2)
    cy = min(max(fy * ih + dy * ih * t, ch / 2), ih - ch / 2)
    return crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), (W, H))

def card_frame(fg, t, card_w=None, card_h=None, z0=1.0, z1=1.03, cy=None):
    """Footage shown WHOLE (native aspect, full screen width) over a blurred copy of itself."""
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
    if fw < W: card = card.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    if cy is None: cy = 860
    y0 = cy - ch_ // 2
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle((0, y0 - 10, W, y0 + ch_ + 22), fill=160)
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    bg = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), bg, sh)
    bg.paste(card, (0, y0))
    d = ImageDraw.Draw(bg)
    d.rectangle((0, y0 - 4, W, y0 - 1), fill=GOLD); d.rectangle((0, y0 + ch_, W, y0 + ch_ + 3), fill=GOLD)
    return bg

print('loading sources...', flush=True)
PHOTOS = ['4.jpeg', '6.jpeg', '7.jpeg', '8.jpeg', '9.jpeg', '10.jpeg', '11.jpeg', '12.jpeg', '13.jpeg', '14.jpeg', '15.jpeg',
          '16.jpeg', '17.jpeg', '18.jpeg', '19.jpeg', '20.jpeg', '21.jpeg', '22.jpeg', '23.jpeg', '24.jpeg', '25.jpeg',
          '26.jpeg', '27.jpeg', '29.jpeg', '30.jpeg', '31.jpeg', '32.jpeg', '33.jpeg', '34.jpeg', '35.jpeg', '36.jpeg',
          '37.jpeg', '38.jpeg', '39.jpeg', WA_IMG]
P = {}
for n in PHOTOS:
    im = load_photo(n)
    if max(im.size) > 2400: im = im.resize((im.width * 2000 // max(im.size), im.height * 2000 // max(im.size)), Image.LANCZOS)
    P[n] = im

def vf(name, start, dur, crop=None):
    return [grade(f) for f in video_frames(name, start, dur, crop=crop)]
V = {  # each clip exactly as long as its shot, so footage plays at real speed
    'd_arch': vf(DRONE, 3.6, 6 * B, DCROP),
    'd_stage': vf(DRONE, 7.65, 4 * B, DCROP),
    'd_amstel_arch': vf(DRONE, 23.15, 5 * B, DCROP),
    'd_wall': vf(DRONE, 28.55, 3 * B, DCROP),
    'd_city': vf(DRONE, 39.1, 5 * B, DCROP),
    'l_crowd': vf(LIVE, 5.2, 6 * B),
    'l_stage': vf(LIVE, 14.3, 8 * B),
    'cup': vf(CUP, 0.6, 7 * B),
}
print({k: len(v) for k, v in V.items()}, flush=True)

def pick(frames, t):
    return frames[min(len(frames) - 1, int(t * (len(frames) - 1)))]

# ---------------------------------------------------------------- layout helpers
def pan_frame(im, t, fy=0.5, z=1.0, direction=1):
    """Landscape photo shown full-height and panned horizontally across."""
    fx = 0.5 + direction * (-0.22 + 0.44 * t)
    return cover_frame(im, t, z, z + 0.04, fx=fx, fy=fy)

def pair_frame(a, b, t, fya=0.55, fyb=0.55):
    """Two portrait photos stacked (top / bottom) with a gold divider."""
    fr = Image.new('RGB', (W, H), RED_DARK)
    half = (H - 12) // 2
    for k, (im, fy, y0) in enumerate([(a, fya, 0), (b, fyb, half + 12)]):
        iw, ih = im.size
        z = 1.0 + 0.06 * (t if k == 0 else 1 - t)
        s = max(W / iw, half / ih) * z
        cw, ch = W / s, half / s
        cx = iw / 2; cy = min(max(fy * ih, ch / 2), ih - ch / 2)
        tile = crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), (W, half))
        fr.paste(tile, (0, y0))
    ImageDraw.Draw(fr).rectangle((0, half, W, half + 12), fill=GOLD)
    return fr

def live_tag(fr, lt):
    a = ease_out(lt / 0.3)
    if a <= 0: return fr
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = F(900, 46); s = 'AO VIVO'
    tw, bb = text_size(f, s)
    x, y = 90, 330
    d.rounded_rectangle((x, y, x + tw + 96, y + 70), 35, fill=RED + (int(240 * a),))
    blink = 255 if int(lt * 2) % 2 == 0 else 120
    d.ellipse((x + 24, y + 24, x + 46, y + 46), fill=(255, 255, 255, int(blink * a)))
    d.text((x + 62 - bb[0], y + 35 - (bb[1] + bb[3]) / 2), s, font=f, fill=(255, 255, 255, int(255 * a)))
    fr.paste(ov, (0, 0), ov)
    return fr

# ---------------------------------------------------------------- v4 layouts: text never sits on top of the photo
PANEL_Y = 1400
def cover_box(im, t, size, z0=1.0, z1=1.06, fx=0.5, fy=0.5):
    iw, ih = im.size; bw, bh = size
    s = max(bw / iw, bh / ih) * (z0 + (z1 - z0) * t)
    cw, ch = bw / s, bh / s
    cx = min(max(fx * iw, cw / 2), iw - cw / 2); cy = min(max(fy * ih, ch / 2), ih - ch / 2)
    out = crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), size)
    if s > 1.15: out = out.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=2))
    return out

def split_frame(content, lines, lt, panel_y=PANEL_Y):
    """Photo/video on top, dark Amstel panel below holding the text."""
    fr = Image.new('RGB', (W, H), INK)
    fr.paste(content, (0, 0))
    g = np.linspace(0, 1, H - panel_y)[:, None, None]
    top = np.array((34, 26, 24), float); bot = np.array((12, 10, 10), float)
    panel = (top * (1 - g) + bot * g) * np.ones((1, W, 1))
    fr.paste(Image.fromarray(panel.astype(np.uint8)), (0, panel_y))
    d = ImageDraw.Draw(fr); d.rectangle((0, panel_y, W, panel_y + 5), fill=GOLD)
    # centre the text block vertically inside the panel
    hs = []
    for s_, st, sz in lines:
        f = F(900, sz); _, bb = text_size(f, s_); hs.append((bb[3] - bb[1]) + 2 * int(sz * 0.12))
    tot = sum(hs) + 10 * (len(lines) - 1)
    y = panel_y + 5 + (H - panel_y - 5 - tot) // 2
    return label_lines(fr, lines, y, lt)

# ---------------------------------------------------------------- shot list
shots = []
def add(beats, kind='music'):
    def deco(fn): shots.append((beats, fn, kind)); return fn
    return deco

def text(fr, lines, y, lt):
    return label_lines(fr, lines, y, lt)

@add(4)
def hook(lt, d):
    c = cover_box(P['4.jpeg'], lt / d, (W, 1330), 1.0, 1.08, fy=0.42)
    return split_frame(c, [('NOSSO TOM', 'white', 112), ('PELAS RUAS', 'white', 112), ('COM AMSTEL', 'red', 112)], 0.6 + lt, 1330)

@add(6)
def drone_arch(lt, d):
    t = lt / d
    fr = card_frame(pick(V['d_arch'], t), t, cy=820)
    return text(fr, [('26 ANOS DE SAMBA', 'white', 96), ('NO PORTAL DA AMAZÔNIA', 'red', 96)], 1210, lt)

@add(2)
def flags(lt, d):
    return pair_frame(P['6.jpeg'], P['7.jpeg'], lt / d, 0.5, 0.35)

@add(5)
def drone_amstel_arch(lt, d):
    t = lt / d
    fr = card_frame(pick(V['d_amstel_arch'], t), t, cy=820)
    return text(fr, [('A FESTA COMEÇOU', 'white', 100), ('AINDA DE DIA', 'red', 100)], 1210, lt)

@add(4)
def drone_stage(lt, d):
    t = lt / d
    return card_frame(pick(V['d_stage'], t), t, cy=860)

# ---- night
@add(2)
def night9(lt, d):
    fr = card_frame(P['9.jpeg'], lt / d, cy=820)
    return text(fr, [('E QUANDO', 'white', 104), ('A NOITE CHEGOU...', 'red', 104)], 1210, lt)

@add(2)
def night12(lt, d):
    return card_frame(P['12.jpeg'], lt / d, cy=820)

@add(1)
def night15(lt, d):
    return pan_frame(P['15.jpeg'], lt / d, fy=0.55, direction=-1)

@add(1)
def night13(lt, d):
    return pan_frame(P['13.jpeg'], lt / d, fy=0.5, direction=1)

# ---- show
@add(2)
def stage8(lt, d):
    fr = card_frame(P['8.jpeg'], lt / d, cy=820)
    return text(fr, [('O SAMBA QUE VEM', 'white', 96), ('DA AMAZÔNIA', 'red', 96)], 1210, lt)

@add(6)
def live_crowd(lt, d):
    t = lt / d
    fr = card_frame(pick(V['l_crowd'], t), t, cy=820)
    return text(fr, [('O SAMBA QUE VEM', 'white', 96), ('DA AMAZÔNIA', 'red', 96)], 1210, 2.0)

@add(8)
def live_stage(lt, d):
    t = lt / d
    return card_frame(pick(V['l_stage'], t), t, cy=880)

# ---- público
@add(3)
def crowd10(lt, d):
    fr = card_frame(P['10.jpeg'], lt / d, cy=820)
    return text(fr, [('A CIDADE INTEIRA', 'white', 104), ('NO PÉ', 'red', 104)], 1210, lt)

@add(2)
def crowd11(lt, d):
    return pan_frame(P['11.jpeg'], lt / d, fy=0.5, direction=-1)

@add(2)
def crowd_wa(lt, d):
    return pan_frame(P[WA_IMG], lt / d, fy=0.55, direction=1)

# ---- copo
@add(7)
def cup(lt, d):
    t = lt / d
    c = cover_box(pick(V['cup'], t), t, (W, PANEL_Y), 1.0, 1.04, fy=0.5)
    return split_frame(c, [('COPO COMEMORATIVO', 'white', 92), ('DOS 26 ANOS', 'red', 92)], lt)

# ---- painel Amstel
@add(3)
def drone_wall(lt, d):
    t = lt / d
    fr = card_frame(pick(V['d_wall'], t), t, cy=820)
    return text(fr, [('PARADA OBRIGATÓRIA', 'white', 100), ('NO PAINEL AMSTEL', 'red', 100)], 1210, lt)

MONTAGE = [  # one slot per beat, no text over the photos
    ('22.jpeg', .5, .55), (('24.jpeg', .5), ('36.jpeg', .5)), ('29.jpeg', .5, .6), (('35.jpeg', .55), ('21.jpeg', .5)),
    ('16.jpeg', .5, .5), (('17.jpeg', .55), ('18.jpeg', .55)), (('19.jpeg', .55), ('20.jpeg', .5)), (('23.jpeg', .5), ('39.jpeg', .5)),
    (('25.jpeg', .55), ('26.jpeg', .55)), (('27.jpeg', .5), ('30.jpeg', .55)), (('31.jpeg', .55), ('32.jpeg', .55)),
    (('33.jpeg', .5), ('37.jpeg', .55)), (('14.jpeg', .6), ('38.jpeg', .55)),
]
@add(len(MONTAGE))
def friends(lt, d):
    i = min(len(MONTAGE) - 1, int(lt / B)); l = (lt - i * B) / B
    slot = MONTAGE[i]
    if isinstance(slot[0], tuple):
        (a, fa), (b, fb) = slot
        fr = pair_frame(P[a], P[b], l, fa, fb)
    elif P[slot[0]].width > P[slot[0]].height:
        fr = card_frame(P[slot[0]], l, cy=860)
    else:
        n, fx, fy = slot
        fr = cover_frame(P[n], l, 1.0 + 0.1 * (i % 2 == 0), 1.1 - 0.1 * (i % 2 == 0) + 0.04, fx=fx, fy=fy)
    if l < 0.12:
        fr = Image.blend(fr, Image.new('RGB', (W, H), WHITE), 0.3 * (1 - l / 0.12))
    return fr

@add(4)
def tattoo(lt, d):
    c = cover_box(P['34.jpeg'], lt / d, (W, PANEL_Y), 1.0, 1.08, fy=0.5)
    return split_frame(c, [('TEM FÃ QUE', 'white', 104), ('LEVA NA PELE', 'red', 104)], lt)

@add(5)
def drone_city(lt, d):
    t = lt / d
    fr = card_frame(pick(V['d_city'], t), t, cy=820)
    return text(fr, [('OBRIGADO,', 'white', 112), ('BELÉM!', 'red', 112)], 1210, lt)

@add(7)
def end(lt, d):
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - 760) / H) ** 2)
    k = np.clip(r / 0.75, 0, 1)[..., None]
    col = np.array(RED, float) * (1 - k) + np.array(RED_DARK, float) * k
    fr = Image.fromarray(col.astype(np.uint8))
    d0 = ImageDraw.Draw(fr)
    a = ease_out(lt / 0.6); lw = int(880 * a)
    d0.rectangle(((W - lw) // 2, 300, (W + lw) // 2, 303), fill=GOLD)
    d0.rectangle(((W - lw) // 2, 1640, (W + lw) // 2, 1643), fill=GOLD)
    s = ease_back(lt / 0.55) if lt < 0.55 else 1.0
    size = max(2, int(560 * s))
    lg = LOGO.resize((size, int(size * LOGO.height / LOGO.width)), Image.LANCZOS)
    fr.paste(lg, ((W - lg.width) // 2, 720 - lg.height // 2), lg)
    label_lines(fr, [('NOSSO TOM PELAS RUAS', 'white', 88)], 1060, lt - 0.45)
    label_lines(fr, [('COM AMSTEL', 'red', 88)], 1175, lt - 0.55)
    label_lines(fr, [('PARABÉNS PELOS 26 ANOS!', 'plain', 68)], 1300, lt - 0.7)
    na = ease_out((lt - 1.0) / 0.4)
    if na > 0:
        nt = NT.resize((140, 140), Image.LANCZOS)
        if na < 1: nt.putalpha(nt.getchannel('A').point(lambda v: int(v * na)))
        fr.paste(nt, ((W - 140) // 2, 1450), nt)
    f = F(800, 40); s2 = 'BEBA COM MODERAÇÃO'
    tw, bb = text_size(f, s2)
    d0 = ImageDraw.Draw(fr)
    d0.text(((W - tw) // 2 - bb[0], 1700), s2, font=f, fill=WHITE)
    f2 = F(500, 30); s3 = 'VENDA E CONSUMO PROIBIDOS PARA MENORES DE 18 ANOS'
    tw, bb = text_size(f2, s3)
    d0.text(((W - tw) // 2 - bb[0], 1756), s3, font=f2, fill=(255, 225, 225))
    return fr

# ---------------------------------------------------------------- render
starts = []; acc = 0
for b, fn, kind in shots: starts.append((acc * B, b * B, fn, kind)); acc += b
DUR = acc * B; NFR = int(round(DUR * FPS))
print('beats', acc, 'duration %.2fs' % DUR, 'frames', NFR, flush=True)

def frame_at(gt):
    for i, (st, d, fn, kind) in enumerate(starts):
        if gt < st + d or i == len(starts) - 1:
            lt = gt - st
            fr = fn(lt, d)
            if fn is not end: fr = brand_layer(fr, gt)
            if lt < 3 / FPS and i > 0 and fn is not friends:
                k = 1.04 - 0.013 * (lt * FPS); cw, ch = W / k, H / k
                fr = fr.transform((W, H), Image.AFFINE, (1 / k, 0, (W - cw) / 2, 0, 1 / k, (H - ch) / 2), resample=Image.BICUBIC)
            return fr

if PREVIEW:
    for i, (st, d, fn, kind) in enumerate(starts):
        frame_at(st + d * 0.6).convert('RGB').save(os.path.join(BASE, f'p5_{i:02d}_{fn.__name__}.jpg'), quality=85)
    sys.exit()

# ---------------------------------------------------------------- audio (built first so video render is the last step)
SR = 48000
def load_audio(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, name), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SONG, '-map', '0:a', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
music = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
PH = 0.24              # song plays from its first beat, straight through, never cut or repeated
i0 = int(PH * SR); n = int(DUR * SR)
out = music[i0:i0 + n].copy()
assert len(out) == n, 'song shorter than the edit'
fade = int(2.2 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.3
tmpa = os.path.join(BASE, '_a.f32')
out.astype(np.float32).tofile(tmpa)

tmpv = os.path.join(BASE, '_v5.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-level', '4.2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmpv], stdin=subprocess.PIPE)
for n in range(NFR):
    ff.stdin.write(frame_at(n / FPS).convert('RGB').tobytes())
    if n % 150 == 0: print('frame', n, '/', NFR, flush=True)
ff.stdin.close(); ff.wait()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmpv, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', tmpa,
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-movflags', '+faststart', '-shortest', OUT], check=True)
os.remove(tmpv); os.remove(tmpa)
print('done', OUT)
