#!/usr/bin/env python3
"""Qué aprobó cada plenaria (15 al 18 de diciembre de 2026) → tools/ley-rescate/plenarias.json.

Los números son los de la ponencia para segundo debate (161 artículos), la que votaron las dos cámaras.
- Senado: texto definitivo con fe de erratas (Gaceta 2036, 164 artículos con numeración propia). «Con cambios»
  se MIDE comparando ese texto con la ponencia (parecido < 0,985), no se toma de la lista de proposiciones.
- Cámara: no hay texto definitivo publicado (19-dic). «Con cambios» sale de las proposiciones aprobadas que publicó
  su secretaría (16 y 17 de diciembre, y las de artículos nuevos) y de las votaciones leídas en la plenaria.
Necesita ley-rescate-data/texto-articulos-senado.json y Bases de datos/ley-rescate/aprobado/texto-articulos-segundo.json (build_texto_articulos.py senado | segundo).
Uso: python3 tools/ley-rescate/build_plenarias.py   y después rastreo.py --solo-calcular --publicar
"""
import difflib, json, re
from pathlib import Path
AQUI = Path(__file__).parent; REPO = AQUI.parent.parent
lee = lambda p: json.load(open(p))
S = {a['n']: a for a in lee(REPO / 'ley-rescate-data/texto-articulos-senado.json')['arts']}
Q = {a['n']: a for a in lee(REPO / 'Bases de datos/ley-rescate/aprobado/texto-articulos-segundo.json')['arts']}
P = {a['n']: a for a in lee(REPO / 'ley-rescate-data/texto-articulos.json')['arts']}
V = {a['n']: a for a in lee(AQUI / 'articulos.json')}
pal = lambda a: re.findall(r'\w+', ' '.join(a['x']).lower())
sh = lambda w: {tuple(w[i:i + 4]) for i in range(max(1, len(w) - 3))}

ELIM = [18, 19, 20, 22, 23, 27, 32, 37, 38, 39, 41, 42, 43]           # las mismas 13 en las dos plenarias
CAM_CAMBIO = [3, 8, 9, 11, 16, 17, 21, 26, 28, 29, 30, 31, 33, 40, 44, 46, 47, 48, 50, 53, 54, 55, 56, 60, 64, 67, 68, 76, 77, 79,
              83, 84, 91, 96, 98, 101, 112, 113, 119, 137, 140, 145, 150, 161]

# Los 146 artículos que quedaron de la ponencia conservan el orden en el texto del Senado: el k-ésimo es el k-ésimo.
quedan = [n for n in range(1, 161) if n not in ELIM]
assert len(quedan) == 147 and len(S) == 164 and len(Q) == 161
# El texto del Senado repite el número 66: el art. 240 y el art. 903 del Estatuto van seguidos, los dos como «Artículo 66».
# build_texto_articulos.py los deja juntos en el 66; aquí se separan para comparar cada uno con su artículo de la ponencia.
i66 = next(i for i, x in enumerate(S[66]['x']) if 'artículo 903' in x)
TXT = {79: {'x': S[66]['x'][:i66]}, 80: {'x': S[66]['x'][i66:]}}
SEN, s = {}, 0
for q in quedan:
    if q != 80: s += 1
    SEN[q] = s
assert s == 146
SEN[161] = 164
for q in quedan:
    TXT.setdefault(q, S[SEN[q]])
TXT[161] = S[164]

SP1 = {n: sh(pal(a)) for n, a in P.items()}
def viejo(a):
    x = sh(pal(a)); k, v = max(((n, len(x & y) / max(1, min(len(x), len(y)))) for n, y in SP1.items()), key=lambda z: z[1])
    j = len(x & SP1[k]) / max(1, len(x | SP1[k])); return k if v > .75 and j > .3 else None
TEMA = {21: ['territorios'], 24: ['territorios'], 29: ['aportes_empresas'], 30: ['aportes_empresas'], 31: ['salud_cotizacion'], 34: ['fondos'], 35: ['fondos'], 36: ['fondos'], 40: ['licores_tabaco'],
        54: ['nuevos_impuestos'], 58: ['combustibles'], 76: ['energia'], 77: ['energia'], 101: ['renta_empresas'], 161: ['patrimonio', 'iva_tecnologia']}
