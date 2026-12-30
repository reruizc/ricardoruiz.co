#!/bin/bash
# Monitor de alcaldías sin Claude: noticias y lectura con el modelo local. Lo maneja la app «Monitor Alcaldías» (tools/monitor-alcaldias/app).
#   bash tools/monitor-alcaldias/monitor.sh todo      trae noticias y Trends (sube monitor.json), X y TikTok por Apify (tope US$1 al día) y después lo lee todo
#   bash tools/monitor-alcaldias/monitor.sh leer      solo la lectura de lo que ya está bajado
#   bash tools/monitor-alcaldias/monitor.sh estado    en qué va (JSON)
#   bash tools/monitor-alcaldias/monitor.sh pausar    para todo; apaga el modelo si nadie más lo usa
# La corrida diaria de las 6:20 (launchd, run_monitor.sh) hace lo mismo que «todo».
RAIZ=/Users/ricardoruiz/ricardoruiz.co
D="$RAIZ/Bases de datos/monitor-alcaldias"
T=tools/monitor-alcaldias
YO="$RAIZ/$T/monitor.sh"
PY=/opt/homebrew/bin/python3.14
OLL=/opt/homebrew/bin/ollama
API=http://localhost:11434
MODELO=qwen3.8:27b
MIO="$D/.ollama-encendido-por-el-monitor"
# 1 = la lectura también se sube a S3 para que la muestre monitor-alcaldias.html. Ricardo decide cuándo pasa a 1.
SUBIR_LECTURA=1
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8 PYTHONUTF8=1
cd "$RAIZ" || exit 1
mkdir -p "$D"

# Las lecturas de Caudal usan el mismo modelo: si hay una corriendo, se turnan y no se le apaga.
otra(){ pgrep -f "lectura_fondo.sh _cadena|lectura_local.sh _cadena|cola_fondo_(2627|leg).py leer|cola_a_fondo.py leer|intereses_leer.py (leer|lado)" >/dev/null; }
noticias(){ pgrep -f "$T/run_monitor.sh|$T/build.py|$T/cosechar_redes.py" >/dev/null; }
leyendo(){ pgrep -f "monitor.sh _leer|$T/leer.py" >/dev/null; }
suelto(){ /usr/bin/perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' "$@" </dev/null & }
encender(){
  curl -s -m 2 $API/api/tags >/dev/null && return 0
  OLLAMA_KEEP_ALIVE=2h OLLAMA_NUM_PARALLEL=1 OLLAMA_FLASH_ATTENTION=1 \
    /usr/bin/perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' $OLL serve >"$D/_ollama.log" 2>&1 </dev/null &
  touch "$MIO"
  for _ in $(seq 30); do curl -s -m 2 $API/api/tags >/dev/null && return 0; sleep 1; done
  echo "El modelo no encendió"; return 1
}
apagar(){
  otra && return 0                                   # Caudal sigue leyendo: el modelo se queda
  $OLL stop $MODELO >/dev/null 2>&1                   # libera la memoria
  if [ -f "$MIO" ]; then rm -f "$MIO"; pgrep -x OpenCode >/dev/null || pkill -f "ollama serve"; fi
}

case "$1" in
todo)
  noticias || leyendo && { echo "Ya está corriendo"; exit 0; }
  suelto /bin/zsh "$RAIZ/$T/run_monitor.sh" >/dev/null 2>&1
  echo "Arrancó" ;;
leer)
  noticias || leyendo && { echo "Ya está corriendo"; exit 0; }
  [ -f "$D/notas.json" ] || { echo "Todavía no hay noticias bajadas para leer: usa «Actualizar y leer»"; exit 1; }
  suelto /bin/bash "$YO" _leer >/dev/null 2>&1
  echo "Arrancó" ;;
_encender) encender ;;
_leer)
  # Si otra lectura apaga Ollama a mitad de camino, leer.py sale con error: se vuelve a encender y sigue donde iba.
  [ "$SUBIR_LECTURA" = 1 ] && SUBE=--subir || SUBE=
  for _ in 1 2 3; do
    encender || { echo "$(date '+%F %T') ALTO: el modelo local no encendió" >>"$D/lectura.log"; break; }
    caffeinate -is $PY -u $T/leer.py $SUBE >/dev/null 2>>"$D/lectura-error.log" && break
    sleep 30
  done
  apagar ;;
