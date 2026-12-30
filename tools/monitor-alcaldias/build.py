#!/usr/bin/env python3
"""Monitor de alcaldías 2027 · lo que no cuesta.

Lee precandidatos.json y arma Bases de datos/monitor-alcaldias/monitor.json con:

  1 · NOTICIAS por candidato  — Google News RSS, 30 días, conteo diario, medios
      distintos y últimos titulares. Gratis.
  2 · LA CARRERA por ciudad   — titulares que hablan de la alcaldía 2027.
  3 · GOOGLE TRENDS           — interés de búsqueda 90 días en el departamento
      de la ciudad, encadenado con un ancla para que los números de distintas
      consultas se puedan comparar. Gratis, pero bloquea IP de servidores:
      se corre desde la Mac.

Sin modelo (DeepSeek está sin saldo): no hay tono ni temas todavía.

    python3 tools/monitor-alcaldias/build.py               # todo
    python3 tools/monitor-alcaldias/build.py --sin-trends  # solo noticias
    python3 tools/monitor-alcaldias/build.py --solo bogota
"""
import argparse, datetime as dt, email.utils, http.cookiejar, json, re, sys, time, unicodedata
import urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
SALIDA = RAIZ / 'Bases de datos' / 'monitor-alcaldias' / 'monitor.json'
NOTAS = SALIDA.with_name('notas.json')
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
                    '(KHTML, like Gecko) Chrome/130 Safari/537.36',
      'Accept-Language': 'es-CO,es;q=0.9'}
BOG = dt.timezone(dt.timedelta(hours=-5))
DIAS = 30

# Nombres comunes: sin contexto, Google News trae homónimos. La ciudad (o el
# cargo) va como palabra obligatoria de la consulta.
CONTEXTO = {
    'Carlos Carrillo': '(UNGRD OR Bogotá)', 'Víctor Muñoz': '(Dapre OR Bogotá)',
    'David Luna': '(Bogotá OR alcaldía)', 'Mauricio Cárdenas': '(Bogotá OR alcaldía)',
    'Manuel Villa': 'Medellín', 'Andrés Tobón': 'Medellín', 'Sebastián López': 'Medellín',
    'Alexander López': 'Cali', 'Juan Martín Bravo': 'Cali', 'Roberto Ortiz': 'Cali',
    'Cristian Reyes': 'Bucaramanga', 'Carlos Bueno': 'Bucaramanga', 'Carlos Parra': 'Bucaramanga',
    'Fabián Oviedo': 'Bucaramanga', 'Jorge Iván Ospina': 'Cali', 'Daniel Carvalho': 'Medellín', 'Antonio Bohórquez': 'Barranquilla',
}


def norm(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9 ]+', ' ', s)


def get(url, opener=None, intentos=4):
    op = opener or urllib.request.build_opener()
    for i in range(intentos):
        try:
            with op.open(urllib.request.Request(url, headers=UA), timeout=25) as r:
                return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if i == intentos - 1:
                raise
            # Trends responde 429 si se le pregunta seguido: esperar en serio.
            time.sleep(60 * (i + 1) if e.code == 429 else 3 * (i + 1))
        except Exception:
            if i == intentos - 1:
                raise
            time.sleep(3 * (i + 1))


# ── 1 · Google News ───────────────────────────────────────────────────────
def google_news(consulta):
    q = urllib.parse.quote(consulta)
    xml = get(f'https://news.google.com/rss/search?q={q}&hl=es-419&gl=CO&ceid=CO:es-419')
    out = []
    for it in ET.fromstring(xml).iter('item'):
        titulo = it.findtext('title') or ''
        medio = (it.find('source').text if it.find('source') is not None else '') or ''
        # Google pega « - Medio» al final del título.
        if medio and titulo.endswith(' - ' + medio):
            titulo = titulo[: -len(medio) - 3]
        try:
            f = email.utils.parsedate_to_datetime(it.findtext('pubDate')).astimezone(BOG)
        except Exception:
            continue
        out.append({'t': titulo.strip(), 'm': medio.strip(), 'f': f.isoformat(timespec='minutes'),
                    'u': it.findtext('link') or ''})
    return out


