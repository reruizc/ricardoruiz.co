#!/usr/bin/env python3
"""
Tramos de censo para los niveles de precio de Candidato 360.

Lee el censo electoral 2026 por puesto y deja, para el navegador y el worker,
la lista de municipios con 25.000 votantes o más y la de departamentos con un
millón o más. Un municipio que NO esté en la lista es pequeño por construcción,
así que un nombre que no case nunca sube de nivel a nadie.

    python3 tools/candidato-360/precios/build_tramos.py

Imprime el bloque TRAMOS para pegar en candidato-360-precios.js y en
rr-auth/src/c360-precios.js (los dos archivos traen la marca TRAMOS:INICIO/FIN
y este script los reescribe si existen).
"""
import json, glob, os, re, sys, unicodedata, collections

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
BD = os.path.join(RAIZ, 'Bases de datos')
WORKER = '/Users/ricardoruiz/rr-auth/src/c360-precios.cjs'

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().upper()
    return re.sub(r'\s+', ' ', re.sub(r'[^A-Z0-9 ]', ' ', s)).strip()

censo = json.load(open(os.path.join(BD, 'censos-puesto-2026.json')))
pp = censo.get('porPuesto') or censo
mun, dep = collections.Counter(), collections.Counter()
for k, v in pp.items():
    p = k.split('-')
    if p[0] == '88': continue                      # exterior
    t = v if isinstance(v, (int, float)) else (v.get('total') or v.get('pot') or v.get('potencial') or 0)
    mun[(p[0], p[1])] += t; dep[p[0]] += t

# Nombres: el de la Registraduría (divipola) y el del DANE (cartografía).
nombres = collections.defaultdict(set); depNombre = {}
div = json.load(open(os.path.join(BD, 'test-presidencial', 'divipola.json')))
for d in div['deptos']:
    depNombre[d['cod']] = d['nombre']
    for m in d['muns']: nombres[(d['cod'], m['cod'])].add(norm(m['nombre']))
for f in glob.glob(os.path.join(BD, 'output_pacto_1v_2026', 'geo', 'mps', '*.json')):
    geo = json.load(open(f))
    if not isinstance(geo, dict): continue          # un archivo trae la lista sin envoltura
    for ft in geo.get("features", []):
        pr = ft['properties']; d = str(pr.get('dep_electoral') or '').zfill(2); m = str(pr.get('mun_elec') or '').zfill(3)
        if pr.get('mpio_cnmbr'): nombres[(d, m)].add(norm(pr['mpio_cnmbr']))
        if pr.get('dpto_cnmbr'): depNombre.setdefault(d, pr['dpto_cnmbr'])

def tramo(c): return 4 if c >= 500_000 else 3 if c >= 100_000 else 2 if c >= 25_000 else 1
muns = []
for (d, m), c in sorted(mun.items(), key=lambda x: -x[1]):
    t = tramo(c)
    if t == 1: continue
    ns = sorted(nombres.get((d, m), []), key=len)
    if not ns: print('SIN NOMBRE', d, m, c, file=sys.stderr); continue
    muns.append([d, m, t, ns])
deps = [[d, norm(depNombre.get(d, '')), 2 if c >= 1_000_000 else 1] for d, c in sorted(dep.items(), key=lambda x: -x[1]) if d != '16']
depsGrandes = [x for x in deps if x[2] == 2]

# Homónimos: un nombre de la tabla que también es un municipio pequeño en otro
# departamento. Sin departamento no se puede saber cuál es, y se cobra el menor.
chicos = collections.defaultdict(list)
for (d, m), ns in nombres.items():
    if tramo(mun.get((d, m), 0)) == 1:
        for n in ns: chicos[n].append(d)
ambiguos = sorted({n for x in muns for n in x[3] if n in chicos})

bloque = ('/* TRAMOS:INICIO · generado por tools/candidato-360/precios/build_tramos.py (censo 2026) */\n'
          'const TRAMOS = {\n'
          '  /* [departamento electoral, municipio electoral, tramo, nombres]. Tramo 2 = 25.000 a 100.000 votantes,\n'
          '     3 = 100.000 a 500.000, 4 = más de 500.000. Lo que no está aquí tiene menos de 25.000. */\n'
          '  municipios: ' + json.dumps(muns, ensure_ascii=False, separators=(',', ':')) + ',\n'
          '  /* Departamentos con un millón de votantes o más (Bogotá no elige gobernación). */\n'
          '  departamentosGrandes: ' + json.dumps([[d, n] for d, n, _ in depsGrandes], ensure_ascii=False, separators=(',', ':')) + ',\n'
          '  nombresDepartamento: ' + json.dumps({d: n for d, n, _ in deps} | {'16': 'BOGOTA'}, ensure_ascii=False, separators=(',', ':')) + ',\n'
          '  ambiguos: ' + json.dumps(ambiguos, ensure_ascii=False, separators=(',', ':')) + '\n'
          '};\n/* TRAMOS:FIN */')

for ruta in (os.path.join(RAIZ, 'candidato-360-precios.js'), WORKER):
    if not os.path.exists(ruta): continue
    t = open(ruta).read()
    if 'TRAMOS:INICIO' not in t: continue
    t = re.sub(r'/\* TRAMOS:INICIO.*?TRAMOS:FIN \*/', lambda _: bloque, t, flags=re.S)
    open(ruta, 'w').write(t); print('reescrito', ruta)

print(f'municipios en la tabla: {len(muns)} · tramo 2: {sum(1 for x in muns if x[2]==2)} · 3: {sum(1 for x in muns if x[2]==3)} · 4: {sum(1 for x in muns if x[2]==4)}')
print(f'departamentos grandes: {len(depsGrandes)} · bytes del bloque: {len(bloque)}')
print('homónimos con un municipio pequeño:', len(ambiguos), ambiguos)
if '--bloque' in sys.argv: print(bloque)
