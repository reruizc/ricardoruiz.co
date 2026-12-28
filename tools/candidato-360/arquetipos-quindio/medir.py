#!/usr/bin/env python3
"""Mide, puesto por puesto en los doce municipios del Quindío, las variables de
los arquetipos de voto.

    python3 tools/candidato-360/arquetipos-quindio/extraer.py
    python3 tools/candidato-360/arquetipos-quindio/medir.py

Unidad: el PUESTO de votación (no hay barrios con dato propio: un puesto recoge
el voto de varios). Salida: Bases de datos/arquetipos-quindio/puestos.csv.

Puestos chicos: 29 de los 123 tienen menos de 400 votantes y con tan pocos un
porcentaje salta por azar. Cada variable se ENCOGE hacia el promedio de los
puestos de su clase (rural o urbano) con un peso de K votos: a un puesto de
3.000 no lo mueve; a uno de 40 lo acerca a las demás veredas.
"""
import csv, json, math
from collections import defaultdict

import numpy as np

from comun import BD, DEP, DIR, MUNICIPIOS, RAW, ZONAS_FUERA, norm

ESP = {'996': 'blanco', '997': 'nulo', '998': 'sin_marcar', '999': 'sin_marcar'}
K = 100                 # votos de «peso previo» del encogimiento
CEPEDA, ESPRIELLA = '0026|001', '1003|002'     # segunda vuelta 2026
CLASE_VARS = ['part23', 'mov_local', 'partido', 'top3', 'perdido', 'conocidos', 'nec_alc', 'blanco_alc', 'perdido_alc',
              'aparte', 'derecha26', 'joven', 'mayor', 'mujeres', 'blanco_conc']
_RNG = np.random.default_rng(2027)


def especial(k):
    return ESP.get(k.split('|')[1])


def censo(anio, tipo):
    d = json.loads((BD / 'censos-registraduria' / f'{anio}_datos_censo-electoral-min.json').read_text())['data']
    return {f"{r['cod_mun']}-{r['zona']}-{r['cod_puesto']}": r for r in d if r['cod_depto'] == DEP and r['tipo_eleccion'] == tipo}


def disimilitud(votos, prop):
    """Qué tan aparte vota el puesto de su municipio, descontado el azar."""
    n = sum(votos.values())
    ks = list(prop)
    v, p = np.array([votos.get(k, 0) for k in ks], float), np.array([prop[k] for k in ks])
    d = .5 * np.abs(v / n - p).sum()
    azar = .5 * np.abs(_RNG.multinomial(n, p, size=300) / n - p).sum(axis=1).mean()
    return max(0.0, float(d - azar))


