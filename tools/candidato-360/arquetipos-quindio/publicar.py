#!/usr/bin/env python3
"""Arma arquetipos-quindio.json, lo que lee el panel 05 de Candidato 360.

    python3 tools/candidato-360/arquetipos-quindio/publicar.py

Lee puestos.csv (medir.py), tipologia.json (arquetipos.py) y
geo/unidades.json (geografia.py). Mismo formato que Bogotá, con tres
diferencias: la unidad es el PUESTO de votación, cada uno lleva su municipio
(`mun`) y las comparaciones son contra el DEPARTAMENTO (`ciudad`).

«decide» y «quien» describen lo MEDIDO; «oficio» es criterio de campaña y el
panel lo rotula así. La sensibilidad por tema es criterio del equipo.
"""
import csv, json

from comun import DIR, MUNICIPIOS, OUT

CORP = {'concejo': 'Concejo', 'alcaldia': 'Alcaldía'}
TEMAS = ['seguridad', 'empleo', 'servicios', 'movilidad', 'vivienda', 'corrupcion', 'ambiente', 'salud_educacion', 'participacion', 'cultura']

# slug: (nombre, técnico, emoción, color, sensibilidad 1-5 en el orden de TEMAS)
FICHA = {
    # ── Concejo ──
    'conocida': ('Cara Conocida', 'Puesto promedio', 'Confianza en el nombre que ya ha oído', '#eda100', [4, 4, 3, 3, 3, 3, 3, 3, 3, 3]),
    'perdido':  ('Ganas de Creer', 'Voto que se pierde', 'Desencanto: sale a votar, pero no encuentra por quién', '#4a3aa7', [4, 5, 5, 3, 4, 3, 3, 4, 3, 3]),
    'pueblo':   ('Aquí nos Conocemos', 'Pueblo movilizado', 'Cercanía: vota por la persona, a la que se encuentra en el parque', '#1baf7a', [3, 4, 4, 3, 3, 3, 4, 4, 5, 5]),
    'ausente':  ('Silencio en las Urnas', 'Baja participación', 'Distancia: siente que el Concejo no le cambia la vida', '#008300', [4, 4, 4, 3, 3, 3, 2, 4, 2, 2]),
    'opinion':  ('Criterio Propio', 'Voto de opinión', 'Exigencia: decide por posiciones y por hoja de vida', '#2a78d6', [5, 2, 2, 4, 2, 5, 4, 3, 2, 2]),
    'vereda':   ('Palabra de Vereda', 'Voto concentrado rural', 'Lealtad con quien llega hasta la vereda y cumple', '#e34948', [4, 4, 5, 5, 3, 2, 4, 4, 5, 4]),
    # ── Alcaldía ──
    'repartida': ('Voto Repartido', 'Contienda abierta', 'Duda abierta: compara entre muchos y no le entrega el voto a nadie', '#c026d3', [4, 4, 4, 3, 3, 4, 3, 4, 3, 2]),
    'rumbo':     ('Aire Nuevo', 'Joven y disputado', 'Ganas de futuro: espera oportunidades sin irse del pueblo', '#0e7490', [4, 5, 4, 3, 4, 3, 3, 5, 3, 3]),
    'exigente':  ('La Ciudad que Exige', 'Opinión más a la derecha', 'Exigencia: quiere orden, resultados y cuentas claras', '#2a78d6', [5, 2, 2, 4, 2, 5, 3, 3, 2, 2]),
    'cerrada':   ('Puerta Cerrada', 'Baja participación', 'Desconfianza: la mitad se queda en la casa', '#008300', [4, 4, 4, 3, 3, 4, 2, 4, 2, 2]),
    'bandos':    ('Dos Bandos', 'Contienda de dos', 'Pertenencia: se es de un lado o del otro', '#e34948', [4, 3, 4, 3, 3, 2, 3, 3, 4, 4]),
    'propio':    ('Lo Nuestro Primero', 'Movilización local', 'Orgullo del municipio: la Alcaldía importa más que la Presidencia', '#1baf7a', [3, 4, 4, 3, 3, 3, 4, 4, 5, 5]),
}

