#!/usr/bin/env python3
"""Monitor de alcaldías · lectura con el modelo local (Ollama). Sin Claude ni APIs de pago.

Lee `Bases de datos/monitor-alcaldias/notas.json` (lo deja build.py) y `monitor.json`, y escribe
`lectura.json` en la misma carpeta con tres cosas:

  1 · TONO Y TEMA de cada titular que nombra al precandidato (favorable, desfavorable, neutro o
      ajeno). Solo los titulares que traen su apellido: de una nota que lo menciona en el cuerpo
      el titular no dice cómo lo deja, y ahí el programa pone «no se puede saber» sin preguntar.
  2 · LA SEMANA de cada precandidato: hasta dos frases, cada una atada a los titulares que la
      sostienen. La frase que trae un nombre o una cifra que no está en esos titulares se bota.
  3 · LA CARRERA de cada ciudad: hasta tres frases con la misma regla.
  4 · X: de cada publicación de los aspirantes (redes.json, lo deja cosechar_redes.py; X y TikTok), el tema, qué hace
      (propone, critica, defiende lo suyo…) y si responde a uno de los temas del día de su ciudad.
      «Responde» solo vale si el modelo copia las palabras de la publicación que lo prueban y
      esas palabras están ahí.
  5 · ANÁLISIS DEL DÍA de una ciudad, a pedido (`--analisis cali --dias 2`): 4 a 6 puntos sobre
      prensa, búsquedas y X de las últimas 24 o 48 horas, cada uno atado a sus fuentes. Lo pide el
      botón de la página por el puente local (puente.py). Queda en analisis.json.

Se pregunta POR CIUDAD (los titulares de todos sus aspirantes en una sola lista), no por aspirante:
con la lectura de Caudal corriendo cada pregunta espera 4 o 5 minutos en la fila, así que una corrida
diaria son unas 20 preguntas y no 70.

Guarda cada respuesta en `lectura-cache.json`: un titular se lee una sola vez y la corrida se
puede cortar y seguir. Usa el mismo modelo y la misma ventana que la lectura de Caudal para que
Ollama no lo recargue si las dos corren a la vez (se turnan, más lento).

    python3 tools/monitor-alcaldias/leer.py            # lee lo nuevo
    python3 tools/monitor-alcaldias/leer.py --solo cali
    python3 tools/monitor-alcaldias/leer.py --subir    # además sube lectura.json a S3 (gzip)
"""
import argparse, datetime as dt, hashlib, json, re, sys, time, unicodedata
import urllib.error, urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
D = RAIZ / 'Bases de datos' / 'monitor-alcaldias'
MONITOR, NOTAS = D / 'monitor.json', D / 'notas.json'
SALIDA, CACHE, AVANCE, LOG = D / 'lectura.json', D / 'lectura-cache.json', D / 'lectura-avance.json', D / 'lectura.log'
XJSON, ANALISIS = D / 'redes.json', D / 'analisis.json'
API = 'http://localhost:11434'
MODELO = 'qwen3.8:27b'
CTX = 40960          # la misma ventana de la lectura a fondo de Caudal: con otra, Ollama recarga el modelo
PR = 'm1'            # versión de las instrucciones: al cambiarla se relee todo
HACE = ('propone', 'critica', 'defiende lo suyo', 'apoya a otro', 'informa o comenta', 'otro')
BOG = dt.timezone(dt.timedelta(hours=-5))
LOTE, LOTE_X = 40, 20   # por ciudad y no por aspirante: cada pregunta hace fila detrás de las de Caudal, así que van pocas y grandes

TONOS = ('favorable', 'desfavorable', 'neutro', 'ajeno')
TEMAS = ('campaña y alianzas', 'encuestas', 'seguridad', 'movilidad y obras', 'justicia e investigaciones',
         'gestión de gobierno', 'economía e impuestos', 'política nacional', 'salud y social', 'otro')
SISTEMA = ('Eres analista de prensa política de Colombia. Trabajas solo con los titulares que te dan: '
           'no agregas contexto, no supones lo que dice la nota y no opinas. Respondes solo JSON.')


def norm(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9 ]+', ' ', s)


def bitacora(*a):
    linea = dt.datetime.now(BOG).strftime('%F %H:%M:%S ') + ' '.join(str(x) for x in a)
    print(linea, flush=True)
    with LOG.open('a', encoding='utf-8') as f:
        f.write(linea + '\n')


def avance(**k):
    AVANCE.write_text(json.dumps({**k, 'hora': time.time()}, ensure_ascii=False))


