#!/usr/bin/env python3
"""Arraigo de cada candidatura al Concejo de Cartagena 2023 → candidato-360-data/arraigo-concejo-cartagena-2023.json

La misma regla del estudio de Bogotá (las funciones `arraigo` y `d_esperada` se
IMPORTAN de arquetipos-bogota/medir.py, no se copian): cuánto de la votación se
aparta de la geografía de la propia lista, descontado el azar. Dos escalas: la
UCG (en vez de la localidad: Cartagena tiene 3 y no alcanzan) y el barrio.
Fuera las zonas 90 y 98. Se publica por slug, sin nombres.

Además emite `ciudad`: cómo se ganó el Concejo. Es lo que lee quien no tiene
votos propios, y NUNCA se le presenta como arraigo suyo.

    LC_ALL=C grep -a -F ";CONCEJO;2;MUNICIPAL;5;1;" "Bases de datos/FINAL SUBIDA GCS/GCS_2023TER.csv" > <FILAS>
    /opt/homebrew/bin/python3.14 tools/candidato-360/estrategia/build_arraigo_cartagena.py

⚠️ Con `awk` sin LC_ALL=C se perdió la mitad de las filas sin dar error: por eso la
   guarda de votos de abajo (331.201 votos por lista y persona).
"""
import collections, csv, importlib.util, json
from pathlib import Path
import numpy as np

RAIZ = Path(__file__).resolve().parents[3]
FILAS = RAIZ / 'Bases de datos/candidato-360/arraigo-cartagena/concejo-2023-cartagena.csv'   # GCS_2023TER.csv: COD_COR 4, depto 5, municipio 1
SALIDA = RAIZ / 'candidato-360-data/arraigo-concejo-cartagena-2023.json'
CURULES = 18                       # 19 menos la del Estatuto de la Oposición (Bejarano, segundo a la Alcaldía)
UMBRAL_FIGURA, UMBRAL_BARRIO = .75, 1.25      # los de candidato-360-estrategia.js
_s = importlib.util.spec_from_file_location('medir', RAIZ / 'tools/candidato-360/arquetipos-bogota/medir.py')
M = importlib.util.module_from_spec(_s); _s.loader.exec_module(M)


