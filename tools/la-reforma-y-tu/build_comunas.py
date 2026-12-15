#!/usr/bin/env python3
"""Mapas de comunas y localidades para la-reforma-y-tu.html.

Lee los GeoJSON de comuna/localidad que ya usa el sitio (S3 mapas-2026/Ciudades-COM-LOC)
y escribe en stdout el objeto CIUDADES de la página: la lista de comunas o localidades de
cada ciudad principal, con los nombres limpios y en orden. (Hasta dic-2026 también sacaba
trazos para un mapa; se quitó porque la gente no se ubicaba en él y prefería la lista.)

Uso:
  /opt/homebrew/bin/python3.14 tools/la-reforma-y-tu/build_comunas.py <carpeta con los GeoJSON>
Los GeoJSON se bajan con:
  aws s3 cp s3://elecciones-2026/ricardoruiz.co/congreso-2026/output/mapas-2026/Ciudades-COM-LOC/<ARCHIVO>.json .
"""
import json, math, re, sys
from pathlib import Path
from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
ANCHO = 600

def num(s):
    m = re.search(r'\d+', str(s or ''))
    return int(m.group()) if m else None

BOG = ['Usaquén', 'Chapinero', 'Santa Fe', 'San Cristóbal', 'Usme', 'Tunjuelito', 'Bosa', 'Kennedy', 'Fontibón', 'Engativá',
       'Suba', 'Barrios Unidos', 'Teusaquillo', 'Los Mártires', 'Antonio Nariño', 'Puente Aranda', 'La Candelaria',
       'Rafael Uribe Uribe', 'Ciudad Bolívar', 'Sumapaz']
MED = ['Popular', 'Santa Cruz', 'Manrique', 'Aranjuez', 'Castilla', 'Doce de Octubre', 'Robledo', 'Villa Hermosa', 'Buenos Aires',
       'La Candelaria', 'Laureles-Estadio', 'La América', 'San Javier', 'El Poblado', 'Guayabal', 'Belén']
MED_CORR = {50: 'Palmitas', 60: 'San Cristóbal', 70: 'Altavista', 80: 'San Antonio de Prado', 90: 'Santa Elena'}
BAQ = {1: 'Riomar', 2: 'Norte-Centro Histórico', 3: 'Metropolitana', 4: 'Suroccidente', 5: 'Suroriente'}
CTG = {1: 'Histórica y del Caribe Norte', 2: 'De la Virgen y Turística', 3: 'Industrial y de la Bahía'}
PEI_FIX = {'El Jardin': 'El Jardín', 'El Rocio': 'El Rocío'}
ARREGLA = {'Garcia Rovira': 'García Rovira', 'san José': 'San José'}
# Encuadre en lon/lat cuando la capa trae islas o zona rural lejana (el resto se dibuja, recortado)
VENTANA = {'13001': (-75.58, 10.30, -75.42, 10.48)}

def comuna_n(n):
    return f'Comuna {n}'

# (código DANE, archivo, tipo, función etiqueta(props) -> (orden, etiqueta) | None, extra, girar, excluir del encuadre)
CIUDADES = [
    ('11001', 'BOG-LOCALIDADX.json', 'localidad', lambda p: (num(p['LocCodigo']), BOG[num(p['LocCodigo']) - 1]), [], True, {'Sumapaz'}),
    ('05001', 'MEDELLINX.json', 'comuna',
     lambda p: None if not num(p['CODIGO']) else
     ((num(p['CODIGO']), f"{num(p['CODIGO'])} · {MED[num(p['CODIGO']) - 1]}") if num(p['CODIGO']) <= 16 else
      (num(p['CODIGO']), f"Corregimiento · {MED_CORR[num(p['CODIGO'])]}")), [], False, set()),
    ('76001', 'CALIX.json', 'comuna', lambda p: (num(p['comuna']), comuna_n(num(p['comuna']))), ['Zona rural'], False, set()),
    ('08001', 'BARRANQUILLAX.json', 'localidad', lambda p: (num(p['id']), BAQ[num(p['id'])]), [], False, set()),
    ('13001', 'CARTAGENA-LOCALIDADES.json', 'localidad', lambda p: (num(p['CODIGO']), CTG[num(p['CODIGO'])]), [], False, set()),
    ('68001', 'BUCARAMANGAX.json', 'comuna',
     lambda p: (num(p['COD_COMUNA']), f"Comuna {num(p['COD_COMUNA'])} · {re.sub(r'^Comuna\s+', '', p['NOMBRE_COM']).strip()}"), ['Zona rural'], False, set()),
    ('73001', 'IBAGUEX.json', 'comuna', lambda p: (num(p['COMUNAS']), comuna_n(num(p['COMUNAS']))), ['Zona rural'], False, set()),
    ('41001', 'NEIVAX.json', 'comuna', lambda p: (num(p['comuna']), comuna_n(num(p['comuna']))), ['Zona rural'], False, set()),
    ('17001', 'MANIZALESX.json', 'comuna',
     lambda p: (num(p['ID_COMUNA']), f"Comuna {num(p['ID_COMUNA'])} · {re.sub(r'^Comuna\s+', '', p['NOMBRES_CO']).strip().capitalize() if p['NOMBRES_CO'].split()[-1].islower() else re.sub(r'^Comuna\s+', '', p['NOMBRES_CO']).strip()}"),
     ['Zona rural'], False, set()),
    ('66001', 'PEREIRAX.json', 'comuna', lambda p: (0, PEI_FIX.get(p['Comuna'], p['Comuna'])), ['Zona rural'], False, set()),
    # En CUCUTAX un polígono llega sin número y es la comuna 6 (verificado por punto en polígono, ver CLAUDE.md).
    ('54001', 'CUCUTAX.json', 'comuna', lambda p: (num(p['Comuna']) or 6, comuna_n(num(p['Comuna']) or 6)), ['Zona rural'], False, set()),
    ('23001', 'MONTERIAX.json', 'comuna', lambda p: (num(p['CC_COMUNA']), comuna_n(num(p['CC_COMUNA']))), ['Zona rural'], False, set()),
    ('19001', 'POPAYANX.json', 'comuna', lambda p: (num(p['COMUNAS']), comuna_n(num(p['COMUNAS']))), ['Zona rural'], False, set()),
    ('50001', 'VILLAVICENCIOX.json', 'comuna', lambda p: (num(p['Comuna']), comuna_n(num(p['Comuna']))), ['Zona rural'], False, set()),
]

