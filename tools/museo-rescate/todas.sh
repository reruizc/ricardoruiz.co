#!/bin/bash
# Hornea las salas exportadas en una carpeta:  todas.sh carpeta muestras [sala sala…]
D=$1; M=$2; shift 2; cd "$(dirname "$0")/../.."
for n in ${@:-proyecto porque dedonde mercado hogares articulos congreso voces anteriores reloj}; do
  blender -b -P tools/museo-rescate/hornea.py -- $D/$n.json $n $M 2048 2>&1 | grep -E "ATLAS|objetos|rror|LIMP"
  /opt/homebrew/bin/python3.14 tools/museo-rescate/empaca.py $D/$n.json $n
done