def pedir(usuario, salida=1200, intentos=3):
    """Una pregunta al modelo. Si otra lectura apaga Ollama a mitad de camino, espera y reintenta."""
    cuerpo = json.dumps({'model': MODELO, 'stream': False, 'think': False, 'format': 'json', 'keep_alive': '15m',
                         'messages': [{'role': 'system', 'content': SISTEMA}, {'role': 'user', 'content': usuario}],
                         'options': {'temperature': 0, 'num_ctx': CTX, 'num_predict': salida}}).encode()
    for i in range(intentos):
        try:
            r = urllib.request.Request(API + '/api/chat', cuerpo, {'Content-Type': 'application/json'})
            with urllib.request.urlopen(r, timeout=1500) as resp:
                return json.loads(json.load(resp)['message']['content'])
        except json.JSONDecodeError:
            if i >= 1:
                return None          # respondió, pero no en JSON: no insistir
        except (urllib.error.URLError, OSError) as e:
            if i == intentos - 1:
                raise SystemExit(f'ALTO: el modelo local no responde ({e}). Enciéndelo con monitor.sh leer.')
            bitacora('  el modelo no respondió, espero y reintento:', e)
            time.sleep(20 * (i + 1))
    return None


def fecha_corta(iso):
    d = dt.date.fromisoformat(iso[:10])
    return f"{d.day}-{'ene feb mar abr may jun jul ago sep oct nov dic'.split()[d.month - 1]}"


def clave(nombre, titulo):
    return norm(nombre).replace(' ', '-') + '|' + norm(titulo)[:70].strip()


# ── 1 · tono y tema de cada titular ───────────────────────────────────────
def ficha(ci):
    return '\n'.join(f"- {c['nombre']}" + (f" (le dicen «{c['alias']}»)" if c.get('alias') else '') + f": {c.get('rol', '')}" for c in ci['candidatos'])


def leer_tonos(ci, notas, cache):
    """Los titulares pendientes de TODOS los aspirantes de la ciudad, en lotes grandes."""
    pend = [(c, x) for c in ci['candidatos'] for x in (notas['candidatos'].get(c['nombre']) or {}).get('notas') or []
            if x['p'] and clave(c['nombre'], x['t']) not in cache]
    for a in range(0, len(pend), LOTE):
        lote = pend[a:a + LOTE]
        lista = '\n'.join(f"{i}. [sobre {c['nombre']} · {x['m'] or 'medio sin nombre'}, {fecha_corta(x['f'])}] {x['t']}" for i, (c, x) in enumerate(lote, 1))
        r = pedir(f"""Titulares de prensa que nombran a precandidatos a la alcaldía de {ci['nombre']} en 2027. Cada titular dice entre corchetes sobre cuál precandidato se pregunta.

PRECANDIDATOS:
{ficha(ci)}

Para cada titular di dos cosas, siempre respecto del precandidato que dice el corchete.
"tono": cómo lo deja ESE titular:
  "favorable": logro, apoyo, respaldo, le va bien en una encuesta, una propuesta suya bien recibida.
  "desfavorable": crítica, escándalo, investigación, derrota, pelea o error que lo deja mal.
  "neutro": lo nombra o lo cita sin dejarlo bien ni mal. Si dudas, es neutro.
  "ajeno": habla de otra persona o de otra cosa con el mismo nombre (un homónimo, una lotería, una marca), o él no tiene que ver con la noticia.
"tema": uno solo de esta lista, escrito igual: {', '.join(TEMAS)}.

TITULARES:
{lista}

Responde {{"notas":[{{"i":1,"tono":"…","tema":"…"}}]}} con los {len(lote)} titulares, en orden.""", salida=45 * len(lote) + 300) or {}
        buenas = 0
        for o in r.get('notas') or []:
            try:
                i, tono, tema = int(o['i']), str(o['tono']).strip().lower(), str(o['tema']).strip().lower()
            except (KeyError, TypeError, ValueError):
                continue
            if 1 <= i <= len(lote) and tono in TONOS:
                cache[clave(lote[i - 1][0]['nombre'], lote[i - 1][1]['t'])] = {'tono': tono, 'tema': tema if tema in TEMAS else 'otro'}
                buenas += 1
        if buenas < len(lote):
            bitacora(f"    {ci['nombre']}: {len(lote) - buenas} titulares sin respuesta válida (se reintentan en la próxima corrida)")
    return len(pend)