TEXTOS = {
    'conocida': dict(
        lema='Vota parecido al resto del departamento.',
        quien='Barrios de Armenia y La Tebaida, y el casco urbano de Filandia.',
        decide='No se aparta del promedio en casi nada: sale a votar como los demás y uno de cada tres votos al Concejo va a alguien que ya había sido candidato.',
        oficio='Aquí gana el nombre que más se repite. Hazte ver temprano y no des por hecho que un barrio ya tiene dueño.'),
    'perdido': dict(
        lema='Uno de cada cinco votos al Concejo se pierde.',
        quien='El sur de Armenia, buena parte del casco urbano de Calarcá y de Montenegro. Mucha gente joven en el censo.',
        decide='Sale a votar casi igual que los demás, pero cerca del 20% de los tarjetones del Concejo queda en blanco, nulo o sin marcar.',
        oficio='Enseña a marcar el tarjetón con tu número y da una razón concreta para votar por alguien. Ahí hay votos que hoy no son de nadie.'),
    'pueblo': dict(
        lema='Sale más a votar por lo del pueblo que por la Presidencia.',
        quien='Quimbaya, Circasia y las cabeceras de Génova, Córdoba, Salento y Pijao.',
        decide='Participa el 63%, más que el departamento. Casi no marca solo el logo del partido: escoge a la persona, y pierde menos votos.',
        oficio='Visita, saludo y palabra cumplida. El partido pesa poco; pesa que te conozcan y quién te acompaña.'),
    'ausente': dict(
        lema='Más de la mitad se queda en la casa.',
        quien='El centro de Armenia, el occidente de la ciudad y una parte de Calarcá.',
        decide='Es el que menos vota al Concejo: 47%. Y el voto sale muy regado, porque los tres candidatos más fuertes del puesto apenas suman el 9%.',
        oficio='Aquí rinde más movilizar que convencer: listado de tu gente, transporte y recordatorio el día de la elección.'),
    'opinion': dict(
        lema='Le importa más lo nacional que lo local.',
        quien='El norte de Armenia y un sector de Calarcá, con un electorado mayor que el promedio.',
        decide='Vota más para Presidencia que para el Concejo. Es donde más se marca el logo del partido y donde más se vota en blanco al Concejo.',
        oficio='Toma posición en los temas de ciudad, cuida el logo que te avala y muestra tu hoja de vida. Aquí el volante solo no alcanza.'),
    'vereda': dict(
        lema='Tres candidatos se llevan casi la mitad de los votos.',
        quien='Los corregimientos y las veredas: Barcelona, Pueblo Tapao, La Herradura, Naranjal, La India, Hojas Anchas.',
        decide='El voto se concentra: los tres primeros del puesto suman el 45%, cuando en el departamento suman el 13%.',
        oficio='Con un líder de la vereda se entra; sin él, casi no. Ve en persona y habla de vías, agua y transporte escolar. Son puestos chicos: mide cuánto te cuesta cada voto.'),
    'repartida': dict(
        lema='Muchos candidatos y ningún dueño.',
        quien='La mayor parte de Armenia y una cuarta parte larga del voto de Calarcá.',
        decide='El voto a la Alcaldía se reparte entre más de cinco candidatos con fuerza y el 11% vota en blanco.',
        oficio='Se gana con menos votos de los que parece. Diferénciate rápido y convence al que hoy vota en blanco.'),
    'rumbo': dict(
        lema='Es el electorado más joven del departamento.',
        quien='La Tebaida y Montenegro, con sectores de Circasia y Quimbaya.',
        decide='El 30% del censo tiene 30 años o menos. Vota en blanco la mitad que el departamento y en 2026 fue el más dividido entre izquierda y derecha.',
        oficio='Empleo, estudio y vivienda, dicho por gente joven. Aquí cabe un proyecto nuevo si se ve posible.'),
    'exigente': dict(
        lema='Vota pensando en orden y resultados.',
        quien='El norte de Armenia y un sector de Calarcá.',
        decide='Votó 66% por la derecha en la segunda vuelta de 2026, sale más por la Presidencia que por la Alcaldía y vota distinto al resto de su municipio.',
        oficio='Seguridad, finanzas claras y equipo. Muestra con quién vas a gobernar y qué has hecho antes.'),
    'cerrada': dict(
        lema='Menos de la mitad sale a votar por alcalde.',
        quien='El centro y el occidente de Armenia, y una parte de Calarcá.',
        decide='Participa el 46%, contra el 56% del departamento, y el voto que sale se reparte entre muchos.',
        oficio='Antes de pelear por el voto de otro, saca a votar al tuyo: es donde más gente falta por llegar.'),
    'bandos': dict(
        lema='La Alcaldía se pelea entre dos.',
        quien='Circasia, Filandia, Salento, Pijao y Génova.',
        decide='Dos candidatos concentran la pelea, casi nadie vota en blanco y sale a votar el 61%.',
        oficio='Un tercero la tiene difícil. O lideras uno de los dos lados, o negocias temprano para sumar.'),
    'propio': dict(
        lema='Vota más por su alcalde que por el presidente.',
        quien='Quimbaya, Córdoba, Buenavista y el centro de Montenegro.',
        decide='Participa el 66%, lo más alto del departamento, y sale más en las elecciones locales que en las presidenciales.',
        oficio='Habla del municipio y con nombres propios. Los padrinos de Armenia o de Bogotá ayudan menos de lo que crees.'),
}

