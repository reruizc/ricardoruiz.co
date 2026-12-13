#!/usr/bin/env python3
"""
agenda-medios-aggregator · lambda_handler.py

Lee los .jsonl crudos producidos por agenda-medios-rss y genera
agregados pequeños para que el frontend (proyecto-dc/agenda.html)
los consuma con un solo fetch por ventana.

Trigger: EventBridge cada 1 hora.

Salidas (todas en s3://elecciones-2026/ricardoruiz.co/proyecto-dc/agenda/agregados/):
    nube-{6h|24h|5d}.json       top 50 palabras + count
    medios-{6h|24h|5d}.json     volumen por medio
    titulares-{6h|24h|5d}.json  últimos 20 titulares de la ventana
    actores-{6h|24h|5d}.json    top actores políticos mencionados (de enriched)
    temas-{6h|24h|5d}.json      distribución por macrotema (de enriched)
"""

import os
import re
import sys
import json
import unicodedata
from collections import Counter
from datetime import datetime, timezone, timedelta

S3_BUCKET = os.environ.get("AGENDA_S3_BUCKET", "elecciones-2026")
S3_PREFIX = os.environ.get("AGENDA_S3_PREFIX", "ricardoruiz.co/proyecto-dc/agenda")
RAW_PREFIX = f"{S3_PREFIX}/raw/medios"
ENRICHED_PREFIX = f"{S3_PREFIX}/enriched"
OUT_PREFIX = f"{S3_PREFIX}/agregados"

WINDOWS = {
    "6h":  timedelta(hours=6),
    "24h": timedelta(hours=24),
    "5d":  timedelta(days=5),
}
TOP_WORDS = 50
TOP_ACTORES = 30
TOP_HEADLINES = int(os.environ.get("AGENDA_TOP_TITULARES", "20"))

# AGENDA_PUBLICO_PREFIX → además de escribir en agregados/ (privado), copia
# los mismos archivos a un prefijo que la bucket policy ya sirve en público,
# para que una página estática los lea. AGENDA_PUBLICO_SUBS limita qué
# subcarpetas se copian ("bogota,medellin,cali,nacional"; "-" = el general).
# Sin la variable, nada cambia (el módulo 07 de Medellín no la usa).
PUBLICO_PREFIX = os.environ.get("AGENDA_PUBLICO_PREFIX", "").strip().rstrip("/")
PUBLICO_SUBS = {s.strip() for s in os.environ.get("AGENDA_PUBLICO_SUBS", "").split(",") if s.strip()}
MIN_WORD_LEN = 4

_HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(_HERE, "stopwords-es.txt"), encoding="utf-8") as _f:
    STOPWORDS = {
        line.strip().lower()
        for line in _f
        if line.strip() and not line.lstrip().startswith("#")
    }

# Ruido geográfico extra por despliegue (coma-separado). La versión nacional
# suma bogotá, cali, valle… que en esa cobertura no aportan.
STOPWORDS |= {
    w.strip().lower()
    for w in os.environ.get("AGENDA_STOPWORDS_EXTRA", "").split(",")
    if w.strip()
}

# AGENDA_POR_CIUDAD=1 → además del agregado general, escribe los mismos
# archivos por ciudad en agregados/{ciudad}/ (usa el campo "ciudad" del evento).
POR_CIUDAD = os.environ.get("AGENDA_POR_CIUDAD", "") == "1"

# AGENDA_GENERALISTAS = "minuto30,lalibertad,…" → medios de una ciudad que
# publican de todo (Minuto30: 15% de sus notas nombran Medellín). Sus notas
# cuentan para la ciudad solo si la nombran (AGENDA_CIUDAD_POR_TEXTO). Con
# AGENDA_POR_CIUDAD, cada ciudad sale en DOS lecturas:
#   {ciudad}/         qué se dice DE la ciudad (lo que usa el monitor)
#   {ciudad}-medios/  de qué hablan SUS medios, todo lo que publican
GENERALISTAS = {m.strip() for m in os.environ.get("AGENDA_GENERALISTAS", "").split(",") if m.strip()}

