import os, glob, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
SRC = glob.glob('/tmp/claude-0/s/784722476452/scratchpad/fys/src/*/')[0]
FONTS = '/tmp/claude-0/s/784722476452/scratchpad/amstel/fonts'
F = lambda w, s: ImageFont.truetype(os.path.join(FONTS, f'BC{w}.ttf'), s)
W, H = 1080, 1350; S = 2  # draw at 2x, downsample
YEL = (255, 210, 0); BLK = (14, 14, 14); WHITE = (255, 255, 255); GREY = (200, 200, 200)
im = Image.new('RGB', (W * S, H * S), BLK); d = ImageDraw.Draw(im)
def ph(n): return ImageEnhance.Contrast(ImageEnhance.Color(Image.open(os.path.join(SRC, n)).convert('RGB')).enhance(1.1)).enhance(1.04)
def tile(n, x, y, w, h, fy=0.45):
    p = ph(n); iw, ih = p.size; s = max(w * S / iw, h * S / ih); cw, ch = w * S / s, h * S / s
    cy = min(max(fy * ih, ch / 2), ih - ch / 2)
    t = p.resize((w * S, h * S), Image.LANCZOS, box=((iw - cw) / 2, cy - ch / 2, (iw + cw) / 2, cy + ch / 2))
    im.paste(t, (x * S, y * S))
def text(x, y, s, f, fill, anchor='la'):
    d.text((x * S, y * S), s, font=f, fill=fill, anchor=anchor)
M = 48
# header
d.rectangle((0, 0, W * S, 12 * S), fill=YEL)
f = F(800, 26 * S); tag = 'RECAP DA AÇÃO'
tw = d.textlength(tag, font=f) / S
d.rectangle((M * S, 46 * S, (M + tw + 28) * S, 86 * S), fill=YEL); text(M + 14, 66, tag, f, BLK, 'lm')
text(M, 100, 'DEGUSTAÇÃO FYS', F(900, 124 * S), YEL)
text(M, 228, 'NO PORTO HIVE', F(900, 76 * S), WHITE)
# body
body = ('A Fys levou sua degustação para o Porto Hive. As promotoras da marca circularam pelo espaço '
        'oferecendo Fys geladinho para quem passava e para as mesas, com o cooler e o mural como pontos de foto.')
y = 330
for ln in textwrap.wrap(body, 62):
    text(M, y, ln, F(500, 34 * S), GREY); y += 44
# chips
x = M; y += 14
for c in ['AMOSTRAS GELADAS', 'ABORDAGEM MESA A MESA', 'COOLER + MURAL FYS']:
    f = F(800, 26 * S); tw = d.textlength(c, font=f) / S
    d.rounded_rectangle((x * S, y * S, (x + tw + 36) * S, (y + 46) * S), radius=23 * S, outline=YEL, width=3 * S)
    text(x + 18, y + 23, c, f, YEL, 'lm'); x += tw + 52
# grid
gy = y + 72; gh = 1250 - gy; G = 16
hw = 470
tile('f3.jpeg', M, gy, hw, gh, 0.42)
cw = (W - 2 * M - hw - 2 * G) // 2; rh = (gh - G) // 2
x1 = M + hw + G; x2 = x1 + cw + G
tile('f5.jpeg', x1, gy, cw, rh, 0.45); tile('f21.jpeg', x2, gy, cw, rh, 0.5)
tile('f11.jpeg', x1, gy + rh + G, cw, rh, 0.45); tile('f12.jpeg', x2, gy + rh + G, cw, rh, 0.45)
for (xx, yy, ww, hh) in [(M, gy, hw, gh)]:
    d.rectangle((xx * S, (yy + hh - 8) * S, (xx + ww) * S, (yy + hh) * S), fill=YEL)
# footer
d.rectangle((0, 1278 * S, W * S, H * S), fill=YEL)
text(M, 1314, 'FYS', F(900, 52 * S), BLK, 'lm')
text(W - M, 1314, 'DEGUSTAÇÃO  ·  PORTO HIVE', F(800, 30 * S), BLK, 'rm')
im.resize((W, H), Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fys_onepage.png'))
print('ok')
