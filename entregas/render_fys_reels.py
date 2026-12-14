#!/usr/bin/env python3
"""Reel - Degustação Fys no Porto Hive. 1080x1920 @30fps, cortes na batida (112 BPM)."""
import sys, os, subprocess, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = glob.glob('/tmp/claude-0/s/784722476452/scratchpad/fys/src/*/')[0]
FONTS = '/tmp/claude-0/s/784722476452/scratchpad/amstel/fonts'
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(HERE, 'fys_reels.mp4')
PREVIEW = '--preview' in sys.argv
W, H, FPS = 1080, 1920, 30
B = 60 / 112
YEL = (255, 210, 0); BLK = (14, 14, 14); WHITE = (255, 255, 255)
F = lambda w, s: ImageFont.truetype(os.path.join(FONTS, f'BC{w}.ttf'), s)
PANEL_Y = 1380

def ease_out(t): t = min(max(t, 0), 1); return 1 - (1 - t) ** 3
def ease_back(t):
    t = min(max(t, 0), 1); c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
def grade(im, sat=1.12, con=1.05):
    return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(sat)).enhance(con)
def photo(n): return grade(Image.open(os.path.join(SRC, n)).convert('RGB'))
def crop_resize(im, box, size): return im.resize(size, Image.LANCZOS, box=tuple(float(v) for v in box))
def cover(im, t, size, z0=1.0, z1=1.07, fx=0.5, fy=0.5):
    iw, ih = im.size; w, h = size
    s = max(w / iw, h / ih) * (z0 + (z1 - z0) * t); cw, ch = w / s, h / s
    cx = min(max(fx * iw, cw / 2), iw - cw / 2); cy = min(max(fy * ih, ch / 2), ih - ch / 2)
    return crop_resize(im, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), size)

def text_size(f, s):
    bb = f.getbbox(s); return bb[2] - bb[0], bb