# AGENDA_CIUDAD_POR_TEXTO = {"bogota": "regex"} → una nota de un medio
# NACIONAL también cuenta para la ciudad si su titular o su enlace la nombra.
# Los nacionales (La FM, Infobae, Caracol) no tienen sección por ciudad pero
# escriben «bogota» en el enlace de cada nota de la ciudad. Se aplica al leer,
# así que vale también para lo ya guardado.
def _patrones_ciudad():
    try:
        crudo = json.loads(os.environ.get("AGENDA_CIUDAD_POR_TEXTO", "") or "{}")
        return {c: re.compile(rx, re.IGNORECASE) for c, rx in crudo.items()}
    except Exception as e:
        print(f"[config] AGENDA_CIUDAD_POR_TEXTO inválido: {e}")
        return {}
CIUDAD_POR_TEXTO = _patrones_ciudad()

# Letras ES (con tildes y ñ). Tokens = secuencias de letras.
TOKEN_RE = re.compile(r"[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+")

# URLs e imágenes que muchos RSS embeben en el resumen
URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)

RESUMEN_MAX = 240  # chars del resumen guardado en titulares (para filtrar en el frontend)

_s3 = None
def _s3_client():
    global _s3
    if _s3 is None:
        import boto3
        _s3 = boto3.client("s3")
    return _s3


def strip_accents(s: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", s)
        if unicodedata.category(c) != "Mn"
    )

def is_stopword(w: str) -> bool:
    if w in STOPWORDS:
        return True
    return strip_accents(w) in STOPWORDS

def tokenize(text: str):
    if not text:
        return []
    # Limpiar URLs e imágenes embebidas antes de tokenizar
    clean = URL_RE.sub(" ", text)
    return [m.group().lower() for m in TOKEN_RE.finditer(clean)]

def good_token(t: str) -> bool:
    if len(t) < MIN_WORD_LEN:
        return False
    if t.isdigit():
        return False
    if is_stopword(t):
        return False
    return True


def list_jsonl_for_days(s3, days, base_prefix):
    """Lista los keys .jsonl bajo base_prefix para los días dados (date objects)."""
    keys = []
    for d in days:
        prefix = f"{base_prefix}/yyyy={d.year:04d}/mm={d.month:02d}/dd={d.day:02d}/"
        token = None
        while True:
            kw = {"Bucket": S3_BUCKET, "Prefix": prefix}
            if token:
                kw["ContinuationToken"] = token
            resp = s3.list_objects_v2(**kw)
            for obj in resp.get("Contents", []):
                if obj["Key"].endswith(".jsonl"):
                    keys.append(obj["Key"])
            if not resp.get("IsTruncated"):
                break
            token = resp.get("NextContinuationToken")
    return keys


def read_events(s3, keys, cutoff_iso):
    """Lee y filtra eventos cuyo fecha_pub (o fecha_capturada como fallback)
    sea >= cutoff_iso. Deduplica por id."""
    seen_ids = set()
    by_id = {}
    out = []
    for key in keys:
        try:
            body = s3.get_object(Bucket=S3_BUCKET, Key=key)["Body"].read()
        except Exception as e:
            print(f"[read] FAIL {key}: {e}")
            continue
        for line in body.decode("utf-8").splitlines():
            if not line.strip():
                continue
            try:
                ev = json.loads(line)
            except Exception:
                continue
            ts = ev.get("fecha_pub") or ev.get("fecha_capturada") or ""
            if ts < cutoff_iso:
                continue
            eid = ev.get("id")
            if not eid:
                continue
            ciudad = ev.get("ciudad")
            # La regla solo aplica a la ciudad: lo nacional de Blu sigue siendo nacional.
            propia = bool(ciudad) and (ciudad == "nacional" or ev.get("medio") not in GENERALISTAS)
            if eid in seen_ids:
                # La misma nota puede venir por el feed nacional y el de la
                # ciudad: se cuenta una vez pero queda en las dos ciudades.
                base = by_id[eid]
                if propia and ciudad not in base.setdefault("ciudades", []):
                    base["ciudades"].append(ciudad)
                if ciudad and ciudad not in base.setdefault("medios_de", []):
                    base["medios_de"].append(ciudad)
                continue
            seen_ids.add(eid)
            if propia:
                ev["ciudades"] = [ciudad]
            if ciudad:
                ev["medios_de"] = [ciudad]
            by_id[eid] = ev
            out.append(ev)
    for ev in out:
        if not CIUDAD_POR_TEXTO:
            break
        texto = f"{ev.get('titulo') or ''} {ev.get('url') or ''}"
        for c, rx in CIUDAD_POR_TEXTO.items():
            if rx.search(texto):
                lista = ev.setdefault("ciudades", [])
                if c not in lista:
                    lista.append(c)
    return out


