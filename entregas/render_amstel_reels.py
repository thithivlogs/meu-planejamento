#!/usr/bin/env python3
"""Reel Amstel x Nosso Tom 26 anos - Pelas Ruas de Belém. 1080x1920 @30fps."""
import subprocess, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, 'src', 'Nosso tom pelas ruas')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'amstel_video.mp4')
PREVIEW = '--preview' in sys.argv
W, H, FPS = 1080, 1920, 30
BEAT = 0.6665
MUSIC_START = 16.351

RED = (227, 6, 19)
RED_DARK = (150, 0, 12)
GOLD = (201, 160, 74)
INK = (19, 18, 17)
WHITE = (255, 255, 255)

F = lambda w, s: ImageFont.truetype(os.path.join(BASE, 'fonts', f'BC{w}.ttf'), s)
LOGO = Image.open(os.path.join(BASE, 'logo_amstel.png')).convert('RGBA')
NT = Image.open(os.path.join(BASE, 'logo_nt.png')).convert('RGBA')

def ease_out(t):
    t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def ease_back(t):
    t = max(0.0, min(1.0, t)); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2

# ---------------------------------------------------------------- sources
def grade(im, sat=1.12, con=1.06, bri=1.0):
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(con)
    if bri != 1.0: im = ImageEnhance.Brightness(im).enhance(bri)
    return im

def load_photo(name, **g):
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, name))).convert('RGB')
    return grade(im, **g)

def cover_frame(im, t, z0=1.0, z1=1.08, fx=0.5, fy=0.5, dx=0.0, dy=0.0):
    """Ken Burns: crop a 9:16 window from im. t in [0,1]. fx/fy = focus centre (0..1)."""
    iw, ih = im.size
    base = max(W / iw, H / ih)
    z = z0 + (z1 - z0) * t
    s = base * z
    cw, ch = W / s, H / s
    cx = fx * iw + dx * iw * t; cy = fy * ih + dy * ih * t
    cx = min(max(cx, cw / 2), iw - cw / 2); cy = min(max(cy, ch / 2), ih - ch / 2)
    x0, y0 = cx - cw / 2, cy - ch / 2
    return im.transform((W, H), Image.AFFINE, (1 / s, 0, x0, 0, 1 / s, y0), resample=Image.BICUBIC)

def video_frames(name, start, dur, crop=None, fps=FPS):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', os.path.join(SRC, name)]
    vf = [f'fps={fps}']
    if crop: vf.insert(0, 'crop=%d:%d:%d:%d' % crop)
    cmd += ['-vf', ','.join(vf), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                            '-of', 'csv=p=0', os.path.join(SRC, name)], capture_output=True, text=True).stdout.strip().split(',')
    w, h = int(probe[0]), int(probe[1])
    if crop: w, h = crop[0], crop[1]
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (w * h * 3)
    arr = np.frombuffer(raw[:n * w * h * 3], np.uint8).reshape(n, h, w, 3)
    return [Image.fromarray(a) for a in arr]

def sharpen(im):
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))

