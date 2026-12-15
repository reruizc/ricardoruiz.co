#!/bin/bash
# Regenera las 33 poses de María Lucía desde las 4 hojas que dibujó ChatGPT (imagenes/ley-rescate/malu/gpt/).
# La pose "junta" sale de la ilustración base (base.jpg).
set -euo pipefail
cd "$(dirname "$0")/../.."
P=/opt/homebrew/bin/python3.14; T=tools/la-reforma-y-tu/recortar_poses.py; G=imagenes/ley-rescate/malu/gpt
$P $T --una imagenes/ley-rescate/malu/base.jpg junta
$P $T $G/malu-hoja1-poses.png saluda,explica,piensa,senala,celebra,duda,sentada,camina
$P $T $G/malu-hoja2-oficios.png empleado,indep,negocio,campo,informal,pension,estudia,hogar
$P $T $G/malu-hoja3-planes-vehiculos.png estadio,conciertos,teatro,cine,moto,bici,carro,nuevo 0.91
$P $T $G/malu-hoja4-buses-silla.png bus,masivo,inter,espalda,camina2,sentadaS,sentadaE,perfil 1.13
