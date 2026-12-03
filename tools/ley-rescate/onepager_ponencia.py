#!/usr/bin/env python3
"""
One-pager de la tributaria (Ley de Rescate), edición del 2-dic-2026: del texto radicado a la ponencia
mayoritaria para primer debate. Misma línea gráfica de onepager_mesa.py / onepager_caudal.py (Barlow,
etiqueta menta, grafito, logo C>UDAL negro).

    /opt/homebrew/bin/python3.14 tools/ley-rescate/onepager_ponencia.py
    → Bases de datos/ley-rescate/Onepager-Caudal-Tributaria-2026-12-02.pdf y .png

onepager_caudal.py (el molde) vive sin versionar en la copia principal del repo; si no está junto a este
archivo, se busca allá.

Fuente única: «Informe de ponencia positiva para primer debate…», versión del 02-12-2026 (586 pp.).
Justificación del pliego (sección III), texto propuesto (pp. 419-586) y acta de las reuniones de ponentes
(sección I.C). La columna «radicado» sale de museo-rescate/articulos.json (texto de la Gaceta 1717).
Los números de artículo de la ponencia son los del texto propuesto (152 artículos, renumerados).
UVT de 2026 = $52.374 para pasar a pesos.
"""
import os
import sys
from html import escape as e

AQUI = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists(os.path.join(AQUI, 'onepager_caudal.py')):
    sys.path.insert(0, os.path.join(os.path.expanduser('~'), 'ricardoruiz.co', 'tools', 'ley-rescate'))
import onepager_caudal as base                                   # noqa: E402

