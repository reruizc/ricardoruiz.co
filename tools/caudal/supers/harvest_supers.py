#!/usr/bin/env python3
"""
Caudal · harvester de sanciones de superintendencias y entidades reguladoras
(módulo de Cauce — el "dapper interno").

Piloto vía 1 (Socrata / datos.gov.co): cada fuente publica sus sanciones como
un dataset JSON con API directa. Este script las baja, las normaliza a un
esquema común de sanción y consolida a JSONL + CSV, listo para que la Lambda
las indexe por tema/sector y el analista de Cauce las lea.

Las fuentes vía 2 (API interna del portal, ej. Superfinanciera vía harvest_sfc.py;
Supersalud/SIC/Supertransporte vía harvest_comunicados.py) y vía 3 (normograma/PDF,
ej. Supersociedades) quedan registradas en fuentes.json con su endpoint; se
implementan en harvesters hermanos reusando el mismo esquema y este consolidador.

Todo stdlib. curl por subprocess (mismo patrón que scrape_cne.py / harvest.py:
esquiva el TLS de python 3.14). Resumible: los raw ya bajados no se re-piden.

Uso:
  python3 tools/caudal/supers/harvest_supers.py list
  python3 tools/caudal/supers/harvest_supers.py fetch                 # todas las vía 1
  python3 tools/caudal/supers/harvest_supers.py fetch invima secop1-multas
  python3 tools/caudal/supers/harvest_supers.py fetch --desde 2024-01-01
  python3 tools/caudal/supers/harvest_supers.py normalize             # raw -> dist
  python3 tools/caudal/supers/harvest_supers.py test                  # smoke test
"""
import argparse
import csv
import datetime
import json
import subprocess
import sys
import time
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
FUENTES = json.loads((HERE / 'fuentes.json').read_text(encoding='utf-8'))
OUT = REPO / 'Bases de datos' / 'leyes-senado' / 'supers'
RAW = OUT / 'raw'
DIST = OUT / 'dist'

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/126.0 Safari/537.36')
PAGE = 50000  # tope SoQL por request

NORM_FIELDS = FUENTES['_schema_normalizado']
TIPOS_ACTO = set(FUENTES['_tipos_acto'])


def curl_json(url, timeout=60):
    """GET url y parsea JSON. Devuelve (data, error)."""
    cmd = ['/usr/bin/curl', '-s', '-A', UA, '--max-time', str(timeout), url]
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=timeout + 10)
    except subprocess.TimeoutExpired:
        return None, 'timeout'
    if r.returncode != 0:
        return None, f'curl rc={r.returncode}'
    try:
        return json.loads(r.stdout.decode('utf-8', errors='replace')), None
    except json.JSONDecodeError as e:
        return None, f'json: {e}'


def via1_sources(slugs=None):
    out = []
    for f in FUENTES['fuentes']:
        if f.get('via') != 1:
            continue
        if slugs and f['slug'] not in slugs:
            continue
        out.append(f)
    return out


def fetch_source(f, desde=None):
    """Baja un dataset Socrata paginando por $offset. Guarda raw JSON."""
    dom, rid = f['socrata_domain'], f['socrata_id']
    base = f'https://{dom}/resource/{rid}.json'
    where = ''
    if desde and f.get('fecha_col'):
        where = f"&$where={f['fecha_col']}>='{desde}T00:00:00'"
    rows, offset = [], 0
    while True:
        url = f"{base}?$limit={PAGE}&$offset={offset}&$order=:id{where}"
        data, err = curl_json(url)
        # Socrata contesta los errores con 200 y un dict ({"error": true, "message": …}).
        # El 23-dic-2026 la Junta de Contadores volvió privado su dataset: `rows.extend(dict)`
        # guardó las CLAVES como filas, pisó el raw bueno y tumbó `supers_consolida`, así que
        # el pilar entero dejó de publicarse cuatro días.
        if not err and not isinstance(data, list):
            err = f"respondió un error y no filas: {str((data or {}).get('message') if isinstance(data, dict) else data)[:160]}"
        if err:
            print(f"  ! {f['slug']}: {err} · se conserva la copia anterior", file=sys.stderr)
            return None
        if not data:
            break
        rows.extend(data)
        if len(data) < PAGE:
            break
        offset += PAGE
        time.sleep(0.2)
    RAW.mkdir(parents=True, exist_ok=True)
    destino = RAW / f"{f['slug']}.json"
    # Una cosecha completa que trae menos de la mitad que la anterior es una falla de la
    # fuente, no una depuración: se conserva lo que había.
    if not desde and destino.exists():
        try:
            previas = json.loads(destino.read_text(encoding='utf-8'))
            previas = sum(isinstance(r, dict) for r in previas) if isinstance(previas, list) else 0
        except json.JSONDecodeError:
            previas = 0
        if len(rows) < previas / 2:
            print(f"  ! {f['slug']}: trajo {len(rows)} filas donde había {previas} · "
                  "se conserva la copia anterior", file=sys.stderr)
            return None
    destino.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
    print(f"  ok {f['slug']:22s} {len(rows):>6d} filas")
    return rows


