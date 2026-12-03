#!/usr/bin/env python3
"""Recibo por decil de la ponencia para primer debate (2-dic-2026), con la misma microsimulación del radicado.

    /opt/homebrew/bin/python3.14 tools/ley-rescate/microsim_ponencia.py          → imprime y escribe
                                                                                   analisis.json → propia_ponencia

Reusa tools/reforma-tributaria/microsim.py (vive sin versionar en la copia principal del repo, con la ENPH 2016-17 en
Bases de datos/reforma-tributaria/enph/). Se ejecuta su parte de cálculo, sin escribir sus salidas, y se agrega una
versión «ponencia». analisis.json → propia sigue siendo la del texto radicado (la usa ley-de-rescate-analisis.html).

La ponencia no trae cálculo de recaudo, así que cada línea se dimensiona así (todo en % del PIB, como la Tabla 14):
  · IVA: la canasta queda como hoy y no hay devolución (el «IVA Cero» es un piloto de 12 meses sin reglas ni monto).
    Directo con la encuesta: boletas de más de 4 UVT al 19% (BOLETA_CARA del gasto en boletas). Lo que la encuesta
    no ve (equipos baratos, paneles solares, gas, neveras, compras de menos de US$200) toma el mismo 15% del «resto»
    del radicado que usa la versión B, y la mitad de lo digital (el internet de estratos 1-3 no cambia).
  · Licores, cigarrillos, bebidas y combustibles: 85% del radicado. Es la razón entre lo que Hacienda mostró a los
    ponentes para 2027 (cerveza, licores y bebidas: $10,9 billones; acta, «ninguno quedó cerrado») y el 0,68% del PIB
    del radicado (≈ $12,7 billones). Supuesto, no cálculo.
  · Aportes de la empresa (art. 26): 25% sobre lo que pase de 3 mínimos, contra 6% del sueldo de 2 a 3 y 13,5% desde 3
    en el radicado. Se escala el 0,45% del PIB del radicado por la razón de las dos fórmulas en la encuesta.
  · Salud del trabajador (art. 27): tabla de ocho escalones. Igual: se escala el 0,24% por la razón de las fórmulas.
  · Cajas, renta de personas, sobretasa financiera, RUGE y evasión: como el radicado.
  · Renta de empresas: 0 (se queda en 35%; el radicado la bajaba). La sobretasa de 5 puntos a las grandes no se
    cuantifica: la ponencia no da cifra. Patrimonio: se deroga, como pesaba poco queda el −0,02 del radicado.
"""
import collections
import json
import pathlib
import sys

AQUI = pathlib.Path(__file__).resolve().parent
REPO = AQUI.parents[1]
PRINCIPAL = pathlib.Path.home() / 'ricardoruiz.co'
MS = next(p for p in (REPO / 'tools/reforma-tributaria/microsim.py', PRINCIPAL / 'tools/reforma-tributaria/microsim.py') if p.exists())

BOLETA_CARA = 0.3        # parte del gasto en boletas que es de más de 4 UVT (unos $209.000 de 2026)
F_SALUDABLES = 0.85
F_RESTO = 0.15

# ── Correr la parte de cálculo de microsim.py (hasta antes de sus salidas) en este espacio de nombres.
src = MS.read_text()
src = src[:src.index('VERS = (')]
ns = {'__file__': str(MS), '__name__': 'microsim_ponencia'}
exec(compile(src, str(MS), 'exec'), ns)
H, REP, SUP, a_encuesta, val, agrega = ns['H'], ns['REP'], ns['SUP'], ns['a_encuesta'], ns['val'], ns['agrega']
smm = SUP['smmlv_2017']

# IVA directo de la ponencia: solo boletas caras.
items = ns['items']
dIVA_p = collections.Counter()
for k, code, compra, lug, a, b, t in items:
    if not compra or k not in H: continue
    reg, t0 = ns['regimen'](code)
    if reg == 'cine_eventos':
        dIVA_p[k] += b / (1 + t0) * (0.19 - t0) * ns['factor_lugar'](lug, False) * BOLETA_CARA

# Fórmulas de nómina: radicado contra ponencia, sumadas en la encuesta (sueldos formales).
def tot(f): return sum(H[k]['f'] * sum(f(x) for x in H[k]['p']['w_formal']) for k in H)
nom_rad = lambda x: .06 * x if 2 * smm <= x < 3 * smm else .135 * x if x >= 3 * smm else 0.0
nom_pon = lambda x: .25 * max(0.0, x - 3 * smm)
ESC_P = [(2, 0), (3, .005), (4, .01), (5, .02), (10, .03), (15, .04), (20, .045), (1e9, .05)]
cot_rad = lambda x: 0.0 if x < 2 * smm else (.015 if x < 4 * smm else .025 if x < 10 * smm else .04) * x
cot_pon = lambda x: next(r for tope, r in ESC_P if x <= tope * smm) * x
r_nom, r_cot = tot(nom_pon) / tot(nom_rad), tot(cot_pon) / tot(cot_rad)
REP['nomina_pon'] = ns['repartir'](lambda hh: sum(nom_pon(x) for x in hh['p']['w_formal']))
REP['nomina_pon'] = {k: .5 * REP['nomina_pon'][k] + .5 * REP['capital'][k] for k in H}
REP['cot_pon'] = ns['repartir'](lambda hh: sum(cot_pon(x) for x in hh['p']['w_formal']))