def leer_semanas(ci, semanas, cache):
    """La semana de todos los aspirantes de la ciudad en una sola pregunta. `semanas` = {nombre: [titulares de 7 días]}."""
    cambiaron = {n: xs for n, xs in semanas.items() if xs and (cache.get(n) or {}).get('h') != huella([x['t'] for x in xs])}
    if not cambiaron:
        return 0
    todos, de, bloques = [], {}, []
    for n, xs in cambiaron.items():
        lineas = []
        for x in xs[:12]:
            todos.append(x); de[len(todos)] = n
            lineas.append(f"{len(todos)}. [{x['m'] or 'medio sin nombre'}, {fecha_corta(x['f'])}] {x['t']}")
        bloques.append(f"## {n}\n" + '\n'.join(lineas))
    r = pedir(f"""Titulares de los últimos siete días sobre precandidatos a la alcaldía de {ci['nombre']} en 2027, agrupados por precandidato.
Para cada uno di de qué se habló de esa persona esta semana.

Reglas:
- Máximo 2 frases cortas por precandidato, en español llano, sin adjetivos ni opinión.
- Solo lo que dicen los titulares de SU grupo. Nada de contexto, antecedentes ni nombres que no estén ahí. No interpretes lo que el titular no dice.
- Cada frase lleva en "notas" los números de los titulares que la sostienen.

{chr(10).join(bloques)}

Responde {{"aspirantes":[{{"nombre":"…","frases":[{{"texto":"…","notas":[1,2]}}]}}]}} con los {len(cambiaron)} precandidatos.""", salida=170 * len(cambiaron) + 400) or {}
    por = {norm(str(o.get('nombre'))).strip(): o for o in r.get('aspirantes') or [] if isinstance(o, dict)}
    c_de = {c['nombre']: c for c in ci['candidatos']}
    for n, xs in cambiaron.items():
        frases, botadas = [], []
        for fr in ((por.get(norm(n).strip()) or {}).get('frases') or [])[:2]:
            try:
                texto = str(fr['texto']).strip()
                idx = sorted({int(i) for i in fr['notas'] if de.get(int(i)) == n})      # solo citas de su propio grupo
            except (KeyError, TypeError, ValueError):
                continue
            if not texto or not idx:
                continue
            citados = [todos[i - 1] for i in idx]
            motivo = frase_valida(texto, citados, f"{n} {c_de[n].get('alias', '')} {c_de[n].get('rol', '')} {ci['nombre']}")
            if motivo:
                botadas.append({'texto': texto, 'motivo': motivo})
            else:
                frases.append({'texto': texto, 'notas': [{k: x[k] for k in ('t', 'm', 'f', 'u')} for x in citados]})
        cache[n] = {'h': huella([x['t'] for x in xs]), 'frases': frases, 'botadas': botadas}
    return len(cambiaron)


# ── 2 y 3 · frases atadas a titulares ─────────────────────────────────────
PALABRA = re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{4,}")
COMUNES = set(norm('alcaldía alcalde alcaldesa concejo gobierno gobernación congreso senado cámara fiscalía procuraduría '
                   'contraloría colombia presidente presidencia registraduría consejo nacional electoral elecciones '
                   'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre '
                   'google trends tiktok prensa pacto histórico centro democrático cambio radical liberal conservador verde').split())


def frase_valida(texto, citados, permitido):
    """Una frase se queda solo si todo nombre propio y toda cifra que trae está en los titulares
    que cita (o en la ficha del candidato). Es la manera barata de botar lo que el modelo agrega."""
    base = norm(' '.join(x['t'] + ' ' + (x['m'] or '') for x in citados) + ' ' + permitido)
    palabras = set(base.split())
    for n in re.findall(r'\d[\d.,]*', texto):
        if n.strip('.,') not in ' '.join(x['t'] for x in citados):
            return f'cifra «{n}» que no está en los titulares'
    for m in PALABRA.finditer(texto):
        w = m.group()
        if not texto[:m.start()].strip() or texto[:m.start()].rstrip()[-1] in '.:;!?¿¡—«"(':
            continue                                     # inicio de frase: la mayúscula no dice que sea un nombre
        if w[0].isupper() and norm(w) not in palabras and norm(w) not in COMUNES:
            return f'nombre «{w}» que no está en los titulares'
    return None


def leer_frases(tarea, titulares, permitido, maximo):
    lista = '\n'.join(f"{i}. [{x['m'] or 'medio sin nombre'}, {fecha_corta(x['f'])}] {x['t']}" for i, x in enumerate(titulares, 1))
    r = pedir(f"""{tarea}

Reglas:
- Máximo {maximo} frases cortas, en español llano, sin adjetivos ni opinión.
- Solo lo que dicen estos titulares. Nada de contexto, antecedentes ni nombres que no estén ahí.
- Cada frase lleva en "notas" los números de los titulares que la sostienen.
- Si los titulares no dan para una frase, devuelve la lista vacía.

TITULARES:
{lista}

Responde {{"frases":[{{"texto":"…","notas":[1,2]}}]}}""", salida=700) or {}
    out, botadas = [], []
    for f in (r.get('frases') or [])[:maximo]:
        try:
            texto = str(f['texto']).strip()
            idx = sorted({int(i) for i in f['notas'] if 1 <= int(i) <= len(titulares)})
        except (KeyError, TypeError, ValueError):
            continue
        if not texto or not idx:
            continue
        citados = [titulares[i - 1] for i in idx]
        motivo = frase_valida(texto, citados, permitido)
        if motivo:
            botadas.append({'texto': texto, 'motivo': motivo})
            continue
        out.append({'texto': texto, 'notas': [{k: x[k] for k in ('t', 'm', 'f', 'u')} for x in citados]})
    return {'frases': out, 'botadas': botadas}


# ── 4 · X: qué publican y si responden al tema del día ────────────────────
def agenda_de(agenda, fecha):
    """La agenda del día de la publicación; si ese día no se guardó, la del día siguiente más cercano, o la última."""
    dias = sorted(agenda)
    d = next((k for k in dias if k >= fecha), dias[-1] if dias else None)
    return d, (agenda.get(d) or {}) if d else {}