def normalize_row(f, row):
    """Aplica el mapeo de fuentes.json a una fila cruda -> esquema común."""
    m = f.get('map') or {}
    rec = {
        'fuente': f['slug'],
        'fuente_nombre': f['nombre'],
        'sector': f.get('sector', ''),
    }
    for nf in NORM_FIELDS:
        if nf in ('fuente', 'fuente_nombre', 'sector', '_raw'):
            continue
        src = m.get(nf)
        rec[nf] = row.get(src) if src else None
    # tipo_acto (reencuadre jul-2026): las fuentes cuyo dataset entero es de una
    # sola clase lo declaran en tipo_acto_default; supersalud-registro lo trae
    # POR FILA (lo clasifica el modelo leyendo el PDF) y ese gana.
    t = rec.get('tipo_acto')
    rec['tipo_acto'] = t if t in TIPOS_ACTO else f.get('tipo_acto_default', 'sancion')
    _corregir_fecha_futura(rec)
    rec['_raw'] = row
    return rec


# Fechas del FUTURO en la fuente (medido nov-2026 en SECOP II · it5q-hg94): la
# fila de M&C Construcciones dice fecha_evento 2026-12-17 y su propia resolución
# dice «SAF 597 DE 17-12-2025»; hay filas con 2027 y 2028. Como el pilar ordena
# por fecha, esas filas encabezaban «sanciones más recientes». Si la fecha es
# posterior a hoy se toma la que trae escrita la resolución; si no trae ninguna,
# queda sin fecha (al final de la lista) en vez de inventarla. La original se
# conserva en `_raw` y en `fecha_fuente`.
_MESES = {m: i for i, m in enumerate(
    'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(), 1)}
_MESES['setiembre'] = 9


def _fecha_en_texto(txt):
    import re as _re
    t = (txt or '').lower()
    cands = []
    for d, m, a in _re.findall(r'\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b', t):
        cands.append((int(a), int(m), int(d)))
    for d, mes, a in _re.findall(r'\b(\d{1,2})\s+de\s+([a-záéíóú]+)\s+(?:de|del)?\s*(20\d{2})', t):
        mes = mes.replace('dicimebre', 'diciembre')
        if mes in _MESES:
            cands.append((int(a), _MESES[mes], int(d)))
    out = []
    for a, m, d in cands:
        try:
            out.append(datetime.date(a, m, d))
        except ValueError:
            pass
    return out


def _corregir_fecha_futura(rec):
    f = str(rec.get('fecha_firmeza') or '')[:10]
    try:
        fd = datetime.date.fromisoformat(f)
    except ValueError:
        return
    hoy = datetime.date.today()
    if fd <= hoy + datetime.timedelta(days=1):
        return
    rec['fecha_fuente'] = rec.get('fecha_firmeza')
    validas = [x for x in _fecha_en_texto(f"{rec.get('resolucion') or ''} {rec.get('tipo_sancion') or ''}")
               if x <= hoy]
    if validas:
        rec['fecha_firmeza'] = max(validas).isoformat() + 'T00:00:00.000'
        rec['fecha_corregida'] = 'texto de la resolución'
    else:
        rec['fecha_firmeza'] = None
        rec['fecha_corregida'] = 'futura en la fuente, sin fecha en el texto'


def normalize_all():
    """Lee todos los raw/*.json y consolida a dist/ (JSONL + CSV)."""
    DIST.mkdir(parents=True, exist_ok=True)
    all_recs, per_fuente = [], {}
    for f in FUENTES['fuentes']:
        raw = RAW / f"{f['slug']}.json"
        if not raw.exists():
            continue
        rows = json.loads(raw.read_text(encoding='utf-8'))
        # Un raw puede venir como lista plana o como sobre con metadatos
        # (`{_fuente, _generado, registros:[...]}`, que es lo que emite
        # supersociedades). Sin esto el consolidado revienta con un
        # AttributeError opaco —'str' object has no attribute 'get'— al iterar
        # las CLAVES del dict en vez de sus filas. Se acepta cualquiera de los
        # dos envoltorios y se falla claro si no hay ninguno.
        if isinstance(rows, dict):
            for k in ('registros', 'items', 'rows', 'data'):
                if isinstance(rows.get(k), list):
                    rows = rows[k]
                    break
            else:
                raise SystemExit(
                    f"{f['slug']}: raw es un dict sin lista de filas reconocible "
                    f"(claves: {list(rows)[:8]}). Emite una lista o una clave "
                    f"'registros'.")
        if f.get('granularidad') == 'agregado' or not f.get('map'):
            per_fuente[f['slug']] = {'filas': len(rows), 'granularidad': f.get('granularidad'),
                                     'nota': 'agregado / sin mapeo — no entra al consolidado por entidad'}
            continue
        recs = [normalize_row(f, r) for r in rows]
        all_recs.extend(recs)
        tp = Counter(r.get('tipo_acto') or 'otro' for r in recs)
        per_fuente[f['slug']] = {'filas': len(recs), 'granularidad': 'entidad',
                                 'por_tipo_acto': dict(tp.most_common())}

    jsonl = DIST / 'sanciones.jsonl'
    with jsonl.open('w', encoding='utf-8') as fh:
        for r in all_recs:
            fh.write(json.dumps(r, ensure_ascii=False) + '\n')

    csv_cols = [c for c in NORM_FIELDS if c != '_raw']
    with (DIST / 'sanciones.csv').open('w', encoding='utf-8-sig', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=csv_cols, extrasaction='ignore')
        w.writeheader()
        for r in all_recs:
            w.writerow({k: r.get(k) for k in csv_cols})

    por_tipo = Counter(r.get('tipo_acto') or 'otro' for r in all_recs)
    stats = {
        'total_actos_entidad': len(all_recs),
        'total_sanciones_entidad': por_tipo.get('sancion', 0),
        'por_tipo_acto': dict(por_tipo.most_common()),
        'por_fuente': per_fuente,
        'campos': csv_cols,
    }
    (DIST / 'stats.json').write_text(
        json.dumps(stats, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"\nconsolidado: {len(all_recs)} actos (nivel entidad) -> {jsonl.relative_to(REPO)}")
    for slug, s in per_fuente.items():
        print(f"  {slug:22s} {s['filas']:>6d}  {s.get('granularidad','')}")
    print('\npor tipo de acto:')
    for t, n in por_tipo.most_common():
        print(f"  {t:24s} {n:>6d}")


def cmd_list():
    print(f"{'slug':22s} {'vía':3s} {'gran':9s} {'dif':6s}  fuente")
    print('-' * 78)
    for f in FUENTES['fuentes']:
        print(f"{f['slug']:22s} {str(f.get('via')):3s} "
              f"{f.get('granularidad',''):9s} {f.get('dificultad',''):6s}  {f['nombre']}")
    n1 = len(via1_sources())
    print(f"\nvía 1 (Socrata, listas para fetch): {n1}   ·   "
          f"vía 2/3 (registradas, pendientes): {len(FUENTES['fuentes'])-n1}")


def cmd_test():
    """Smoke test: baja 1 fila de cada fuente vía 1 y valida el mapeo."""
    ok = True
    for f in via1_sources():
        url = (f"https://{f['socrata_domain']}/resource/{f['socrata_id']}.json"
               f"?$limit=1")
        data, err = curl_json(url, timeout=30)
        if err or not data:
            print(f"  FALLA {f['slug']}: {err or 'sin filas'}")
            ok = False
            continue
        rec = normalize_row(f, data[0])
        mapped = sum(1 for k in ('sancionado', 'fecha_firmeza') if rec.get(k))
        flag = 'ok' if mapped else 'REVISAR MAPEO'
        print(f"  {flag:14s} {f['slug']:22s} sancionado={str(rec.get('sancionado'))[:40]!r}")
        if not mapped and f.get('granularidad') == 'entidad':
            ok = False
    print('\nTEST OK' if ok else '\nTEST con hallazgos — revisar mapeos arriba')
    return ok


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('list')
    fp = sub.add_parser('fetch')
    fp.add_argument('slugs', nargs='*')
    fp.add_argument('--desde', default=None, help='YYYY-MM-DD (filtra por fecha de firmeza)')
    sub.add_parser('normalize')
    sub.add_parser('test')
    a = ap.parse_args()

    if a.cmd == 'list':
        cmd_list()
    elif a.cmd == 'fetch':
        srcs = via1_sources(a.slugs or None)
        if not srcs:
            print('sin fuentes vía 1 que coincidan', file=sys.stderr)
            sys.exit(1)
        print(f"bajando {len(srcs)} fuente(s) vía 1...")
        for f in srcs:
            fetch_source(f, desde=a.desde)
        print("\nlisto. corre 'normalize' para consolidar.")
    elif a.cmd == 'normalize':
        normalize_all()
    elif a.cmd == 'test':
        sys.exit(0 if cmd_test() else 1)


if __name__ == '__main__':
    main()
