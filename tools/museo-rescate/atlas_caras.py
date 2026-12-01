"""Atlas de caras del museo: alinea ojos, quita el fondo y mide piel, pelo y si el pelo es largo.
   python3.14 tools/museo-rescate/atlas_caras.py caras.jsonl slugs.json  → museo-rescate/luz/caras.{webp,json}"""
import sys, json, os, math
import numpy as np
from PIL import Image, ImageFilter
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); F = R + '/Bases de datos/museo-rescate/fotos/'; MK = R + '/Bases de datos/museo-rescate/mascaras/'
K = {os.path.basename(x['f'])[:-4]: x for x in map(json.loads, open(sys.argv[1])) if 'oi' in x}; L = json.load(open(sys.argv[2])); TW, TH, COL = int(os.environ.get('TW', 128)), int(os.environ.get('TH', 168)), int(os.environ.get('COL', 10))
out = Image.new('RGB', (TW * COL, TH * math.ceil(len(L) / COL)), (150, 130, 115)); J = {}
# revisado a ojo: pelo largo que la regla no detecta, y foto donde la cara llena el cuadro
LARGO = {'juliana-aray-franco', 'maria-camila-salas-salas', 'karen-juliana-lopez-salazar', 'francy-natalia-moreno-puin', 'rosita-rosaurina-guevara-rosero', 'andrea-padilla-villarraga', 'laura-cristina-ahumada-garcia'}
TINTE = {'alfredo-ape-cuello-baute', 'carlos-alberto-cuenca-chaux'}      # media cara con luz morada: se corrige pixel a pixel
PELO = {'juliana-aray-franco': (134, 88, 48)}
ESCALA = {'maria-camila-salas-salas': 1.2}
def relleno(a, m):                      # el fondo toma el color del pixel de persona más cercano
    a = a.astype('f4').copy(); m = m.copy()
    for _ in range(140):
        if m.all(): break
        s = np.zeros_like(a); n = np.zeros(m.shape, 'f4')
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            mm = np.roll(m, (dy, dx), (0, 1)); aa = np.roll(a, (dy, dx), (0, 1))
            if dy == 1: mm[0] = False
            if dy == -1: mm[-1] = False
            if dx == 1: mm[:, 0] = False
            if dx == -1: mm[:, -1] = False
            s += aa * mm[..., None]; n += mm
        q = (~m) & (n > 0); a[q] = s[q] / n[q][:, None]; m |= q
    return a