def leer_x(ci, pubs, agenda, cache):
    """Clasifica las publicaciones pendientes de todos los aspirantes de la ciudad. Van agrupadas por la agenda que
    les toca (la de su día), porque «el tema del día» es distinto cada día."""
    pend = sorted((p for p in pubs if p['id'] not in cache), key=lambda p: p['fecha'])
    grupos = {}
    for p in pend:
        grupos.setdefault(agenda_de(agenda, p['fecha'][:10])[0], []).append(p)
    for dag, del_dia in grupos.items():
        temas = (((agenda.get(dag) or {}).get(ci['id']) or {}).get('temas') or [])[:6] if dag else []
        txt_temas = '\n'.join(f"{i}. {t['etiqueta']}: {(t['titulares'] or [{}])[0].get('t') or ''}" for i, t in enumerate(temas, 1)) or '(no hay temas del día guardados)'
        for a in range(0, len(del_dia), LOTE_X):
            lote = del_dia[a:a + LOTE_X]
            lista = '\n'.join(f"{i}. [{p['de']} en {'TikTok' if p.get('red') == 'tiktok' else 'X'}, {fecha_corta(p['fecha'])}"
                              + (f", respuesta a @{p['a']}" if p.get('a') else (', respuesta' if p.get('es_respuesta') else '')) + '] '
                              + ' '.join(p['texto'].split())[:600] for i, p in enumerate(lote, 1))
            r = pedir(f"""Publicaciones en X y en TikTok de precandidatos a la alcaldía de {ci['nombre']} en 2027 (de TikTok solo se ve el texto que acompaña el video). Cada una dice entre corchetes quién la publicó.

PRECANDIDATOS:
{ficha(ci)}

TEMAS DEL DÍA en {ci['nombre']} (lo que más cubrieron los medios de la ciudad):
{txt_temas}

Para cada publicación di cuatro cosas.
"tema": uno solo de esta lista, escrito igual: {', '.join(TEMAS)}.
"hace": qué hace ahí quien publica, uno solo: "propone" (plantea una medida o una idea para la ciudad), "critica" (cuestiona a un gobierno, una entidad o una persona), "defiende lo suyo" (muestra su gestión, su trayectoria o su campaña), "apoya a otro" (respalda a otra persona o causa), "informa o comenta" (cuenta o comenta algo sin tomar partido), "otro".
"dia": el número del tema del día del que habla esa publicación, o 0 si no habla de ninguno. Solo vale si es el mismo hecho, no un asunto parecido. Ante la duda, 0.
"prueba": si "dia" no es 0, de 3 a 12 palabras seguidas de la publicación, copiadas letra por letra, que muestran que habla de ese tema. Si "dia" es 0, "".

PUBLICACIONES:
{lista}

Responde {{"pubs":[{{"i":1,"tema":"…","hace":"…","dia":0,"prueba":""}}]}} con las {len(lote)} publicaciones, en orden.""", salida=90 * len(lote) + 300) or {}
            for o in r.get('pubs') or []:
                try:
                    i, tema, hace, dia = int(o['i']), str(o['tema']).strip().lower(), str(o['hace']).strip().lower(), int(o.get('dia') or 0)
                except (KeyError, TypeError, ValueError):
                    continue
                if not 1 <= i <= len(lote):
                    continue
                p, prueba = lote[i - 1], ' '.join(str(o.get('prueba') or '').split())
                descartada = None
                if dia and not (1 <= dia <= len(temas) and len(norm(prueba).strip()) >= 8 and norm(prueba).strip() in norm(p['texto'])):
                    descartada, dia = prueba or '(sin prueba)', 0       # dijo que respondía pero no lo probó con las palabras de la publicación
                cache[p['id']] = {'tema': tema if tema in TEMAS else 'otro', 'hace': hace if hace in HACE else 'otro',
                                  'dia': temas[dia - 1]['etiqueta'] if dia else None, 'dia_fecha': dag if dia else None,
                                  'prueba': prueba if dia else None, **({'sin_probar': descartada} if descartada else {})}
    return len(pend)


def resumen_x(c, cuenta, pubs, cache, hoy):
    hace2, hace7 = (hoy - dt.timedelta(days=2)).isoformat(), (hoy - dt.timedelta(days=7)).isoformat()
    leidas = [{**p, **cache[p['id']]} for p in pubs if p['id'] in cache]
    leidas.sort(key=lambda p: p['fecha'], reverse=True)
    r7, r2 = [p for p in leidas if p['fecha'][:10] > hace7], [p for p in leidas if p['fecha'][:10] > hace2]
    cuenta_de = lambda xs, k: sorted(((v, sum(1 for p in xs if p[k] == v)) for v in {p[k] for p in xs}), key=lambda kv: -kv[1])
    return {'cuentas': {red: {'usuario': v.get('usuario'), 'seguidores': v.get('seguidores')} for red, v in cuenta.items() if not v.get('dudosa')},
            'n2': len(r2), 'n7': len(r7), 'por_red2': {red: sum(1 for p in r2 if p.get('red', 'x') == red) for red in ('x', 'tiktok')},
            'interaccion2': sum(p['interaccion'] for p in r2), 'vistas2': sum(p.get('vistas') or 0 for p in r2),
            'hace': cuenta_de(r7, 'hace'), 'temas': cuenta_de(r7, 'tema')[:5],
            'del_dia2': sum(1 for p in r2 if p['dia']), 'sin_leer': len(pubs) - len(leidas),
            'pubs': [{k: p.get(k) for k in ('red', 'url', 'texto', 'fecha', 'likes', 'rts', 'respuestas', 'vistas', 'es_respuesta', 'a', 'tema', 'hace', 'dia', 'dia_fecha', 'prueba')}
                     for p in leidas[:12]]}