C = {
    'fecha': '2026-12-02',
    'corte': 'Corte: miércoles 2 de diciembre de 2026',
    'etiqueta': 'La tributaria en una página',
    'titulo': 'La ponencia saca el IVA a la canasta y entierra el patrimonio',
    'cursiva': 'y deja la renta de las empresas en 35%, con sobretasa',
    'lead': 'Los coordinadores y ponentes de las cuatro comisiones económicas radicaron la ponencia positiva para primer debate: '
            '152 artículos, frente a 106 del texto radicado. 46 quedan iguales, 52 cambian, 54 son nuevos y 8 salen. '
            'No trae un cálculo nuevo de cuánto recauda.',
    'ruta': [
        ('29 oct', 'Se radica', 'h'), ('13 nov', 'Ponentes', 'h'), ('23 nov', 'Audiencia', 'h'),
        ('25-26 nov', 'Otras ponencias', 'h'), ('26-27 nov', 'Cali y B/quilla', 'h'), ('2 dic', 'Ponencia', 'hoy'),
        ('2-4 dic', 'Primer debate', 'v'), ('16 dic', 'Cierre', 'v'), ('17-18 dic', 'Plenarias', 'v'),
    ],
    # (tema, radicado, ponencia, sello, texto del sello)
    'cambios': [
        ('IVA a la canasta', 'Frutas, verduras, café, azúcar, insumos del campo y prepagada al 19% desde 2028 (arts. 42, 45 y 46).',
         'Queda como hoy. Al 19% pasan solo celulares de menos de 22 UVT, computadores de menos de 50 UVT, paneles solares, '
         'artículos de gas y neveras. Bicis y motos eléctricas de hasta 500 UVT, exentas (arts. 47-52).', 'sale', 'Sale'),
        ('Devolución del IVA', 'Hasta 5,5 UVT al mes por persona pobre o vulnerable, desde 2028 (arts. 38-40).',
         'Eliminada. En su lugar, un piloto de «IVA Cero» de 12 meses para población pobre y vulnerable, '
         'que arranca a más tardar 18 meses después de la ley (art. 45).', 'sale', 'Sale'),
        ('Renta de empresas', 'Baja de 35% a 33% en 2027 y a 31% desde 2028; los bancos, 5 puntos más (art. 57).',
         'Se queda en 35%, más 5 puntos de 2027 a 2030 si la renta pasa de 38.000 UVT (unos $1.990 millones). '
         'Los bancos siguen con su sobretasa; no se suman (art. 75).', 'sube', 'Sube frente al radicado'),
        ('Patrimonio', 'Se cobra hasta 2030, desde 95.500 UVT (arts. 66-68).',
         'Se deroga desde 2027 (art. 152, num. 13).', 'sale', 'Sale'),
        ('Aportes de la empresa', 'SENA, ICBF y salud: 6% del sueldo entre 2 y 3 mínimos y 13,5% desde 3 (art. 20).',
         'Nada hasta 3 mínimos. Sobre lo que pase de 3: 15% salud, 6% ICBF y 4% SENA. Cooperativas, cajas y régimen especial, sin exoneración (art. 26).',
         'modera', 'Baja frente al radicado'),
        ('Salud del trabajador', '4% hasta 2 mínimos, 5,5% de 2 a 4 y hasta 8% en los sueldos altos (art. 21).',
         'Ocho escalones: 4% hasta 2 mínimos; 4,5%, 5%, 6%, 7%, 8% y 8,5%; 9% de 20 a 25 mínimos. '
         'Independientes, igual que el radicado: 12,5% a 15,5% (art. 27).', 'cambia', 'Más progresiva'),
        ('Licores y cigarrillos', 'Licor: $750 por grado + 35%. Cajetilla: $7.823 en 2027 y $11.200 desde 2028 (arts. 28 y 32).',
         'Licor: $560 por grado + 30%, más IVA general cedido a salud (arts. 36-37). Cajetilla: $9.500; '
         'vapeo, $2.000 por ml; entran nicotina oral y tabaco calentado (art. 41).', 'modera', 'Baja frente al radicado'),
        ('Cerveza y bebidas', 'Cerveza: $330 por grado + 10%, también la sin alcohol. Bebidas: por azúcar y por edulcorantes (arts. 33-36 y 56).',
         'Cerveza: 48% del precio, como hoy, + $40 por grado; la sin alcohol sale. Bebidas: solo azúcar añadido, '
         '$43 o $72 por 100 ml desde 4 g; nada por edulcorantes (arts. 43 y 67).', 'modera', 'Baja frente al radicado'),
        ('Boletas', 'Cine, conciertos, teatro y fútbol al 19% desde 2028 (art. 45).',
         'Solo las de más de 4 UVT (unos $209.000). Sale del IVA la consulta veterinaria de perros y gatos (art. 51).',
         'modera', 'Baja frente al radicado'),
    ],
    'cuenta': {
        'n': 'Sin cifra nueva', 'n_t': 'No actualiza el recaudo: dice que Hacienda analizó y aprobó las medidas.',
        'r': '$8–9,6 billones', 'r_t': 'al año que el CARF veía faltar sin IVA a la canasta (23 nov).',
        'tit': 'Lo que el Gobierno mostró a los ponentes, recaudo de 2027',
        'lineas': [
            ('Aportes de SENA, ICBF y salud', '$12,0 billones'),
            ('IVA sin canasta, agro ni prepagada', '$11,6 billones'),
            ('Impuesto a la cerveza', '$7,1 billones'),
            ('Cajas de compensación', '$2,9 billones'),
            ('Licores · bebidas endulzadas', '$2,0 · $1,8 billones'),
            ('Impuesto al patrimonio', '−$0,4 billones'),
        ],
        'ojo': 'El acta dice que «ninguno quedó cerrado»: no es el recaudo de la ponencia.',
    },
    'entra': {
        'n': '54 artículos nuevos', 't': 'Lo que no estaba en el texto radicado',
        'lineas': [
            ('Remesas del exterior', '3% de lo recibido'),
            ('Alojamiento por plataformas (INCAT)', '16% del precio'),
            ('Consumo a carros, barcos y gama alta', '8→10% y 16→18%'),
            ('Dividendos de personas', '10% sobre 300 UVT'),
            ('Arancel y tasa judicial', 'para descongestión'),
            ('Precio de gasolina y ACPM', 'hacia el internacional'),
            ('SOAT', 'sin descuentos'),
            ('Subsidio de cajas', 'solo hasta 2 mínimos'),
        ],
    },
    'lupa': [
        ('Dos umbrales para la exoneración', 'El art. 26 exonera los aportes hasta 3 mínimos; el art. 27, que cambia la Ley 100, dice 2 mínimos y 4% de 2 a 3.'),
        ('«Sesenta pesos ($40)»', 'La tarifa de la cerveza viene escrita con dos cifras distintas (art. 43). La justificación dice $40.'),
        ('El internet no cambia', 'Siguen exento el de estratos 1 y 2 y excluido el de estrato 3. Las compras de menos de US$200 sí pagan IVA (art. 152).'),
        ('Lo que dijo la audiencia', 'En Bogotá, el retiro del IVA a la canasta fue «el único punto sin oposición», según el propio informe.'),
    ],
    'fuentes': 'Fuente: informe de ponencia para primer debate, versión del 2-dic-2026 (justificación del pliego, texto propuesto y acta de ponentes); '
               'radicado: Gaceta 1717. Artículos de la ponencia con la numeración nueva. Pesos con la UVT de 2026. CARF: Pronunciamiento 20. '
               'Seguimiento: ricardoruiz.co/ley-de-rescate-avance.html',
}