def labels(fr, lines, y, t_in, gap=14):
    """lines: (text, style, size). style 'yel' = black on yellow box, 'white' = white text, 'small' = yellow text."""
    d = ImageDraw.Draw(fr)
    for k, (s, st, sz) in enumerate(lines):
        a = ease_out((t_in - 0.08 * k) / 0.35)
        f = F(900 if st != 'small' else 700, sz); tw, bb = text_size(f, s); th = bb[3] - bb[1]
        if a <= 0: y += th + 2 * int(sz * .14) + gap; continue
        px, py = int(sz * .28), int(sz * .14)
        x = (W - tw) // 2 + int((1 - a) * 60 * (-1 if k % 2 else 1))
        if st == 'yel':
            bw = int((tw + 2 * px) * min(1, a * 1.3))
            d.rectangle(((W - tw) // 2 - px, y, (W - tw) // 2 - px + bw, y + th + 2 * py), fill=YEL)
            if a > 0.5: d.text((x - bb[0], y + py - bb[1]), s, font=f, fill=BLK)
        else:
            col = WHITE if st == 'white' else YEL
            lay = Image.new('L', fr.size, 0); ImageDraw.Draw(lay).text((x - bb[0], y + py - bb[1]), s, font=f, fill=int(255 * a))
            fr.paste(Image.new('RGB', fr.size, col), (0, 0), lay)
        y += th + 2 * py + gap
    return fr
def lines_h(lines, gap=14):
    return sum((F(900, sz).getbbox(s)[3] - F(900, sz).getbbox(s)[1]) + 2 * int(sz * .14) for s, _, sz in lines) + gap * (len(lines) - 1)

def split(content, lines, lt, py=PANEL_Y):
    fr = Image.new('RGB', (W, H), BLK)
    fr.paste(content, (0, 0))
    d = ImageDraw.Draw(fr)
    a = ease_out(lt / 0.4); lw = int(W * a)
    d.rectangle(((W - lw) // 2, py, (W + lw) // 2, py + 9), fill=YEL)
    y = py + 9 + (H - py - 9 - lines_h(lines)) // 2
    return labels(fr, lines, y, lt)

def card(im, t, cy=860):
    fw, fh = im.size
    bg = cover(im.resize((fw // 4, fh // 4)), 0, (W, H)).filter(ImageFilter.GaussianBlur(30))
    bg = ImageEnhance.Brightness(bg).enhance(0.45)
    ch = int(W * fh / fw); z = 1 + 0.03 * t; vw, vh = fw / z, fh / z
    c = crop_resize(im, ((fw - vw) / 2, (fh - vh) / 2, (fw + vw) / 2, (fh + vh) / 2), (W, ch))
    y0 = cy - ch // 2; bg.paste(c, (0, y0)); d = ImageDraw.Draw(bg)
    d.rectangle((0, y0 - 8, W, y0 - 1), fill=YEL); d.rectangle((0, y0 + ch, W, y0 + ch + 7), fill=YEL)
    return bg

print('loading', flush=True)
P = {n: photo(n) for n in ['f1.jpeg', 'f2.jpeg', 'f3.jpeg', 'f4.jpeg', 'f5.jpeg', 'f6.jpeg', 'f8.jpeg', 'f9.jpeg', 'f10.jpeg', 'f11.jpeg',
                           'f12.jpeg', 'f15.jpeg', 'f17.jpeg', 'f18.jpeg', 'f19.jpeg', 'f21.jpeg', 'f23.jpeg', 'f24.jpeg']}
def video_frames(name, start, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', os.path.join(SRC, name), '-t', str(dur), '-r', str(FPS),
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    w, h = 478, 850; n = len(raw) // (w * h * 3)
    return [grade(Image.frombuffer('RGB', (w, h), raw[i * w * h * 3:(i + 1) * w * h * 3])) for i in range(n)]
VID = video_frames('f25.mp4', 2.0, 8 * B)
def pick(fr, t): return fr[min(len(fr) - 1, int(t * (len(fr) - 1)))]

shots = []
def add(beats):
    def deco(fn): shots.append((beats, fn)); return fn
    return deco

@add(6)
def hook(lt, d):
    c = cover(P['f3.jpeg'], lt / d, (W, PANEL_Y), 1.0, 1.08, fy=0.42)
    return split(c, [('DEGUSTAÇÃO', 'white', 120), ('FYS', 'yel', 150), ('NO PORTO HIVE', 'white', 104)], lt)

@add(4)
def place(lt, d):
    c = cover(P['f5.jpeg'], lt / d, (W, PANEL_Y), 1.0, 1.07, fy=0.45)
    return split(c, [('O PORTO HIVE', 'white', 104), ('PROVOU O SABOR FYS', 'yel', 96)], lt)

MA = [('f2.jpeg', .5), ('f6.jpeg', .45), ('f1.jpeg', .45), ('f4.jpeg', .5), ('f10.jpeg', .45), ('f11.jpeg', .45), ('f15.jpeg', .45), ('f18.jpeg', .45)]
MB = [('f12.jpeg', .45), ('f8.jpeg', .45), ('f9.jpeg', None), ('f17.jpeg', .5), ('f24.jpeg', None), ('f19.jpeg', .45)]
def montage(lst):
    def fn(lt, d):
        i = min(len(lst) - 1, int(lt / B)); l = (lt - i * B) / B; n, fy = lst[i]
        fr = card(P[n], l) if fy is None else cover(P[n], l, (W, H), 1.0 + .08 * (i % 2), 1.08 - .08 * (i % 2), fy=fy)
        if l < .15: fr = Image.blend(fr, Image.new('RGB', (W, H), YEL), .35 * (1 - l / .15))
        return fr
    return fn
add(len(MA))(montage(MA))

@add(4)
def cooler(lt, d):
    c = cover(P['f21.jpeg'], lt / d, (W, PANEL_Y), 1.0, 1.07, fy=0.5)
    return split(c, [('FYS GELADINHO', 'yel', 110), ('PRA TODO MUNDO PROVAR', 'white', 84)], lt)

@add(8)
def table(lt, d):
    c = cover(pick(VID, lt / d), lt / d, (W, PANEL_Y), 1.0, 1.03, fy=0.74)
    c = c.filter(ImageFilter.UnsharpMask(radius=1.6, percent=50, threshold=2))
    return split(c, [('QUEM PROVOU,', 'white', 120), ('APROVOU!', 'yel', 130)], lt)

add(len(MB))(montage(MB))

@add(2)
def last(lt, d):
    c = cover(P['f23.jpeg'], lt / d, (W, PANEL_Y), 1.0, 1.06, fy=0.5)
    return split(c, [('VALEU, PORTO HIVE!', 'yel', 104)], lt)

@add(8)
def end(lt, d):
    fr = Image.new('RGB', (W, H), YEL); dr = ImageDraw.Draw(fr)
    a = ease_out(lt / .5); lw = int(860 * a)
    dr.rectangle(((W - lw) // 2, 420, (W + lw) // 2, 430), fill=BLK)
    dr.rectangle(((W - lw) // 2, 1480, (W + lw) // 2, 1490), fill=BLK)
    s = ease_back(lt / .5); f = F(900, max(2, int(420 * s))); tw, bb = text_size(f, 'FYS')
    dr.text(((W - tw) // 2 - bb[0], 760 - (bb[3] - bb[1]) // 2 - bb[1]), 'FYS', font=f, fill=BLK)
    for k, (txt, sz, yy) in enumerate([('DEGUSTAÇÃO', 84, 1060), ('NO PORTO HIVE', 84, 1160), ('OBRIGADO A TODOS QUE PROVARAM!', 56, 1300)]):
        al = ease_out((lt - .45 - .12 * k) / .35)
        if al <= 0: continue
        f = F(900 if k < 2 else 700, sz); tw, bb = text_size(f, txt)
        lay = Image.new('L', (W, H), 0); ImageDraw.Draw(lay).text(((W - tw) // 2 - bb[0], yy + int((1 - al) * 30) - bb[1]), txt, font=f, fill=int(255 * al))
        fr.paste(Image.new('RGB', (W, H), BLK), (0, 0), lay)
    return fr

starts = []; acc = 0
for b, fn in shots: starts.append((acc * B, b * B, fn)); acc += b
DUR = acc * B; NFR = int(round(DUR * FPS)); print('beats', acc, 'dur %.2f' % DUR, flush=True)
def frame_at(gt):
    for i, (st, d, fn) in enumerate(starts):
        if gt < st + d or i == len(starts) - 1:
            lt = gt - st; fr = fn(lt, d)
            if lt < 3 / FPS and i > 0:
                k = 1.04 - 0.013 * (lt * FPS); cw, ch = W / k, H / k
                fr = fr.transform((W, H), Image.AFFINE, (1 / k, 0, (W - cw) / 2, 0, 1 / k, (H - ch) / 2), resample=Image.BICUBIC)
            return fr
if PREVIEW:
    for i, (st, d, fn) in enumerate(starts):
        frame_at(st + d * .7).save(os.path.join(HERE, f'pf_{i:02d}.jpg'), quality=85)
    sys.exit()
SR = 48000
subprocess.run(['python3', os.path.join(HERE, 'fys_trilha_original.py'), os.path.join(HERE, '_m.f32'), str(acc)], check=True)
tmpv = os.path.join(HERE, '_fv.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
    '-profile:v', 'high', '-level', '4.2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmpv], stdin=subprocess.PIPE)
for n in range(NFR):
    ff.stdin.write(frame_at(n / FPS).convert('RGB').tobytes())
    if n % 150 == 0: print('frame', n, '/', NFR, flush=True)
ff.stdin.close(); ff.wait()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmpv, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', os.path.join(HERE, '_m.f32'),
    '-af', f'atrim=0:{DUR + 0.0},afade=t=out:st={DUR - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', '-shortest', OUT], check=True)
print('done', OUT)
