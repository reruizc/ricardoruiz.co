#!/bin/bash
# Publica la-reforma-y-tu.html en https://leyrescate-marialuciavillalba.github.io y en https://la-reforma-y-tu.reruizc.workers.dev
# El Worker (tools/la-reforma-y-tu/worker) sirve la página y recibe las respuestas anónimas en /api/registro (base D1 la-reforma-y-tu).
# Arma la carpeta worker/dist con la página (como index.html), la foto y las poses de María Lucía, y la sube a los dos sitios.
# Uso: bash tools/la-reforma-y-tu/publicar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
W=tools/la-reforma-y-tu/worker
DIST="$W/dist"
rm -rf "$DIST"; mkdir -p "$DIST/imagenes/ley-rescate/malu/poses"
cp la-reforma-y-tu.html "$DIST/index.html"
# Cómo se manejan las respuestas: en el sitio el test es la raíz, así que «Volver al test» apunta a ./
sed 's|href="la-reforma-y-tu.html"|href="./"|' la-reforma-y-tu-datos.html > "$DIST/la-reforma-y-tu-datos.html"
cp imagenes/ley-rescate/maria-lucia-villalba-gomez.jpg "$DIST/imagenes/ley-rescate/"
mkdir -p "$DIST/fonts"; cp fonts/montserrat-latin-var.woff2 "$DIST/fonts/"   # fuente propia: la página no le pide nada a Google
cp imagenes/ley-rescate/malu/poses/*.webp "$DIST/imagenes/ley-rescate/malu/poses/"   # las 33 poses (tools/la-reforma-y-tu/poses.sh)
# Fuera de buscadores hasta que la senadora apruebe la página
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$DIST/_headers"
cp tools/la-reforma-y-tu/tablero.html "$DIST/tablero.html"   # tablero interno: pide la clave y lee /api/datos
( cd "$W" && npx --yes wrangler deploy )

# Y en GitHub Pages: https://leyrescate-marialuciavillalba.github.io (organización gratis, sin dominio propio).
# El repo solo guarda la página armada: se reescribe en cada publicación.
ORG=leyrescate-marialuciavillalba
G="$(mktemp -d)/gh"; cp -R "$DIST" "$G"
touch "$G/.nojekyll"; rm -f "$G/_headers" "$G/tablero.html"   # el tablero interno solo va en el Worker   # GitHub Pages no lee _headers; la página ya trae noindex en el <head>
( cd "$G" && git init -q -b main && git add -A \
  && git -c user.name="Ricardo Ruiz" -c user.email="reruizc@gmail.com" commit -q -m "Publicación $(date +%F\ %R)" \
  && git push -q -f "git@github.com:$ORG/$ORG.github.io.git" main )
echo "GitHub Pages: https://$ORG.github.io (tarda uno o dos minutos en actualizarse)"
