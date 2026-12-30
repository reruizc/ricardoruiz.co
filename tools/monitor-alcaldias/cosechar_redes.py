#!/usr/bin/env python3
"""Monitor de alcaldías · lo que publican los aspirantes en X y en TikTok, por Apify, con tope de US$1 al día entre las dos.

Trae las publicaciones propias de las cuentas de `cuentas-redes.json` (X: sin retuits, con
respuestas; TikTok: el texto que acompaña cada video y sus cifras, no lo que se dice en el video)
y guarda la agenda del día de cada ciudad (los temas que cubren varios medios, del rastreo de
`escucha`) para que leer.py mida si los aspirantes responden al tema del día.

    python3 tools/monitor-alcaldias/cosechar_redes.py              # ensayo: muestra las consultas y el costo máximo, no gasta
    python3 tools/monitor-alcaldias/cosechar_redes.py --gastar     # la corrida diaria
    python3 tools/monitor-alcaldias/cosechar_redes.py --gastar --solo cali --red x

PLATA. X: actor `apidojo/tweet-scraper`, US$0,40 por 1.000 publicaciones. TikTok: `apidojo/tiktok-scraper`,
US$0,30 por 1.000 (pide traer al menos 10 por perfil; el filtro de fecha corre antes de cobrar). Frenos:
  1 · `redes-gasto.json` lleva lo gastado cada día (hora de Bogotá). Con US$1 gastado no arranca nada más.
  2 · Cada corrida lleva `maxTotalChargeUsd` (lo hace cumplir Apify) = lo que queda del día, nunca más.
  3 · `maxItems` por corrida (TOPE_CIUDAD en X, TOPE_TIKTOK en TikTok) y aborto si el dataset lo pasa.
  4 · X va una corrida por ciudad: una cuenta que publica mucho no se come a las demás ciudades.
El costo real se lee de Apify; si no lo da, se cuenta ítems × tarifa. Techo teórico de un día normal:
5 ciudades × US$0,10 + TikTok US$0,14 = US$0,64.

LLAVE. `APIFY_TOKEN` del entorno o de `~/.config/caudal/redes.env` (la misma de la escucha de Caudal).
Sin llave no falla: hace ensayo y sale con 0, para que la corrida diaria siga con las noticias.

⚠️ El actor a veces responde vacío sin razón: se reintenta. Cero trinos no es «no publicó» hasta el tercer intento.
⚠️ Una cuenta cuyo nombre visible no se parece al del aspirante queda `dudosa` y no se lee: revisar `cuentas-redes.json`.
"""
import argparse, datetime as dt, email.utils, json, os, re, sys, time, unicodedata
import urllib.error, urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
D = RAIZ / 'Bases de datos' / 'monitor-alcaldias'
CUENTAS, SALIDA, GASTO = AQUI / 'cuentas-redes.json', D / 'redes.json', D / 'redes-gasto.json'
ENV_FILE = Path.home() / '.config' / 'caudal' / 'redes.env'
API = 'https://api.apify.com/v2'
ACTOR = 'apidojo/tweet-scraper'
ACTOR_TIKTOK = 'apidojo/tiktok-scraper'
ESCUCHA = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/escucha/noticias/'
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'}
BOG = dt.timezone(dt.timedelta(hours=-5))

TOPE_DIA = 1.00       # USD. El tope que pidió Ricardo (29-dic-2026). No subirlo sin que él lo diga.
PRECIO_1K = 0.40      # USD por 1.000 publicaciones
TOPE_CIUDAD = 200     # publicaciones de X por ciudad y corrida (US$0,08)
PRECIO_1K_TIKTOK = 0.30
TOPE_TIKTOK = 400     # publicaciones de TikTok por corrida, todas las ciudades (US$0,12)
POR_PERFIL_TIKTOK = 10  # el actor pide traer al menos 10 por perfil
DIAS_ATRAS = 2        # `since:` va en fecha UTC: con dos días no se pierde la noche anterior; lo repetido no se guarda dos veces
INTENTOS, PAUSA, ESPERA_MAX = 3, 8, 300
GUARDAR_DIAS = 30


def fold(s):
    return re.sub(r'[^a-z0-9 ]+', ' ', unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower())


