#!/usr/bin/env python3
"""
El one-pager del brief · una carta, para leer en el celular en dos minutos.

  python3 tools/caudal/brief/onepager.py "Bases de datos/caudal-briefs/cauce/Brief-Cauce-2026-11-06.json"
  → Onepager-Cauce-2026-11-06.pdf (y .png) junto al JSON

Lee el MISMO JSON del brief (no se escribe nada dos veces) y compone una sola
página: titular corto · semáforo de los temas que abrieron la semana · UNA
gráfica · tres cifras grandes · «para el lunes» · las fechas que vienen.

Lo que la página necesita y el JSON largo no trae en forma corta —una línea por
tema, las tres cifras, qué gráfica manda— viene de un sidecar opcional
`<carpeta del día>/onepager.json` (ver EJEMPLO abajo). Sin sidecar, se deriva del
brief con recortes honestos (primera frase del título, sin cifras grandes).

Pedido de Pablo Cárdenas (6-nov-2026): «el output lo siento denso visualmente».
El plan es que Ana monte el modelo de diseño y este script lo replique; esta
versión es el boceto con contenido real sobre el que ella diseña.

EJEMPLO de sidecar:
{
  "grafica": "2026-11-06/graficas/rescate-reloj.png",
  "semaforo": {"1": "Sancionada como Ley 2640 el 4 de noviembre, con 57-24 y 95-10", "2": "…", "3": "…"},
  "cifras": [{"n": "57–24 · 95–10", "t": "Senado y Cámara aprobaron el articulado"}, …],
  "lunes": "una frase",
  "fechas": [{"d": "Sáb 7", "t": "Gobierno y comisiones económicas"}, …],
  "redes": {"titulo": "…", "grafica": "2026-11-17/graficas/x-comentarios.png", "pie": "…", "puntos": ["…", "…"]}   (opcional)
}
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
# Logo sin placa oscura, en verde y grafito sobre el papel (pedido de Ricardo, 21-dic-2026).
LOGO_PAPEL = os.path.join(AQUI, 'assets', 'caudal-papel.png')
sys.path.insert(0, AQUI)
import build_brief_binance as base                               # noqa: E402
import render_brief as render                                    # noqa: E402

e = html.escape
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
         'septiembre', 'octubre', 'noviembre', 'diciembre']
DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

CSS = f"""
@font-face {{ font-family:'HN'; src:url('file://{base.F_HN}'); font-weight:400; }}
@font-face {{ font-family:'HN'; src:url('file://{base.F_HN_B}'); font-weight:700; }}
@font-face {{ font-family:'HN'; src:url('file://{base.F_HN_M}'); font-weight:500; }}
@font-face {{ font-family:'HN'; src:url('file://{base.F_HN_L}'); font-weight:300; }}
/* El mismo papel de la propuesta y del brief: textura guilloché muy tenue. El
   texto nunca va directo sobre la textura (moiré): todo bloque trae su fondo. */
@page {{ size:Letter; margin:10mm 12mm 9mm 12mm; background-color:#fbfaf8;
         background-image:url('file://{base.TILE}'); background-size:4.6px 4.6px; background-repeat:repeat; }}