ROT = {18: 'Fontur: manejo de los recursos del turismo', 19: 'Impuesto al turismo: cambio de nombre', 20: 'SOAT: sostenibilidad financiera', 21: 'Límite a los beneficios en el impuesto de vehículos', 22: 'Precio de la gasolina y el ACPM: ingreso al productor',
       23: 'Precio de los combustibles líquidos', 24: 'Subsidios de energía y gas: cómo se registran en el presupuesto', 28: 'Rama Judicial: programa de fortalecimiento y sus recursos', 29: 'Exoneración de aportes de las empresas (art. 114-1)', 30: 'Garantía de recursos para el SENA y el ICBF', 31: 'Cotización a salud de empleados e independientes',
       37: 'Subsidio familiar solo hasta 2 salarios mínimos', 38: 'Cajas de compensación: tope a los gastos de administración', 40: 'IVA a licores y vinos', 44: 'Impuesto a cigarrillos, tabaco y vapeadores', 45: 'Cerveza: base del impuesto', 46: 'Cerveza: tarifas', 47: 'Cerveza: a dónde va la plata adicional',
       50: 'Bienes sin IVA (art. 424)', 53: 'Bienes con IVA del 5%: aceites, ACPM, vehículos eléctricos', 54: 'IVA del 5% al turismo receptivo', 55: 'Servicios sin IVA: educación, veterinarios', 56: 'Alimentos exentos en Amazonas y otros (art. 477)', 59: 'Renta exenta laboral del 25%: tope de 630 UVT',
       60: 'Tabla de renta de las personas', 61: 'Impuesto a los dividendos', 63: 'Tope de deducciones: 1.180 UVT', 64: 'Retención en la fuente a los salarios', 65: 'Quién declara renta', 67: 'Impuesto al carbono: tarifa', 68: 'Impuesto al carbono: a dónde va', 69: 'Beneficios de la Ley 1715 para vehículos',
       70: 'Impuesto a las bebidas ultraprocesadas', 71: 'Impuesto al consumo del 8%: sube a 10%', 72: 'Impuesto al consumo del 16%: sube a 18%', 73: 'Impuesto al consumo en San Andrés', 74: 'Impuesto al consumo del cannabis', 75: 'Impuesto del 16% al alojamiento por plataformas', 76: 'Contribución a la energía', 77: 'Subcuenta de energía',
       78: 'Descuento del ICA y del 4×1.000', 79: 'Sobretasa de renta para grandes empresas', 81: 'Régimen simple: quién entra', 84: 'Régimen simple: tarifas', 98: 'RUGE: régimen para grandes inversiones', 101: 'Operaciones con inversionistas profesionales', 119: 'Contrabando: pena para los servidores públicos que ayuden', 137: 'Sanción por no facturar', 145: 'Exenciones del 4×1.000'}
arts = []  # el 70 solo difiere en el orden en que el PDF suelta la tabla de partidas (cotejado a mano)
for n in range(1, 162):
    a = Q[n]; v = viejo(a); sn = SEN.get(n)
    r = 1.0 if not sn else difflib.SequenceMatcher(None, pal(a), pal(TXT[n]), autojunk=False).ratio()
    arts.append({'n': n, 'r': (ROT[n] if n in ROT else V[v]['r'] if v else a['t'] or a['d']).rstrip('.'), 'temas': (V[v]['temas'] if v else []) or TEMA.get(n, []), 'p1': v, 'sn': sn,
                 's': 'elim' if n in ELIM else 'cambia' if r < .985 and n != 70 else 'igual', 'c': 'elim' if n in ELIM else 'cambia' if n in CAM_CAMBIO else 'igual'})

