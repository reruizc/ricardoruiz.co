#!/opt/homebrew/bin/python3.14
"""La cartografía de los arquetipos del Quindío y la capa de comunas de Armenia.

    /opt/homebrew/bin/python3.14 tools/candidato-360/arquetipos-quindio/geografia.py

Lee Bases de datos/arquetipos-quindio/geo/ (`--bajar` vuelve a traer OSM):
    municipios-26.json   los 12 municipios (DANE 2025, la capa del CRM)
    puestos-26.csv       PUESTOS_GEOREF.csv, solo el Quindío
    osm.json, osmgeo.json  barrios y comunas de OpenStreetMap (ODbL)

Escribe:
    geo/unidades.json                       una fila por puesto: nombre, zona, barrios cercanos
    publicar/puestos-quindio.json           el área de cada puesto (Voronoi)
    publicar/ARMENIAX.json                  las 10 comunas de Armenia

⚠️ El área de cada puesto NO es cartografía oficial: es lo que le queda más
cerca, recortado a su municipio y, en Armenia, a su comuna. Las comunas de
Armenia son de OpenStreetMap: la Alcaldía no publica la capa.
"""
import csv, json, re, sys, urllib.parse, urllib.request
from collections import defaultdict

import numpy as np
from scipy.spatial import Voronoi
from shapely.geometry import LineString, Point, Polygon, mapping, shape
from shapely.ops import polygonize, unary_union

from comun import DIR, MUNICIPIOS, OUT, ZONAS_FUERA, norm

GEO = DIR / 'geo'
AREA = 'area["ISO3166-2"="CO-QUI"]->.a;'
OSM = {
    'osm.json': f'[out:json][timeout:50];{AREA}(nwr["place"~"^(neighbourhood|suburb|quarter|village|hamlet|town|locality)$"](area.a););out center tags;',
    'osmgeo.json': f'[out:json][timeout:50];{AREA}(rel["boundary"="administrative"]["admin_level"~"^(7|8)$"](area.a););out body geom;',
}
COMUNAS = {'CENTENARIO': '01', 'RUFINO': '02', 'ALFONSO': '03', 'FRANCISCO': '04', 'BOSQUE': '05', 'SAN JOSE': '06', 'CAFETERO': '07', 'LIBERTADORES': '08', 'FUNDADORES': '09', 'QUIMBAYA': '10'}
NOMBRE_COMUNA = {'01': 'Centenario', '02': 'Rufino José Cuervo', '03': 'Alfonso López', '04': 'Francisco de Paula Santander', '05': 'El Bosque',
                 '06': 'San José', '07': 'El Cafetero', '08': 'Los Libertadores', '09': 'Los Fundadores', '10': 'Quimbaya'}
VACIOS = {'', 'N A', 'NO APLICA', 'NO REGISTRA', 'NULL', 'AVENIDA LA PISTA'}
MENUDAS = {'de', 'del', 'la', 'las', 'los', 'el', 'y'}
TILDES = {'BELEN': 'Belén', 'GALAN': 'Galán', 'JARDIN': 'Jardín', 'GONZALEZ': 'González', 'ROCIO': 'Rocío', 'PARAISO': 'Paraíso', 'QUINDOS': 'Quindos',
          'CORDOBA': 'Córdoba', 'TAPAO': 'Tapao', 'BARRAGAN': 'Barragán', 'ALEJANDRIA': 'Alejandría', 'BOQUIA': 'Boquía', 'JAZMIN': 'Jazmín',
          'JOSE': 'José', 'SIMON': 'Simón', 'AMERICAS': 'Américas', 'BOLIVAR': 'Bolívar', 'CANAAN': 'Canaán', 'QUEBRADANEGRA': 'Quebradanegra'}
# Lo que la Registraduría deja en blanco o escribe a medias.
A_MANO = {'260010103': 'Instituto Técnico Industrial', '260010903': 'Coliseo del Café', '260011006': 'Avenida Centenario', '260100101': 'Avenida La Pista',
          '260500101': 'Instituto Tebaida', '260500201': 'Centro', '260109910': 'Barcelona', '260609934': 'Pueblo Tapao', '260300000': 'Casco urbano',
          '260090000': 'Casco urbano', '260019970': 'Pantanillo', '260019927': 'El Caimo', '260019958': 'Murillo', '260809930': 'El Laurel',
          '260809932': 'Naranjal', '260809972': 'Pueblo Rico', '260059970': 'Río Verde Bajo', '260509928': 'La Herradura', '260609928': 'El Castillo',
          '260909920': 'Cocora', '260100201': 'Pradera Baja', '260100204': 'La Primavera', '260600201': 'Ciudadela Compartir'}