def token():
    t = os.environ.get('APIFY_TOKEN', '').strip()
    if not t and ENV_FILE.exists():
        for linea in ENV_FILE.read_text().splitlines():
            if linea.strip().startswith('APIFY_TOKEN='):
                t = linea.split('=', 1)[1].strip().strip('"').strip("'")
    return t


def lee(ruta, defecto):
    try:
        return json.loads(ruta.read_text('utf-8'))
    except Exception:
        return defecto


def api(ruta, tok, metodo='GET', cuerpo=None, timeout=90):
    req = urllib.request.Request(f"{API}{ruta}", data=json.dumps(cuerpo).encode() if cuerpo is not None else None, method=metodo,
                                 headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            d = json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        txt = e.read().decode('utf-8', 'replace')
        try:
            txt = json.loads(txt).get('error', {}).get('message', txt)
        except ValueError:
            pass
        raise RuntimeError(f'Apify HTTP {e.code}: {txt[:300]}') from None
    return d.get('data', d) if isinstance(d, dict) else d


def correr(tok, entrada, max_usd, actor=ACTOR, tope=TOPE_CIUDAD):
    run = api(f"/acts/{actor.replace('/', '~')}/runs?maxTotalChargeUsd={max_usd:.3f}", tok, 'POST', entrada)
    inicio, estado = time.time(), run
    while estado.get('status') in ('READY', 'RUNNING'):
        if time.time() - inicio > ESPERA_MAX:
            api(f"/actor-runs/{run['id']}/abort", tok, 'POST', {})
            raise RuntimeError(f'el actor pasó de {ESPERA_MAX} s y se abortó')
        time.sleep(5)
        estado = api(f"/actor-runs/{run['id']}", tok)
        try:
            if (api(f"/datasets/{estado['defaultDatasetId']}", tok).get('itemCount') or 0) > tope * 1.5:
                api(f"/actor-runs/{run['id']}/abort", tok, 'POST', {})
                print('    FRENO: el dataset pasó del tope y se abortó la corrida')
                estado = api(f"/actor-runs/{run['id']}", tok)
                break
        except RuntimeError:
            pass
    if estado.get('status') not in ('SUCCEEDED', 'ABORTED', 'ABORTING'):
        raise RuntimeError(f"el actor terminó en {estado.get('status')}")
    items = api(f"/datasets/{estado['defaultDatasetId']}/items?clean=true&limit=2000", tok, timeout=120)
    usd = estado.get('usageTotalUsd') or (estado.get('stats') or {}).get('usageTotalUsd')
    return (items if isinstance(items, list) else []), usd, estado.get('id')


def fecha_iso(v):
    if not v:
        return ''
    if isinstance(v, (int, float)) or str(v).isdigit():
        return dt.datetime.fromtimestamp(int(v), BOG).isoformat(timespec='minutes')
    try:
        return email.utils.parsedate_to_datetime(v).astimezone(BOG).isoformat(timespec='minutes')
    except Exception:
        pass
    try:
        return dt.datetime.strptime(v, '%a %b %d %H:%M:%S %z %Y').astimezone(BOG).isoformat(timespec='minutes')
    except Exception:
        try:
            return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00')).astimezone(BOG).isoformat(timespec='minutes')
        except Exception:
            return ''


def num(v):
    try:
        return int(v or 0)
    except (TypeError, ValueError):
        return 0


def consultas(usuarios, desde):
    """`(from:a OR from:b) since:AAAA-MM-DD -filter:retweets`, partido si pasa de 512 letras (límite del actor)."""
    out, lote = [], []
    arma = lambda us: f"({' OR '.join('from:' + u for u in us)}) since:{desde} -filter:retweets"
    for u in usuarios:
        if lote and len(arma(lote + [u])) > 480:
            out.append(arma(lote)); lote = []
        lote.append(u)
    if lote:
        out.append(arma(lote))
    return out


def se_parece(nombre, nombre_red, usuario):
    """Algún nombre o apellido del aspirante tiene que estar en el nombre que muestra la cuenta o en el usuario.
    La cuenta ya viene confirmada con fuente en cuentas-redes.json: esto solo ataja un usuario mal copiado
    que cae en la cuenta de otra persona. (Exigir dos partes marcaba como dudosa a @jdoviedoar, que se muestra «jdoviedoar».)"""
    blob = fold(nombre_red) + ' ' + fold(usuario).replace(' ', '')
    return any(p in blob for p in fold(nombre).split() if len(p) > 3)


def agenda_ciudad(cid):
    """Los temas del día: historias que cubren varios medios en 24 horas (Lambdas agenda-nacional-*, cada hora)."""
    try:
        with urllib.request.urlopen(urllib.request.Request(ESCUCHA + cid + '/historias-24h.json', headers=UA), timeout=30) as r:
            raw = r.read()
        if raw[:2] == b'\x1f\x8b':
            import gzip
            raw = gzip.decompress(raw)
        h = json.loads(raw)
    except Exception as e:
        print(f'    agenda de {cid}: no se pudo leer ({e})')
        return None
    out = []
    for x in (h.get('historias') or [])[:6]:
        tit = x.get('titulares') or []
        out.append({'etiqueta': x.get('etiqueta') or '', 'n': x.get('n') or 0, 'medios': len(x.get('medios') or []), 'tema': x.get('tema'),
                    'titulares': [{'t': t.get('titulo'), 'm': t.get('medio'), 'u': t.get('url')} for t in tit[:3]]})
    return {'corte': h.get('generado_en'), 'notas': h.get('n_eventos'), 'temas': out}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--gastar', action='store_true', help='sin esto es ensayo: no llama a Apify')
    ap.add_argument('--solo')
    ap.add_argument('--red', choices=('x', 'tiktok'), help='solo una red')
    a = ap.parse_args()
    base = json.loads((AQUI / 'precandidatos.json').read_text())
    cuentas = lee(CUENTAS, {}).get('cuentas', {})
    arch = lee(SALIDA, {})
    arch = {'pubs': arch.get('pubs', {}), 'agenda': arch.get('agenda', {}), 'cuentas': arch.get('cuentas', {}), 'corridas': arch.get('corridas', {})}
    gasto = lee(GASTO, {})
    ahora = dt.datetime.now(BOG)
    hoy = ahora.date().isoformat()
    dia = gasto.setdefault(hoy, {'usd': 0.0, 'corridas': []})
    desde = (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=DIAS_ATRAS)).isoformat()
    tok = token()
    ensayo = not (a.gastar and tok)
    if a.gastar and not tok:
        print(f'  sin APIFY_TOKEN (entorno o {ENV_FILE}): ensayo')
    print(f"Redes · {'ENSAYO' if ensayo else 'corrida'} · gastado hoy US${dia['usd']:.3f} de {TOPE_DIA:.2f} · desde {desde}")

    def cobrar(red, ciudad, run_id, n, usd, precio):
        cobro = max(float(usd or 0), n * precio / 1000)
        dia['usd'] = round(dia['usd'] + cobro, 4)
        dia['corridas'].append({'red': red, 'ciudad': ciudad, 'id': run_id, 'items': n, 'usd': round(cobro, 4), 'hora': dt.datetime.now(BOG).strftime('%H:%M')})
        GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1))      # se anota apenas se gasta
        return cobro

    def cuenta_vista(nombre, red, usuario, nombre_red, seguidores):
        arch['cuentas'].setdefault(nombre, {})[red] = {'usuario': usuario, 'nombre': nombre_red, 'seguidores': num(seguidores),
                                                        'dudosa': not se_parece(nombre, nombre_red or '', usuario or ''), 'visto': hoy}

    for ci in base['ciudades']:
        if a.solo and ci['id'] != a.solo:
            continue
        ag = agenda_ciudad(ci['id'])
        if ag:
            arch['agenda'].setdefault(hoy, {})[ci['id']] = ag
        if a.red == 'tiktok':
            continue
        de = {}                                       # usuario en minúscula → nombre del aspirante
        for c in ci['candidatos']:
            u = (cuentas.get(c['nombre']) or {}).get('x')
            if u:
                de[u.lower()] = c['nombre']
        sin = [c['nombre'] for c in ci['candidatos'] if not (cuentas.get(c['nombre']) or {}).get('x')]
        qs = consultas(sorted(de), desde)
        techo = TOPE_CIUDAD * PRECIO_1K / 1000 + 0.02
        print(f"· {ci['nombre']} · X: {len(de)} cuentas" + (f" · sin cuenta: {', '.join(sin)}" if sin else '') + f" · hasta US${techo:.2f}")
        if ensayo or not de:
            for q in qs:
                print('    ', q)
            continue
        est = {'hora': ahora.isoformat(timespec='minutes'), 'traidas': 0, 'nuevas': 0, 'usd': 0.0, 'error': None, 'intentos': 0}
        items = []
        for intento in range(1, INTENTOS + 1):
            queda = TOPE_DIA - dia['usd']
            if queda < 0.03:
                est['error'] = f'tope del día alcanzado (US${dia["usd"]:.2f})'
                print('    ALTO:', est['error'])
                break
            est['intentos'] = intento
            try:
                crudos, usd, run_id = correr(tok, {'searchTerms': qs, 'maxItems': TOPE_CIUDAD, 'sort': 'Latest'}, min(queda, techo))
            except (RuntimeError, OSError) as e:
                est['error'] = str(e)[:200]
                print('    error:', est['error'])
            else:
                est['error'] = None
                items = [it for it in crudos if isinstance(it, dict) and not it.get('noResults') and not it.get('demo') and it.get('type') != 'mock_tweet']
                est['usd'] = round(est['usd'] + cobrar('x', ci['id'], run_id, len(items), usd, PRECIO_1K), 4)
                if items:
                    break
            if intento < INTENTOS:
                time.sleep(PAUSA)
        for it in items:
            au = it.get('author') or {}
            usuario = str(au.get('userName') or '').lower()
            pid, texto = str(it.get('id') or ''), (it.get('fullText') or it.get('text') or '').strip()
            if usuario not in de or not pid or not texto or it.get('isRetweet') or texto.startswith('RT @'):
                continue
            nombre = de[usuario]
            cuenta_vista(nombre, 'x', au.get('userName'), au.get('name'), au.get('followers'))
            est['traidas'] += 1
            m = {'likes': num(it.get('likeCount')), 'rts': num(it.get('retweetCount')), 'respuestas': num(it.get('replyCount')),
                 'citas': num(it.get('quoteCount')), 'vistas': num(it.get('viewCount'))}
            nueva = pid not in arch['pubs']
            est['nuevas'] += nueva
            arch['pubs'][pid] = {'id': pid, 'red': 'x', 'de': nombre, 'ciudad': ci['id'], 'url': it.get('url') or f'https://x.com/{usuario}/status/{pid}',
                                 'texto': texto[:1200], 'fecha': fecha_iso(it.get('createdAt')), 'es_respuesta': bool(it.get('isReply')),
                                 'a': it.get('inReplyToUsername') or None, 'es_cita': bool(it.get('isQuote')), **m,
                                 'interaccion': m['likes'] + 2 * m['rts'] + m['respuestas'] + m['citas']}
        arch['corridas'][ci['id']] = est
        print(f"    {est['traidas']} publicaciones ({est['nuevas']} nuevas) · US${est['usd']:.3f} · intentos {est['intentos']}")

    # ── TikTok: una sola corrida con todos los perfiles; el tope va por perfil ──
    if a.red != 'x':
        de = {}                                       # usuario → (nombre, ciudad)
        for ci in base['ciudades']:
            if a.solo and ci['id'] != a.solo:
                continue
            for c in ci['candidatos']:
                u = (cuentas.get(c['nombre']) or {}).get('tiktok')
                if u:
                    de[u.lower().lstrip('@')] = (c['nombre'], ci['id'])
        techo = min(TOPE_TIKTOK, len(de) * POR_PERFIL_TIKTOK) * PRECIO_1K_TIKTOK / 1000 + 0.02
        desde_tt = (ahora.date() - dt.timedelta(days=DIAS_ATRAS + 1)).isoformat()
        entrada = {'profiles': sorted(de), 'resultsPerPage': POR_PERFIL_TIKTOK, 'profileSorting': 'latest',
                   'oldestPostDateUnified': desde_tt, 'excludePinnedPosts': True, 'maxItems': min(TOPE_TIKTOK, len(de) * POR_PERFIL_TIKTOK)}
        print(f"· TikTok: {len(de)} cuentas · desde {desde_tt} · hasta US${techo:.2f}")
        if ensayo or not de:
            print('    ', json.dumps(entrada, ensure_ascii=False)[:300])
        else:
            est = {'hora': ahora.isoformat(timespec='minutes'), 'traidas': 0, 'nuevas': 0, 'usd': 0.0, 'error': None, 'intentos': 0}
            items = []
            for intento in range(1, INTENTOS + 1):
                queda = TOPE_DIA - dia['usd']
                if queda < 0.03:
                    est['error'] = f'tope del día alcanzado (US${dia["usd"]:.2f})'
                    print('    ALTO:', est['error'])
                    break
                est['intentos'] = intento
                try:
                    crudos, usd, run_id = correr(tok, entrada, min(queda, techo), ACTOR_TIKTOK, TOPE_TIKTOK)
                except (RuntimeError, OSError) as e:
                    est['error'] = str(e)[:200]
                    print('    error:', est['error'])
                else:
                    est['error'] = None
                    items = [it for it in crudos if isinstance(it, dict) and not it.get('noResults') and not it.get('demo') and (it.get('id') or it.get('postPage'))]
                    est['usd'] = round(est['usd'] + cobrar('tiktok', a.solo or 'todas', run_id, len(items), usd, PRECIO_1K_TIKTOK), 4)
                    if items:
                        break
                if intento < INTENTOS:
                    time.sleep(PAUSA)
            corte_tt = desde_tt
            for it in items:
                ch = it.get('channel') or it.get('authorMeta') or {}
                usuario = str(ch.get('username') or ch.get('name') or '').lower().lstrip('@')
                pid = str(it.get('id') or '')
                texto = (it.get('title') or it.get('text') or it.get('description') or '').strip()
                fecha = fecha_iso(it.get('uploadedAtFormatted') or it.get('createTimeISO') or it.get('uploadedAt') or it.get('createTime'))
                if usuario not in de or not pid:
                    continue
                nombre, cid = de[usuario]
                cuenta_vista(nombre, 'tiktok', ch.get('username') or ch.get('name'), ch.get('name') if ch.get('username') else ch.get('nickName'),
                             ch.get('followers') or ch.get('fans'))
                if not fecha or fecha[:10] < corte_tt:
                    continue                          # el filtro de fecha del actor no siempre aplica: lo viejo no se guarda
                est['traidas'] += 1
                m = {'likes': num(it.get('likes') or it.get('diggCount')), 'rts': num(it.get('shares') or it.get('shareCount')),
                     'respuestas': num(it.get('comments') or it.get('commentCount')), 'citas': 0, 'vistas': num(it.get('views') or it.get('playCount'))}
                k = 'tt' + pid
                est['nuevas'] += k not in arch['pubs']
                arch['pubs'][k] = {'id': k, 'red': 'tiktok', 'de': nombre, 'ciudad': cid, 'url': it.get('postPage') or it.get('webVideoUrl') or f'https://www.tiktok.com/@{usuario}/video/{pid}',
                                   'texto': (texto or '(video sin texto)')[:1200], 'fecha': fecha, 'es_respuesta': False, 'a': None, 'es_cita': False, **m,
                                   'interaccion': m['likes'] + 2 * m['rts'] + m['respuestas']}
            arch['corridas']['tiktok'] = est
            print(f"    {est['traidas']} publicaciones ({est['nuevas']} nuevas) · US${est['usd']:.3f} · intentos {est['intentos']}")

    corte = (ahora - dt.timedelta(days=GUARDAR_DIAS)).isoformat()
    arch['pubs'] = {k: v for k, v in arch['pubs'].items() if (v.get('fecha') or hoy) >= corte}
    arch['agenda'] = {k: v for k, v in arch['agenda'].items() if k >= corte[:10]}
    for k in [k for k in gasto if k < corte[:10]]:
        del gasto[k]
    arch.update({'generado': ahora.isoformat(timespec='minutes'), 'tope_dia_usd': TOPE_DIA, 'gastado_hoy_usd': dia['usd']})
    D.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(arch, ensure_ascii=False))          # la agenda del día se guarda también en ensayo
    if not ensayo:
        GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1))
    dud = [f"{n} ({red} @{c['usuario']} se llama «{c['nombre']}»)" for n, rs in arch['cuentas'].items() for red, c in rs.items() if c.get('dudosa')]
    if dud:
        print('  ⚠️ cuentas dudosas, no se leen:', '; '.join(dud))
    print(f"→ {SALIDA.name}: {len(arch['pubs'])} publicaciones guardadas · gastado hoy US${dia['usd']:.3f} de {TOPE_DIA:.2f}")


if __name__ == '__main__':
    sys.exit(main())