CSS_EXTRA = """
@page { size:Letter; margin:8mm 11mm 6mm 0; background:#f7f7f7; }
h1 { font-size:20pt !important; margin:6px 0 4px !important; } .lead { margin-bottom:7px !important; }
table.ca { border-spacing:0 2.5px !important; }
table.ca td { padding:3.5px 7px !important; font-size:7.5pt !important; line-height:1.27 !important; }
table.ca td.q { width:13%; } table.ca td.a { width:36%; } table.ca td.n { width:51%; }
.sello { margin-top:0 !important; margin-left:3px; vertical-align:1px; }
.sello.sale { background:#78ffe8; } .sello.sube { background:#ffc176; } .sello.modera { background:#d7d7d7; } .sello.cambia { background:#fff; }
.cuenta h4 { margin:2px 0 2px; font-size:6.7pt; letter-spacing:1px; text-transform:uppercase; color:#78ffe8; }
.cuenta .lin p, .pon .lin p { margin:0; font-size:7.3pt; padding:2.2px 0; display:flex; justify-content:space-between; gap:8px; }
.cuenta .lin p { border-bottom:1px solid #575757; } .cuenta .lin p b { white-space:nowrap; color:#fff; }
.pon .lin p { border-bottom:1px solid #e2e2e2; } .pon .lin p b { white-space:nowrap; }
.lupa { display:flex; gap:6px; margin-bottom:6px; }
.lupa div { flex:1; background:#fff; padding:5px 7px 6px; border-top:3px solid #ffc176; }
.lupa b { display:block; font-size:7.6pt; line-height:1.2; margin-bottom:2px; }
.lupa span { display:block; font-size:7pt; color:#333; line-height:1.28; }
"""


def construir(c, logo):
    ruta = ''.join(f'<div class="{est}">{e(f)}<b>{e(t)}</b></div>' for f, t, est in c['ruta'])
    filas = ''.join(f'<tr><td class="q">{e(q)}</td><td class="a">{e(a)}</td>'
                    f'<td class="n">{e(n)} <span class="sello {s}">{e(st)}</span></td></tr>' for q, a, n, s, st in c['cambios'])
    k = c['cuenta']
    lin = ''.join(f'<p><span>{e(a)}</span><b>{e(b)}</b></p>' for a, b in k['lineas'])
    en = c['entra']
    lin2 = ''.join(f'<p><span>{e(a)}</span><b>{e(b)}</b></p>' for a, b in en['lineas'])
    lupa = ''.join(f'<div><b>{e(t)}</b><span>{e(x)}</span></div>' for t, x in c['lupa'])
    return f"""<html><head><meta charset="utf-8"><style>{base.fuentes_css()}{base.CSS}{CSS_EXTRA}</style></head><body>
<div class="top"><div class="tag"><i>‹</i>{e(c['etiqueta'])}<i>›</i></div><div class="der"><span class="corte">{e(c["corte"])}</span></div></div>
<div class="pad">
<h1>{e(c['titulo'])}… <em>{e(c['cursiva'])}</em></h1>
<p class="lead">{e(c['lead'])}</p>
<div class="sec">Dónde va · Ley de Rescate, PL 477 de 2026 Cámara (328 de 2026 Senado)</div>
<div class="ruta">{ruta}</div>
<div class="sec">Del texto radicado a la ponencia</div>
<table class="ca"><tr><th></th><th>Texto radicado · 29 oct</th><th class="ahora">Ponencia · 2 dic</th></tr>{filas}</table>
<div class="dos">
  <div class="cuenta"><div class="sec osc">La cuenta</div>
    <div class="big"><div><div class="n">{e(k['n'])}</div><div class="t">{e(k['n_t'])}</div></div><div><div class="n pos">{e(k['r'])}</div><div class="t">{e(k['r_t'])}</div></div></div>
    <h4>{e(k['tit'])}</h4>
    <div class="lin">{lin}</div>
    <div class="ojo" style="margin-bottom:0">{e(k['ojo'])}</div>
  </div>
  <div class="pon"><div class="sec">Lo que entra</div><div class="n">{e(en['n'])}</div><div class="t">{e(en['t'])}</div>
    <div class="lin">{lin2}</div>
  </div>
</div>
<div class="sec">Para leer con lupa</div>
<div class="lupa">{lupa}</div>
<div class="pie"><div class="fuentes">{e(c['fuentes'])}</div><img src="file://{e(logo)}"></div>
</div></body></html>"""


def main():
    os.makedirs(base.OUT_DIR, exist_ok=True)
    logo = base.logo_negro(os.path.join(base.OUT_DIR, 'caudal-logo-negro.png'))
    out = os.path.join(base.OUT_DIR, f'Onepager-Caudal-Tributaria-{C["fecha"]}.pdf')
    from weasyprint import HTML
    HTML(string=construir(C, logo), base_url=base.REPO).write_pdf(out)
    import pymupdf
    pdf = pymupdf.open(out)
    png = out[:-4] + '.png'
    pdf[0].get_pixmap(dpi=200).save(png)
    print(f'OK · {out} · {pdf.page_count} página(s) · {png}')


if __name__ == '__main__':
    main()
