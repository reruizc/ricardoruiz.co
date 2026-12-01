"""Atlas de logos del ring (sala 8): el de cada organización, tomado de su propia página, y los de los partidos.
   python3.14 tools/museo-rescate/atlas_logos.py → museo-rescate/luz/logos-voces.{webp,json}. La voz que no tenga logo sale con su nombre (lo dibuja la página)."""
import json, math, os, re, io
import numpy as np
from PIL import Image, ImageChops
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); L = R + '/Bases de datos/museo-rescate/logos/'; T, COL = 176, 10
M = {'Consejo Gremial': 'consejo-gremial/0.webp', 'Fecoljuegos': 'fecoljuegos/0.png', 'Corficolombiana': 'corficolombiana/0.png', 'Citi Research': 'citi/0.jpg', 'Anif': 'anif/2.png', 'Pedro Nel Quijano': 'aconauto/2.jpg', 'Gonzalo Moreno': 'fenavi/1.jpg', 'Asocajas': 'asocajas/1.png', 'Juan Carlos Ramírez': 'carf/9.png', 'Cornazar': 'cornazar/0.png', 'Anato': 'anato/2.png', 'Sindesena': 'sindesena/0.svg', 'Estudiantes de la ESAP': 'esap/2.png', 'Camilo Ospina': 'asobares/2.png', 'Camilo Morales': 'naturgas/0.jpg', 'Acolap': 'acolap/1.jpg', 'Acopi': 'acopi/1.png', 'FIAN Colombia': 'fian/1.png', 'Asocarbono': 'asocarbono/1.png', 'Campetrol': 'campetrol/2.png', 'Acoga': 'acoga/1.png', 'Colfecar': 'colfecar/1.jpg', 'Fenaseo': 'fenaseo/0.png', 'Asocaña': 'asocana/0.jpg', 'ACP': 'acp/3.svg', 'Cotelco': 'cotelco/1.png', 'Andemos': 'andemos/2.png', 'IATA': 'iata/2.jpg', 'Colviveros': 'colviveros/0.png', 'Red PaPaz': 'red-papaz/0.png', 'Polen Transiciones Justas': 'polen/2.png', 'María Claudia Lacouture': 'amcham/2.png', 'Domingo Ayala Espitia': 'fecode/4.png', 'Fabio Arias': 'cut/2.png', 'Martha Orozco': 'uso/3.png', 'Pedro Hernández': 'ascun/3.webp', 'Carlos Augusto Chacón': 'icp/1.png', 'Mauricio Salazar': 'ofiscal/0.png'}
PAR = {'@pacto': 'pacto-historico.png', '@verde': 'alianza-verde.svg', '@cd': 'centro-democratico.svg', '@con': 'partido-conservador.png', '@lib': 'partido-liberal.png', '@cr': 'cambio-radical.svg', '@u': 'partido-de-la-u.png', '@sn': 'salvacion-nacional.png', '@ahora': 'ahora-colombia.png'}
def abre(p):
    if p.endswith('.svg'): import pymupdf; return Image.open(io.BytesIO(pymupdf.open(p)[0].get_pixmap(dpi=220, alpha=True).tobytes('png'))).convert('RGBA')
    return Image.open(p).convert('RGBA')
def ficha(im):
    f = Image.new('RGBA', im.size, (255, 255, 255, 255)); f.alpha_composite(im); f = f.convert('RGB'); a = np.asarray(f).astype(int); esq = a[[0, 0, -1, -1], [0, -1, 0, -1]]; fondo = tuple(int(x) for x in np.median(esq, 0)); d = np.abs(a - np.array(fondo)).sum(2) > 40
    if d.any(): ys, xs = np.where(d); f = f.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    t = Image.new('RGB', (T, T), fondo if sum(fondo) < 690 else (255, 255, 255)); w, h = f.size; diag = math.hypot(w, h); k = T * .93 / diag; f = f.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS); t.paste(f, ((T - f.width) // 2, (T - f.height) // 2)); return t, f.size
E = json.load(open(R + '/ley-rescate-data/estado.json')); F = {k: L + v for k, v in M.items()}
for v in E['voces']:
    p = E['personas'].get(v.get('s') or '', {})
    if p.get('logo'): F.setdefault(v['q'], R + '/' + p['foto'])
F.update({k: R + '/assets/img/partidos/' + v for k, v in PAR.items()}); J = {}; out = Image.new('RGB', (T * COL, T * math.ceil(len(F) / COL)), 'white')
for i, (k, p) in enumerate(F.items()): t, _ = ficha(abre(p)); out.paste(t, (i % COL * T, i // COL * T)); J[k] = i
out.save(R + '/museo-rescate/luz/logos-voces.webp', quality=90, method=6); json.dump(dict(col=COL, fil=math.ceil(len(F) / COL), c=J), open(R + '/museo-rescate/luz/logos-voces.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(len(F), os.path.getsize(R + '/museo-rescate/luz/logos-voces.webp'))
import sys
if len(sys.argv) > 1: out.save(sys.argv[1])
