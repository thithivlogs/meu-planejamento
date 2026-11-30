# Converte os prints (telas-png/*.png) em WebP leves (telas/*.webp) e tira do FDS as fotos das garrafas usadas nos adesivos.
# Rodar da raiz do repositório:  python3 giro-foco/apresentacao/converter-telas.py
import base64, glob, json, os, re
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(AQUI, 'telas'), exist_ok=True)
for f in sorted(glob.glob(os.path.join(AQUI, 'telas-png', '*.png'))):
    im = Image.open(f).convert('RGB')
    nome = os.path.splitext(os.path.basename(f))[0]
    im.save(os.path.join(AQUI, 'telas', nome + '.webp'), 'WEBP', quality=84, method=6)
s = open(os.path.join(AQUI, '..', 'fds', 'FdsImagens.html'), encoding='utf8').read()
imgs = json.loads(re.search(r'window\.FDS_IMAGENS=(\{.*?\});', s, re.S).group(1))
for nome in ['heineken-600.png', 'amstel-600.png', 'heineken-ln.png', 'heineken-lata-350.png']:
    v = imgs[nome]
    v = v if isinstance(v, str) else v.get('img') or v.get('src')
    dados = base64.b64decode(v.split(',', 1)[1])
    open(os.path.join(AQUI, 'telas', nome), 'wb').write(dados)
print('ok', sorted(os.listdir(os.path.join(AQUI, 'telas'))))
