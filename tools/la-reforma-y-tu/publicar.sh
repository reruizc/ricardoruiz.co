#!/bin/bash
# Publica la-reforma-y-tu.html en https://leyrescate-marialuciavillalba.github.io y en https://la-reforma-y-tu.reruizc.workers.dev
# (Worker con archivos estáticos: desde dic-2026 la API ya no deja crear proyectos nuevos de Pages clásico.)
# Arma una carpeta con la página (como index.html), la foto y las poses de María Lucía, y la sube. La letra (Montserrat) llega de Google Fonts.
# Uso: bash tools/la-reforma-y-tu/publicar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DIST="$(mktemp -d)/dist"
mkdir -p "$DIST/imagenes/ley-rescate/malu/poses"
cp la-reforma-y-tu.html "$DIST/index.html"
cp imagenes/ley-rescate/maria-lucia-villalba-gomez.jpg "$DIST/imagenes/ley-rescate/"
cp imagenes/ley-rescate/malu/poses/*.webp "$DIST/imagenes/ley-rescate/malu/poses/"   # las 33 poses (tools/la-reforma-y-tu/poses.sh)
# Fuera de buscadores hasta que la senadora apruebe la página
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$DIST/_headers"
npx --yes wrangler deploy --assets "$DIST" --name la-reforma-y-tu --compatibility-date 2026-12-08

# Y en GitHub Pages: https://leyrescate-marialuciavillalba.github.io (organización gratis, sin dominio propio).
# El repo solo guarda la página armada: se reescribe en cada publicación.
ORG=leyrescate-marialuciavillalba
touch "$DIST/.nojekyll"; rm -f "$DIST/_headers"   # GitHub Pages no lee _headers; la página ya trae noindex en el <head>
( cd "$DIST" && git init -q -b main && git add -A \
  && git -c user.name="Ricardo Ruiz" -c user.email="reruizc@gmail.com" commit -q -m "Publicación $(date +%F\ %R)" \
  && git push -q -f "git@github.com:$ORG/$ORG.github.io.git" main )
echo "GitHub Pages: https://$ORG.github.io (tarda uno o dos minutos en actualizarse)"