pausar)
  pkill -f "$T/run_monitor.sh"; pkill -f "$T/build.py"; pkill -f "$T/cosechar_redes.py"; pkill -f "monitor.sh _leer"; pkill -f "$T/leer.py"
  sleep 1; noticias || rmdir /tmp/monitor-alcaldias.lock 2>/dev/null
  apagar; echo "Detenido" ;;
estado)
  noticias && n=1 || n=0; leyendo && l=1 || l=0; otra && o=1 || o=0
  launchctl list 2>/dev/null | grep -q co.ricardoruiz.monitor-alcaldias && p=1 || p=0
  $PY - "$D" $n $l $o $p $SUBIR_LECTURA <<'P'
import json, sys, time, datetime as dt
from pathlib import Path
d = Path(sys.argv[1]); noticias, leyendo, otra, diaria, sube = (x == '1' for x in sys.argv[2:7])
def lee(n):
    try: return json.loads((d / n).read_text('utf-8'))
    except Exception: return {}
mon, lec, av = lee('monitor.json'), lee('lectura.json'), lee('lectura-avance.json')
red, gas = lee('redes.json'), lee('redes-gasto.json')
hoy = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).date().isoformat()
def hace(iso):
    try: return round((time.time() - dt.datetime.fromisoformat(iso).timestamp()) / 3600, 1)
    except Exception: return None
def corto(iso):
    try: return dt.datetime.fromisoformat(iso).strftime('%d/%m %H:%M')
    except Exception: return ''
ciudades = []
for c in mon.get('ciudades', []):
    L = (lec.get('ciudades') or {}).get(c['id']) or {}
    cs = []
    for k in c['candidatos']:
        nn = k.get('noticias') or {}; kl = (L.get('candidatos') or {}).get(k['nombre']) or {}
        t = kl.get('tono7') or {}
        cs.append({'nombre': k['nombre'], 'n7': nn.get('n7', 0), 'antes': nn.get('n7prev', 0), 'fav': t.get('favorable', 0),
                   'des': t.get('desfavorable', 0), 'neu': t.get('neutro', 0), 'semana': [f['texto'] for f in kl.get('semana', [])],
                   'redes2': (kl.get('x') or {}).get('n2', 0)})
    cs.sort(key=lambda x: -x['n7'])
    ciudades.append({'id': c['id'], 'nombre': c['nombre'], 'n7': sum(x['n7'] for x in cs), 'carrera': [f['texto'] for f in L.get('carrera', [])],
                     'candidatos': cs})
log = (d / 'lectura.log').read_text('utf-8').splitlines()[-40:] if (d / 'lectura.log').exists() else []
alto = next((l[20:] for l in reversed(log) if 'ALTO' in l or ' FIN ' in l or ' INICIO ' in l), '')
al_dia = bool(lec) and lec.get('notas_del') == mon.get('generado')
print(json.dumps({
    'corre': noticias or leyendo, 'paso': 'noticias' if noticias else ('lectura' if leyendo else None),
    'noticias': corto(mon.get('generado', '')), 'noticias_horas': hace(mon.get('generado', '')),
    'lectura': corto(lec.get('generado', '')), 'al_dia': al_dia, 'hay_notas': (d / 'notas.json').exists(),
    'hechos': av.get('hechos', 0) if leyendo else 0, 'total': av.get('total', 0) if leyendo else 0,
    'actual': av.get('actual') if leyendo else None, 'ultima_seg': av.get('seg') if av.get('paso') == 'listo' else None,
    'alto': alto if alto.startswith('ALTO') else None, 'otra': otra, 'diaria': diaria, 'sube': sube, 'ciudades': ciudades,
    'redes': corto(red.get('generado', '')), 'pubs': len(red.get('pubs') or {}), 'gasto_hoy': round((gas.get(hoy) or {}).get('usd', 0), 3),
}, ensure_ascii=False))
P
  ;;
*) sed -n 2,7p "$YO" ;;
esac