def apellido_clave(nombre):
    """La palabra que el TITULAR debe traer: Google casa también por el cuerpo
    de la nota y así se cuelan notas donde el candidato es una línea al pie."""
    partes = norm(nombre).split()
    return partes[-1] if len(partes) > 1 else partes[0]


def noticias_candidato(c, hoy):
    nombre = c['nombre']
    consulta = f'"{nombre}"'
    if c.get('alias'):
        consulta = f'("{nombre}" OR "{c["alias"]}")'
    if nombre in CONTEXTO:
        consulta += ' ' + CONTEXTO[nombre]
    consulta += f' when:{DIAS}d'
    items = google_news(consulta)
    # Se cuenta toda nota que lo menciona (Google casa también por el cuerpo);
    # «protagonista» = el apellido o el alias está en el titular.
    claves = {apellido_clave(nombre)} | ({norm(c['alias'])} if c.get('alias') else set())
    vistos, buenos = set(), []
    for x in items:
        nt = norm(x['t'])
        llave = nt[:70]
        if llave in vistos:          # la misma nota republicada por otro medio
            continue
        vistos.add(llave)
        x['p'] = any(re.search(r'\b' + re.escape(k) + r'\b', nt) for k in claves)
        buenos.append(x)
    buenos.sort(key=lambda x: x['f'], reverse=True)
    serie = {(hoy - dt.timedelta(days=i)).isoformat(): 0 for i in range(DIAS - 1, -1, -1)}
    for x in buenos:
        d = x['f'][:10]
        if d in serie:
            serie[d] += 1
    vals = list(serie.values())
    medios = sorted({x['m'] for x in buenos if x['m']})
    prot = [x for x in buenos if x['p']]
    return {
        'consulta': consulta, 'n30': len(buenos), 'prot30': len(prot),
        'prot7': sum(1 for x in prot if x['f'][:10] > (hoy - dt.timedelta(days=7)).isoformat()), 'n7': sum(vals[-7:]), 'n7prev': sum(vals[-14:-7]),
        'medios': len(medios), 'medios_lista': medios[:12], 'serie': vals,
        'titulares': (prot[:6] + [x for x in buenos if not x['p']][:4])[:8], 'crudos': len(items),
        '_todas': buenos,   # no va al JSON publicado: main() las aparta en notas.json para la lectura local
    }


def carrera_ciudad(ciudad, nombres=()):
    consulta = f'("alcaldía de {ciudad}" OR "alcalde de {ciudad}" OR "{ciudad} 2027") (2027 OR candidato OR candidata OR precandidato OR aspirante) when:30d'
    items = google_news(consulta)
    # «Alcaldía de Bogotá» es también la institución: sin esto entran los
    # alumbrados navideños. El titular tiene que hablar de la elección.
    electoral = re.compile(r'\b(alcald\w*\b.{0,40}\b2027|2027\b.{0,40}\balcald|candidat|precandidat|aspira|elecci|aval|sucesi|sucesor|carrera|contienda|encuesta|consulta|sonajero|alcaldable|campa)')
    vistos, out = set(), []
    for x in sorted(items, key=lambda x: x['f'], reverse=True):
        k = norm(x['t'])[:70]
        nt = norm(x['t'])
        if k in vistos or not (electoral.search(nt) or any(re.search(r'\b' + re.escape(n) + r'\b', nt) for n in nombres)):
            continue
        vistos.add(k)
        out.append(x)
    return {'consulta': consulta, 'titulares': out[:15], 'n': len(out)}


