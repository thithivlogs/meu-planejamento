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

