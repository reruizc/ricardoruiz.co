"""Segundo paso (python3.14 con numpy, pillow y scipy): exposición, limpieza de ruido y archivos para la web.
   python3.14 tools/museo-rescate/empaca.py sala.json mercado"""
import sys, json, os
import numpy as np
from PIL import Image
ENT, NOM = sys.argv[1:3]; RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SAL = os.path.join(RAIZ, 'museo-rescate', 'luz')
Z = np.load(ENT + '.npz'); n = json.load(open(ENT + '.n')); px, uv, v = Z['px'].astype('f4'), Z['uv'], Z['v']; L = px.shape[0]; n_at = n['atlas']
# exposición: el piso (primera malla) queda con luz media 1,06
a = uv[:n_at[0]]; x0, y0 = np.floor(a.min(0) * L).astype(int); x1, y1 = np.ceil(a.max(0) * L).astype(int); piso = px[y0 + 6:y1 - 6, x0 + 6:x1 - 6].mean(2); med = float(np.median(piso)); esc = {'porque': .8}.get(NOM, .4 if n['osc'] else 1.06) / med; px = px * esc; v = v * esc
rango = float(np.percentile(px, 99.8)); rango = max(1.2, min(rango, 3.4)); q = np.clip(px / rango, 0, 1); srgb = np.where(q <= .0031308, q * 12.92, 1.055 * q ** (1 / 2.4) - .055)
im = Image.fromarray((srgb * 255 + np.random.rand(*srgb.shape) * .9).clip(0, 255).astype('u1')); im.save(os.path.join(SAL, NOM + '.webp'), quality=92, method=6)   # fila 0 = v 0: en la página flipY=false
s = v.mean(1); ref = np.percentile(s, 82) if len(s) else 1; f = np.clip((s / ref) ** .8, .22, 1.35)
open(os.path.join(SAL, NOM + '.bin'), 'wb').write((uv * 65535).round().clip(0, 65535).astype('<u2').tobytes() + (f * 160).round().clip(0, 255).astype('u1').tobytes())
json.dump(dict(atlas=n_at, vert=n['vert'], nuv=len(uv), rango=round(rango, 4)), open(os.path.join(SAL, NOM + '.json'), 'w'), separators=(',', ':'))
print('mediana piso', med, 'rango', rango, 'ref obj', float(ref), {e: os.path.getsize(os.path.join(SAL, NOM + e)) for e in ('.webp', '.bin', '.json')})