NUEVOS = [  # sn = número en el texto del Senado · c = la Cámara aprobó uno equivalente
    ('Impuesto a la riqueza', None, 1, 'Revive el impuesto al patrimonio con otro nombre, del 1 de enero de 2027 al 31 de diciembre de 2030: tarifas de 0,5%, 1% y 1,5% para patrimonios líquidos desde 72.000 UVT, sin contar 12.000 UVT de la vivienda. Lo firmó Mauricio Toro.'),
    ('Impuesto al consumo del 8% en los clubes', None, 1, 'Grava la afiliación, la cuota y los derechos de golf de los clubes sociales, campestres y deportivos privados. No toca a los de cajas de compensación, Fuerza Pública ni deportivos aficionados.'),
    ('Aportes de los contratistas, retenidos por quien contrata', None, 1, 'Desde el 1 de abril de 2027, la empresa o entidad descuenta salud, pensión y riesgos del contratista y los paga por la planilla.'),
    ('Carbono en bienes importados y nacionales', None, 1, 'El impuesto al carbono cobra también las emisiones de bienes intensivos, importados o hechos en el país. En 2027 solo se reportan; se paga desde 2028.'),
    ('Tope salarial en el Estado', None, 1, 'Nadie en la Rama Ejecutiva nacional, sus empresas y sus contratistas personas naturales gana más que un ministro.'),
    ('Predial: corregir cobros abusivos', None, 1, 'Si cambia la cédula catastral pero no la matrícula, el predio conserva su historial y el límite al alza. Lo pagado de más se devuelve como saldo a favor.'),
    ('Vigencias futuras en el último año del alcalde', None, 1, 'Los municipios de categoría especial y primera podrían aprobarlas para proyectos estratégicos del plan de desarrollo.'),
    ('Plata de los espectáculos públicos', None, 1, 'Cambia en qué se gasta la contribución parafiscal de las artes escénicas (Ley 1493 de 2011).'),
    ('Deducción por dependientes', 151, 1, 'Hasta cuatro dependientes. El Senado la dejó en 36 UVT por cada uno; la Cámara, en 40 UVT.'),
    ('Cámaras de comercio más baratas', 162, 1, 'El Senado fijó 12% de descuento para micro y pequeñas empresas. La Cámara le ordena al Gobierno ajustar las tarifas, sin cifra.'),
    ('Viche y bebidas ancestrales', 147, 1, 'Sin IVA y con un impuesto al consumo propio: $100 por grado y 15% del precio.'),
    ('IVA del 5% para nube y licencias de software', 148, 1, 'Desde 2028: páginas web, servidores, computación en la nube y software para contenidos digitales.'),
    ('Bebidas paneleras y artesanales', 163, 1, 'Impuesto al consumo propio: $55 por grado y 5% del precio.'),
    ('Avalúos catastrales del IGAC en pausa', 149, 1, 'Suspende desde 2027 los efectos fiscales de las resoluciones que actualizaron los avalúos.'),
    ('Sin IVA para reponer buses y camiones', 156, 1, 'Por cinco años, para pequeños transportadores que desintegren el vehículo viejo (hasta dos).'),
    ('Alivios para deudores de departamentos y municipios', 153, 1, 'Asambleas y concejos pueden adoptar los mismos alivios de la DIAN.'),
    ('Comisión para el Código de Procedimiento Tributario', 150, 1, 'Redacta un proyecto de código y lo lleva al Congreso.'),
    ('Orden en los salarios del Ejecutivo', 154, 1, 'El Gobierno puede revisar las escalas salariales de las entidades nacionales.'),
    ('Reglas para las SEDPE', 152, 1, 'Nuevo marco de las sociedades de depósitos y pagos electrónicos.'),
    ('Impuesto de 10% a 20% sobre el precio del cigarrillo y el vapeo', 158, 0, 'Se suma a la tarifa por cajetilla: 12% para cigarrillos, 20% para vapeadores y tabaco calentado, 10% para los dispositivos.'),
    ('Plataformas de contenido para adultos', 159, 0, 'Las extranjeras tributan en Colombia desde 1.000 UVT de ingresos al año.'),
    ('Equipos de control ambiental sin IVA', 160, 1, 'La Cámara aprobó la misma exclusión dentro del artículo 50.'),
    ('Tope a los descuentos del impuesto de vehículos', 161, 0, 'El descuento por pronto pago no puede pasar del 10% del impuesto.'),
    ('Alivios que adopten las regiones', 157, 0, 'Faculta a departamentos, distritos y municipios por ordenanza o acuerdo.'),
    ('Oficina de Asistencia Técnica Presupuestal', 155, 0, 'Pone a funcionar la oficina del Congreso que revisa las cuentas del presupuesto.'),
]
PDFB = 'https://www.camara.gov.co/wp-content/uploads/2026/12/proyectos-ley/publicaciones/proyecto-36548/'
DIF = [  # [tema, Senado, Cámara, artículo de la ponencia]
    ['Impuesto al patrimonio', 'Se deroga desde 2027.', 'También deroga el actual, pero crea el impuesto a la riqueza: 0,5% a 1,5% desde 72.000 UVT, hasta 2030.', [161]],
    ['Cigarrillos', '$6.500 por cajetilla desde mayo de 2027, $7.500 en 2028 y $9.500 en 2029, más 12% del precio.', '$9.500 por cajetilla desde 2027, sin escalones (proposición de Katherine Juvinao, 138 votos a 9).', [44]],
    ['Renta de los ingresos más altos', '35%, 37% y 39% por tramos desde 8.670 UVT, como hoy.', 'La ponencia traía 39% desde 8.670 UVT. La Cámara cambió el artículo, pero su texto no está publicado.', [60]],
    ['Dependientes en la renta', '36 UVT por dependiente, hasta cuatro.', '40 UVT por dependiente, hasta cuatro.', []],
    ['IVA de licores y vinos', '5% durante los cuatro meses siguientes a la ley y después 19%.', '19% desde el 1 de mayo de 2027.', [40]],
    ['Tiquetes aéreos', 'Sin cambio para las fronteras.', 'Sin IVA de 2027 a 2030 en vuelos desde o hacia los departamentos de frontera (122 votos a 5).', [55]],
    ['Turistas extranjeros', 'IVA del 5% a los servicios turísticos en 2027 y 2028.', 'IVA del 5% a los paquetes que compren extranjeros, con otra redacción (117 votos a 14).', [54]],
    ['Clubes privados', 'Nada.', 'Impuesto al consumo del 8%.', []],
    ['Contratistas', 'Cada uno paga su planilla, como hoy.', 'Quien contrata retiene y paga salud, pensión y riesgos desde abril de 2027.', []],
    ['Carbono', 'Nada sobre bienes; deroga dos parágrafos del impuesto actual.', 'Lo extiende a bienes importados y nacionales intensivos en carbono desde 2028, y conserva uno de esos parágrafos.', [67, 161]],
    ['Cámaras de comercio', '12% menos para micro y pequeñas empresas.', 'El Gobierno ajusta las tarifas, sin cifra.', []],
    ['Salarios del Estado', 'El Gobierno puede revisar las escalas.', 'Lo mismo, y además nadie gana más que un ministro.', []],
    ['Impuesto de vehículos', 'El descuento por pronto pago no pasa del 10%.', 'Nada.', []],
]
IGUAL = [
    ['Salud de los empleados', '4% hasta 3 salarios mínimos, 4,5% de 3 a 4, 5,5% de 4 a 10, 6% de 10 a 20 y 6,5% de 20 a 25.', 31],
    ['Salud de los independientes', '12,5% hasta 3 mínimos, 13% de 3 a 4, 13,5% de 4 a 10 y 14% de 10 a 25.', 31],
    ['Tabla de renta', 'Se paga desde 720 UVT de renta líquida al año (hoy, 1.090), con una tarifa nueva de 9%. La Fuerza Pública conserva la tabla de hoy.', 60],
    ['Topes de la renta laboral', 'La renta exenta del 25% llega hasta 630 UVT y las deducciones, hasta 1.180 UVT al año.', 63],
    ['Energía', 'Una contribución de $25,25 por kilovatio hora desde el 1 de julio de 2027, repartida entre generadores, transmisores, distribuidores y comercializadores. La CREG debe reconocerla en la tarifa, así que llega al recibo.', 76],
    ['Renta de empresas', '35%, más una sobretasa de 5 puntos de 2027 a 2030 para rentas desde 38.000 UVT. En 2029 y 2030 baja si la economía crece más de 3,5%.', 79],
    ['Carros eléctricos', 'IVA del 5% en 2028 para los de hasta 1.440 UVT. Los demás pasan a 19% ese año.', 53],
    ['Cerveza', '48%, más $40 por grado de alcohol. Las cervecerías independientes pequeñas no pagan el cobro por grado.', 46],
    ['SOAT y combustibles', 'Se eliminaron el artículo del SOAT (20) y los del precio de la gasolina y el ACPM (22 y 23).', 22],
    ['Cajas de compensación', 'Se eliminaron los artículos 32 y 37: la plata y el subsidio familiar quedan como hoy.', 32],
]
VOT = [  # fecha, cámara, qué, sí, no, resultado
    ['2026-12-04', 'com', 'Primer debate: Comisión Tercera de la Cámara', 17, 2, 'ok'], ['2026-12-04', 'com', 'Primer debate: Comisión Tercera del Senado', 9, 3, 'ok'],
    ['2026-12-04', 'com', 'Primer debate: Comisión Cuarta de la Cámara', 18, 6, 'ok'], ['2026-12-04', 'com', 'Primer debate: Comisión Cuarta del Senado', 11, 3, 'ok'],
    ['2026-12-16', 'sen', 'Archivar el proyecto', 28, 56, 'no'], ['2026-12-16', 'sen', 'Ponencia alternativa', 28, 54, 'no'], ['2026-12-16', 'sen', 'Ponencia mayoritaria', 59, 32, 'ok'],
    ['2026-12-17', 'sen', 'Bloque no tributario, 47 artículos', 56, 25, 'ok'], ['2026-12-17', 'sen', 'Bloque tributario, 32 artículos', 50, 34, 'ok'], ['2026-12-17', 'sen', 'Votar aparte la contribución a la energía', 28, 46, 'no'],
    ['2026-12-17', 'sen', 'Artículo 7, facultades al presidente', 60, 27, 'ok'], ['2026-12-17', 'sen', '17 artículos nuevos', 54, 6, 'ok'],
    ['2026-12-18', 'sen', 'Artículo 161, vigencia y derogatorias', 46, 17, 'ok'], ['2026-12-18', 'sen', 'El proyecto completo', 56, 24, 'final'],
    ['2026-12-16', 'cam', 'Ponencia alternativa', 14, 90, 'no'], ['2026-12-16', 'cam', 'Ponencia mayoritaria', 105, 40, 'ok'], ['2026-12-16', 'cam', 'Artículo 7, facultades al presidente', 105, 52, 'ok'],
    ['2026-12-17', 'cam', 'Cigarrillos a $9.500, sin aval del Gobierno', 138, 9, 'ok'], ['2026-12-17', 'cam', 'Sin IVA a tiquetes de frontera, sin aval', 122, 5, 'ok'], ['2026-12-17', 'cam', 'Bloque de consumo y bebidas', 86, 37, 'ok'],
    ['2026-12-18', 'cam', 'Artículos 114 a 158', 101, 31, 'ok'], ['2026-12-18', 'cam', 'Renta, sobretasa y grandes inversiones', 79, 38, 'ok'], ['2026-12-18', 'cam', 'Eliminar los artículos del precio de la gasolina y el ACPM', 128, 2, 'ok'],
    ['2026-12-18', 'cam', 'Salud y energía', 70, 39, 'ok'], ['2026-12-18', 'cam', 'Artículo 161, vigencia y derogatorias', 91, 14, 'ok'], ['2026-12-18', 'cam', 'El proyecto completo', 102, 40, 'final'],
]
IB = {'n': 'Infobae', 'u': 'https://www.infobae.com/colombia/2026/12/19/plenaria-del-senado-fue-citada-este-domingo-a-las-8-de-la-noche-para-anunciar-la-votacion-de-la-reforma-tributaria-y-ley-de-ajuste-fiscal/'}
VG = {'n': 'Vanguardia', 'u': 'https://www.vanguardia.com/economia/2026/12/19/ley-de-rescate-economico-esta-es-la-fecha-en-que-se-definira-su-aprobacion-final/'}
CAL = [
    {'f': '2026-12-20', 't': 'Los conciliadores unen los dos textos. A las 8 p. m. la plenaria del Senado anuncia la votación', 'u': [IB]},
    {'f': '2026-12-21', 't': 'Las dos plenarias votan el texto conciliado, sin cambiarlo: sí o no. Es el último día de las sesiones extraordinarias', 'u': [VG]},
    {'f': None, 't': 'Sanción presidencial. Con más de 50 artículos, el presidente tiene hasta 20 días para firmar u objetar (art. 166 C.P.)', 'u': []},
]
DOCS = [['Texto definitivo del Senado, con fe de erratas (Gaceta 2036)', PDFB + 'FE-DE-ERRATAS-PL-328-26S-477-26C-F.pdf'], ['Ponencia mayoritaria para segundo debate', PDFB + 'Ponencia-Mayoritaria.pdf'],
        ['Proposiciones aprobadas en la Cámara, 16 de diciembre', PDFB + 'Proposiciones-Aprobadas-Plenaria-16-de-diciembre-del-2026-.pdf'], ['Proposiciones aprobadas en la Cámara, 17 de diciembre', PDFB + 'Proposiciones-Aprobadas-Plenaria-del-17-de-diciembre-1.pdf'],
        ['Artículos nuevos aprobados en la Cámara, 18 de diciembre', PDFB + 'Prop-Nuevas-Proy-ley-477-2026_261219_010457.pdf']]