def main():
    q = json.loads((RAW / 'votos.json').read_text())
    conc, alc = q['ter2023']['v']['CONCEJO'], q['ter2023']['v']['ALCALDE']
    nom = q['ter2023']['n']
    p1, p2 = q['pres26_1v']['v']['PRESIDENTE'], q['pres26_2v']['v']['PRESIDENTE']
    c23, c26 = censo(2023, 'AUTORIDADES TERRITORIALES'), censo(2026, 'PRESIDENTE DE LA REPÚBLICA')
    # Quién fue candidato al mismo concejo en 2019 (por nombre: los números cambian).
    en19 = {(k.split('|')[1], norm(v)) for k, v in q['ter2019']['n'].items() if k.startswith('CONCEJO|') and k.split('|')[-1] not in ESP and k.split('|')[-1] != '0'}
    con_nombres = defaultdict(int)          # lista abierta = alguien sacó votos a su nombre
    for p, d in conc.items():
        for k, v in d.items():
            par, can = k.split('|')
            if can not in ESP and can != '0':
                con_nombres[p[:3], par] += v
    prop = {}
    for m in MUNICIPIOS:
        t = defaultdict(int)
        for p, d in alc.items():
            if p[:3] == m:
                for k, v in d.items():
                    if not especial(k):
                        t[k] += v
        s = sum(t.values())
        prop[m] = {k: v / s for k, v in t.items() if v}

    filas = []
    for p in sorted(conc):
        m, zona, _ = p.split('-')
        if zona in ZONAS_FUERA:
            continue
        c, a = conc[p], alc.get(p, {})
        ok = {k: v for k, v in c.items() if not especial(k)}
        aok = {k: v for k, v in a.items() if not especial(k)}
        cv, ct, av, at = sum(ok.values()), sum(c.values()), sum(aok.values()), sum(a.values())
        nombres = sorted((v for k, v in ok.items() if not k.endswith('|0')), reverse=True)
        logo = sum(v for k, v in ok.items() if k.endswith('|0'))
        cerrada = sum(v for k, v in ok.items() if k.endswith('|0') and not con_nombres[m, k.split('|')[0]])
        esp_a = defaultdict(int)
        for k, v in a.items():
            if especial(k):
                esp_a[especial(k)] += v
        r23, r26 = c23[p], c26.get(p)
        e, censo23 = r23['rango_etario'], r23['potencial_electoral']
        v1, v2 = sum(p1.get(p, {}).values()), p2.get(p, {})
        val2 = sum(v for k, v in v2.items() if especial(k) not in ('nulo', 'sin_marcar'))
        part23 = at / censo23
        filas.append({
            'puesto': DEP + p.replace('-', ''), 'nombre': r23['puesto_votacion'], 'mun': m, 'municipio': MUNICIPIOS[m], 'rural': int(zona == '99'),
            'censo23': censo23, 'votantes23': at, 'conc_val': cv,
            'part23': part23, 'part26': v1 / r26['potencial_electoral'] if r26 and v1 else None,
            'mov_local': part23 / (v1 / r26['potencial_electoral']) if r26 and v1 else None,
            'partido': logo / cv, 'cerrada': cerrada / cv, 'top1': nombres[0] / cv, 'top3': sum(nombres[:3]) / cv,
            'perdido': 1 - cv / ct, 'blanco_conc': c.get('0|996', 0) / ct,
            'conocidos': sum(v for k, v in ok.items() if not k.endswith('|0') and (m, norm(nom[f'CONCEJO|{m}|{k}'])) in en19) / cv,
            'nec_alc': 1 / sum((v / av) ** 2 for v in aok.values()), 'blanco_alc': esp_a['blanco'] / at,
            'perdido_alc': (esp_a['nulo'] + esp_a['sin_marcar']) / at,
            'aparte': disimilitud(aok, prop[m]) if len([x for x in conc if x[:3] == m and x[4:6] not in ZONAS_FUERA]) > 1 else 0.0,
            'derecha26': v2.get(ESPRIELLA, 0) / val2 if val2 else None, 'izquierda26': v2.get(CEPEDA, 0) / val2 if val2 else None,
            'joven': (e['18-20'] + e['21-25'] + e['26-30']) / censo23, 'mayor': e['mas de 60'] / censo23, 'mujeres': r23['sexo']['mujeres'] / censo23,
        })
    # Encogimiento hacia la clase (rural / urbano).
    for v in CLASE_VARS:
        for cl in (0, 1):
            g = [f for f in filas if f['rural'] == cl and f[v] is not None]
            media = sum(f[v] * f['votantes23'] for f in g) / sum(f['votantes23'] for f in g)
            for f in filas:
                if f['rural'] == cl:
                    n = f['votantes23']
                    f['m_' + v] = media if f[v] is None else (f[v] * n + media * K) / (n + K)
    with open(DIR / 'puestos.csv', 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(filas[0]))
        w.writeheader()
        for f in filas:
            w.writerow({k: (f'{x:.5f}' if isinstance(x, float) else x) for k, x in f.items()})
    print(len(filas), 'puestos ·', sum(f['votantes23'] for f in filas), 'votantes 2023 ·', sum(f['votantes23'] < 400 for f in filas), 'con menos de 400')


if __name__ == '__main__':
    main()