# Los nombres de colegio vienen en mayúscula y sin tildes.
ARREGLOS = {'Juan Xxiii': 'Juan XXIII', 'Casd ': 'CASD ', ' Sd Fundadores': ' sede Fundadores', ' Sede ': ' sede ', 'Coliseo Sena': 'Coliseo SENA', 'Corazon': 'Corazón',
            'Cristobal Colon': 'Cristóbal Colón', 'Fundacion': 'Fundación', 'Atencion': 'Atención', 'Republica': 'República', 'Jesus': 'Jesús', 'Maria ': 'María ', 'Santamaria': 'Santa María', 'Galan': 'Galán', 'Jose ': 'José ', 'Berlin': 'Berlín'}


def bajar():
    for f, q in OSM.items():
        r = urllib.request.Request('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'mapas-electorales/1.0'})
        (GEO / f).write_bytes(urllib.request.urlopen(r, timeout=60).read())


def titulo(s):
    s = re.sub(r'^(BARRIO|URBANIZACI[OÓ]N|URB\.?|VEREDA|CORREGIMIENTO)\s+', '', re.sub(r'\s+', ' ', s).strip(), flags=re.I)
    s = re.sub(r'\s*\(.*?\)', '', s)
    out = [TILDES.get(norm(w), w.capitalize()) for w in s.lower().split()]
    return ' '.join(w if i == 0 or w.lower() not in MENUDAS else w.lower() for i, w in enumerate(out))


def comunas_armenia(r):
    out = {}
    for e in r['elements']:
        n = norm(e.get('tags', {}).get('name', ''))
        if e['type'] != 'relation' or not n.startswith('COMUNA '):
            continue
        cod = next((c for k, c in COMUNAS.items() if k in n), None)
        lineas = [LineString([(p['lon'], p['lat']) for p in m['geometry']]) for m in e['members'] if m.get('geometry') and m.get('role') != 'inner']
        g = unary_union(list(polygonize(unary_union(lineas))))
        if cod and not g.is_empty:
            out[cod] = g
    return out


def voronoi(pts, caja):
    x0, y0, x1, y1 = caja
    dx, dy = (x1 - x0) * 5 + .1, (y1 - y0) * 5 + .1
    v = Voronoi(np.vstack([pts, [[x0 - dx, y0 - dy], [x1 + dx, y0 - dy], [x0 - dx, y1 + dy], [x1 + dx, y1 + dy]]]))
    return [Polygon([v.vertices[i] for i in v.regions[v.point_region[j]]]) for j in range(len(pts))]


def solo_area(g):
    if g.geom_type == 'GeometryCollection':
        g = unary_union([x for x in g.geoms if x.geom_type in ('Polygon', 'MultiPolygon')])
    return g


def repartir(ps, area):
    """Voronoi de los puestos dentro de un área. Dos puestos en la misma
    coordenada se separan 5 m para que ninguno se quede sin celda."""
    if not ps:
        return {}
    if len(ps) == 1:
        return {ps[0]['code']: area}
    pts, vistos = [], set()
    for p in ps:
        x, y = p['lon'], p['lat']
        while (round(x, 6), round(y, 6)) in vistos:
            x += .00005
        vistos.add((round(x, 6), round(y, 6)))
        pts.append([x, y])
    return {p['code']: solo_area(c.buffer(0).intersection(area)) for p, c in zip(ps, voronoi(np.array(pts), area.bounds))}


def redondo(c):
    return [round(c[0], 5), round(c[1], 5)] if isinstance(c[0], float) else [redondo(x) for x in c]


def feature(prop, g, tol):
    m = mapping(g.simplify(tol, preserve_topology=True))
    return {'type': 'Feature', 'properties': prop, 'geometry': {'type': m['type'], 'coordinates': redondo(json.loads(json.dumps(m['coordinates'])))}}


def main():
    if '--bajar' in sys.argv:
        bajar()
    muni = {f['properties']['mun_elec']: shape(f['geometry']).buffer(0) for f in json.loads((GEO / 'municipios-26.json').read_text())['features']}
    com = comunas_armenia(json.loads((GEO / 'osmgeo.json').read_text()))
    assert len(com) == 10, sorted(com)
    puestos = []
    for r in csv.reader(open(GEO / 'puestos-26.csv', encoding='utf-8'), delimiter=';'):
        code = r[1]
        m, z = code[2:5], code[5:7]
        if z in ZONAS_FUERA:
            continue
        lat, lon, barrio = float(r[9]), float(r[10]), r[7].strip()
        rural = z == '99'
        n = A_MANO.get(code) or ('Casco urbano' if z == '00' else titulo(r[18]) if rural else titulo(barrio) if norm(barrio) not in VACIOS else titulo(r[18]))
        pt = Point(lon, lat)
        c = ''
        if m == '001' and not rural:
            c = next((k for k, g in com.items() if g.contains(pt)), None) or min(com, key=lambda k: com[k].distance(pt))
        puestos.append({'code': code, 'm': m, 'rural': rural, 'lat': lat, 'lon': lon, 'n': n, 'puesto': re.sub(r'\s+', ' ', r[18]).strip(), 'comuna': c, 'comuna_rnec': r[11] if r[11] != 'NULL' else ''})
    dif = [(p['code'], p['n'], 'geometría', p['comuna'], 'Registraduría', p['comuna_rnec']) for p in puestos if p['comuna'] and p['comuna'] != p['comuna_rnec']]
    print('puestos cuya comuna por mapa no es la de la Registraduría:', len(dif), dif)
    # Nombres repetidos dentro del municipio: se distinguen con el colegio.
    veces = defaultdict(int)
    for p in puestos:
        veces[p['m'], p['n']] += 1
    for p in puestos:
        if veces[p['m'], p['n']] > 1:
            cola = re.sub(r'^(Institucion Educativa|Instituto|Colegio|Escuela|Inst\. Edu\.|I\.?e\.?|Ie|Esc\.?|Col\.?)\s+', '', titulo(p['puesto']))
            for mal, bien in ARREGLOS.items():
                cola = cola.replace(mal, bien)
            if norm(cola) != norm(p['n']):
                p['n'] += ' · ' + cola
        for mal, bien in ARREGLOS.items():
            p['n'] = p['n'].replace(mal, bien)
    # ── Áreas ──
    areas = {}
    urbano = unary_union(list(com.values()))
    for m, g in muni.items():
        ps = [p for p in puestos if p['m'] == m]
        if m == '001':
            for k, gc in com.items():
                areas.update(repartir([p for p in ps if p['comuna'] == k], gc))
            areas.update(repartir([p for p in ps if p['rural']], solo_area(g.difference(urbano))))
        else:
            areas.update(repartir(ps, g))
    vac = [p['code'] for p in puestos if areas[p['code']].is_empty]
    print('áreas vacías:', vac)
    # ── Barrios y veredas de OSM dentro de cada área ──
    lugares = []
    for e in json.loads((GEO / 'osm.json').read_text())['elements']:
        t = e.get('tags', {})
        if t.get('place') in ('neighbourhood', 'suburb', 'quarter', 'hamlet', 'village') and t.get('name') and 'Conjunto' not in t['name']:
            c = e if 'lat' in e else e['center']
            lugares.append((t['name'], Point(c['lon'], c['lat'])))
    for p in puestos:
        a, vistos, cerca = areas[p['code']], {norm(p['n'])}, []
        for d, n in sorted((pt.distance(Point(p['lon'], p['lat'])), n) for n, pt in lugares if a.contains(pt)):
            if norm(n) not in vistos and d < (.05 if p['rural'] else .02):
                vistos.add(norm(n)); cerca.append(n)
        p['cerca'] = cerca[:8]
    print('puestos con barrios o veredas cercanas:', sum(bool(p['cerca']) for p in puestos), 'de', len(puestos))
    (GEO / 'unidades.json').write_text(json.dumps(puestos, ensure_ascii=False, indent=0))
    OUT.mkdir(parents=True, exist_ok=True)
    nota = 'Aproximación: el área más cercana a cada puesto de votación, recortada a su municipio (y a su comuna en Armenia). No es cartografía oficial.'
    fc = {'type': 'FeatureCollection', 'metadata': {'nota': nota, 'fuente': 'Registraduría (puestos), DANE (municipios), © colaboradores de OpenStreetMap (comunas, ODbL)'},
          'features': [feature({'codigo': p['code'], 'nombre': p['n'], 'mun': p['m']}, areas[p['code']], .00006) for p in puestos if not areas[p['code']].is_empty]}
    (OUT / 'puestos-quindio.json').write_text(json.dumps(fc, ensure_ascii=False, separators=(',', ':')))
    fc = {'type': 'FeatureCollection', 'metadata': {'fuente': '© colaboradores de OpenStreetMap (ODbL)', 'nota': 'La Alcaldía de Armenia no publica la capa de comunas.'},
          'features': [feature({'CODIGO': k, 'NOMBRE': NOMBRE_COMUNA[k]}, com[k], .00003) for k in sorted(com)]}
    (OUT / 'ARMENIAX.json').write_text(json.dumps(fc, ensure_ascii=False, separators=(',', ':')))
    for f in ('puestos-quindio.json', 'ARMENIAX.json'):
        print(f, (OUT / f).stat().st_size // 1024, 'KB')
    for p in puestos:
        print(p['code'], p['m'], p['comuna'], '|', p['n'], '|', ', '.join(p['cerca'][:4]))


if __name__ == '__main__':
    main()
