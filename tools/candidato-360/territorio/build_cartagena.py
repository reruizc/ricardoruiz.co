#!/usr/bin/env python3
"""build_cartagena.py — Cartagena por UCG y por barrio (panel 12 de Candidato 360).

Junta lo que SÍ se publica a ese nivel y lo deja en un solo JSON:
  · Secretaría de Planeación (capas del POT, editadas en sep-2026): personas del
    censo 2018, espacio público efectivo 2025, déficit de vivienda 2018, pobreza
    multidimensional, desempleo 2018, puntaje ICFES 2024 (solo UCG).
  · Distrito en datos.gov.co: siniestros viales con víctimas (2020-2025, con
    coordenada) y familias atendidas por emergencias en 2026.
  · Policía (hub, ponal/ciudades-mes/13001.json): 2025 completo, por barrio.
  · MinDefensa (datos.gov.co): 2025 y 2026 mes a mes, SOLO la ciudad entera.

⚠️ Seguridad por barrio: solo 2025. En 2026 el 93 % de la violencia intrafamiliar
   llega sin barrio, y desde mayo La María pasó de ~4 a ~100 hurtos al mes: es un
   barrio usado por defecto, no una ola de robos.

⚠️ NO usar la población de «Barrios oficiales» (7ukm-gc2c): es de un corte viejo
   (UCG 1 = 81.953 personas; el censo 2018 da 34.038).
⚠️ Lo que no se puede ubicar se cuenta en `sin_ubicar`, nunca se reparte.

  python3.14 tools/candidato-360/territorio/build_cartagena.py [--cache]
"""
import collections, concurrent.futures as cf, gzip, json, re, sys, unicodedata, urllib.request
from pathlib import Path
from shapely.geometry import Point, shape, mapping
from shapely.strtree import STRtree

RAIZ = Path(__file__).resolve().parents[3]
DATOS = RAIZ / 'Bases de datos' / 'candidato-360' / 'territorio-cartagena'
RAW = DATOS / 'raw'
AG = 'https://services5.arcgis.com/NH8goQnevWdS65Vx/arcgis/rest/services/'
S3 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/'
CAPAS = ['F_Espacio_Publico_Efectivo_Barrios_2025', 'F_EP_Espacio_Publico_Efectivo_Urbano_UCG_2025', 'F_VH_Deficit_Habitacional_Barrios',
         'F_VH_Deficit_Habitacional_UCG', 'Predial_por_barrio', 'EC_Mercado_Laboral_2018', 'Resultados_ICFES_2024']
MINDEF = {'homicidios': 'm8fd-ahd9', 'hurto_personas': '4rxi-8m8d', 'violencia_intra': 'gepp-dxcs', 'delitos_sexuales': 'bz43-8ahq', 'hurto_vehiculos': 'csb4-y6v2'}
SOCRATA = {'siniestros': '5z62-bn99', 'emergencias': 'xpj2-vxff'}
AFUERA = {'geo': S3 + 'mapas-2026/Ciudades-COM-LOC/CARTAGENAX.json', 'policia': S3 + 'ponal/ciudades-mes/13001.json'}

# Un nombre de la fuente que es el mismo barrio del mapa con otra escritura.
ALIAS = {'BOQUILLA': 'LA BOQUILLA', 'POZON': 'EL POZON', 'EL POZON ISLA DE LEON': 'EL POZON', 'PASEO DE BOLIVAR': 'PASEO BOLIVAR', 'SANTANA': 'SANTA ANA',
         'DANIELA LEMAITRE': 'DANIEL LEMAITRE',
         'SOCORRO': 'EL SOCORRO', 'PABLO VI PRIMERO': 'PABLO VI I', 'SAN PEDRO MARTIN': 'SAN PEDRO MARTIR', 'LOS CALAMARES': 'CALAMARES', '9 DE ABRIL': 'NUEVE DE ABRIL',
         '13 DE JUNIO': 'TRECE DE JUNIO', 'MANZANILLO': 'MANZANILLO DEL MAR', 'NARIO': 'NARINO', 'ESPAA': 'ESPANA', 'LA CAMPIA': 'LA CAMPINA', 'PUNTA ARENA': 'PUNTA ARENAS',
         'BICENTERNARIO': 'CIUDAD BICENTENARIO', 'BICENTENARIO': 'CIUDAD BICENTENARIO'}