def read_enriched_index(s3, keys):
    """Lee jsonl de enriched/ y devuelve dict {event_id: {actores, tema, sentimiento}}.
    El más reciente gana si hay duplicados (improbable porque el enriquecedor
    deduplica por state)."""
    out = {}
    for key in keys:
        try:
            body = s3.get_object(Bucket=S3_BUCKET, Key=key)["Body"].read()
        except Exception as e:
            print(f"[enriched-read] FAIL {key}: {e}")
            continue
        for line in body.decode("utf-8").splitlines():
            if not line.strip():
                continue
            try:
                ev = json.loads(line)
            except Exception:
                continue
            eid = ev.get("id")
            if not eid:
                continue
            out[eid] = {
                "actores": ev.get("actores") or [],
                "tema": ev.get("tema") or "otros",
                "sentimiento": ev.get("sentimiento") or "neutro",
            }
    return out


def compute_actores(events, enriched_idx):
    """Top actores por número de menciones (count = noticias en que aparece)."""
    counter = Counter()
    for ev in events:
        enr = enriched_idx.get(ev.get("id"))
        if not enr:
            continue
        for actor in enr["actores"]:
            counter[actor] += 1
    total = sum(counter.values()) or 1
    return [
        {"actor": a, "n": n, "pct": round(n / total * 100, 1)}
        for a, n in counter.most_common(TOP_ACTORES)
    ]


def compute_temas(events, enriched_idx):
    """Distribución por tema (count = noticias clasificadas en ese tema)
    + distribución por sentimiento global de la ventana."""
    tema_counter = Counter()
    sent_counter = Counter()
    n_enriched = 0
    for ev in events:
        enr = enriched_idx.get(ev.get("id"))
        if not enr:
            continue
        n_enriched += 1
        tema_counter[enr["tema"]] += 1
        sent_counter[enr["sentimiento"]] += 1
    total_t = sum(tema_counter.values()) or 1
    total_s = sum(sent_counter.values()) or 1
    return {
        "n_enriquecidos": n_enriched,
        "items": [
            {"tema": t, "n": n, "pct": round(n / total_t * 100, 1)}
            for t, n in tema_counter.most_common()
        ],
        "sentimientos": [
            {"sent": s, "n": n, "pct": round(n / total_s * 100, 1)}
            for s, n in sent_counter.most_common()
        ],
    }


def compute_words(events):
    """Top palabras: título cuenta x2, resumen cuenta x1."""
    counter = Counter()
    for ev in events:
        for tok in tokenize(ev.get("titulo") or ""):
            if good_token(tok):
                counter[tok] += 2
        for tok in tokenize(ev.get("resumen") or ""):
            if good_token(tok):
                counter[tok] += 1
    return counter.most_common(TOP_WORDS)


# ── Historias: los temas concretos del día, sin modelo ──────────────────────
# La nube dice qué PALABRAS pesan; esto dice qué ASUNTOS se repiten. Agrupa
# los titulares que comparten una misma expresión de dos palabras con
# contenido («calidad del aire», «metro de Bogotá») y solo la cuenta como
# historia si la publicaron al menos dos medios distintos: una nota que un
# solo medio repite no es un tema de conversación. Corre sin DeepSeek, así
# que sigue funcionando aunque la cuenta del modelo esté sin saldo.
TOP_HISTORIAS = 12
GENERICOS = {
    ("fin", "semana"), ("este", "ano"), ("esta", "semana"), ("ultimas", "horas"),
    ("primera", "vez"), ("redes", "sociales"), ("anos", "edad"), ("hace", "anos"),
    ("cada", "vez"), ("otra", "vez"), ("mismo", "tiempo"), ("video", "viral"),
    ("noche", "resultado"), ("resultado", "sorteo"), ("ultimo", "sorteo"),
}
# Titulares de servicio que se repiten a diario en todos los medios y no son
# conversación: loterías, horóscopo, pico y placa del día.
RUIDO_TITULO = re.compile(
    r"\b(sorteo|loter[ií]a|chance|baloto|hor[óo]scopo|pico y placa hoy|signo zodiacal)\b",
    re.IGNORECASE)