# columna: (llave corta, etiqueta, formato)
VAR = {
    'part23': ('p', 'Participación 2023', 'pct'), 'mov_local': ('ml', 'Movilización local frente a la nacional', 'idx'),
    'partido': ('la', 'Voto solo al logo del partido', 'pct'), 'cerrada': ('ce', 'Voto a listas cerradas', 'pct'),
    'top1': ('t1', 'El candidato más votado del puesto', 'pct'), 'top3': ('t3', 'Los tres más votados del puesto', 'pct'),
    'perdido': ('de', 'Blanco, nulo y sin marcar al Concejo', 'pct'), 'blanco_conc': ('bc', 'Voto en blanco al Concejo', 'pct'),
    'conocidos': ('co', 'Voto a quienes ya fueron candidatos en 2019', 'pct'), 'nec_alc': ('na', 'Candidatos con fuerza a la Alcaldía', 'dec'),
    'blanco_alc': ('ba', 'Voto en blanco a la Alcaldía', 'pct'), 'perdido_alc': ('pa', 'Nulo y sin marcar a la Alcaldía', 'pct'),
    'aparte': ('ap', 'Vota distinto a su municipio', 'pct'), 'derecha26': ('der', 'Voto a la derecha, segunda vuelta 2026', 'pct'),
    'izquierda26': ('iz', 'Voto a la izquierda, segunda vuelta 2026', 'pct'),
    'joven': ('j', 'Censo de 18 a 30 años', 'pct'), 'mayor': ('my', 'Censo de 61 años o más', 'pct'),
}
RASGOS = {
    'conocida': ['p', 'co', 'der', 't3'], 'perdido': ['de', 'j', 'bc', 'p'], 'pueblo': ['p', 'ml', 'la', 'de'], 'ausente': ['p', 't3', 'ml', 'my'],
    'opinion': ['ml', 'la', 'bc', 'der'], 'vereda': ['t3', 't1', 'ce', 'ml'], 'repartida': ['na', 'ba', 'pa', 'p'], 'rumbo': ['j', 'iz', 'ba', 'ml'],
    'exigente': ['der', 'ml', 'ap', 'ba'], 'cerrada': ['p', 'na', 'ml', 'ba'], 'bandos': ['na', 'ba', 'p', 'der'], 'propio': ['p', 'ml', 'ba', 'na'],
}
CORREGIMIENTOS = {'260109910', '260109955', '260309953'}      # Barcelona, La Virginia, La India


def num(x):
    return None if x in ('', None) else float(x)


def promedio(filas):
    out = {}
    for v, (k, _, _) in VAR.items():
        g = [(num(f[v]), float(f['votantes23'])) for f in filas if num(f[v]) is not None]
        t = sum(w for _, w in g)
        out[k] = round(sum(x * w for x, w in g) / t, 4) if t else None
    return out