def card_frame(fg, t, card_w=1000, card_h=None, z0=1.0, z1=1.06, cy=None):
    """Landscape footage on a blurred version of itself, as a centred card."""
    fw, fh = fg.size
    bg = cover_frame(fg.resize((fw // 2, fh // 2)), 0.5, 1.0, 1.0)
    bg = bg.filter(ImageFilter.GaussianBlur(28))
    bg = ImageEnhance.Brightness(bg).enhance(0.55)
    if card_h is None: card_h = int(card_w * fh / fw)
    z = z0 + (z1 - z0) * t
    # crop fg to card aspect, with zoom
    asp = card_w / card_h
    if fw / fh > asp: cw, ch = fh * asp, fh
    else: cw, ch = fw, fw / asp
    cw /= z; ch /= z
    x0, y0 = (fw - cw) / 2, (fh - ch) / 2
    s = card_w / cw
    card = fg.transform((card_w, card_h), Image.AFFINE, (1 / s, 0, x0, 0, 1 / s, y0), resample=Image.BICUBIC)
    card = sharpen(card)
    m = Image.new('L', (card_w, card_h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, card_w - 1, card_h - 1), 28, fill=255)
    if cy is None: cy = H // 2
    pos = ((W - card_w) // 2, cy - card_h // 2)
    # shadow
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle((pos[0], pos[1] + 18, pos[0] + card_w, pos[1] + card_h + 18), 28, fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(24))
    bg = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), bg, sh)
    bg.paste(card, pos, m)
    # thin gold keyline
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((pos[0] - 3, pos[1] - 3, pos[0] + card_w + 2, pos[1] + card_h + 2), 30, outline=GOLD, width=3)
    return bg

# ---------------------------------------------------------------- typography
def text_size(font, s):
    b = font.getbbox(s); return b[2] - b[0], b
def label_lines(frame, lines, y, t_in, align='center', x=None, gap=10):
    """lines: list of (text, style, size). style: 'white'(ink on white) | 'red'(white on red) | 'plain'(white, shadow) | 'gold'."""
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    cur = y
    for i, (s, style, size) in enumerate(lines):
        tt = ease_out((t_in - i * 0.09) / 0.32)
        if tt <= 0: cur += size * 1.02 + gap + 28; continue
        font = F(900 if style != 'gold' else 800, size)
        tw, bb = text_size(font, s)
        padx, pady = int(size * 0.22), int(size * 0.12)
        bw, bh = tw + 2 * padx, (bb[3] - bb[1]) + 2 * pady
        if align == 'center': bx = (W - bw) // 2
        else: bx = x
        off = int((1 - tt) * 60)
        a = int(255 * tt)
        by = int(cur) + off
        if style in ('white', 'red'):
            col = (255, 255, 255, a) if style == 'white' else RED + (a,)
            tc = INK + (a,) if style == 'white' else (255, 255, 255, a)
            d.rectangle((bx, by, bx + bw, by + bh), fill=col)
            d.text((bx + padx - bb[0], by + pady - bb[1]), s, font=font, fill=tc)
            if style == 'red':
                d.rectangle((bx, by + bh - 6, bx + bw, by + bh), fill=GOLD + (a,))
        else:
            tc = GOLD + (a,) if style == 'gold' else (255, 255, 255, a)
            # soft shadow
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
            sd.text((bx + padx - bb[0], by + pady - bb[1] + 4), s, font=font, fill=(0, 0, 0, int(a * 0.75)))
            sh = sh.filter(ImageFilter.GaussianBlur(8)); ov.alpha_composite(sh); d = ImageDraw.Draw(ov)
            d.text((bx + padx - bb[0], by + pady - bb[1]), s, font=font, fill=tc)
        cur += bh + gap
    frame.paste(ov, (0, 0), ov) if frame.mode == 'RGB' else frame.alpha_composite(ov)
    return frame

def vignette_bottom(frame, strength=0.55, start=0.55):
    g = np.linspace(0, 1, H)
    g = np.clip((g - start) / (1 - start), 0, 1) ** 1.6 * strength
    a = (g * 255).astype(np.uint8)
    m = Image.fromarray(np.repeat(a[:, None], W, 1))
    return Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), frame, m)

def vignette_top(frame, strength=0.45, end=0.25):
    g = np.linspace(0, 1, H)
    g = np.clip((end - g) / end, 0, 1) ** 1.4 * strength
    m = Image.fromarray(np.repeat((g * 255).astype(np.uint8)[:, None], W, 1))
    return Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), frame, m)