def compute_historias(events, enriched_idx=None):
    docs, vistos = [], set()
    for ev in events:
        titulo = (ev.get("titulo") or "").strip()
        clave = strip_accents(titulo.lower())
        if not titulo or clave in vistos or RUIDO_TITULO.search(titulo):
            continue
        vistos.add(clave)
        limpio = URL_RE.sub(" ", titulo)
        toks = [(m.group().lower(), m.start(), m.end()) for m in TOKEN_RE.finditer(limpio)]
        buenos = [t for t in toks if good_token(t[0])]
        pares = {}
        for a, b in zip(buenos, buenos[1:]):
            # Admite hasta dos palabras vacías en medio («calidad del aire»,
            # «metro de la ciudad»), no más: si no, juntaría palabras sueltas.
            entre = sum(1 for t in toks if a[2] <= t[1] < b[1])
            if entre > 2:
                continue
            k = (strip_accents(a[0]), strip_accents(b[0]))
            if k in GENERICOS:
                continue
            pares[k] = limpio[a[1]:b[2]]
        docs.append((ev, pares, {strip_accents(t[0]) for t in buenos}))

    indice, formas = {}, {}
    for i, (_, pares, _t) in enumerate(docs):
        for k, forma in pares.items():
            indice.setdefault(k, set()).add(i)
            formas.setdefault(k, Counter())[forma] += 1

    def medios_de(ids):
        return {docs[i][0].get("medio") for i in ids}

    def etiqueta(k):
        f = formas[k].most_common(1)[0][0]
        return f[:1].upper() + f[1:]

    cands = [k for k, ids in indice.items() if len(ids) >= 2 and len(medios_de(ids)) >= 2]
    cands.sort(key=lambda k: (len(medios_de(indice[k])), len(indice[k])), reverse=True)

    grupos, usados = [], set()
    for k in cands:
        ids = indice[k]
        destino = None
        for g in grupos:
            if len(ids & g["ids"]) >= max(1, 0.5 * min(len(ids), len(g["ids"]))):
                destino = g
                break
        if destino is not None:
            destino["ids"] |= ids
            if len(destino["claves"]) < 4:
                destino["claves"].append(etiqueta(k))
            continue
        libres = ids - usados
        if len(libres) < 2 or len(medios_de(libres)) < 2:
            continue
        grupos.append({"ids": set(ids), "claves": [etiqueta(k)]})
        usados |= ids
        if len(grupos) >= TOP_HISTORIAS * 2:
            break

    # Segunda pasada: una misma historia escrita de dos formas («Noemí» y
    # «Nohemí», «MinMinas» y «ministra de Minas») queda en dos grupos sin
    # titulares en común. Se unen si sus núcleos —las palabras que están en
    # la mitad o más de sus titulares— comparten tres palabras o más.
    def nucleo(ids):
        c = Counter(t for i in ids for t in docs[i][2])
        return {t for t, n in c.items() if n >= max(2, len(ids) / 2)}
    def palabras(texto):
        return {strip_accents(m.group().lower()) for m in TOKEN_RE.finditer(texto) if good_token(m.group().lower())}
    unidos = True
    while unidos:
        unidos = False
        for a in range(len(grupos)):
            for b in range(a + 1, len(grupos)):
                comun = nucleo(grupos[a]["ids"]) & nucleo(grupos[b]["ids"])
                # Tres palabras de núcleo en común, o dos si una de ellas está
                # en las dos etiquetas («cámaras de fotomultas» y «cámaras de
                # fotodetección» son la misma noticia).
                en_etiquetas = comun & palabras(grupos[a]["claves"][0]) & palabras(grupos[b]["claves"][0])
                comparten = grupos[a]["ids"] & grupos[b]["ids"]
                if comparten or len(comun) >= 3 or (len(comun) >= 2 and en_etiquetas):
                    grupos[a]["ids"] |= grupos[b]["ids"]
                    grupos[a]["claves"] += [c for c in grupos[b]["claves"] if c not in grupos[a]["claves"]]
                    del grupos[b]
                    unidos = True
                    break
            if unidos:
                break

    def mejor_etiqueta(g):
        # La expresión que aparece en más titulares del grupo; a igualdad, la
        # más rara en toda la ventana (es la más específica).
        cuenta = {}
        for k in indice:
            if etiqueta(k) in g["claves"]:
                cuenta[etiqueta(k)] = (len(indice[k] & g["ids"]), -len(indice[k]))
        return max(g["claves"], key=lambda c: cuenta.get(c, (0, 0)))

    salida = []
    for g in grupos:
        principal = mejor_etiqueta(g)
        g["claves"] = [principal] + [c for c in g["claves"] if c != principal][:3]
        evs = sorted((docs[i][0] for i in g["ids"]),
                     key=lambda e: e.get("fecha_pub") or e.get("fecha_capturada") or "",
                     reverse=True)
        fechas = [e.get("fecha_pub") or e.get("fecha_capturada") or "" for e in evs]
        sent, temas = Counter(), Counter()
        if enriched_idx:
            for e in evs:
                enr = enriched_idx.get(e.get("id"))
                if enr:
                    sent[enr["sentimiento"]] += 1
                    temas[enr["tema"]] += 1
        salida.append({
            "etiqueta": g["claves"][0],
            "claves": g["claves"][1:],
            "n": len(evs),
            "medios": sorted(medios_de(g["ids"])),
            "primera": min(f for f in fechas if f) if any(fechas) else None,
            "ultima": max(fechas) if any(fechas) else None,
            "tema": temas.most_common(1)[0][0] if temas else None,
            "sentimientos": dict(sent),
            "titulares": [{"titulo": e.get("titulo"), "medio": e.get("medio"),
                           "url": e.get("url"), "fecha_pub": e.get("fecha_pub")} for e in evs[:6]],
        })
    salida.sort(key=lambda h: (len(h["medios"]), h["n"], h["ultima"] or ""), reverse=True)
    return salida[:TOP_HISTORIAS]