# ── 3 · Google Trends ─────────────────────────────────────────────────────
class Trends:
    def __init__(self):
        self.cj = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cj))
        get('https://trends.google.com/trends/?geo=CO', self.op)

    def serie(self, terminos, geo, tiempo='today 3-m'):
        req = {'comparisonItem': [{'keyword': k, 'geo': geo, 'time': tiempo} for k in terminos],
               'category': 0, 'property': ''}
        u = 'https://trends.google.com/trends/api/explore?' + urllib.parse.urlencode(
            {'hl': 'es', 'tz': '300', 'req': json.dumps(req)})
        w = json.loads(get(u, self.op)[5:])['widgets']
        ts = next(x for x in w if x['id'] == 'TIMESERIES')
        time.sleep(1.5)
        u2 = 'https://trends.google.com/trends/api/widgetdata/multiline?' + urllib.parse.urlencode(
            {'hl': 'es', 'tz': '300', 'req': json.dumps(ts['request']), 'token': ts['token']})
        datos = json.loads(get(u2, self.op)[5:])['default']['timelineData']
        fechas = [dt.datetime.fromtimestamp(int(d['time']), BOG).date().isoformat() for d in datos]
        cols = {k: [d['value'][i] for d in datos] for i, k in enumerate(terminos)}
        parcial = bool(datos and datos[-1].get('isPartial'))
        return fechas, cols, parcial


def semanal(fechas, vals):
    """Suma por semana (lunes). A diario casi todo es cero y un solo día pinta
    un pico; por semana se lee la tendencia."""
    sem = {}
    for f, v in zip(fechas, vals):
        d = dt.date.fromisoformat(f)
        k = (d - dt.timedelta(days=d.weekday())).isoformat()
        sem[k] = sem.get(k, 0) + v
    return list(sem.keys()), list(sem.values())


def trends_ciudad(tr, ciudad):
    """Trends reescala cada consulta a 0-100 y admite 5 términos. Con más de 5
    candidatos se repite un ANCLA en cada lote y se reescala el lote para que
    el ancla valga lo mismo que en el primero: así todo queda en una escala."""
    # Ancla = el MÁS BUSCADO. Un ancla con casi cero búsquedas deja el lote sin
    # con qué reescalar (o lo infla por 100). Se sondea en lotes de 5 sin
    # encadenar y se queda el de mayor suma.
    terminos = [c['nombre'] for c in ciudad['candidatos']]
    if not terminos:
        return None
    sonda = {}
    for i in range(0, len(terminos), 5):
        f, cols, _ = tr.serie(terminos[i:i + 5], ciudad['trends_geo'])
        sonda.update({k: sum(v) for k, v in cols.items()} if f else {})
        time.sleep(2)
    ancla = max(terminos, key=lambda k: sonda.get(k, 0))
    resto = [k for k in terminos if k != ancla]
    lotes = [resto[i:i + 4] for i in range(0, len(resto), 4)] or [[]]
    fechas, series, ref, parcial = None, {}, None, False
    for lote in lotes:
        f, cols, parcial = tr.serie([ancla] + lote, ciudad['trends_geo'])
        if not f:
            raise RuntimeError('Trends devolvió la serie vacía (sin volumen)')
        suma_ancla = sum(cols[ancla])
        if ref is None:
            fechas, ref = f, suma_ancla
            series[ancla] = cols[ancla]
            factor = 1.0
        else:
            factor = (ref / suma_ancla) if suma_ancla else None
        for k in lote:
            series[k] = [round(v * factor, 1) for v in cols[k]] if factor is not None else None
        time.sleep(2)
    # Reescalar a 0-100 sobre el máximo de todos, como haría una sola consulta.
    semanas = semanal(fechas, [0] * len(fechas))[0]
    sem = {k: (semanal(fechas, v)[1] if v else None) for k, v in series.items()}
    mx = max((max(v) for v in sem.values() if v), default=0) or 1
    sem = {k: ([round(x * 100 / mx, 1) for x in v] if v else None) for k, v in sem.items()}
    mxd = max((max(v) for v in series.values() if v), default=0) or 1
    series = {k: ([round(x * 100 / mxd, 1) for x in v] if v else None) for k, v in series.items()}
    return {'geo': ciudad['trends_geo'], 'fechas': fechas, 'series': series, 'ancla': ancla,
            'semanas': semanas, 'semanal': sem,
            'sin_volumen': [k for k, v in series.items() if not v or not any(v)],
            'ultimo_parcial': parcial,
            'promedio_30d': {k: (round(sum(v[-30:]) / 30, 1) if v else None) for k, v in series.items()}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sin-trends', action='store_true')
    ap.add_argument('--solo')
    ap.add_argument('--subir', action='store_true', help='sube el JSON comprimido a S3 y lo verifica')
    a = ap.parse_args()

    base = json.loads((AQUI / 'precandidatos.json').read_text())
    previo = json.loads(SALIDA.read_text()) if SALIDA.exists() else {}
    notas = json.loads(NOTAS.read_text()).get('candidatos', {}) if NOTAS.exists() else {}
    hoy = dt.datetime.now(BOG).date()
    tr = None
    if not a.sin_trends:
        try:
            tr = Trends()
        except Exception as e:
            print('  Trends no responde:', e)

    ciudades = []
    for ci in base['ciudades']:
        if a.solo and ci['id'] != a.solo:
            ciudades.append(next((x for x in previo.get('ciudades', []) if x['id'] == ci['id']), ci))
            continue
        print(f"· {ci['nombre']}")
        out = dict(ci)
        cands = []
        for c in ci['candidatos']:
            try:
                n = noticias_candidato(c, hoy)
            except Exception as e:
                print(f"    {c['nombre']}: error {e}")
                n = None
            if n:
                notas[c['nombre']] = {'ciudad': ci['id'], 'notas': n.pop('_todas')}
            cands.append({**c, 'noticias': n})
            if n:
                print(f"    {c['nombre']:<26} 7d {n['n7']:>3} · antes {n['n7prev']:>3} · 30d {n['n30']:>3} · {n['medios']} medios")
            time.sleep(1)
        out['candidatos'] = cands
        try:
            out['carrera'] = carrera_ciudad(ci['nombre'], [norm(c['nombre']) for c in ci['candidatos']])
        except Exception as e:
            print('    carrera: error', e)
            out['carrera'] = None
        out['trends'] = None
        if tr:
            try:
                out['trends'] = trends_ciudad(tr, out)
                print('    trends ok')
            except Exception as e:
                print('    trends: error', e)
        if out['trends'] is None:   # no perder la última serie buena
            prev = next((x for x in previo.get('ciudades', []) if x['id'] == ci['id']), {})
            out['trends'] = prev.get('trends')
            if out['trends']:
                out['trends']['viejo'] = True
        ciudades.append(out)

    res = {'generado': dt.datetime.now(BOG).isoformat(timespec='minutes'), 'dias': DIAS,
           'nota': base.get('nota'), 'fuentes': base['fuentes'], 'ciudades': ciudades}
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(res, ensure_ascii=False))
    print('→', SALIDA, f'{SALIDA.stat().st_size // 1024} KB')
    # Todas las notas de 30 días (el JSON publicado solo lleva 8 titulares por candidato).
    # Las lee tools/monitor-alcaldias/leer.py con el modelo local. No se sube.
    NOTAS.write_text(json.dumps({'generado': res['generado'], 'candidatos': notas}, ensure_ascii=False))
    if a.subir:
        subir(SALIDA)