# Acuerdo aprobado el 5-dic-2026 (Proyecto 127 de 2026): de tres localidades a cinco. La UCG rural se reparte entre tres.
LOCALIDAD_2027 = {**{u: 1 for u in (1, 2, 3, 9, 10)}, **{u: 2 for u in (4, 5, 6, 7, 8)}, **{u: 3 for u in (11, 12, 13, 14, 15)}}


def nm(s):
    s = re.sub(r'[^A-Z0-9 ]', ' ', unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().upper())
    s = re.sub(r' +', ' ', s).strip()
    return ALIAS.get(s, s)


def baja(url):
    b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=50).read()
    return json.loads(gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b)


def trae(tarea):
    clave, url, tipo = tarea
    f = RAW / f'{clave}.json'
    if '--cache' in sys.argv and f.exists():
        return clave, json.loads(f.read_text())
    if tipo == 'arcgis':
        L = baja(url + '/FeatureServer?f=json')['layers'][0]['id']
        d, off = [], 0
        while True:
            p = baja(f'{url}/FeatureServer/{L}/query?where=1%3D1&outFields=*&returnGeometry=false&resultOffset={off}&resultRecordCount=1000&f=json')
            if 'error' in p: raise RuntimeError(f'{clave}: {p["error"]}')
            filas = [x['attributes'] for x in p.get('features', [])]
            d += filas; off += len(filas)
            if len(filas) < 1000: break
    else:
        d = baja(url)
    if not d: raise RuntimeError(f'{clave}: vacía')
    f.write_text(json.dumps(d, ensure_ascii=False))
    return clave, d


