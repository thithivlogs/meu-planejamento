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
    t = p.resize((w * S, h * S), Image.LANCZOS, box=(max(0, (iw - cw) / 2), max(0, cy - ch / 2), min(iw, (iw + cw) / 2), min(ih, cy + ch / 2)))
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
body = ('As promotoras Fys circularam pelo Porto Hive levando Fys geladinho para quem passava e para as mesas, '
        'com o cooler e o mural da marca como pontos de foto.')
y = 322
for ln in textwrap.wrap(body, 66):
    text(M, y, ln, F(500, 32 * S), GREY); y += 40
x = M; y += 10
for c in ['AMOSTRAS GELADAS', 'ABORDAGEM MESA A MESA', 'COOLER + MURAL FYS']:
    f = F(800, 24 * S); tw = d.textlength(c, font=f) / S
    d.rounded_rectangle((x * S, y * S, (x + tw + 32) * S, (y + 42) * S), radius=21 * S, outline=YEL, width=3 * S)
    text(x + 16, y + 21, c, f, YEL, 'lm'); x += tw + 46
# mosaic 4 cols x 4 rows, hero 2x2
gy = y + 62; G = 10; COLS = 4; ROWS = 4
cw = (W - 2 * M - (COLS - 1) * G) / COLS; rh = (1258 - gy - (ROWS - 1) * G) / ROWS
def cell(n, c, r, cs=1, rs=1, fy=0.38):
    x = int(M + c * (cw + G)); yy = int(gy + r * (rh + G))
    tile(n, x, yy, int(cw * cs + G * (cs - 1)), int(rh * rs + G * (rs - 1)), fy)
cell('f3.jpeg', 0, 0, 2, 2, 0.42)
small = [('f5.jpeg', .42), ('f21.jpeg', .45), ('f2.jpeg', .35), ('f6.jpeg', .38),
         ('f11.jpeg', .38), ('f12.jpeg', .4), ('f9.jpeg', .5), ('f15.jpeg', .4),
         ('f18.jpeg', .38), ('f23.jpeg', .38), ('f24.jpeg', .5), ('f17.jpeg', .45)]
pos = [(2, 0), (3, 0), (2, 1), (3, 1), (0, 2), (1, 2), (2, 2), (3, 2), (0, 3), (1, 3), (2, 3), (3, 3)]
for (n, fy), (c, r) in zip(small, pos): cell(n, c, r, fy=fy)
# footer
d.rectangle((0, 1278 * S, W * S, H * S), fill=YEL)
text(M, 1314, 'FYS', F(900, 52 * S), BLK, 'lm')
text(W - M, 1314, 'DEGUSTAÇÃO  ·  PORTO HIVE', F(800, 30 * S), BLK, 'rm')
im.resize((W, H), Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fys_onepage.png'))
print('ok')