LOGO_BUG = LOGO.resize((150, int(150 * LOGO.height / LOGO.width)), Image.LANCZOS)
def brand_layer(frame, gt):
    # Amstel roundel bug (top-right) + vertical "BEBA COM MODERAÇÃO" pill (left)
    frame.paste(LOGO_BUG, (W - 150 - 54, 150), LOGO_BUG)
    pill = Image.new('RGBA', (430, 72), (0, 0, 0, 0)); d = ImageDraw.Draw(pill)
    d.rounded_rectangle((2, 2, 427, 69), 34, outline=(255, 255, 255, 235), width=4, fill=(0, 0, 0, 70))
    f = F(800, 34); s = 'BEBA COM MODERAÇÃO'
    tw, bb = text_size(f, s)
    d.ellipse((22, 18, 58, 54), outline=(255, 255, 255, 235), width=4)
    d.pieslice((22, 18, 58, 54), 90, 270, fill=(255, 255, 255, 235))
    d.text((76 - bb[0], 36 - (bb[3] + bb[1]) / 2), s, font=f, fill=(255, 255, 255, 240))
    pill = pill.rotate(90, expand=True)
    frame.paste(pill, (40, 560), pill)
    return frame

# ---------------------------------------------------------------- shots
print('loading sources...', flush=True)
P = {n: load_photo(n) for n in ['4.jpeg', '10.jpeg', 'WhatsApp Image 2026-12-14 at 15.17.09.jpeg', '22.jpeg', '24.jpeg',
                                 '36.jpeg', '29.jpeg', '35.jpeg', '21.jpeg', '34.jpeg']}
B = BEAT
DRONE = '28.mp4'
v_arch = [grade(f) for f in video_frames(DRONE, 3.95, 1.8, crop=(478, 270, 0, 290))]
v_wall = [grade(f) for f in video_frames(DRONE, 29.25, 1.5, crop=(478, 270, 0, 290))]
v_live = [grade(f, sat=1.15, con=1.08) for f in video_frames('WhatsApp Video 2026-12-14 at 15.17.09.mp4', 15.0, 4 * B)]
v_cup = [grade(f, sat=1.1) for f in video_frames('WhatsApp Video 2026-12-14 at 15.17.08.mp4', 5.1, 4 * B)]
print('frames', len(v_arch), len(v_wall), len(v_live), len(v_cup), flush=True)

def pick(frames, t):
    return frames[min(len(frames) - 1, int(t * (len(frames) - 1)))]

# timeline: (beats, renderer(local_t_seconds, dur) -> Image)
shots = []
def shot(beats):
    def deco(fn): shots.append((beats, fn)); return fn
    return deco

@shot(4)
def s_hook(lt, d):
    t = lt / d
    fr = cover_frame(P['4.jpeg'], t, 1.04, 1.14, fx=0.5, fy=0.42)
    fr = vignette_bottom(vignette_top(fr), 0.6, 0.45)
    # hook text visible from frame 0 (muted viewers)
    label_lines(fr, [('BELÉM BRINDOU', 'white', 118), ('OS 26 ANOS DO NOSSO TOM', 'red', 82)], 1040, 0.6 + lt)
    return fr

@shot(4)
def s_arch(lt, d):
    t = lt / d
    fr = card_frame(pick(v_arch, t), t, 1000, 750, 1.0, 1.05, cy=860)
    label_lines(fr, [('PELAS RUAS', 'white', 112), ('DE BELÉM', 'red', 112)], 1270, lt)
    return fr

@shot(4)
def s_live(lt, d):
    t = lt / d
    fr = card_frame(pick(v_live, t), t, 1000, 1000, 1.02, 1.08, cy=880)
    label_lines(fr, [('O SAMBA QUE VEM', 'white', 96), ('DA AMAZÔNIA', 'red', 96)], 1310, lt)
    return fr