def temas_del_dia(cid, agenda, cands_x, hoy):
    """Por cada tema de la agenda de hoy y de ayer: quién habló de él en X y con qué palabras."""
    out = []
    for fecha in sorted(agenda, reverse=True)[:2]:
        for t in ((agenda[fecha].get(cid) or {}).get('temas') or [])[:6]:
            quienes = [{'nombre': n, 'url': p['url'], 'prueba': p['prueba'], 'hace': p['hace']}
                       for n, x in cands_x.items() for p in x['pubs'] if p['dia'] == t['etiqueta'] and p['dia_fecha'] == fecha]
            out.append({'fecha': fecha, 'etiqueta': t['etiqueta'], 'n': t['n'], 'medios': t['medios'],
                        'titular': (t['titulares'] or [{}])[0], 'quienes': quienes})
    return out


# ── 5 · análisis del día, a pedido ────────────────────────────────────────
def analisis(cid, dias):
    mon, notas, xj = json.loads(MONITOR.read_text()), json.loads(NOTAS.read_text()), (json.loads(XJSON.read_text()) if XJSON.exists() else {})
    lec = json.loads(SALIDA.read_text()) if SALIDA.exists() else {}
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    ci = next((c for c in mon['ciudades'] if c['id'] == cid), None)
    if not ci:
        raise SystemExit(f'ALTO: no hay ciudad «{cid}»')
    ahora = dt.datetime.now(BOG)
    desde = (ahora - dt.timedelta(days=dias)).isoformat(timespec='minutes')
    nombres = [c['nombre'] for c in ci['candidatos']]
    fuentes, lineas = {}, []
    # Prensa: titulares que nombran a un aspirante (sin los ajenos) y los de la carrera.
    vistos = set()
    for c in ci['candidatos']:
        for x in (notas['candidatos'].get(c['nombre']) or {}).get('notas') or []:
            t = (cache.get('tonos') or {}).get(clave(c['nombre'], x['t'])) or {}
            if x['f'] < desde or not x['p'] or t.get('tono') == 'ajeno' or norm(x['t'])[:70] in vistos:
                continue
            vistos.add(norm(x['t'])[:70])
            k = f'P{len([f for f in fuentes if f[0] == "P"]) + 1}'
            fuentes[k] = {'tipo': 'prensa', 't': x['t'], 'm': x['m'], 'f': x['f'], 'u': x['u']}
            lineas.append(f"{k}. [{x['m']}, {fecha_corta(x['f'])}; sobre {c['nombre']}; tono {t.get('tono') or 'sin leer'}] {x['t']}")
    for x in ((ci.get('carrera') or {}).get('titulares') or []):
        if x['f'] >= desde and norm(x['t'])[:70] not in vistos:
            vistos.add(norm(x['t'])[:70])
            k = f'P{len([f for f in fuentes if f[0] == "P"]) + 1}'
            fuentes[k] = {'tipo': 'prensa', 't': x['t'], 'm': x['m'], 'f': x['f'], 'u': x['u']}
            lineas.append(f"{k}. [{x['m']}, {fecha_corta(x['f'])}; la carrera] {x['t']}")
    prensa = '\n'.join(lineas[:40]) or '(sin titulares en este lapso)'
    # Agenda de la ciudad.
    ag = xj.get('agenda') or {}
    temas = []
    for fecha in sorted(ag, reverse=True)[:dias]:
        for t in ((ag[fecha].get(cid) or {}).get('temas') or [])[:5]:
            k = f'A{len(temas) + 1}'
            tit = (t['titulares'] or [{}])[0]
            fuentes[k] = {'tipo': 'agenda', 't': f"{t['etiqueta']}: {tit.get('t') or ''}", 'm': tit.get('m'), 'f': fecha, 'u': tit.get('u')}
            temas.append(f"{k}. [{fecha_corta(fecha)}, {t['n']} notas en {t['medios']} medios] {t['etiqueta']}: {tit.get('t') or ''}")
    # X: lo publicado en el lapso, lo de más interacción primero.
    pubs = sorted((p for p in (xj.get('pubs') or {}).values() if p['ciudad'] == cid and p['fecha'] >= desde and p['de'] in nombres
                   and not (((xj.get('cuentas') or {}).get(p['de']) or {}).get(p.get('red', 'x')) or {}).get('dudosa')), key=lambda p: -p['interaccion'])[:30]
    equis = []
    for i, p in enumerate(pubs, 1):
        e = (cache.get('x') or {}).get(p['id']) or {}
        fuentes[f'X{i}'] = {'tipo': 'x', 't': ' '.join(p['texto'].split())[:400], 'm': p['de'], 'f': p['fecha'], 'u': p['url']}
        equis.append(f"X{i}. [{p['de']} en {'TikTok' if p.get('red') == 'tiktok' else 'X'}, {fecha_corta(p['fecha'])}; {p['likes']} me gusta, {p['rts']} republicaciones"
                     + (f"; {e['hace']}" if e.get('hace') else '') + (f"; habla del tema del día «{e['dia']}»" if e.get('dia') else '') + f"] {' '.join(p['texto'].split())[:400]}")
    # Google: búsquedas de los últimos días contra los anteriores (cifras del programa, no del modelo).
    tr, google = ci.get('trends') or {}, []
    for n in nombres:
        v = (tr.get('series') or {}).get(n)
        if v and any(v[-2 * max(dias, 3):]):
            ult, ant = sum(v[-max(dias, 3):]), sum(v[-2 * max(dias, 3):-max(dias, 3)])
            google.append(f"{n}: {round(ult)} en los últimos {max(dias, 3)} días, {round(ant)} en los {max(dias, 3)} anteriores")
    if google:
        fuentes['G'] = {'tipo': 'google', 't': 'Google Trends, Colombia. ' + ' · '.join(google), 'm': 'Google Trends', 'f': (tr.get('fechas') or [''])[-1], 'u': None}
    lapso = 'las últimas 24 horas' if dias == 1 else f'los últimos {dias} días'
    r = pedir(f"""Vas a escribir el análisis del día de la carrera por la alcaldía de {ci['nombre']} (elecciones en octubre de 2027), con lo que pasó en {lapso}.
Aspirantes que se siguen: {', '.join(nombres)}.

Escribe de 3 a 6 puntos, del más importante al menos. Cada punto tiene:
"titulo": hasta 8 palabras.
"texto": una o dos frases en español llano. Di qué pasó y a quién le toca; sin adjetivos, sin consejos, sin predicciones.
"fuentes": los códigos (P3, X5, A1, G) de las líneas que lo sostienen. Sin fuente no hay punto.
Reglas: solo lo que está en las líneas de abajo; ningún nombre, cifra ni hecho que no esté ahí. No interpretes lo que un titular no dice (si dice «mensaje», no digas de qué tipo). Si un aspirante no aparece, no lo menciones. Si casi no hay material, escribe menos puntos. Cuando sirva, di quién habló del tema del día en X y quién no publicó nada sobre eso.

PRENSA (titulares):
{prensa}

TEMAS DEL DÍA EN LA CIUDAD (agenda de los medios locales):
{chr(10).join(temas) or '(sin agenda guardada)'}

REDES (publicaciones de los aspirantes en X y TikTok):
{chr(10).join(equis) or '(sin publicaciones en este lapso)'}

GOOGLE (búsquedas en Colombia, escala 0-100):
{'G. ' + ' · '.join(google) if google else '(sin volumen de búsquedas)'}

Responde {{"puntos":[{{"titulo":"…","texto":"…","fuentes":["P1","X2"]}}]}}""", salida=1400) or {}
    puntos, botados = [], []
    for p in (r.get('puntos') or [])[:6]:
        try:
            titulo, texto = str(p['titulo']).strip(), str(p['texto']).strip()
            cods = [str(k).strip().upper() for k in p['fuentes'] if str(k).strip().upper() in fuentes]
        except (KeyError, TypeError):
            continue
        if not texto or not cods:
            botados.append({'texto': texto, 'motivo': 'sin fuente válida'})
            continue
        citados = [{'t': fuentes[k]['t'], 'm': fuentes[k]['m'] or ''} for k in cods]
        motivo = frase_valida(titulo + '. ' + texto, citados, ' '.join(nombres) + ' ' + ci['nombre'] + ' X TikTok Google Trends')
        if motivo:
            botados.append({'texto': texto, 'motivo': motivo})
            continue
        puntos.append({'titulo': titulo, 'texto': texto, 'fuentes': [fuentes[k] for k in cods]})
    res = {'generado': ahora.isoformat(timespec='minutes'), 'dias': dias, 'modelo': MODELO, 'puntos': puntos, 'botados': botados,
           'material': {'prensa': len([k for k in fuentes if k[0] == 'P']), 'x': len(pubs), 'temas': len(temas), 'google': len(google)},
           'noticias_del': mon.get('generado'), 'x_del': xj.get('generado')}
    todo = json.loads(ANALISIS.read_text()) if ANALISIS.exists() else {}
    todo[cid] = res
    ANALISIS.write_text(json.dumps(todo, ensure_ascii=False))
    bitacora(f"ANÁLISIS · {ci['nombre']} · {dias} d · {len(puntos)} puntos, {len(botados)} botados · prensa {res['material']['prensa']}, X {len(pubs)}")
    return res


