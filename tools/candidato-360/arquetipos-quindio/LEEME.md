# Candidato 360 · arquetipos de voto del Quindío (v1 · 28-dic-2026)

Comportamiento electoral **observado**, puesto por puesto, en los doce municipios:
seis arquetipos para el Concejo y seis para la Alcaldía. Mismo método de Bogotá;
no hay estudio cualitativo detrás. Solo datos públicos: escrutinio 2019 y 2023,
presidencial 2026, censo electoral, DANE y OpenStreetMap (ODbL, hay que citarlo).

## Correr

```bash
python3 tools/candidato-360/arquetipos-quindio/extraer.py            # escrutinio, ~15 s
python3 tools/candidato-360/arquetipos-quindio/medir.py              # variables por puesto
/opt/homebrew/bin/python3.14 tools/candidato-360/arquetipos-quindio/arquetipos.py   # ~20 s
/opt/homebrew/bin/python3.14 tools/candidato-360/arquetipos-quindio/geografia.py    # nombres y áreas
python3 tools/candidato-360/arquetipos-quindio/publicar.py           # los JSON que lee la página
python3 tools/candidato-360/arquetipos-quindio/puestos_2019.py       # solo si cambia el censo
python3 tools/candidato-360/estrategia/build_banco.py --quindio      # filas de la estrategia
node tools/candidato-360/prueba-quindio.mjs                          # comprobación, sin red
```

Salida en `Bases de datos/arquetipos-quindio/publicar/` (no va en git). Los tres
JSON se suben a S3 en gzip **antes** de publicar la página.

## Lo que hay que saber

- **La tipología es departamental y se recorta al municipio.** Con uno a quince
  puestos no hay tipología municipal posible; toda comparación es contra el Quindío.
- **La unidad es el puesto, no el barrio.** El área del mapa es «lo que le queda más
  cerca», no un límite oficial.
- **Puestos chicos:** cada variable se encoge hacia el promedio de su clase.
- **Medido y criterio van aparte:** `decide` y `quien` salen de los datos; `oficio`,
  la sensibilidad por tema y la fila de estrategia son criterio del equipo.
- **Armenia renumeró sus puestos entre 2022 y 2023.** Una votación anterior se
  traduce (`C360Electorado.mesasHoy`, `codigosHoy`, `matrizHoy`).