def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    tareas = [(c, AG + c, 'arcgis') for c in CAPAS]
    tareas += [(k, f'https://www.datos.gov.co/resource/{i}.json?$limit=50000', 'json') for k, i in SOCRATA.items()]
    tareas += [(k, u, 'json') for k, u in AFUERA.items()]
    tareas += [('md_' + k, f"https://www.datos.gov.co/resource/{i}.json?$select=date_trunc_ym(fecha_hecho)%20as%20mes,sum(cantidad)%20as%20n&$where=cod_muni='13001'%20and%20fecha_hecho>='2025-01-01'&$group=mes&$order=mes&$limit=100".replace(' ', '%20'), 'json') for k, i in MINDEF.items()]
    with cf.ThreadPoolExecutor(8) as ex: D = dict(ex.map(trae, tareas))

    feats = D['geo']['features']
    geos = [shape(f['geometry']).buffer(0) for f in feats]
    B = [{'i': i, 'n': re.sub(r' (De|Del|La|Las|Los|El|Y)(?= )', lambda m: m[0].lower(), re.sub(r'\b(Ii|Iii|Iv|Vi)\b', lambda m: m[0].upper(), f['properties']['NOMBRE'].strip().title())), 'u': int(f['properties']['UCG'])} for i, f in enumerate(feats)]
    por = collections.defaultdict(list)
    for b, f in zip(B, feats): por[nm(f['properties']['NOMBRE'])].append(b)
    def de(nombre):
        x = por.get(nm(nombre)) or []
        return x[0] if len(x) == 1 else None        # dos barrios con el mismo nombre: no se adivina

    sin = {}
    def pega(filas, campo, fn, clave):
        malos = collections.Counter(); ok = 0
        for x in filas:
            b = de(x.get(campo))
            if b is None: malos[str(x.get(campo)).strip()] += 1; continue
            fn(b, x); ok += 1
        sin[clave] = {'ubicadas': ok, 'total': len(filas), 'fuera': [k for k, _ in malos.most_common(12)]}

    def pone(b, k, v, dec=1):
        v = num(v)
        if v is not None: b[k] = round(v, dec) if dec else int(round(v))
    # Olaya Herrera viene partida por UCG en la fuente («OLAYA HERRERA COM 5»): son sectores del mapa, va solo a la UCG.
    pega(D['F_Espacio_Publico_Efectivo_Barrios_2025'], 'Nombre_Ter', lambda b, x: (pone(b, 'pob', x['TOT_PERSON'], 0), pone(b, 'epe', x['Indice_EPE'], 2)), 'espacio_publico')
    pega(D['Predial_por_barrio'], 'NOMBRE', lambda b, x: pone(b, 'ipm', x['IPM']) if num(x['IPM']) else None, 'ipm')
    pega(D['F_VH_Deficit_Habitacional_Barrios'], 'NOMBRE', lambda b, x: (pone(b, 'dcu', x['MEAN_dvcua']), pone(b, 'dcn', x['MEAN_dvc_1'])), 'deficit')
    # Dos capas de la misma Secretaría traen el déficit de cada barrio. Donde se
    # contradicen por más de 15 puntos no se sabe cuál describe al barrio: se
    # quitan pobreza y déficit de ese barrio y se listan (medido: Los Ejecutivos,
    # 3 % en una y 31 % en la otra, con 37 % de pobreza en un barrio de clase media).
    dudosos = []
    for x in D['Predial_por_barrio']:
        b = de(x['NOMBRE']); q = num(x['Def_Cuali'])
        if b is None or q is None or b.get('dcu') is None: continue
        if abs(q * 100 - b['dcu']) > 15:
            dudosos.append(f"{b['n']} ({q * 100:.0f} contra {b['dcu']:.0f})")
            for k in ('ipm', 'dcu', 'dcn'): b.pop(k, None)
    sin['contradictorios'] = dudosos
    # «El Pozón - Isla de León» (13 ha) cae por alias en El Pozón (234 ha) y le pisaba la cifra:
    # 30,4 % en vez de 19,6 %. Se pega de menor a mayor área para que quede la del barrio.
    pega(sorted((x for x in D['EC_Mercado_Laboral_2018'] if num(x['TO_'])), key=lambda x: num(x.get('Area_ha')) or 0), 'Nmbr_Tr', lambda b, x: pone(b, 'td', x['TD']), 'desempleo')

    # Siniestros con víctimas: por coordenada, no por el nombre escrito a mano.
    arbol = STRtree(geos); anios = collections.Counter(x['fecha'][:4] for x in D['siniestros']); ANIO = max(anios); PREV = str(int(ANIO) - 1)
    fuera = 0
    for x in D['siniestros']:
        a = x['fecha'][:4]
        if a not in (ANIO, PREV): continue
        lat, lon = num(x.get('latitud')), num(x.get('longitud')); b = None
        if lat and lon:
            p = Point(lon, lat); hit = [i for i in arbol.query(p) if geos[i].covers(p)]
            if hit: b = B[hit[0]]
        b = b or de(x.get('barrio'))
        if b is None: fuera += a == ANIO; continue
        k = 'sv' if a == ANIO else 'svp'; b[k] = b.get(k, 0) + 1
        if a == ANIO: b['svm'] = b.get('svm', 0) + int('muert' in (x.get('gravedad') or '').lower())
    sin['siniestros'] = {'total': anios[ANIO], 'sin_barrio': fuera, 'anio': ANIO}

    ULT = max(x['fecha_del_evento'][:7] for x in D['emergencias'])
    def emer(b, x): b['em'] = b.get('em', 0) + int(num(x.get('familias_afectadas')) or 0)
    pega(D['emergencias'], 'barrio_ubicacion', emer, 'emergencias')
    sin['emergencias'].update(familias=sum(int(num(x.get('familias_afectadas')) or 0) for x in D['emergencias']), familias_ubicadas=sum(b.get('em', 0) for b in B), hasta=ULT)

    # Policía: barrio → polígono ya resuelto por el hub (índice de CARTAGENAX).
    P = D['policia']; M = P['meses']; i25 = M.index('2025-01')
    TODOS = {'hp': ['hurto_personas'], 'ho': ['homicidios'], 'vi': ['violencia_intra']}
    def tres(d, ids): return sum(sum((d.get(k) or [])[i25:i25 + 12]) for k in ids)
    for nombre, idx, _, d in P['barrios']:
        if idx is None: continue
        for k, ids in TODOS.items():
            B[idx][k] = B[idx].get(k, 0) + tres(d, ids)

    # UCG: cada fuente a su nivel; lo que solo existe por barrio se promedia por personas.
    U = {}
    epe = {int(x['UCG']): x for x in D['F_EP_Espacio_Publico_Efectivo_Urbano_UCG_2025']}
    dfu = {int(x['UCG']): x for x in D['F_VH_Deficit_Habitacional_UCG'] if str(x['UCG']).strip().isdigit()}
    icf = {int(x['UCG']): x for x in D['Resultados_ICFES_2024']}
    for u in sorted({b['u'] for b in B}):
        bs = [b for b in B if b['u'] == u]; o = {'n': P['com_nom'].get(str(u), f'UCG {u}'), 'loc27': LOCALIDAD_2027.get(u)}
        if u in epe: pone(o, 'pob', epe[u]['Pob_2018'], 0); pone(o, 'epe', epe[u]['Indice_EPE'], 2)
        if u in dfu: pone(o, 'dcu', dfu[u]['D_Cualitat']); pone(o, 'dcn', dfu[u]['D_Cuantita'])
        if u in icf: pone(o, 'icf', icf[u]['IcFEs2024']); pone(o, 'icfo', icf[u]['ICFES_Ofi'])
        for k in ('ipm', 'td'):
            q = [(b[k], b['pob']) for b in bs if b.get(k) is not None and b.get('pob')]
            if sum(p for _, p in q) > .6 * sum(b.get('pob', 0) for b in bs) and u != 20: o[k] = round(sum(v * p for v, p in q) / sum(p for _, p in q), 1)
        for k in ('sv', 'svp', 'svm', 'em'): o[k] = sum(b.get(k, 0) for b in bs)
        for k, ids in TODOS.items(): o[k] = tres(P['comunas'].get(str(u), {}), ids)
        U[str(u)] = o
    pend = {}
    for k, ids in TODOS.items():
        c = tres(P['ciudad'], ids); pend[k] = {'ciudad': c, 'sin_barrio': c - sum(o[k] for o in U.values())}

    # La ciudad entera, mes a mes. El último mes con datos de los cinco delitos es el corte.
    serie = {k: {x['mes'][:7]: int(float(x['n'])) for x in D['md_' + k]} for k in MINDEF}
    corte = min(max(s) for s in serie.values()); mc = int(corte[5:])
    ciudad = {k: {'2025': sum(s.get(f'2025-{m:02d}', 0) for m in range(1, mc + 1)), corte[:4]: sum(s.get(f'{corte[:4]}-{m:02d}', 0) for m in range(1, mc + 1))} for k, s in serie.items()}

    geo = []
    for b, g in zip(B, geos):
        s = g.simplify(.00008, preserve_topology=True)
        polis = [s] if s.geom_type == 'Polygon' else sorted(s.geoms, key=lambda z: -z.area)[:6]
        geo.append([[[round(x, 5), round(y, 5)] for x, y in p.exterior.coords] for p in polis])
    for b in B: b.pop('i')
    sal = {'v': 1, 'dane': '13001', 'n': 'Cartagena', 'unidad': 'UCG', 'ventana': P['ventana'], 'policia_anio': '2025', 'ciudad': {'hasta': corte, 'delitos': ciudad}, 'siniestros_anio': ANIO, 'emergencias_hasta': ULT,
           'ucg': U, 'barrios': B, 'geo': geo, 'pendiente': pend, 'sin_ubicar': sin,
           'localidades_2027': {'1': 'Turística, Patrimonial y del Litoral Norte', '2': 'Ciénaga de la Virgen y Central', '3': 'De la Bahía e Industrial', '4': 'Insular y del Caribe Sur', '5': 'Rural y Costera'}}
    # Guardas: si una fuente cambia de forma, no se publica a medias.
    assert len(B) == 213 and len(U) == 16, (len(B), len(U))
    for k, minimo in {'pob': 160, 'ipm': 150, 'dcu': 170, 'td': 150, 'sv': 100}.items():
        assert sum(k in b for b in B) >= minimo, f'{k}: {sum(k in b for b in B)} barrios'
    out = DATOS / 'cartagena.json'; out.write_text(json.dumps(sal, ensure_ascii=False, separators=(',', ':')))
    print(out, f'{out.stat().st_size / 1024:.0f} KB'); print(json.dumps(sin, ensure_ascii=False, indent=0)); print(pend); print(corte, ciudad)
    for u, o in U.items(): print(u, {k: v for k, v in o.items() if k != 'n'})


if __name__ == '__main__': main()