TEMAS = {  # en qué quedó cada tema de la discusión, en una línea
    'iva_alimentos': 'La comida queda como hoy en los dos textos.', 'medicina_prepagada': 'Queda como hoy, con IVA del 5%.',
    'iva_tecnologia': 'Los celulares y computadores baratos pasan a 19% y el tope de US$200 para compras del exterior sale, en los dos textos. La nube paga 5% desde 2028.',
    'salud_cotizacion': 'Nada sube hasta 3 salarios mínimos. Después, de 4,5% a 6,5%. Igual en los dos textos.', 'renta_personas': 'La tabla desde 720 UVT quedó igual en las dos cámaras. Falta conciliar los dependientes: 36 UVT en el Senado, 40 en la Cámara.',
    'aportes_empresas': 'Las empresas siguen sin pagar SENA, ICBF y salud hasta 3 mínimos. Lo de las cajas y el subsidio familiar se eliminó.', 'renta_empresas': '35% más sobretasa de 5 puntos hasta 2030 desde 38.000 UVT, que en 2029 y 2030 baja si la economía crece.',
    'normalizacion': 'Aprobada en las dos: 15%, y 5% para criptoactivos.', 'alivios': 'Aprobados en las dos. Departamentos y municipios pueden adoptarlos.', 'ruge': 'Aprobado en las dos, con un régimen para inversiones más pequeñas.',
    'patrimonio': 'Las dos derogan el impuesto actual. La Cámara creó uno a la riqueza hasta 2030. Lo deciden los conciliadores.', 'facultades': 'Aprobadas: 60 votos a 27 en el Senado y 105 a 52 en la Cámara.',
    'nomina': 'Aprobado en las dos, con cambios. La Cámara suma un tope: nadie gana más que un ministro.', 'licores_tabaco': 'Cerveza y licores quedan casi iguales. Falta conciliar el cigarrillo: escalones en el Senado, $9.500 de una vez en la Cámara.',
    'bebidas': 'Aprobado en las dos como venía en la ponencia.', 'combustibles': 'Se eliminaron los artículos del precio de la gasolina y el ACPM. La Cámara extiende el carbono a bienes desde 2028.',
    'nuevos_impuestos': 'Las remesas salieron en primer debate. Quedó el 16% al alojamiento por plataformas desde julio de 2027. La Cámara suma 8% a los clubes.', 'regimen_simple': 'Aprobado en las dos: las tiendas se quedan en 1,2%.',
    'territorios': 'Aprobado en las dos. La Cámara suma vigencias futuras en el último año del alcalde.', 'regla_fiscal': 'Aprobada en las dos.', 'evasion': 'Aprobado en las dos.', 'activos': 'Aprobado en las dos.', 'fondos': 'Aprobado en las dos, con cambios en los pagos a hospitales.',
    'juegos': 'Aprobado en las dos como venía en la ponencia.', 'austeridad': 'Aprobado en las dos, con cambios. Se eliminaron los artículos 18 y 19.', 'general': 'Aprobada en las dos plenarias. Falta un solo texto.',
    'efectiva': 'Queda el piloto de «IVA Cero», con municipios PDET y mujeres rurales en la versión de la Cámara.',
}
ids = {t['id'] for t in lee(AQUI / 'temas.json')['temas']}
print('temas sin estado:', ids - set(TEMAS), '· estados sin tema:', set(TEMAS) - ids)
out = {'_nota': __doc__.split('\n')[0], 'v': '2026-12-19', 'arts': arts, 'nuevos': [{'t': t, 'sn': n, 'c': bool(c), 'x': x} for t, n, c, x in NUEVOS], 'dif': [{'t': a, 's': b, 'c': c, 'arts': d} for a, b, c, d in DIF],
       'igual': [{'t': a, 'x': b, 'art': c} for a, b, c in IGUAL], 'votaciones': [dict(zip(('f', 'c', 't', 'si', 'no', 'r'), v)) for v in VOT], 'calendario': CAL, 'docs': [{'t': a, 'u': b} for a, b in DOCS], 'temas': TEMAS}
json.dump(out, open(AQUI / 'plenarias.json', 'w'), ensure_ascii=False, indent=1)
for a in arts: assert a['s'] != 'elim' or a['sn'] is None
for n in ('s', 'c'): print(n, {k: sum(a[n] == k for a in arts) for k in ('igual', 'cambia', 'elim')})
print('nuevos Senado', sum(x['sn'] is not None for x in out['nuevos']), '· Cámara', sum(x['c'] for x in out['nuevos']))
