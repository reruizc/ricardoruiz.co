#!/usr/bin/env python3
"""
One pager de Caudal: lo que se votó de la Ley de Rescate en las plenarias del 17-dic-2026 (primer día de extras).
Molde: onepager_votado.py (16-dic).

    /opt/homebrew/bin/python3.14 tools/ley-rescate/onepager_votado_17.py
    → Bases de datos/ley-rescate/Onepager-Caudal-Votado-2026-12-17.pdf y .png

Fuentes: transcripción propia (whisper large-v3) de las dos sesiones del Canal Congreso y su resumen por hora
(Bases de datos/audiencias/plenarias-2026-12-17-resumen-por-hora.md). Votos: anuncio de la Secretaría (electrónicos
+ manuales). Horas: reloj de la sesión. Contenido de los cambios: lectura de las proposiciones avaladas en el recinto,
cotejada con la prensa del 18-dic (El Tiempo, Portafolio) donde se pudo.
"""
import os
import sys
from html import escape as e

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import onepager_caudal as base                                   # noqa: E402
from onepager_plenarias import CSS_EXTRA                         # noqa: E402
from onepager_votado import CSS_VOTADO, tabla                    # noqa: E402

RUTA = [('29 oct', 'Se radica', 'h'), ('3-4 dic', '1.er debate', 'h'), ('15 dic', 'Plenarias', 'h'), ('16 dic', 'Ponencias', 'h'),
        ('17 dic', 'Articulado', 'hoy'), ('18-21 dic', 'Extras', 'v'), ('Al final', 'Conciliación', 'v'), ('Después', 'Sanción', 'v')]

C = {
    'etiqueta': 'La tributaria en una página · Lo que ya se votó',
    'corte': 'Plenarias del jueves 17 de diciembre de 2026 · cierre: Cámara 11:44 p. m., Senado 11:55 p. m.',
    'titulo': 'El Senado votó casi toda la reforma',
    'cursiva': 'y la Cámara va por la mitad',
    'lead': 'En el primer día de extras el Senado votó 159 de los 161 artículos y 17 artículos nuevos con aval del Gobierno, en bloques: '
            'el no tributario 56 a 25, el tributario 50 a 34 y el de energía y salud 40 a 18. Le faltan las derogatorias (161) y los nuevos sin aval. '
            'La Cámara aprobó los bloques de seguridad social, IVA y consumo, y territorial; aplazó la salud y le quedan combustibles, energía y renta.',
    'camara': [('Bloque 2 (arts. 29, 30, 33-36)', '107', '44', 'Aprobado', '2:20'),
               ('Eliminaciones no avaladas (15)', '40', '88', 'Negadas', '7:11'),
               ('Eliminar arts. 41, 42 y 43 (tabaco)', '84', '48', 'Aprobada', '7:22'),
               ('Art. 44, proposición Juvinao', '138', '9', 'Aprobada', '8:17'),
               ('Art. 54, turismo al 5% (Bedoya)', '117', '14', 'Aprobada', '8:31'),
               ('Art. 55, tiquetes a frontera', '122', '5', 'Aprobada', '8:45'),
               ('Resto del bloque 3, con avaladas', '86', '37', 'Aprobado', '9:32'),
               ('Bloque 6, territorial y FONPET', '—', '—', 'Aprobado', '11:03'),
               ('Art. 31 salud · bloques 4, 5, 7 y 8', '—', '—', 'Pendiente', '')],
    'senado': [('Bloque no tributario (47 arts.)', '56', '25', 'Aprobado', '2:08'),
               ('Bloque tributario (32 arts.)', '50', '34', 'Aprobado', '5:20'),
               ('Eliminar 32 arts. (oposición)', '35', '52', 'Negadas', '5:34'),
               ('Votar aparte arts. 76 y 77', '28', '46', 'Negada', '9:32'),
               ('Bloque energía, salud, renta (28)', '40', '18', 'Aprobado', '9:59'),
               ('Arts. 2, 16, 17 y 147', '57', '3', 'Aprobados', '10:06'),
               ('Art. 7, facultades', '60', '27', 'Aprobado', '10:54'),
               ('17 artículos nuevos con aval', '54', '6', 'Aprobados', '11:53'),
               ('Art. 161 y nuevos sin aval', '—', '—', 'Pendiente', '')],
    'aprobados': [('Salud · art. 31', 'Cotización del empleado: 4% hasta 3 mínimos, 4,5% de 3 a 4, 5,5% de 4 a 10, 6% de 10 a 20 y 6,5% de 20 a 25. Independientes, de 12,5% a 14%. No aplica a la Fuerza Pública. En la Cámara está aplazado.'),
                  ('Energía · arts. 76-77', 'Contribución de $25,25 por kWh (la ponencia traía $29) desde el 1-jul-2027, hasta pagar los créditos del sector; entra al esquema de subsidios de estratos 1, 2 y 3. Con 150 kWh, unos $3.790 al mes sin subsidio. Prioridad: el Caribe.'),
                  ('Tabaco · art. 44 y nuevo', 'Cajetilla a $6.500 desde mayo de 2027, $7.500 en 2028 y $9.500 en 2029; ad valorem de 12% a cigarrillos y 20% a vapeadores. La Cámara aprobó otro texto (Juvinao).'),
                  ('Licores y cerveza · 40, 45-47', 'Licores: IVA de 5% cuatro meses y luego 19%. Cerveza: $40 por grado, indexado; las cervecerías independientes (hasta 50.000 hl) solo pagan el ad valorem.'),
                  ('Renta · arts. 59-65', 'Tabla nueva desde 720 UVT al 9%; la Fuerza Pública conserva la tabla y la retención de hoy. Un artículo nuevo baja la deducción por dependientes de 72 a 36 UVT.'),
                  ('Nuevos con aval', 'IVA de 5% a nube y software desde 2028 · viche sin IVA con $100 por grado y 15% ad valorem · reposición sin IVA de buses y camiones · tope de 10% al pronto pago del impuesto vehicular.'),
                  ('Art. 7', 'Facultades para suprimir y fusionar entidades, con una comisión de 2 senadores y 2 representantes que recibe informes semestrales hasta 2030.')],
    'cayo': 'Ya no están: el SOAT (eliminado en las dos cámaras el 16-dic) y, en el Senado, los combustibles y el ACPM, las cajas de compensación y parte del tabaco (arts. 41-43, que la Cámara también eliminó el 17).',
    'lupa': [
        ('Energía, la más disputada', 'El Pacto y senadores del Caribe, Nariño y Huila pidieron votar aparte el 76 y el 77; se negó 46 a 28. Barguil le dio al Gobierno hasta febrero para una salida de fondo.'),
        ('Tres derrotas del ponente', 'En la Cámara pasaron tres proposiciones sin aval y con el voto no de Cuenca: tabaco (Juvinao), turismo al 5% (Bedoya) y tiquetes a frontera.'),
        ('Votos que nadie marcó', 'Bastidas denunció votos registrados sin que el congresista votara. La Cámara publicó 322.516 ataques cibernéticos en seis horas; la ingeniera dijo que el sistema funcionaba.'),
        ('Lo que tendrá que conciliarse', 'Tabaco (por etapas en el Senado, texto Juvinao en la Cámara), turismo, salud y los 17 artículos nuevos, que hoy solo están en el texto del Senado.'),
    ],
    'dijeron': [
        ('Juan Espinal', 'Senado', 'Si estos dos artículos se hunden, Colombia se va a apagar.'),
        ('María Lucía Villalba', 'Senado', 'El departamento del Huila paga la segunda tarifa de energía más cara del país.'),
        ('Iván Cepeda', 'Senado', 'Por el bien de todos, primero los pobres.'),
        ('Jennifer Pedraza', 'Senado', 'Si no se cae acá, lo tumbaremos en la corte y en las calles.'),
    ],
    'fuentes': 'Fuente: transcripción de Caudal (Whisper large-v3) de las plenarias del 17 de diciembre en el Canal Congreso. Votos: anuncio de la Secretaría '
               '(electrónicos + manuales). Horas: reloj de la sesión. Contenidos: lectura de las proposiciones avaladas en el recinto, cotejada con prensa del 18-dic; '
               'no hay texto aprobado publicado. Seguimiento: ricardoruiz.co/ley-de-rescate-avance.html',
}