def huella(*partes):
    return hashlib.sha1(json.dumps([PR, *partes], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--solo', help='id de una ciudad (bogota, medellin, cali, barranquilla, bucaramanga)')
    ap.add_argument('--subir', action='store_true', help='sube lectura.json comprimido a S3')
    ap.add_argument('--analisis', metavar='CIUDAD', help='solo el análisis del día de esa ciudad (no relee lo demás)')
    ap.add_argument('--dias', type=int, default=1, choices=(1, 2))
    a = ap.parse_args()
    if a.analisis:
        r = analisis(a.analisis, a.dias)
        if a.subir:
            subir(ANALISIS, 'analisis.json')
        print(json.dumps(r, ensure_ascii=False))
        return
    if not NOTAS.exists():
        raise SystemExit('ALTO: falta notas.json. Corre primero build.py (o «Actualizar y leer» en la app).')
    mon = json.loads(MONITOR.read_text())
    notas = json.loads(NOTAS.read_text())
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    if cache.get('pr') != PR:
        cache = {'pr': PR, 'tonos': {}, 'semana': {}, 'carrera': {}}
    cache.setdefault('x', {})
    xj = json.loads(XJSON.read_text()) if XJSON.exists() else {}
    xpubs, xcuentas, xagenda = xj.get('pubs') or {}, xj.get('cuentas') or {}, xj.get('agenda') or {}
    try:        # las cuentas que se siguen, aunque no hayan publicado en estos días
        conf = json.loads((AQUI / 'cuentas-redes.json').read_text()).get('cuentas', {})
    except (OSError, ValueError):
        conf = {}
    previa = json.loads(SALIDA.read_text()) if SALIDA.exists() else {}
    hoy = dt.datetime.now(BOG).date()
    hace7 = (hoy - dt.timedelta(days=7)).isoformat()
    hace14 = (hoy - dt.timedelta(days=14)).isoformat()
    guardar = lambda: CACHE.write_text(json.dumps(cache, ensure_ascii=False))

    ciudades = [c for c in mon['ciudades'] if not a.solo or c['id'] == a.solo]
    total, hechos, ini, leidos = 4 * len(ciudades), 0, time.time(), 0
    bitacora(f"INICIO · notas del {notas['generado'][:16]} · {len(ciudades)} ciudades")
    res = dict(previa.get('ciudades') or {})

    def paso(que, ci):
        nonlocal hechos
        avance(paso='leyendo', hechos=hechos, total=total, actual=f"{que} · {ci['nombre']}")
        hechos += 1

    for ci in ciudades:
        # 1 · tono y tema de los titulares de toda la ciudad
        paso('Tono de los titulares', ci)
        n_t = leer_tonos(ci, notas, cache['tonos'])
        guardar()
        # 2 · redes de toda la ciudad
        paso('Publicaciones en redes', ci)
        cuentas = {}
        for c in ci['candidatos']:
            cu = dict(xcuentas.get(c['nombre']) or {})
            for red in ('x', 'tiktok'):          # cuenta que se sigue y no publicó en la ventana: va con cero, no como «sin cuenta»
                if (conf.get(c['nombre']) or {}).get(red) and red not in cu:
                    cu[red] = {'usuario': conf[c['nombre']][red], 'seguidores': None}
            cuentas[c['nombre']] = cu
        validas = [p for p in xpubs.values() if p['ciudad'] == ci['id'] and p['de'] in cuentas
                   and p.get('red', 'x') in cuentas[p['de']] and not cuentas[p['de']][p.get('red', 'x')].get('dudosa')]
        n_x = leer_x(ci, validas, xagenda, cache['x'])
        guardar()
        leidos += n_t + n_x
        # 3 · la semana de cada aspirante, todos en una pregunta
        paso('La semana de cada aspirante', ci)
        cands, semanas = {}, {}
        for c in ci['candidatos']:
            mias = (notas['candidatos'].get(c['nombre']) or {}).get('notas') or []
            prot = [dict(x) for x in mias if x['p']]
            for x in prot:
                x.update(cache['tonos'].get(clave(c['nombre'], x['t'])) or {'tono': None, 'tema': None})
            propias = [x for x in prot if x['tono'] and x['tono'] != 'ajeno']
            cuenta = lambda xs: {t: sum(1 for x in xs if x['tono'] == t) for t in TONOS[:3]}
            temas = {}
            for x in propias:
                temas[x['tema']] = temas.get(x['tema'], 0) + 1
            semanas[c['nombre']] = [x for x in propias if x['f'][:10] > hace7]
            cands[c['nombre']] = {
                'tono30': cuenta(propias), 'tono7': cuenta(semanas[c['nombre']]),
                'ajenas': sum(1 for x in prot if x['tono'] == 'ajeno'), 'ajenas7': sum(1 for x in prot if x['tono'] == 'ajeno' and x['f'][:10] > hace7),
                'ajenas7prev': sum(1 for x in prot if x['tono'] == 'ajeno' and hace14 < x['f'][:10] <= hace7),
                'sin_leer': sum(1 for x in prot if not x['tono']), 'sin_titular': len(mias) - len(prot),
                'temas': sorted(temas.items(), key=lambda kv: -kv[1])[:5],
                'notas': [{k: x[k] for k in ('t', 'm', 'f', 'u', 'tono', 'tema')} for x in prot if x['tono']],
            }
            cu, buenas = cuentas[c['nombre']], {red for red, v in cuentas[c['nombre']].items() if not v.get('dudosa')}
            if buenas:
                cands[c['nombre']]['x'] = resumen_x(c, cu, [p for p in validas if p['de'] == c['nombre']], cache['x'], hoy)
            if len(buenas) < len(cu):
                cands[c['nombre']].setdefault('x', {})['dudosas'] = [f"{red} @{v.get('usuario')}" for red, v in cu.items() if v.get('dudosa')]
        leer_semanas(ci, semanas, cache['semana'])
        guardar()
        for n, k in cands.items():
            k['semana'] = (cache['semana'].get(n) or {}).get('frases', []) if semanas[n] else []
        # 4 · la carrera
        paso('La carrera', ci)
        tit = ((ci.get('carrera') or {}).get('titulares') or [])[:15]
        h = huella([x['t'] for x in tit])
        if tit and cache['carrera'].get(ci['id'], {}).get('h') != h:
            nombres = ' '.join(f"{c['nombre']} {c.get('alias', '')}" for c in ci['candidatos'])
            r = leer_frases(f"Estos son los titulares del último mes sobre la carrera por la alcaldía de {ci['nombre']} en 2027. "
                            f"Di qué está pasando en esa carrera, empezando por lo más reciente.", tit, f"{ci['nombre']} {nombres}", 3)
            cache['carrera'][ci['id']] = {'h': h, **r}
            guardar()
        res[ci['id']] = {'nombre': ci['nombre'], 'carrera': (cache['carrera'].get(ci['id']) or {}).get('frases', []) if tit else [],
                         'candidatos': cands,
                         'dia': temas_del_dia(ci['id'], xagenda, {n: k['x'] for n, k in cands.items() if (k.get('x') or {}).get('pubs')}, hoy)}
        tt = {t: sum(k['tono30'][t] for k in cands.values()) for t in TONOS[:3]}
        bitacora(f"· {ci['nombre']}: {n_t} titulares y {n_x} publicaciones nuevos · tono 30d +{tt['favorable']} −{tt['desfavorable']} ={tt['neutro']} · "
                 f"semana de {sum(1 for k in cands.values() if k['semana'])} · carrera {len(res[ci['id']]['carrera'])} frases · "
                 f"temas del día con respuesta {sum(1 for t in res[ci['id']]['dia'] if t['quienes'])} de {len(res[ci['id']]['dia'])}")
        # se escribe al cerrar cada ciudad: si la corrida se corta, lo leído ya se ve
        SALIDA.write_text(json.dumps({'generado': dt.datetime.now(BOG).isoformat(timespec='minutes'), 'notas_del': notas['generado'], 'modelo': MODELO, 'pr': PR,
                                      'aviso': 'Lectura hecha por una inteligencia artificial que corre en el computador de Ricardo. Lee solo titulares '
                                               'y publicaciones, y nadie la revisó. El tono es el del titular, no el de la nota.',
                                      'temas': list(TEMAS), 'x_del': xj.get('generado'), 'x_gasto_hoy_usd': xj.get('gastado_hoy_usd'), 'ciudades': res}, ensure_ascii=False))

    seg = int(time.time() - ini)
    avance(paso='listo', hechos=hechos, total=total, actual=None, seg=seg, leidos=leidos)
    bitacora(f"FIN · {leidos} titulares y publicaciones nuevos · {seg // 60} min {seg % 60} s → {SALIDA.name} {SALIDA.stat().st_size // 1024} KB")
    if a.subir:
        subir(SALIDA)


S3_DIR = 'ricardoruiz.co/congreso-2026/output/monitor-alcaldias/'


def subir(ruta, nombre='lectura.json'):
    """Igual que build.py: comprimido y verificado leyéndolo por la URL pública."""
    import gzip, subprocess, tempfile
    S3_KEY = S3_DIR + nombre
    URL_PUBLICA = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/' + S3_KEY
    cuerpo = ruta.read_bytes()
    with tempfile.NamedTemporaryFile(suffix='.json.gz', delete=False) as t:
        t.write(gzip.compress(cuerpo, 9))
    subprocess.run(['aws', 's3', 'cp', t.name, 's3://elecciones-2026/' + S3_KEY, '--content-type', 'application/json',
                    '--content-encoding', 'gzip', '--cache-control', 'public, max-age=300', '--only-show-errors'], check=True)
    Path(t.name).unlink()
    ua = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'}
    with urllib.request.urlopen(urllib.request.Request(URL_PUBLICA + '?v=' + str(time.time()), headers=ua), timeout=30) as r:
        raw = r.read()
        if r.headers.get('Content-Encoding') == 'gzip' or raw[:2] == b'\x1f\x8b':
            raw = gzip.decompress(raw)
    if raw != cuerpo:
        raise SystemExit('ALTO: lo subido no coincide con el archivo local')
    bitacora('subido y verificado:', URL_PUBLICA)


if __name__ == '__main__':
    sys.exit(main())