for i, s in enumerate(L):
    if s not in K: J[s] = None; continue
    k = K[s]; im = Image.open(F + s + '.jpg').convert('RGB'); ms = Image.open(MK + s + '.png').convert('L').resize(im.size); oi, od = sorted([k['oi'], k['od']]); e = math.dist(oi, od); ang = math.degrees(math.atan2(od[1] - oi[1], od[0] - oi[0])); cx, cy = (oi[0] + od[0]) / 2, (oi[1] + od[1]) / 2
    if abs(k['yaw']) > .4: e *= 1.28                                  # de medio lado los ojos se ven más juntos
    e = max(e, math.dist((cx, cy), k['boca']) * .92) if k['boca'] else e
    e *= ESCALA.get(s, 1)
    im = im.rotate(ang, Image.BICUBIC, center=(cx, cy), fillcolor=(128, 128, 128)); ms = ms.rotate(ang, Image.BICUBIC, center=(cx, cy))
    w, h = 3.0 * e, 3.0 * e * TH / TW; caja = (cx - w / 2, cy - h * .47, cx + w / 2, cy + h * .53); t = im.transform((TW * 2, TH * 2), Image.EXTENT, caja, Image.BICUBIC).resize((TW, TH), Image.LANCZOS); m = np.asarray(ms.transform((TW, TH), Image.EXTENT, caja, Image.BILINEAR))
    a = np.asarray(t); fg = np.asarray(Image.fromarray(m).filter(ImageFilter.MinFilter(3))) > 150; px = TW / 3.0; ox, oy = TW / 2, TH * .47
    if fg.sum() < 800: fg = np.ones_like(fg)
    Y, X = np.mgrid[:TH, :TW]; dx, dy = (X - ox) / px, (Y - oy) / px
    zona = lambda c: a[c & fg] if (c & fg).sum() > 12 else a[fg]
    piel = np.median(zona(((np.abs(dx) > .3) & (np.abs(dx) < .62) & (dy > .35) & (dy < .75))), 0); cue = np.median(zona((np.abs(dx) < .3) & (dy > 1.95) & (dy < 2.1)), 0)
    # luz morada de escenario: si mejilla y frente tienen más azul que verde se corrige el tinte; si solo la mejilla, son las gafas
    fr = np.median(zona((np.abs(dx) < .4) & (dy > -.75) & (dy < -.45)), 0)
    if piel[2] > piel[1] + 1 and fr[2] <= fr[1]: piel = fr
    elif piel[2] > piel[1] + 1:
        q = (piel + fr) / 2; gan = np.clip((q @ [.3, .59, .11]) * np.array([1.24, .93, .78]) / q, .55, 1.5); gan = 1 + (gan - 1) * .9; a = (a * gan).clip(0, 255).astype('u1'); piel = piel * gan; cue = cue * gan; print('tinte', s, gan.round(2))
    if s in TINTE:
        af = a.astype('f4'); w2 = np.clip((af[..., 2] - af[..., 1] * .86) / 22, 0, 1)[..., None]; tono = (af @ [.3, .59, .11])[..., None] * np.array([1.22, .93, .8]); a = (af * (1 - w2) + tono * w2).clip(0, 255).astype('u1')
        piel = np.median(a[fg & (np.abs(dx) < .7) & (dy > -.6) & (dy < .9)], 0)
    fi = np.asarray(Image.fromarray((fg * 255).astype('u1')).filter(ImageFilter.MinFilter(5))) > 128
    zp = fi & (((np.abs(dx) < .85) & (dy < -.98) & (dy > -1.7)) | ((np.abs(dx) > .9) & (np.abs(dx) < 1.2) & (dy < -.3) & (dy > -.95))); pp = a[zp].astype('f4') if zp.sum() > 60 else a[fg].astype('f4'); lu0 = pp @ [.3, .59, .11]; pelo = pp[lu0 <= np.percentile(lu0, 45)].mean(0)      # la mitad más oscura de coronilla y sienes
    lado = [((np.sign(dx) == sg) & (np.abs(dx) > 1.22) & (np.abs(dx) < 1.46) & (dy > .75) & (dy < 1.35)) for sg in (-1, 1)]; lg = [fg[z].mean() if z.any() else 0 for z in lado]; colp = [np.median(a[z & fg], 0) if (z & fg).sum() > 8 else piel for z in lado]
    largo = all(x > .5 for x in lg) and np.mean([np.linalg.norm(c - piel) for c in colp]) > 45 and np.mean([np.linalg.norm(c - pelo) for c in colp]) < 95
    largo = bool(largo) or s in LARGO
    if largo and s not in LARGO: pelo = np.mean([pelo] + colp, 0)
    if s in PELO: pelo = np.array(PELO[s], 'f4')
    lum = lambda c: c @ [.3, .59, .11]
    if lum(piel) < 95 and lum(pelo) > lum(piel) * 1.2: pelo = piel * .92      # fondo o calva, no canas
    # fuera de la persona: pelo arriba, piel abajo (la cabeza 3D puede ser más grande que el pelo de la foto)
    t2 = np.clip((-.15 - dy) / .5, 0, 1)[..., None]; fondo = piel * (1 - t2) + pelo * t2; er = Image.fromarray((fg * 255).astype('u1')).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(2.2)); mez = (np.asarray(er) / 255.)[..., None]; mez = mez * np.clip((1.95 - dy) / .2, 0, 1)[..., None]
    fin = a.astype('f4') * mez + fondo * (1 - mez)
    # exposición pareja: la piel de todos queda dentro de un rango de brillo razonable sin cambiar el tono
    lu = piel @ [.3, .59, .11]; g = 1.0 + .35 * ((118 / max(60, lu)) - 1) if lu < 118 else 1; fin = (fin * g).clip(0, 255).astype('u1'); out.paste(Image.fromarray(fin), ((i % COL) * TW, (i // COL) * TH))
    piel = piel * .8 + (piel @ [.3, .59, .11]) * np.array([1.12, .98, .9]) * .2; hx = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, v * g))) for v in c); J[s] = dict(i=i, piel=hx(piel), pelo=hx(pelo), largo=int(bool(largo)))
if '_' in L:                             # quien no tiene foto: rostro de estatua, sin rasgos de nadie
    from PIL import ImageDraw
    k = L.index('_'); q = 4; t = Image.new('RGB', (TW * q, TH * q), (186, 179, 168)); d = ImageDraw.Draw(t); e = TW * q / 3.0; cx, cy = TW * q / 2, TH * q * .47
    for s in (-1, 1): d.ellipse((cx + s * e / 2 - e * .2, cy - e * .1, cx + s * e / 2 + e * .2, cy + e * .12), fill=(86, 80, 72)); d.arc((cx + s * e / 2 - e * .3, cy - e * .42, cx + s * e / 2 + e * .3, cy + e * .1), 200, 340, fill=(96, 88, 78), width=int(e * .09))
    d.line((cx - e * .05, cy + e * .1, cx - e * .14, cy + e * .62, cx + e * .12, cy + e * .64), fill=(128, 119, 108), width=int(e * .06)); d.arc((cx - e * .32, cy + e * .7, cx + e * .32, cy + e * 1.06), 20, 160, fill=(112, 84, 76), width=int(e * .1))
    out.paste(t.filter(ImageFilter.GaussianBlur(e * .035)).resize((TW, TH), Image.LANCZOS), ((k % COL) * TW, (k // COL) * TH)); J['_'] = dict(i=k, piel='#bab3a8', pelo='#a9a297', largo=0)
SALE = os.environ.get('SALE', 'caras'); out.save(R + f'/museo-rescate/luz/{SALE}.webp', quality=88, method=6); json.dump(dict(col=COL, fil=math.ceil(len(L) / COL), c=J), open(R + f'/museo-rescate/luz/{SALE}.json', 'w'), separators=(',', ':')); out.save(sys.argv[3]) if len(sys.argv) > 3 else None
print(len(L), 'largo', [s for s, v in J.items() if v and v['largo']], os.path.getsize(R + f'/museo-rescate/luz/{SALE}.webp'))
