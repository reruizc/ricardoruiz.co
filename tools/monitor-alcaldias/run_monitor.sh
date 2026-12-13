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
echo "fin $(date '+%F %T') · salida $?" >> "$LOG"
