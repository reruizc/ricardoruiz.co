#!/usr/bin/env python3
"""Agrupa los puestos del Quindío por cómo votan, una vez por corporación.

    python3 tools/candidato-360/arquetipos-quindio/arquetipos.py     (~20 s)

Mismo método de Bogotá (k-medias, firma escrita a mano para nombrar, mezcla por
distancia y confianza por re-muestreo) con tres diferencias:
  · la tipología es DEPARTAMENTAL: con uno a quince puestos por municipio no
    hay tipología municipal posible, y compararse con los vecinos es lo útil;
  · cada puesto pesa la raíz de sus votantes, para que treinta veredas de cien
    votos no manden sobre la ciudad;
  · las variables ya vienen encogidas hacia su clase (medir.py) y los
    extremos se recortan a ±3 desviaciones.
"""
import csv, json, sys
from pathlib import Path

import numpy as np
from scipy.optimize import linear_sum_assignment
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

from comun import DIR

SEMILLA, R_BOOT = 2027, 200
CORP = {
    'concejo': {'k': 6, 'vars': ['part23', 'mov_local', 'partido', 'top3', 'perdido'], 'firmas': {
        'pueblo':   {'part23': 1.1, 'mov_local': 1.5, 'partido': -1.1, 'perdido': -1.3},
        'vereda':   {'top3': 2.6},
        'opinion':  {'part23': .6, 'mov_local': -1, 'partido': 1},
        'perdido':  {'part23': -.4, 'partido': .7, 'perdido': 1.2},
        'ausente':  {'part23': -1.8, 'mov_local': -1, 'top3': -1},
        'conocida': {}}},
    'alcaldia': {'k': 6, 'vars': ['part23', 'mov_local', 'nec_alc', 'blanco_alc', 'derecha26'], 'firmas': {
        'propio':     {'part23': 1.4, 'mov_local': 2, 'blanco_alc': -1.3},
        'bandos':     {'part23': .6, 'mov_local': .7, 'nec_alc': -1.9, 'blanco_alc': -1.1, 'derecha26': 1.1},
        'exigente':   {'part23': .4, 'mov_local': -1, 'blanco_alc': .5, 'derecha26': 1.2},
        'rumbo':      {'mov_local': .6, 'blanco_alc': -1, 'derecha26': -1},
        'cerrada':    {'part23': -1.8, 'mov_local': -1, 'nec_alc': .8, 'blanco_alc': .8},
        'repartida':  {'nec_alc': .7, 'blanco_alc': .7, 'mov_local': -.4, 'derecha26': -.4}}},
}
LOG = {'top3'}      # muy sesgada: 10% en la ciudad, 50% en la vereda


def nombrar(centros, vars_, firmas):
    slugs = list(firmas)
    M = np.zeros((len(centros), len(slugs)))
    for j, s in enumerate(slugs):
        w = np.array([firmas[s].get(v, 0.0) for v in vars_])
        for i, c in enumerate(centros):
            M[i, j] = (c @ w) / (np.linalg.norm(c) * np.linalg.norm(w) + 1e-9) if w.any() else -np.linalg.norm(c) / 3
    f, c = linear_sum_assignment(-M)
    return {int(i): (slugs[j], round(float(M[i, j]), 2)) for i, j in zip(f, c)}


def main():
    filas = list(csv.DictReader(open(DIR / 'puestos.csv')))
    votos = np.array([float(f['votantes23']) for f in filas])
    W = np.sqrt(votos)
    out = {'corporaciones': {}, 'puestos': {f['puesto']: {} for f in filas}}
    for corp, cfg in CORP.items():
        X = np.array([[np.log(float(f['m_' + v])) if v in LOG else float(f['m_' + v]) for v in cfg['vars']] for f in filas])
        mu = np.average(X, axis=0, weights=W)
        sd = np.sqrt(np.average((X - mu) ** 2, axis=0, weights=W))
        Z = np.clip((X - mu) / sd, -3, 3)
        k = cfg['k']
        km = KMeans(k, n_init=200, random_state=SEMILLA).fit(Z, sample_weight=W)
        C, lab = km.cluster_centers_, km.labels_
        nom = nombrar(C, cfg['vars'], cfg['firmas'])
        d2 = ((Z[:, None] - C[None]) ** 2).sum(axis=2)
        T = float(np.median(d2[np.arange(len(Z)), lab]))
        mez = np.exp(-(d2 - d2.min(axis=1, keepdims=True)) / T)
        mez /= mez.sum(axis=1, keepdims=True)
        rng, igual = np.random.default_rng(SEMILLA), np.zeros(len(Z))
        for _ in range(R_BOOT):
            i = rng.integers(0, len(Z), len(Z))
            kb = KMeans(k, n_init=8, random_state=int(rng.integers(1e9))).fit(Z[i], sample_weight=W[i])
            r, c = linear_sum_assignment(((kb.cluster_centers_[:, None] - C[None]) ** 2).sum(axis=2))
            m = dict(zip(r, c))
            igual += np.array([m[x] for x in kb.predict(Z)]) == lab
        conf = igual / R_BOOT
        arq = {}
        for i in range(k):
            g = lab == i
            arq[nom[i][0]] = {'puestos': int(g.sum()), 'votantes': int(votos[g].sum()), 'ajuste_firma': nom[i][1],
                              'z': dict(zip(cfg['vars'], C[i].round(2).tolist()))}
        for j, f in enumerate(filas):
            out['puestos'][f['puesto']][corp] = {'d': nom[int(lab[j])][0], 'k': round(float(conf[j]), 2),
                                                 'm': {nom[i][0]: round(float(mez[j, i]), 3) for i in range(k)}}
        meta = {'k': k, 'vars': cfg['vars'], 'silueta': round(float(silhouette_score(Z, lab)), 3), 'puestos': len(filas),
                'nitidos': int((conf >= .8).sum()), 'frontera': int((conf < .6).sum())}
        out['corporaciones'][corp] = {'meta': meta, 'arquetipos': arq}
        print(corp, {x: meta[x] for x in ('silueta', 'nitidos', 'frontera')})
        for s, a in sorted(arq.items(), key=lambda x: -x[1]['votantes']):
            print(f"   {s:10} {a['puestos']:3} puestos {a['votantes']:>7} votantes  firma {a['ajuste_firma']}")
    (DIR / 'tipologia.json').write_text(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
