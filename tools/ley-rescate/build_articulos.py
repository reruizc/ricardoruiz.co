#!/usr/bin/env python3
"""Genera articulos.json: los artículos del texto vigente del PL 477 con su página, rótulo y tema.

  python3 tools/ley-rescate/build_articulos.py

Desde el 2-dic-2026 el texto vigente es el de la ponencia para primer debate (152 artículos). Sale de
ley-rescate-data/texto-articulos.json (build_texto_articulos.py, que ya resuelve los artículos que citan
artículos de otras leyes) y de temas.json. El del radicado quedó en articulos-radicado.json; la
correspondencia entre los dos textos está en mapa-radicado-ponencia.json.
"""
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
REPO = AQUI.parents[1]


def main():
    tx = json.loads((REPO / 'ley-rescate-data/texto-articulos.json').read_text())['arts']
    temas = json.loads((AQUI / 'temas.json').read_text())
    mapa = {a['n']: a for a in json.loads((AQUI / 'mapa-radicado-ponencia.json').read_text())['arts']}
    tema_de = {}
    for x in temas['temas']:
        for a in x['arts']:
            tema_de.setdefault(a, []).append(x['id'])
    out = [{'n': a['n'], 'pag': a['p'], 'r': (a['t'] or a['d'])[:150], 'temas': tema_de.get(a['n'], []),
            'antes': mapa[a['n']]['radicado'], 'cambio': mapa[a['n']]['tipo']} for a in tx]
    sin = [a['n'] for a in out if not a['temas']]
    assert set(sin) <= set(temas['sin_tema']), sin
    (AQUI / 'articulos.json').write_text(json.dumps(out, ensure_ascii=False, indent=0))
    print(len(out), 'artículos ·', sum(1 for a in out if a['temas']), 'con tema · sin tema:', sin)


if __name__ == '__main__':
    main()