def main():
    P = {r['puesto']: r for r in csv.DictReader(open(DIR / 'puestos.csv'))}
    T = json.loads((DIR / 'tipologia.json').read_text())
    U = {u['code']: u for u in json.loads((DIR / 'geo' / 'unidades.json').read_text())}
    com = {f['properties']['CODIGO']: f['properties']['NOMBRE'] for f in json.loads((OUT / 'ARMENIAX.json').read_text())['features']}

    def lugar(code):
        u = U.get(code)
        if u and u['m'] == '001' and u['comuna']:
            return f"Comuna {int(u['comuna'])} · {com[u['comuna']]}"
        if code in CORREGIMIENTOS:
            return f"Corregimiento de {u['n']}"
        return 'Zona rural' if code[5:7] == '99' else 'Casco urbano'

    def dato(t):
        return {'d': t['d'], 'k': t['k'], 'm': {i: p for i, p in t['m'].items() if p >= .01}}

    B = {}
    for code, r in P.items():
        t, u = T['puestos'][code], U.get(code)
        B[code] = {'n': u['n'] if u else r['nombre'].title(), 'l': lugar(code) if u else f"Comuna 7 · {com['07']}", 'mun': r['mun'], 'pu': (u or {}).get('puesto') or r['nombre'],
                   'w': int(r['votantes23']), 'x': {VAR[v][0]: (round(num(r[v]), 4) if num(r[v]) is not None else None) for v in VAR},
                   'c': dato(t['concejo']), 'a': dato(t['alcaldia'])}
        if u and u['cerca']:
            B[code]['cerca'] = u['cerca']
    # Puestos nuevos en 2026: toman la lectura del vecino más cercano, sin peso.
    for code in sorted(set(U) - set(P)):
        u = U[code]
        km = lambda o: ((o['lat'] - u['lat']) ** 2 + (o['lon'] - u['lon']) ** 2) ** .5 * 111
        de = min((c for c in P if c in U and U[c]['m'] == u['m']), key=lambda c: km(U[c]))
        B[code] = {'n': u['n'], 'l': lugar(code), 'mun': u['m'], 'pu': u['puesto'], 'w': 0, 'x': {}, 'r': {'de': de, 'km': round(km(U[de]), 2)}, 'c': B[de]['c'], 'a': B[de]['a'], 'cerca': u['cerca']}
        print('puesto nuevo sin 2023:', code, u['n'], 'lee a', de)

    familias, orden, share = {}, {}, {}
    for corp, C in T['corporaciones'].items():
        ck, ids = corp[0], list(C['arquetipos'])
        peso = {i: sum(b['w'] * b[ck]['m'].get(i, 0) for b in B.values()) for i in ids}
        tot = sum(peso.values())
        orden[corp] = sorted(ids, key=lambda i: -peso[i])
        share[corp] = {i: round(peso[i] / tot, 4) for i in ids}
        for s in ids:
            de = [c for c, b in B.items() if b[ck]['d'] == s and b['w']]
            nombre, tecnico, emocion, color, sens = FICHA[s]
            familias[s] = {'corp': corp, 'nombre': nombre, 'tecnico': tecnico, 'emocion': emocion, 'color': color, 'barrios': len(de), 'votantes': sum(B[c]['w'] for c in de),
                           **TEXTOS[s], 'sens': dict(zip(TEMAS, sens)), 'sens_heuristica': True, 'rasgos': RASGOS[s],
                           'ejemplos': [f"{B[c]['n']} ({MUNICIPIOS[B[c]['mun']]})" for c in sorted(de, key=lambda c: -B[c]['w'])[:6]],
                           'perfil': promedio([P[c] for c in de])}
    pub = {
        'v': '2026-12-28', 'naturaleza': 'lectura observada 2023', 'cortes': list(CORP), 'corporacion': CORP,
        'fuente': 'Registraduría (escrutinio 2019 y 2023, presidencial 2026, censo electoral), DANE, © colaboradores de OpenStreetMap (ODbL)',
        'familias': familias, 'orden': orden, 'share': share, 'ciudad': promedio(P.values()),
        'municipios': {m: {'n': n, 'puestos': sum(b['mun'] == m and b['w'] > 0 for b in B.values()), 'prom': promedio([r for r in P.values() if r['mun'] == m])} for m, n in MUNICIPIOS.items()},
        'variables': {k: {'t': t, 'f': f} for k, t, f in VAR.values()},
        'metodo': {c: {k: C['meta'][k] for k in ('silueta', 'puestos', 'nitidos', 'frontera')} for c, C in T['corporaciones'].items()},
        'barrios': B,
    }
    (OUT / 'arquetipos-quindio.json').write_text(json.dumps(pub, ensure_ascii=False, separators=(',', ':')))
    print('arquetipos-quindio.json', (OUT / 'arquetipos-quindio.json').stat().st_size // 1024, 'KB ·', len(B), 'puestos ·', share)


if __name__ == '__main__':
    main()
