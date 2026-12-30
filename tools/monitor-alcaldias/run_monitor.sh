#!/bin/zsh
# Corrida diaria del monitor de alcaldías (launchd · co.ricardoruiz.monitor-alcaldias).
# Corre en la Mac y no en la nube: Google Trends bloquea las IP de servidores.
export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
RAIZ=/Users/ricardoruiz/ricardoruiz.co
LOG="$RAIZ/Bases de datos/monitor-alcaldias/monitor.log"
CANDADO=/tmp/monitor-alcaldias.lock
mkdir -p "$(dirname "$LOG")"
if ! mkdir "$CANDADO" 2>/dev/null; then echo "$(date '+%F %T') ya hay una corrida en curso" >> "$LOG"; exit 0; fi
trap 'rmdir "$CANDADO"' EXIT
echo "── $(date '+%F %T')" >> "$LOG"
cd "$RAIZ" && python3 tools/monitor-alcaldias/build.py --subir >> "$LOG" 2>&1
S=$?
echo "fin $(date '+%F %T') · salida $S" >> "$LOG"
# X y TikTok de los aspirantes por Apify. El tope de US$1 al día lo lleva cosechar_redes.py (redes-gasto.json).
/opt/homebrew/bin/python3.14 tools/monitor-alcaldias/cosechar_redes.py --gastar >> "$LOG" 2>&1
echo "redes $(date '+%F %T') · salida $?" >> "$LOG"
# Con todo al día, el modelo local lo lee (tono, temas, la semana, la carrera y las redes). Bitácora en lectura.log.
if [ $S -eq 0 ]; then /bin/bash "$RAIZ/tools/monitor-alcaldias/monitor.sh" _leer; fi
