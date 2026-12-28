#!/usr/bin/env python3
"""Equivalencia de puestos de Armenia: código de 2019 → código de 2023-2026.

    python3 tools/candidato-360/arquetipos-quindio/puestos_2019.py

Armenia renumeró sus puestos entre 2022 y 2023: el 08-01 era el Coliseo del
SENA y hoy es el IE Ciudad Armenia. Los JSON del sitio anteriores a 2023 traen el
código de entonces con el nombre de hoy, así que ubican el voto en el colegio
equivocado. Se toma 2019; 2018 y 2022 usan la misma numeración. Se casa por el NOMBRE del censo electoral de cada año.
Los otros once municipios conservaron el código, y 2015 usa la numeración de
2019. Escribe candidato-360-data/puestos-2019-armenia.js.
"""
import gzip, json, urllib.request

from comun import BD, RAIZ, norm

A_MANO = {'IE TERESITA MONTES': 'IE TERESITA MONTES SD LUIS C GALAN S', 'ESCUELA DE ADMINISTRA EAM': 'ESC DE ADM Y MERCADOTECNIA EAM',
          'CENTRO ADMINISTRATIVO MUNICIPA': 'CENTRO ADMINISTRATIVO MUNICIPAL', 'SENA CENTRO AGROINDUTRIAL': 'SENA CENTRO AGROINDUSTRIAL',
          'IE INSTITUTO TECNICO INDUSTRIA': 'IE INSTITUTO TECNICO INDUSTRIAL', 'CENTRO MARCELINO CHAMPAGNAT': 'IE MARCELINO CHAMPAGNAT',
          'CDC LOS LIBERTADORES': 'IE GRAN COLOMBIA'}

MESAS_2023 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/alcaldia-2023/ALC2023-26-1-5125-13.json'


def censo(a):
    d = json.loads((BD / 'censos-registraduria' / f'{a}_datos_censo-electoral-min.json').read_text())['data']
    return {f"{r['zona']}{r['cod_puesto']}": norm(r['puesto_votacion']) for r in d if r['cod_depto'] == '26' and r['cod_mun'] == '001'}


def main():
    a, b = censo(2019), censo(2023)
    idx = {n: c for c, n in b.items()}
    mapa, sin = {}, []
    for c, n in sorted(a.items()):
        d = idx.get(A_MANO.get(n, n))
        if d:
            mapa[c] = d
        else:
            sin.append((c, n))
            mapa[c] = ''
    cambian = {c: d for c, d in mapa.items() if c != d}
    print(len(a), 'puestos en 2019 ·', len(cambian), 'con otro código o sin equivalente · sin equivalente:', sin)
    rep = [d for d in mapa.values() if d and list(mapa.values()).count(d) > 1]
    print('repetidos:', set(rep)); [print('  ', c, a[c], '=>', d, b.get(d)) for c, d in cambian.items()]
    # Comuna y nombre actuales, como los escribe el JSON mesa a mesa de 2023.
    r = urllib.request.urlopen(urllib.request.Request(MESAS_2023, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
    hoy = {m['zon'] + m['pue']: [m['com'], m['comNom'], m['pueNom']] for m in json.loads(gzip.decompress(r) if r[:2] == b'\x1f\x8b' else r)['mesas'] if m['mun'] == '001'}
    sal = {c: [d, *hoy[d]] if d else None for c, d in cambian.items()}
    (RAIZ / 'candidato-360-data' / 'puestos-2019-armenia.js').write_text(
        '/* Armenia renumeró sus puestos entre 2022 y 2023. Código anterior → [código actual, comuna, nombre de la comuna, puesto];\n'
        '   null = el puesto ya no existe. Lo arma tools/candidato-360/arquetipos-quindio/puestos_2019.py. */\n'
        f'window.C360PuestosArmenia2019={json.dumps(sal, ensure_ascii=False, separators=(",", ":"))};\n')


if __name__ == '__main__':
    main()