S3_KEY = 'ricardoruiz.co/congreso-2026/output/monitor-alcaldias/monitor.json'
URL_PUBLICA = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/' + S3_KEY


def subir(ruta):
    """Comprimido (S3 no comprime solo) y verificado leyéndolo por la URL
    pública: un `aws s3 cp` que «funcionó» no garantiza que el navegador lo lea."""
    import gzip, subprocess, tempfile
    cuerpo = ruta.read_bytes()
    with tempfile.NamedTemporaryFile(suffix='.json.gz', delete=False) as t:
        t.write(gzip.compress(cuerpo, 9))
    subprocess.run(['aws', 's3', 'cp', t.name, 's3://elecciones-2026/' + S3_KEY,
                    '--content-type', 'application/json', '--content-encoding', 'gzip',
                    '--cache-control', 'public, max-age=300', '--only-show-errors'], check=True)
    Path(t.name).unlink()
    with urllib.request.urlopen(urllib.request.Request(URL_PUBLICA + '?v=' + str(time.time()), headers=UA), timeout=30) as r:
        raw = r.read()
        if r.headers.get('Content-Encoding') == 'gzip' or raw[:2] == b'\x1f\x8b':
            raw = gzip.decompress(raw)
    if raw != cuerpo:
        raise SystemExit('✗ lo subido no coincide con el archivo local')
    print('↑ subido y verificado:', URL_PUBLICA)


if __name__ == '__main__':
    sys.exit(main())