* {{ box-sizing:border-box; }}
body {{ font-family:'HN',sans-serif; color:#15171c; margin:0; font-size:8.8pt; line-height:1.4; }}
.top {{ display:flex; justify-content:space-between; align-items:flex-end; border-bottom:1.5px solid #15171c; padding-bottom:6px; background:#fbfaf8; }}
.top img {{ height:14mm; }}
.top .meta {{ text-align:right; font-size:7.8pt; letter-spacing:.4px; text-transform:uppercase; color:#5a6070; line-height:1.6; }}
.hero {{ background:#fdfdfc; border:1px solid #eceef2; border-radius:2px; padding:10px 14px 9px; margin:9px 0 8px; }}
.marca {{ font-size:7.4pt; text-transform:uppercase; letter-spacing:1.6px; color:#5a6070; margin:0 0 5px; }}
h1 {{ font-size:18.5pt; line-height:1.14; font-weight:700; letter-spacing:-0.45px; margin:0 0 6px; color:#0b0d11; }}
h1 .hl {{ color:#008074; }}
.lead {{ font-size:9.6pt; color:#3d434f; font-weight:300; margin:0; line-height:1.45; }}
.sec {{ font-size:7.2pt; letter-spacing:1.3px; text-transform:uppercase; color:#5a6070; font-weight:500; margin:0 0 5px; }}
.rosa {{ display:flex; gap:8px; margin-bottom:8px; }}
.rumbo {{ flex:1; background:#fdfdfc; border:1px solid #e2e5ea; border-top:3px solid #008074; border-radius:2px; padding:7px 10px 8px; }}
.rumbo .dir {{ font-size:7.2pt; text-transform:uppercase; letter-spacing:1.3px; color:#008074; font-weight:700; margin:0 0 3px; }}
.rumbo .que {{ font-size:10.2pt; font-weight:700; color:#0b0d11; line-height:1.2; margin:0 0 3px; letter-spacing:-.1px; }}
.rumbo p {{ margin:0; font-size:8.5pt; color:#3d434f; line-height:1.4; }}
.mid {{ display:flex; gap:8px; margin-bottom:8px; align-items:stretch; }}
.g {{ flex:0 0 63%; background:#fdfdfc; border:1px solid #e2e5ea; border-radius:2px; padding:8px 10px 6px; }}
.g img {{ width:100%; display:block; }}
.g .pie {{ font-size:6.8pt; color:#6b7280; margin-top:4px; line-height:1.35; }}
.kpis {{ flex:1; display:flex; flex-direction:column; gap:8px; }}
.kpi {{ flex:1; overflow:hidden; background:#fdfdfc; border:1px solid #e2e5ea; border-left:3px solid #008074; border-radius:2px; padding:7px 10px 8px; }}
.kpi .n {{ font-size:16.5pt; font-weight:700; letter-spacing:-0.5px; line-height:1.05; color:#0b0d11; }}
.kpi .t {{ font-size:7.8pt; color:#3d434f; margin-top:3px; line-height:1.35; }}
.centro {{ background:#424242; color:#f4f3ef; border-radius:2px; padding:9px 13px 10px; margin-bottom:8px; }}
.centro .dir {{ font-size:7.2pt; text-transform:uppercase; letter-spacing:1.3px; color:#1FFCE3; font-weight:700; margin:0 0 3px; }}
.centro p {{ margin:0; font-size:10.6pt; font-weight:700; line-height:1.3; color:#fff; }}
.fechas {{ display:flex; gap:8px; margin-bottom:8px; }}
.fechas .f {{ flex:1; background:#fdfdfc; border:1px solid #e2e5ea; border-radius:2px; padding:6px 9px 7px; }}
.fechas .d {{ font-size:7.2pt; letter-spacing:1.2px; text-transform:uppercase; color:#9b3b2a; font-weight:700; margin-bottom:2px; }}
.fechas .t {{ font-size:8.2pt; line-height:1.35; color:#2b303a; }}
.redes {{ display:flex; gap:8px; margin-bottom:8px; align-items:stretch; }}
.redes .g {{ flex:0 0 52%; }}
.redes .tx {{ flex:1; background:#fdfdfc; border:1px solid #e2e5ea; border-radius:2px; padding:8px 11px 8px; }}
.redes .tx .h {{ font-size:10pt; font-weight:700; color:#0b0d11; line-height:1.25; margin:0 0 5px; letter-spacing:-.1px; }}
.redes .tx ul {{ margin:0; padding-left:13px; }}
.redes .tx li {{ font-size:8.3pt; color:#3d434f; line-height:1.4; margin:0 0 4px; }}
.para {{ margin-top:6px; padding-top:6px; border-top:1px solid #d8dce3; display:flex; justify-content:space-between;
         font-size:7.4pt; text-transform:uppercase; letter-spacing:.8px; color:#5a6070; }}
.para b {{ color:#0b0d11; font-weight:700; }}
.para span {{ white-space:nowrap; }}
.para {{ font-size:6.9pt; letter-spacing:.5px; }}
"""


URGENCIA = {'alta': ('Urgencia alta', '#d9480f'), 'media': ('Urgencia media', '#8a6d1c'),
            'baja': ('Urgencia baja', '#008074')}


def fecha_larga(f):
    try:
        y, m, d = str(f)[:10].split('-')
        return f'{int(d)} de {MESES[int(m) - 1]} de {y}'
    except Exception:                                            # noqa: BLE001
        return str(f or '')


def dia_corto(iso):
    import datetime
    try:
        d = datetime.date.fromisoformat(iso[:10])
        return f'{DIAS[d.weekday()]} {d.day}'
    except Exception:                                            # noqa: BLE001
        return ''


def primera_frase(t, tope=120):
    t = re.split(r'(?<=[.;])\s', (t or '').strip())[0]
    return t if len(t) <= tope else t[:tope].rsplit(' ', 1)[0] + '…'


def derivar(b, side):
    """Lo que la página muestra, del sidecar si lo hay y si no del brief."""
    meta = b.get('_meta') or {}
    ant = meta.get('anterior') or {}
    rot = {t.get('n'): t.get('rotulo', '') for t in (ant.get('temas') or [])}
    inicio = meta.get('tipo') == 'inicio'
    EST = render.ESTADO
    sem = []
    if inicio:
        # La apertura no tiene seguimiento: el semáforo son los tres primeros
        # temas, con el color de su urgencia (no de un desenlace que aún no hay).
        for n, x in enumerate((b.get('temas') or [])[:3], 1):
            et, col = URGENCIA.get(x.get('urgencia'), URGENCIA['media'])
            sem.append({'rotulo': x.get('rotulo', f'Tema {n}'), 'dir': et, 'color': col,
                        'tx': (side.get('semaforo') or {}).get(str(n)) or primera_frase(x.get('titulo'))})
    for x in ([] if inicio else b.get('seguimiento') or []):
        n = x.get('n')
        et, col = EST.get(x.get('estado'), EST['sin_dato'])[:2]
        sem.append({'rotulo': rot.get(n, f'Tema {n}'), 'dir': et, 'color': col,
                    'tx': (side.get('semaforo') or {}).get(str(n)) or primera_frase(x.get('titulo'))})
    graf = side.get('grafica')
    if not graf:
        for x in (b.get('seguimiento') or []) + (b.get('temas') or []):
            if x.get('graficas'):
                graf = x['graficas'][0]['archivo']; break
    pie = ''
    for x in (b.get('seguimiento') or []) + (b.get('temas') or []):
        for g in x.get('graficas') or []:
            if g.get('archivo') == graf:
                pie = g.get('pie', '')
    fechas = side.get('fechas')
    if not fechas:
        fechas = [{'d': dia_corto(a.get('iso', '')) or a.get('cuando', ''), 't': primera_frase(a.get('que'), 90)}
                  for a in sorted(b.get('agenda') or [], key=lambda a: a.get('iso') or '9')][:5]
    return {
        'titulo': side.get('titulo') or (b.get('lectura') or {}).get('titulo') or b.get('titular', ''),
        'lead': side.get('lead', ''), 'hl': side.get('hl', ''),
        'semaforo': sem, 'grafica': graf, 'pie': side.get('pie', pie),
        'cifras': side.get('cifras') or [],
        'lunes': side.get('lunes') or primera_frase(
            ((b.get('lectura') or {}).get('si_solo_hay_tiempo') if inicio
             else (b.get('lunes') or {}).get('foco')), 170),
        'inicio': inicio,
        'fechas': fechas[:5],
        # Bloque opcional: lo que se dice en redes (gráfica + puntos). Solo si el sidecar lo trae.
        'redes': side.get('redes') or None,
    }


def construir(b, d, base_dir):
    meta = b.get('_meta') or {}
    v = meta.get('ventana') or {}
    cliente = meta.get('cliente') or 'Cliente'
    ant = meta.get('anterior') or {}
    dia_ap = render.dia_apertura(ant.get('fecha'))
    sem = ''.join(
        f'<div class="rumbo" style="border-top-color:{s["color"]}">'
        f'<div class="dir" style="color:{s["color"]}">{e(s["dir"])}</div>'
        f'<div class="que">{e(s["rotulo"])}</div><p>{e(s["tx"])}</p></div>'
        for s in d['semaforo'])
    ruta = os.path.join(base_dir, d['grafica'] or '')
    graf = (f'<div class="g"><img src="file://{e(ruta)}"><div class="pie">{e(d["pie"])}</div></div>'
            if d['grafica'] and os.path.exists(ruta) else '')
    kpis = ''.join(f'<div class="kpi"><div class="n">{e(k["n"])}</div><div class="t">{e(k["t"])}</div></div>'
                   for k in d['cifras'][:3])
    fechas = ''.join(f'<div class="f"><div class="d">{e(f["d"])}</div><div class="t">{e(f["t"])}</div></div>'
                     for f in d['fechas'])
    redes = ''
    if d.get('redes'):
        r = d['redes']
        rr = os.path.join(base_dir, r.get('grafica') or '')
        rg = (f'<div class="g"><img src="file://{e(rr)}"><div class="pie">{e(r.get("pie", ""))}</div></div>'
              if r.get('grafica') and os.path.exists(rr) else '')
        pts = ''.join(f'<li>{e(x)}</li>' for x in r.get('puntos') or [])
        redes = (f'<div class="sec">{e(r.get("seccion") or "Lo que se dice en X")}</div>'
                 f'<div class="redes">{rg}<div class="tx"><div class="h">{e(r.get("titulo", ""))}</div><ul>{pts}</ul></div></div>')
    titulo = e(d['titulo'])
    if d.get('hl') and d['hl'] in d['titulo']:
        titulo = titulo.replace(e(d['hl']), f'<span class="hl">{e(d["hl"])}</span>', 1)
    lead = f'<p class="lead">{e(d["lead"])}</p>' if d['lead'] else ''
    return f"""<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="top"><img src="file://{LOGO_PAPEL if os.path.exists(LOGO_PAPEL) else base.LOGO}" alt="Caudal × Cauce">
  <div class="meta">{'Apertura' if d['inicio'] else 'Cierre'} de la semana · {e(cliente)}<br>{e(fecha_larga(v.get('hasta')))}</div></div>
<div class="hero">
  <div class="marca">Caudal · la semana en una página</div>
  <h1>{titulo}</h1>{lead}
</div>
<div class="sec">{'Los tres frentes que abren la semana' if d['inicio'] else f'Cómo terminaron los temas del {dia_ap} ' + e(render.fecha_corta(ant.get('fecha')))}</div>
<div class="rosa">{sem}</div>
<div class="mid">{graf}<div class="kpis">{kpis}</div></div>
{redes}
<div class="centro"><div class="dir">{'Si solo hay tiempo para una cosa' if d['inicio'] else 'Para el lunes'}</div><p>{e(d['lunes'])}</p></div>
<div class="sec">{'Esta semana' if d['inicio'] else 'Lo que viene'}</div>
<div class="fechas">{fechas}</div>
<div class="para"><span>Para <b>{e(cliente)}</b> · las fuentes de cada dato, en el brief completo</span><span><b>Caudal</b> · {'ventana' if d['inicio'] else 'semana'} del {e(render.fecha_corta(v.get('desde')))} al {e(render.fecha_corta(v.get('hasta')))}</span></div>
</body></html>"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('json', help='el brief en JSON')
    ap.add_argument('--sidecar', help='onepager.json con los textos cortos (default: <carpeta del día>/onepager.json)')
    ap.add_argument('--out', help='ruta del PDF')
    a = ap.parse_args()
    b = json.load(open(a.json, encoding='utf-8'))
    base_dir = os.path.dirname(os.path.abspath(a.json))
    meta = b.get('_meta') or {}
    fecha = (meta.get('ventana') or {}).get('hasta', '')
    side_path = a.sidecar or os.path.join(base_dir, fecha, 'onepager.json')
    side = json.load(open(side_path, encoding='utf-8')) if os.path.exists(side_path) else {}
    print(f"[onepager] sidecar: {'sí' if side else 'no'} ({side_path})")
    d = derivar(b, side)
    doc = construir(b, d, base_dir)
    out = a.out or os.path.join(base_dir, f"Onepager-{meta.get('cliente', 'Cliente')}-{fecha}.pdf")
    from weasyprint import HTML
    HTML(string=doc, base_url=base.ROOT).write_pdf(out)
    try:
        import pymupdf
        pdf = pymupdf.open(out)
        png = out[:-4] + '.png'
        pdf[0].get_pixmap(dpi=200).save(png)
        print(f'OK · {out} · {pdf.page_count} página(s) · {png}')
        if pdf.page_count > 1:
            print('⚠ se pasó de una página: recortar textos del sidecar')
    except ImportError:
        print(f'OK · {out}')


if __name__ == '__main__':
    main()
