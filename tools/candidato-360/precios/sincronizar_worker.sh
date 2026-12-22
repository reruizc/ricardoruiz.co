#!/bin/bash
# Copia la tabla de precios al worker rr-auth (repo aparte). El worker cobra
# con esta misma tabla: si las dos copias difieren, la página muestra un precio
# y el worker activa otro. prueba-precios.mjs falla si no son idénticas.
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/../../.." && pwd)"
DESTINO="${RR_AUTH:-/Users/ricardoruiz/rr-auth}/src/c360-precios.cjs"
cp "$RAIZ/candidato-360-precios.js" "$DESTINO"
echo "copiado a $DESTINO"