dig = a_encuesta(0.32 * (1.06 / 1.16))
def componentes_ponencia():
    out = {}
    for k, hh in H.items():
        c = collections.Counter()
        L = lambda pct, rep: a_encuesta(pct) * rep[k] if pct else 0.0
        c['iva_mayor'] = dIVA_p[k] + F_RESTO * ns['resto_ley'] / 12 * REP['gravado'][k] + .5 * dig * REP['digital'][k]
        c['efectiva'] = 0.0
        c['saludables'] = L(val('saludables', 'ley') * F_SALUDABLES, REP['saludables'])
        c['nomina'] = L(val('exoneracion', 'ley') * r_nom, REP['nomina_pon'])
        c['cotizaciones'] = L(val('cotizaciones', 'ley') * r_cot, REP['cot_pon'])
        c['ccf'] = L(val('ccf', 'ley'), REP['ccf'])
        c['renta_pn'] = a_encuesta(val('renta_pn', 'ley') * .56) * REP['umbral'][k] + a_encuesta(val('renta_pn', 'ley') * .44) * REP['top_lab'][k]
        c['capital'] = L(val('sobretasa_fin', 'ley'), REP['empresa']) + L(val('patrimonio', 'ley'), REP['capital']) + L(val('ruge', 'ley'), REP['capital'])
        c['evasion'] = L(val('evasion', 'ley'), REP['evasion'])
        c['neto'] = sum(c.values())
        out[k] = c
    return out


def main():
    comp = componentes_ponencia()
    G, I = agrega(comp, ns['DEC_GAS']), agrega(comp, ns['DEC_ING'])
    lg = ns['componentes']('ley'); Gl = agrega(lg, ns['DEC_GAS'])
    s = lambda R, c: [round(-R[d][c]['pct_gasto'], 2) for d in range(1, 11)]
    sI = lambda R, c: [round(-R[d][c]['pct_ingreso'], 2) for d in range(1, 11)]
    suma = lambda R, cs: [round(-sum(R[d][c]['pct_gasto'] for c in cs), 2) for d in range(1, 11)]
    print('control radicado neto (debe ser analisis.propia.neto):', s(Gl, 'neto'))
    print(f'razón nómina {r_nom:.3f} · razón cotización {r_cot:.3f}')
    pr = {
        'fuente': 'Cálculo propio con la ENPH 2016-17 del DANE (87.201 hogares) y el texto de la ponencia para primer debate (2-dic-2026). '
                  'Deciles de gasto per cápita (personas); % del gasto del hogar; positivo = gana.',
        'supuesto': 'La ponencia no trae cálculo de recaudo. Licores, cigarrillos, cerveza y bebidas: 85% del efecto del radicado, '
                    'según lo que Hacienda mostró a los ponentes para 2027 (no cerrado). Boletas: 30% del gasto es de más de 4 UVT. '
                    'Aportes y salud: el radicado escalado por las fórmulas nuevas. La sobretasa de 5 puntos a las grandes empresas no se cuantifica.',
        'neto': s(G, 'neto'), 'iva': s(G, 'iva_mayor'), 'saludables': s(G, 'saludables'),
        'componentes': {
            'IVA (boletas caras, equipos baratos y otros)': s(G, 'iva_mayor'),
            'Licores, cigarrillos, cerveza, bebidas y combustibles': s(G, 'saludables'),
            'Renta de personas y control a la evasión': suma(G, ('renta_pn', 'evasion')),
            'Salud, aportes de nómina y cajas': suma(G, ('nomina', 'cotizaciones', 'ccf')),
            'Empresas y patrimonio': s(G, 'capital'),
        },
        'neto_ingreso': sI(I, 'neto'),
        'radicado_neto': s(Gl, 'neto'),
        'parametros': {'boleta_cara': BOLETA_CARA, 'f_saludables': F_SALUDABLES, 'f_resto_iva': F_RESTO,
                       'razon_nomina': round(r_nom, 3), 'razon_cotizacion': round(r_cot, 3)},
    }
    for k, v in pr.items():
        if isinstance(v, list): print(f'{k:14s}', ' '.join(f'{x:+5.2f}' for x in v))
    for k, v in pr['componentes'].items(): print(f'  {k[:40]:40s}', ' '.join(f'{x:+5.2f}' for x in v))
    if '--no-escribir' in sys.argv: return
    f = AQUI / 'analisis.json'
    a = json.loads(f.read_text())
    pr['deciles_gasto'] = a['propia']['deciles_gasto']
    a['propia_ponencia'] = pr
    f.write_text(json.dumps(a, ensure_ascii=False, indent=1))
    print('→ analisis.json · propia_ponencia')


if __name__ == '__main__':
    main()