def compute_medios(events):
    c = Counter(ev.get("medio") for ev in events if ev.get("medio"))
    total = sum(c.values()) or 1
    return [
        {"medio": m, "n": n, "pct": round(n / total * 100, 1)}
        for m, n in c.most_common()
    ]


def compute_titulares(events, enriched_idx=None):
    sorted_evs = sorted(
        events,
        key=lambda e: e.get("fecha_pub") or e.get("fecha_capturada") or "",
        reverse=True,
    )[:TOP_HEADLINES]
    out = []
    for e in sorted_evs:
        item = {
            "titulo": e.get("titulo"),
            "medio":  e.get("medio"),
            "url":    e.get("url"),
            "fecha_pub": e.get("fecha_pub"),
            "resumen": (URL_RE.sub("", e.get("resumen") or "")[:RESUMEN_MAX]).strip(),
        }
        if enriched_idx is not None:
            enr = enriched_idx.get(e.get("id"))
            if enr:
                item["actores"] = enr["actores"]
                item["tema"] = enr["tema"]
                item["sentimiento"] = enr["sentimiento"]
                if "es_local" in enr:
                    item["es_local"] = enr["es_local"]
        out.append(item)
    return out


def _publicar(name):
    if not PUBLICO_PREFIX:
        return False
    sub = name.split("/", 1)[0] if "/" in name else "-"
    return not PUBLICO_SUBS or sub in PUBLICO_SUBS


def write_json(s3, name, body):
    key = f"{OUT_PREFIX}/{name}"
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    s3.put_object(
        Bucket=S3_BUCKET,
        Key=key,
        Body=data,
        ContentType="application/json",
        CacheControl="public, max-age=300",
    )
    if _publicar(name):
        try:
            s3.put_object(Bucket=S3_BUCKET, Key=f"{PUBLICO_PREFIX}/{name}", Body=data,
                          ContentType="application/json", CacheControl="public, max-age=300")
        except Exception as e:  # la copia pública nunca tumba el agregado privado
            print(f"[publico] FAIL {name}: {type(e).__name__}: {e}")
    return key


