"""Fotos en grande de las voces del ring (sala 8): Senado, Cámara y Wikipedia con licencia libre.
   python3.14 tools/museo-rescate/fotos_voces.py  → «Bases de datos/museo-rescate/fotos/{slug}.jpg» (no se publica) y voces.json con la fuente.
   Quien no tenga foto verificable no recibe cara: nunca se adivina."""
import sys, json, re, io, time, os, urllib.parse
from pathlib import Path
R = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(R / 'tools' / 'ley-rescate')); import build_personas as B
from PIL import Image
F = R / 'Bases de datos' / 'museo-rescate' / 'fotos'; E = json.loads((R / 'ley-rescate-data' / 'estado.json').read_text()); B.UA_NAV = B.UA_WIKI
B.re = __import__('types').SimpleNamespace(**{**vars(re), 'search': lambda pat, x, *a: re.search(pat + '|free use' if pat.startswith('CC|') else pat, x, *a)})      # «Copyrighted free use» también es libre
WIKI = {**B.WIKI, 'Abelardo de la Espriella': 'Abelardo de la Espriella', 'Efraín Cepeda': 'Efraín Cepeda', 'Susana Muhammad': 'Susana Muhammad', 'Cristina Gallego': 'Cristina Gallego', 'Quena Ribadeneira': 'Quena Ribadeneira', 'Andrés Valencia': 'Andrés Valencia Pinzón', 'Cristina Umaña': 'Cristina Umaña', 'Andrés Julián Rendón': 'Andrés Julián Rendón'}
def toks(s): return [w for w in re.sub('[^a-z ]', ' ', B.norm(s)).split() if len(w) > 2]
sen = json.loads(B.bajar('https://app.senado.gov.co/backend/api/public/v1/senators?format=json')); html = B.bajar('https://www.camara.gov.co/representantes').decode('utf-8', 'ignore'); reps = []
for o in re.findall(r'\{[^{}]*"Partido":"[^"]*"[^{}]*\}', html):
    try: reps.append(json.loads(o))
    except json.JSONDecodeError: pass
print(len(sen), len(reps), list(sen[0])[:14], list(reps[0])[:14])
def url_sen(s): return next((s[k] for k in ('photo_url', 'photo', 'image', 'image_url', 'picture') if s.get(k)), None)
def url_rep(r): return next((v for k, v in r.items() if isinstance(v, str) and re.search(r'\.(jpe?g|png|webp)', v, re.I)), None)
VJ = R / 'Bases de datos' / 'museo-rescate' / 'voces.json'; ant = json.loads(VJ.read_text()) if VJ.exists() else {}; sal = {}
for v in E['voces']:
    if v.get('org'): continue
    s = v.get('s') or B.slug(v['q']); p = E['personas'].get(v.get('s') or '', {}); t = toks(p.get('n') or v['q'])
    if (F / f'{s}.jpg').exists(): sal[s] = ant.get(s, 'ya estaba'); continue
    u = fu = None
    if v['g'] == 'con':
        for L, nom, fn, f2 in ((sen, lambda x: x.get('name', ''), url_sen, 'Senado de la República'), (reps, lambda x: ' '.join(str(x.get(k, '')) for k in ('Nombre', 'Nombres', 'Apellidos', 'nombre', 'title', 'Title')), url_rep, 'Cámara de Representantes')):
            h = [x for x in L if all(w in toks(nom(x)) for w in t) and len(t) >= 2] or [x for x in L if sum(w in toks(nom(x)) for w in t) >= 3]
            if len(h) == 1 and fn(h[0]): u, fu = urllib.parse.urljoin('https://www.camara.gov.co/' if L is reps else 'https://app.senado.gov.co/', fn(h[0])), f2; break
    if not u and (v['q'] in WIKI or p.get('foto')):
        try: w = B.wiki(WIKI.get(v['q'], v['q'])); time.sleep(2)
        except Exception as e: w = None; time.sleep(6)
        if w: u, fu = w['url'], f"Wikimedia Commons · {w['autor']} · {w['licencia']}"
    if not u: continue
    b = B.bajar(u, B.UA_WIKI)
    try: im = Image.open(io.BytesIO(b)).convert('RGB')
    except Exception: print('no abre', s, u[:90]); continue
    im.thumbnail((1400, 1400)); im.save(F / f'{s}.jpg', quality=90); sal[s] = fu
for v in E['voces']:      # respaldo: la miniatura ya publicada
    s = v.get('s'); p = E['personas'].get(s or '', {})
    if v.get('org') or not p.get('foto') or p.get('logo') or s in sal: continue
    Image.open(R / p['foto']).convert('RGB').resize((540, 540), Image.LANCZOS).save(F / f'{s}.jpg', quality=92); sal[s] = 'miniatura publicada · ' + str(p.get('fuente'))
(R / 'Bases de datos' / 'museo-rescate' / 'voces.json').write_text(json.dumps(sal, ensure_ascii=False, indent=1))
print(len(sal), 'con foto;', [(v['q']) for v in E['voces'] if not v.get('org') and (v.get('s') or B.slug(v['q'])) not in sal])
print({k: v for k, v in sal.items() if 'miniatura' in v})