def construir(c, logo):
    ruta = ''.join(f'<div class="{est}">{e(f)}<b>{e(t)}</b></div>' for f, t, est in RUTA)
    apr = ''.join(f'<tr><td class="q">{e(a)}</td><td class="a">{e(t)}</td></tr>' for a, t in c['aprobados'])
    lupa = ''.join(f'<div><b>{e(t)}</b><span>{e(x)}</span></div>' for t, x in c['lupa'])
    dij = ''.join(f'<div><q>{e(t)}</q><small><b>{e(n)}</b> · {e(r)}</small></div>' for n, r, t in c['dijeron'])
    return f"""<html><head><meta charset="utf-8"><style>{base.fuentes_css()}{base.CSS}{CSS_EXTRA}{CSS_VOTADO}</style></head><body>
<div class="top"><div class="tag"><i>‹</i>{e(c['etiqueta'])}<i>›</i></div><div class="der"><span class="corte">{e(c["corte"])}</span></div></div>
<div class="pad">
<h1>{e(c['titulo'])}… <em>{e(c['cursiva'])}</em></h1>
<p class="lead">{e(c['lead'])}</p>
<div class="sec">Dónde va · Ley de Rescate, PL 477 de 2026 Cámara (328 de 2026 Senado)</div>
<div class="ruta">{ruta}</div>
<div class="dos">
  <div class="cuenta"><div class="sec osc">Cámara · cómo se votó el 17</div><table class="vt">{tabla(c['camara'])}</table></div>
  <div class="cuenta"><div class="sec osc">Senado · cómo se votó el 17</div><table class="vt">{tabla(c['senado'])}</table></div>
</div>
<div class="sec">Lo que cambia · aprobado en el Senado con aval del Gobierno</div>
<table class="ca">{apr}</table>
<div class="cayo">{e(c['cayo'])}</div>
<div class="sec">Para leer con lupa</div>
<div class="lupa">{lupa}</div>
<div class="sec">Lo que dijeron</div>
<div class="dijeron">{dij}</div>
<div class="pie"><div class="fuentes">{e(c['fuentes'])}</div><img src="file://{e(logo)}"></div>
</div></body></html>"""


def main():
    os.makedirs(base.OUT_DIR, exist_ok=True)
    logo = base.logo_negro(os.path.join(base.OUT_DIR, 'caudal-logo-negro.png'))
    from weasyprint import HTML
    import pymupdf
    out = os.path.join(base.OUT_DIR, 'Onepager-Caudal-Votado-2026-12-17.pdf')
    HTML(string=construir(C, logo), base_url=base.REPO).write_pdf(out)
    pdf = pymupdf.open(out)
    png = out[:-4] + '.png'
    pdf[0].get_pixmap(dpi=200).save(png)
    print(f'OK · {out} · {pdf.page_count} página(s) · {png}')


if __name__ == '__main__':
    main()