def escribir_ventanas(s3, all_events, enriched_idx, now, sub, out_paths):
    """Escribe nube/medios/titulares/actores/temas de las 3 ventanas bajo
    agregados/{sub} (sub vacío = agregado general)."""
    summary = {}
    for win, delta in WINDOWS.items():
        cutoff_iso = (now - delta).isoformat()
        events = [
            e for e in all_events
            if (e.get("fecha_pub") or e.get("fecha_capturada") or "") >= cutoff_iso
        ]
        n_eventos = len(events)
        n_medios  = len({e.get("medio") for e in events})

        nube = {
            "ventana": win,
            "generado_en": now.isoformat(),
            "n_eventos": n_eventos,
            "n_medios": n_medios,
            "palabras": [{"w": w, "n": n} for w, n in compute_words(events)],
        }
        medios = {
            "ventana": win,
            "generado_en": now.isoformat(),
            "n_eventos": n_eventos,
            "medios": compute_medios(events),
        }
        titulares = {
            "ventana": win,
            "generado_en": now.isoformat(),
            "titulares": compute_titulares(events, enriched_idx),
        }
        actores_data = compute_actores(events, enriched_idx)
        actores = {
            "ventana": win,
            "generado_en": now.isoformat(),
            "n_eventos": n_eventos,
            "actores": actores_data,
        }
        temas_data = compute_temas(events, enriched_idx)
        temas = {
            "ventana": win,
            "generado_en": now.isoformat(),
            "n_eventos": n_eventos,
            "n_enriquecidos": temas_data["n_enriquecidos"],
            "temas": temas_data["items"],
            "sentimientos": temas_data["sentimientos"],
        }

        out_paths.append(write_json(s3, f"{sub}nube-{win}.json", nube))
        out_paths.append(write_json(s3, f"{sub}medios-{win}.json", medios))
        out_paths.append(write_json(s3, f"{sub}titulares-{win}.json", titulares))
        out_paths.append(write_json(s3, f"{sub}actores-{win}.json", actores))
        out_paths.append(write_json(s3, f"{sub}temas-{win}.json", temas))
        historias = compute_historias(events, enriched_idx)
        out_paths.append(write_json(s3, f"{sub}historias-{win}.json", {
            "ventana": win,
            "generado_en": now.isoformat(),
            "n_eventos": n_eventos,
            "historias": historias,
        }))
        summary[win] = {
            "eventos": n_eventos,
            "palabras": len(nube["palabras"]),
            "actores": len(actores_data),
            "temas": len(temas_data["items"]),
            "enriquecidos": temas_data["n_enriquecidos"],
        }
        print(f"[{sub or 'general/'}{win}] eventos={n_eventos} top_words={len(nube['palabras'])} actores={len(actores_data)} temas={len(temas_data['items'])} enriquecidos={temas_data['n_enriquecidos']}")
    return summary


def run():
    s3 = _s3_client()
    now = datetime.now(timezone.utc)
    summary = {}

    # Días candidatos para listar S3: hoy + 5 hacia atrás (cubre 5d).
    today = now.date()
    days = [today - timedelta(days=i) for i in range(6)]
    raw_keys = list_jsonl_for_days(s3, days, RAW_PREFIX)
    enriched_keys = list_jsonl_for_days(s3, days, ENRICHED_PREFIX)
    print(f"[run] {len(raw_keys)} archivos raw, {len(enriched_keys)} enriched en {len(days)} días")

    # Leer una sola vez todo lo que cae dentro de la ventana 5d
    cutoff_5d_iso = (now - WINDOWS["5d"]).isoformat()
    all_events = read_events(s3, raw_keys, cutoff_5d_iso)
    enriched_idx = read_enriched_index(s3, enriched_keys)
    print(f"[run] {len(all_events)} eventos únicos en últimos 5d, {len(enriched_idx)} con enriquecimiento")

    out_paths = []
    summary["general"] = escribir_ventanas(s3, all_events, enriched_idx, now, "", out_paths)
    if POR_CIUDAD:
        ciudades = sorted({c for e in all_events for c in e.get("ciudades", [])})
        for c in ciudades:
            evs = [e for e in all_events if c in e.get("ciudades", [])]
            summary[c] = escribir_ventanas(s3, evs, enriched_idx, now, f"{c}/", out_paths)
        if GENERALISTAS:
            propias = sorted({c for e in all_events for c in e.get("medios_de", []) if c != "nacional"})
            for c in propias:
                evs = [e for e in all_events if c in e.get("medios_de", [])]
                summary[f"{c}-medios"] = escribir_ventanas(s3, evs, enriched_idx, now, f"{c}-medios/", out_paths)

    return {
        "generado_en": now.isoformat(),
        "ventanas": summary,
        "salidas": out_paths,
    }


def handler(event, context):
    return run()


if __name__ == "__main__":
    print(json.dumps(run(), ensure_ascii=False, indent=2))