@shot(3)
def s_crowd(lt, d):
    half = d / 2
    if lt < half:
        fr = cover_frame(P['10.jpeg'], lt / half, 1.0, 1.08, fx=0.42, fy=0.5)
    else:
        fr = cover_frame(P['WhatsApp Image 2026-12-14 at 15.17.09.jpeg'], (lt - half) / half, 1.02, 1.1, fx=0.6, fy=0.55)
    fr = vignette_bottom(vignette_top(fr), 0.55, 0.5)
    label_lines(fr, [('A CIDADE INTEIRA', 'white', 104), ('NO PÉ', 'red', 104)], 1150, lt)
    return fr

@shot(4)
def s_cup(lt, d):
    t = lt / d
    fr = sharpen(cover_frame(pick(v_cup, t), t, 1.0, 1.05, fx=0.5, fy=0.48))
    fr = vignette_bottom(fr, 0.55, 0.55)
    label_lines(fr, [('COPO COMEMORATIVO', 'white', 92), ('DOS 26 ANOS', 'red', 92)], 1300, lt)
    return fr

@shot(3)
def s_wall(lt, d):
    t = lt / d
    fr = card_frame(pick(v_wall, t), t, 1000, 750, 1.0, 1.06, cy=860)
    label_lines(fr, [('BREWED FOR', 'white', 112), ('FRIENDSHIP', 'red', 112)], 1270, lt)
    return fr

MONTAGE = [('22.jpeg', .5, .55), ('24.jpeg', .5, .55), ('36.jpeg', .45, .55), ('29.jpeg', .5, .6), ('35.jpeg', .55, .55), ('21.jpeg', .45, .55)]
@shot(6)
def s_friends(lt, d):
    i = min(5, int(lt / B)); l = (lt - i * B) / B
    n, fx, fy = MONTAGE[i]
    fr = cover_frame(P[n], l, 1.06 + 0.02 * (i % 2), 1.0 + 0.02 * (i % 2) if i % 2 else 1.12, fx=fx, fy=fy)
    # punch-in flash on each cut
    if l < 0.12:
        fr = Image.blend(fr, Image.new('RGB', (W, H), WHITE), 0.35 * (1 - l / 0.12))
    fr = vignette_bottom(fr, 0.6, 0.5)
    label_lines(fr, [('FEITA PRA BRINDAR', 'white', 96), ('COM OS AMIGOS', 'red', 96)], 1250, 2.0)
    return fr

@shot(3)
def s_tattoo(lt, d):
    t = lt / d
    fr = cover_frame(P['34.jpeg'], t, 1.0, 1.1, fx=0.5, fy=0.5)
    fr = vignette_bottom(fr, 0.6, 0.5)
    label_lines(fr, [('TEM FÃ QUE', 'white', 112), ('LEVA NA PELE', 'red', 112)], 1180, lt)
    return fr

