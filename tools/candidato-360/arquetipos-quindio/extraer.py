#!/usr/bin/env python3
"""Saca del escrutinio lo que necesitan los arquetipos del Quindío.

    python3 tools/candidato-360/arquetipos-quindio/extraer.py      (~15 s)

Una sola pasada por cada GCS, solo el departamento 26. Deja en
Bases de datos/arquetipos-quindio/raw/votos.json:
  {eleccion: {'v': {corporación: {puesto: {'partido|candidato': votos}}},
              'n': {'corporación|municipio|partido|candidato': nombre},
              'p': {'corporación|partido': nombre del partido}}}
El puesto es 'municipio-zona-puesto' (códigos de la Registraduría). Los
nombres llevan el municipio en la llave: el mismo partido y número de
candidato son personas distintas en cada concejo.
"""
import csv, json, collections

from comun import BD, DEP, RAW as OUT

FUENTES = {
    'ter2023': 'FINAL SUBIDA GCS/GCS_2023TER.csv',
    'ter2019': 'FINAL SUBIDA GCS/GCS_2019TER.csv',
    'pres2022': 'FINAL SUBIDA GCS/GCS_2022PRES1V.csv',
    'pres26_1v': 'escrutinio-2026/GCS_2026PRES1V.csv',
    'pres26_2v': 'escrutinio-2026/GCS_2026PRES2V.csv',
}


def leer(ruta):
    votos = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(int)))
    nombres, partidos = {}, {}
    with open(ruta, encoding='utf-8-sig', newline='') as fh:
        ix = {c: i for i, c in enumerate(fh.readline().strip().split(';'))}
        for linea in fh:
            if f';{DEP};' not in linea:
                continue
            r = next(csv.reader([linea], delimiter=';'))
            if r[ix['COD_DDE']].strip().lstrip('0') != DEP:
                continue
            cor = r[ix['DES_COR']].strip()
            mme, zz = r[ix['COD_MME']].strip().zfill(3), r[ix['COD_ZZ']].strip().zfill(2)
            pp = r[ix['COD_PP']].strip().lstrip('0').zfill(2)
            par, can = r[ix['COD_PAR']].strip(), r[ix['COD_CAN']].strip()
            votos[cor][f'{mme}-{zz}-{pp}'][f'{par}|{can}'] += int(r[ix['NUM_VOT']])
            nombres[f'{cor}|{mme}|{par}|{can}'] = r[ix['DES_CAN']].strip()
            partidos[f'{cor}|{par}'] = r[ix['DES_PAR']].strip()
    return {'v': votos, 'n': nombres, 'p': partidos}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    out = {}
    for k, f in FUENTES.items():
        out[k] = leer(BD / f)
        print(k, {c: (len(x), sum(sum(d.values()) for d in x.values())) for c, x in out[k]['v'].items()})
    (OUT / 'votos.json').write_text(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
