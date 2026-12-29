#!/usr/bin/env python3
"""Paso de un raw del pilar Regulatorio entre las dos máquinas: Mac → S3 → EC2.

(dic-2026) Hay fuentes que la EC2 no puede leer: el portal de Supersociedades no
le contesta a su IP y no tiene permiso para la llave de DeepSeek que usa el
registro de Supersalud. Las lee el Mac, que deja el raw en S3, y la EC2, que
consolida el pilar, lo toma de ahí.

  python3 tools/caudal/supers/paso_s3.py subir supersociedades.json [extra.json]
  python3 tools/caudal/supers/paso_s3.py bajar supersociedades.json

Ninguno de los dos pisa una copia buena con una recortada (<90%). `bajar` sale
con 75 si la lectura tiene más de 7 días: es que el Mac dejó de leer.
"""
import datetime
import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = REPO / 'Bases de datos' / 'leyes-senado' / 'supers' / 'raw'
BUCKET, PREFIJO = 'caudal-legislativo', 'raw/supers'
PISO = 0.9
DIAS_VIEJO = 7
RC_AVISO = 75


def _aws(*args):
    return subprocess.run(['aws', *args], capture_output=True, text=True, timeout=240)


def _url(nombre):
    return f's3://{BUCKET}/{PREFIJO}/{nombre}'


def _baja_tmp(nombre):
    """→ (temporal, existe). (None, False) = no está en S3; (None, True) = falló."""
    tmp = RAW / f'{nombre}.s3tmp'
    r = _aws('s3', 'cp', _url(nombre), str(tmp), '--only-show-errors')
    if r.returncode == 0:
        return tmp, True
    if '404' in r.stderr or 'Not Found' in r.stderr:
        return None, False
    print(f'  ! no se pudo bajar {nombre}: {r.stderr.strip()[:200]}', file=sys.stderr)
    return None, True


def _lee(path):
    """→ (filas, generado). El raw es una lista o un dict con `registros`."""
    d = json.loads(path.read_text(encoding='utf-8'))
    filas = d.get('registros') if isinstance(d, dict) else d
    if not isinstance(filas, list) or not all(isinstance(f, dict) for f in filas):
        raise ValueError(f'{path.name} no trae una lista de registros')
    return filas, (str(d.get('_generado') or '') if isinstance(d, dict) else '')


def _dias(fecha):
    try:
        return (datetime.date.today() - datetime.date.fromisoformat(fecha[:10])).days
    except ValueError:
        return None


def subir(nombre, extras=()):
    n = len(_lee(RAW / nombre)[0])
    tmp, existe = _baja_tmp(nombre)
    if tmp is None and existe:
        return 1                     # sin comparar no se pisa la copia compartida
    prev = 0
    if tmp:
        try:
            prev = len(_lee(tmp)[0])
        finally:
            tmp.unlink(missing_ok=True)
    if n < prev * PISO:
        print(f'  {n} registros contra {prev} en S3: no se sube')
        return 1
    for f in (nombre, *extras):
        if not (RAW / f).exists():
            continue
        r = _aws('s3', 'cp', str(RAW / f), _url(f), '--content-type',
                 'application/json', '--only-show-errors')
        if r.returncode != 0:
            print(f'  ! no subió {f}: {r.stderr.strip()[:200]}', file=sys.stderr)
            return 1
    print(f'  subido {nombre}: {n} registros (antes {prev})')
    return 0


def bajar(nombre):
    RAW.mkdir(parents=True, exist_ok=True)
    local = RAW / nombre
    tmp, _ = _baja_tmp(nombre)
    if tmp is None:
        print(f'  {nombre}: queda la copia local', file=sys.stderr)
        return 1
    try:
        filas, gen = _lee(tmp)
        previas, gen_local = _lee(local) if local.exists() else ([], '')
        if len(filas) < len(previas) * PISO:
            print(f'  {len(filas)} registros en S3 contra {len(previas)} locales: queda la local')
            return 1
        if gen >= gen_local:         # una lista no trae fecha: gana la de S3
            tmp.replace(local)
    finally:
        tmp.unlink(missing_ok=True)
    if not gen:                      # sin fecha adentro: la hora en que la subió el Mac
        r = _aws('s3api', 'head-object', '--bucket', BUCKET, '--key',
                 f'{PREFIJO}/{nombre}', '--query', 'LastModified', '--output', 'text')
        gen = r.stdout.strip() if r.returncode == 0 else ''
    print(f'  {nombre}: {len(filas)} registros · lectura del {gen or "?"}')
    dias = _dias(gen)
    if dias is not None and dias > DIAS_VIEJO:
        print(f'  ⚠ la lectura tiene {dias} días: revisar la etapa que lee en el Mac')
        return RC_AVISO
    return 0


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2 or a[0] not in ('subir', 'bajar'):
        sys.exit(__doc__)
    sys.exit(subir(a[1], a[2:]) if a[0] == 'subir' else bajar(a[1]))