def main():
    pb = M.cargar_js(RAIZ / 'candidato-360-data/cartagena-puesto-barrio.js', 'x')
    ucg = json.loads((RAIZ / 'Bases de datos/output_hvp/cartagena-puesto-ucg.json').read_text())
    ucg = ucg.get('puestos', ucg)
    filas = [r for r in csv.reader(FILAS.open(encoding='utf-8', errors='replace'), delimiter=';')]
    V, nombres, partidos, fuera, total = collections.defaultdict(lambda: collections.Counter()), {}, {}, collections.Counter(), 0
    def de(p):
        b = pb.get(p) or {}; u = ucg.get(p); u = u.get('ucg') if isinstance(u, dict) else u
        return (str(u).zfill(2) if u not in (None, '') else b.get('comuna')), (f"{b['comuna']}|{b['barrio']}" if b.get('barrio') else None)
    for r in filas:
        zz, pp, par, can, v = r[8].zfill(2), r[9].zfill(2), r[11], r[13], int(r[15])
        if can in M.ESPECIALES: continue
        total += v; k = f'{par}|{can}'; partidos[par] = r[12]
        if can != '0': nombres[k] = r[14]
        if zz in M.ZONAS_FUERA: fuera['zonas 90 y 98'] += v; continue
        u, b = de(f'05001{zz}{pp}')
        if not u: fuera['puesto sin UCG'] += v
        if not b: fuera['puesto sin barrio'] += v
        V[k]['T'] += v
        if u: V[k][('u', u)] += v
        if b: V[k][('b', b)] += v
    esc = {}
    for e in 'ub':
        us = sorted({x[1] for c in V.values() for x in c if isinstance(x, tuple) and x[0] == e}); ix = {u: i for i, u in enumerate(us)}
        vc = {k: np.array([c[(e, u)] for u in us], float) for k, c in V.items()}
        vp = collections.defaultdict(lambda: np.zeros(len(us)))
        for k, x in vc.items(): vp[k.split('|')[0]] += x
        esc[e] = (vc, vp, len(us))
    cand = []
    for k in nombres:
        par, can = k.split('|'); o = {}
        for e in 'ub':
            vc, vp, _ = esc[e]; n = vc[k].sum() if k in vc else 0
            o[e] = M.arraigo(vc[k], n, vp[par] / vp[par].sum(), (e, par))[2] / n if n else 0
        if V[k]['T']: cand.append({'slug': f'CONC2023-5-1-{par}-{can}', 'par': par, 'votos': V[k]['T'], 'loc': float(o['u']), 'bar': float(o['b']), 'n': nombres[k]})
    assert total == 331201, f'votos {total}: la extracción está incompleta'
    ref = sum(c['votos'] * max(c['loc'], c['bar']) for c in cand) / sum(c['votos'] for c in cand)

    # Quién ganó: cifra repartidora con el umbral del 50 % del cuociente (art. 263), con la votación completa.
    lista = collections.Counter(); blanco = 0; pers = collections.Counter()
    for r in filas:
        if r[13] == '996': blanco += int(r[15])
        elif r[13] not in M.ESPECIALES:
            lista[r[11]] += int(r[15])
            if r[13] != '0': pers[(r[11], r[13])] += int(r[15])
    um = (sum(lista.values()) + blanco) / 19 / 2
    q = sorted(((v / d, p) for p, v in lista.items() if v >= um for d in range(1, 20)), reverse=True)[:CURULES]
    cur = collections.Counter(p for _, p in q)
    electos = {f'CONC2023-5-1-{p}-{c}' for p, n in cur.items() for c, _ in collections.Counter({c: v for (pp, c), v in pers.items() if pp == p}).most_common(n)}
    E = [c for c in cand if c['slug'] in electos]
    tipo = lambda c: (lambda r: 'figura' if r < UMBRAL_FIGURA else 'barrio' if r > UMBRAL_BARRIO else 'mixto')(max(c['loc'], c['bar']) / ref)
    t = collections.Counter(tipo(c) for c in E); med = float(np.median([max(c['loc'], c['bar']) for c in E]))
    grandes = [c for c in cand if c['votos'] >= 2000 and c['slug'] not in electos]
    datos = {'v': '2026-12-22', 'ciudad_nombre': 'Cartagena', 'escalas': ['UCG', 'barrio'],
             'que': 'Arraigo de cada candidatura al Concejo de Cartagena 2023: [UCG, barrio], la parte de su votación que se aparta de la geografía de su propia lista descontado el azar. Se usa la mayor de las dos.',
             'fuente': 'tools/candidato-360/estrategia/build_arraigo_cartagena.py sobre resultados del Concejo 2023 (Registraduría); fuera las zonas 90 y 98.',
             'referencia': round(ref, 4), 'ciudad': {'electos': len(E), 'mediana_electos': round(med, 4), **{k: t[k] for k in ('barrio', 'mixto', 'figura')}},
             'slugs': {c['slug']: [round(c['loc'], 3), round(c['bar'], 3)] for c in sorted(cand, key=lambda c: c['slug'])}}
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{len(cand)} candidaturas · votos {total:,} · fuera {dict(fuera)} · unidades {esc["u"][2]} UCG, {esc["b"][2]} barrios · referencia {ref:.1%} · curules {dict(cur)}')
    print('electos', datos['ciudad'], '| no electos ≥2.000 votos, mediana', round(float(np.median([max(c['loc'], c['bar']) for c in grandes])), 3), len(grandes))
    for c in sorted(E, key=lambda c: -c['votos']): print(f"  {c['votos']:>6} {c['n'][:36]:36} UCG {c['loc']:.1%} barrio {c['bar']:.1%} {tipo(c)}")


if __name__ == '__main__': main()
