"""Prueba de la regla del receso. Corre con: python3 tools/caudal/lambda/prueba_receso.py"""
import datetime as dt, sys
from pathlib import Path
H = Path(__file__).resolve().parent; sys.path[:0] = [str(H), str(H.parent), str(H.parent / 'importancia')]
import lambda_handler as L
D = dt.date.fromisoformat
for hoy, esp in (('2026-12-16', None), ('2026-12-19', None), ('2026-12-22', '2027-02-16'), ('2026-12-27', '2027-02-16'),
                 ('2027-02-15', '2027-02-16'), ('2027-02-16', None), ('2027-06-20', None), ('2027-06-21', '2027-07-20'),
                 ('2027-07-20', None), ('2030-02-20', '2030-03-16'), ('2030-03-16', None), ('2029-12-20', '2030-03-16')):
    v = L._congreso_vuelve(D(hoy)); assert (v and v.isoformat()) == esp, (hoy, v)
V = 'Ventana de incidencia abierta — preparar concepto para la Comisión Septima'
def caso(hoy):
    S = [{'id': 1, 'resultado': 'EN_TRAMITE', 'nivel': 'alto', 'accion': V},
         {'id': 2, 'resultado': 'EN_TRAMITE', 'nivel': 'alto', 'accion': 'Te aplica y está vivo: crea 2. ' + V},
         {'id': 3, 'resultado': 'LEY', 'nivel': 'medio', 'accion': 'x'}, {'id': 4, 'resultado': 'EN_TRAMITE', 'nivel': 'bajo', 'accion': V}]
    L._bajar_por_receso(S, D(hoy), lambda x: 'PENDIENTE ENVIAR A SANCIÓN' if x['id'] == 2 else 'PENDIENTE PONENCIA'); return S
a = caso('2026-12-27'); assert [x['nivel'] for x in a] == ['bajo', 'alto', 'medio', 'bajo']
assert [bool(x.get('nucleo')) for x in a] == [True, False, False, False]
assert a[0]['accion'] == 'El Congreso vuelve el 16 de febrero — preparar concepto para la Comisión Septima'
assert a[1]['accion'].startswith('Te aplica') and 'firma' in a[1]['accion'] and 'Ventana' not in a[1]['accion']
assert [x['nivel'] for x in caso('2027-02-05')] == ['medio', 'alto', 'medio', 'bajo']
assert [x['nivel'] for x in caso('2027-03-01')] == ['alto', 'alto', 'medio', 'bajo'] and caso('2027-03-01')[0]['accion'] == V
print('receso: todo bien')