def a_svg(geom):
    polys = [geom] if isinstance(geom, Polygon) else list(geom.geoms) if isinstance(geom, MultiPolygon) else []
    out = []
    for pg in polys:
        for ring in [pg.exterior, *pg.interiors]:
            pts = list(ring.coords)[:-1]
            if len(pts) < 3: continue
            out.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z')
    return ''.join(out)

salida, js = {}, {}
for cod, archivo, tipo, etiqueta, extra, girar, excluir in CIUDADES:
    g = json.load(open(SRC / archivo))
    grupos = {}
    for f in g['features']:
        e = etiqueta(f['properties'])
        if not e or not f.get('geometry'): continue
        orden, nombre = e
        for a, b in ARREGLA.items(): nombre = nombre.replace(a, b)
        grupos.setdefault(nombre, [orden, []])[1].append(shape(f['geometry']).buffer(0))
    lat0 = unary_union([gg for _, gs in grupos.values() for gg in gs]).centroid.y
    k = math.cos(math.radians(lat0))
    zonas = {}
    for nombre, (orden, gs) in grupos.items():
        u = unary_union(gs)
        u = affinity.scale(u, xfact=k, yfact=-1, origin=(0, 0))   # pantalla: y hacia abajo
        if girar: u = affinity.rotate(u, -90, origin=(0, 0))       # Bogotá: norte a la izquierda (convención del sitio); y ya va hacia abajo
        zonas[nombre] = (orden, u)
    encuadre = unary_union([u for n, (_, u) in zonas.items() if n not in excluir])
    if cod in VENTANA:
        a, b, c, d = VENTANA[cod]
        encuadre = affinity.scale(Polygon([(a, b), (c, b), (c, d), (a, d)]), xfact=k, yfact=-1, origin=(0, 0))
    x0, y0, x1, y1 = encuadre.bounds
    esc = ANCHO / (x1 - x0)
    alto = round((y1 - y0) * esc)
    lista = []
    for nombre, (orden, u) in zonas.items():
        u = affinity.translate(u, -x0, -y0)
        u = affinity.scale(u, esc, esc, origin=(0, 0)).simplify(0.6, preserve_topology=True)
        pr = u.intersection(Polygon([(0, 0), (ANCHO, 0), (ANCHO, alto), (0, alto)])).representative_point() if not u.intersection(Polygon([(0, 0), (ANCHO, 0), (ANCHO, alto), (0, alto)])).is_empty else u.representative_point()
        lista.append({'n': nombre, 'o': orden, 'd': a_svg(u), 'x': round(pr.x, 1), 'y': round(pr.y, 1)})
    lista.sort(key=lambda z: (z['o'], z['n']))
    for z in lista: z.pop('o')
    salida[cod] = {'tipo': tipo, 'w': ANCHO, 'h': alto, 'zonas': lista, 'chips': sorted(excluir) + extra}  # chips: lo que no se ve bien en el encuadre
    js[cod] = {'tipo': tipo, 'l': [z['n'] for z in lista] + extra}
    print(f'{cod} {archivo}: {len(lista)} zonas, alto {alto}px', file=sys.stderr)

print('const CIUDADES = {')
for cod, c in js.items():
    print(f"  '{cod}': {json.dumps(c, ensure_ascii=False)},")
print('};')