@shot(7)
def s_end(lt, d):
    # Amstel red end card
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - 760) / H) ** 2)
    k = np.clip(r / 0.75, 0, 1)[..., None]
    col = np.array(RED, float) * (1 - k) + np.array(RED_DARK, float) * k
    fr = Image.fromarray(col.astype(np.uint8))
    d0 = ImageDraw.Draw(fr)
    # gold hairlines
    a = ease_out(lt / 0.6)
    lw = int(880 * a)
    d0.rectangle(((W - lw) // 2, 300, (W + lw) // 2, 303), fill=GOLD)
    d0.rectangle(((W - lw) // 2, 1640, (W + lw) // 2, 1643), fill=GOLD)
    # logo scale-in with overshoot
    s = ease_back(lt / 0.55) if lt < 0.55 else 1.0
    size = max(2, int(560 * s))
    lg = LOGO.resize((size, int(size * LOGO.height / LOGO.width)), Image.LANCZOS)
    fr.paste(lg, ((W - lg.width) // 2, 720 - lg.height // 2), lg)
    label_lines(fr, [('PARABÉNS, NOSSO TOM!', 'white', 92)], 1060, lt - 0.45)
    label_lines(fr, [('26 ANOS DE SAMBA', 'plain', 76)], 1190, lt - 0.6)
    label_lines(fr, [('OBRIGADO, BELÉM.', 'plain', 76)], 1290, lt - 0.75)
    # Nosso Tom co-brand
    na = ease_out((lt - 1.0) / 0.4)
    if na > 0:
        nt = NT.resize((150, 150), Image.LANCZOS)
        if na < 1:
            al = nt.getchannel('A').point(lambda v: int(v * na)); nt.putalpha(al)
        fr.paste(nt, ((W - 150) // 2, 1440), nt)
    # legal
    f = F(800, 40); s2 = 'BEBA COM MODERAÇÃO'
    tw, bb = text_size(f, s2)
    d0 = ImageDraw.Draw(fr)
    d0.text(((W - tw) // 2 - bb[0], 1700), s2, font=f, fill=WHITE)
    f2 = F(500, 30); s3 = 'VENDA E CONSUMO PROIBIDOS PARA MENORES DE 18 ANOS'
    tw, bb = text_size(f2, s3)
    d0.text(((W - tw) // 2 - bb[0], 1756), s3, font=f2, fill=(255, 225, 225))
    # fade out at very end
    if lt > d - 0.5:
        fr = Image.blend(fr, Image.new('RGB', (W, H), (0, 0, 0)), 0)
    return fr

# ---------------------------------------------------------------- render
total_beats = sum(b for b, _ in shots)
DUR = total_beats * B
NFR = int(round(DUR * FPS))
print('duration', DUR, 'frames', NFR, flush=True)

starts = []; acc = 0
for b, fn in shots: starts.append((acc * B, b * B, fn)); acc += b

def frame_at(gt):
    for i, (st, d, fn) in enumerate(starts):
        if gt < st + d or i == len(starts) - 1:
            lt = gt - st
            fr = fn(lt, d)
            if fn is not s_end:
                fr = brand_layer(fr, gt)
            # quick zoom-punch on cuts (first 3 frames of a shot)
            if lt < 3 / FPS and i > 0 and fn not in (s_friends,):
                k = 1.06 - 0.02 * (lt * FPS)
                cw, ch = W / k, H / k
                fr = fr.transform((W, H), Image.AFFINE, (1 / k, 0, (W - cw) / 2, 0, 1 / k, (H - ch) / 2), resample=Image.BILINEAR)
            return fr

if PREVIEW:
    for i, (st, d, fn) in enumerate(starts):
        frame_at(st + d * 0.75).convert('RGB').save(os.path.join(BASE, f'prev_{i}_{fn.__name__}.jpg'), quality=85)
    sys.exit()

tmpv = os.path.join(BASE, '_video.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', tmpv], stdin=subprocess.PIPE)
for n in range(NFR):
    fr = frame_at(n / FPS).convert('RGB')
    ff.stdin.write(fr.tobytes())
    if n % 60 == 0: print('frame', n, '/', NFR, flush=True)
ff.stdin.close(); ff.wait()

# audio: music bed from the drone edit, live crowd ambience under the stage shot, fade in/out
live_start = starts[2][0]
fc = (f"[0:a]atrim=start={MUSIC_START}:duration={DUR},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.15,afade=t=out:st={DUR-1.6}:d=1.6,volume=1.0[m];"
      f"[1:a]atrim=start=15.0:duration={4*B},asetpts=PTS-STARTPTS,afade=t=in:d=0.3,afade=t=out:st={4*B-0.4}:d=0.4,volume=0.35,adelay={int(live_start*1000)}|{int(live_start*1000)}[l];"
      f"[m][l]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(SRC, DRONE), '-i', os.path.join(SRC, 'WhatsApp Video 2026-12-14 at 15.17.09.mp4'),
                '-i', tmpv, '-filter_complex', fc, '-map', '2:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-movflags', '+faststart', '-shortest', OUT], check=True)
os.remove(tmpv)
print('done', OUT)
