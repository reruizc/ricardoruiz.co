#!/usr/bin/env python3
"""Entrega de la base de PONAL hecho por hecho, sin el perfil de la víctima.

Junta las dos bases (`BD-PONAL-15-24.csv` y `BD-PONAL-25-26.csv`) en un ZIP con
un CSV por año, más un archivo de hechos sin fecha y una hoja LEEME.

Qué se entrega y qué no:
  · SÍ: delito, artículo del Código Penal, cantidad, fecha, hora, día, municipio
    (código DANE y nombre), departamento, zona urbana/rural, barrio, comuna tal
    como la trae la fuente, clase de sitio, arma, móvil del agresor y de la
    víctima, sexo de la víctima y clase/tipo de bien hurtado.
  · NO: edad, estado civil, país de nacimiento, profesión, clase de empleado,
    escolaridad, color/marca/modelo del bien y las columnas internas de la
    fuente (Table Names*, Source Row Number, LINEA, Grupo de Edad).

El nombre canónico del delito sale del mismo mapa de `build_ponal.py`, así que
la entrega cuenta exactamente lo mismo que el hub de Policía.

    python3 tools/ponal/entrega_microdatos.py [--limite N] [--salida DIR]
"""
import argparse
import csv
import io
import json
import re
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import build_ponal as bp  # noqa: E402  (CANON, DELITOS, DEPTOS, RE_FECHA, RE_HORA, limpio, bonito)

COLS = [
    "delito", "delito_id", "conducta_codigo_penal", "cantidad",
    "fecha", "anio", "mes", "dia_semana", "hora",
    "cod_depto", "departamento", "cod_dane_municipio", "municipio",
    "zona", "barrio", "comuna_fuente",
    "clase_sitio", "arma", "movil_agresor", "movil_victima",
    "sexo_victima", "clase_bien", "tipo_bien",
    "lote_fuente",
]
LABEL = {d[0]: d[1] for d in bp.DELITOS}
RE_HM = re.compile(r"\b(\d{1,2}):(\d{2})")


def filas(path, lote):
    with path.open(encoding="utf-8-sig", newline="") as fh:
        rd = csv.reader(fh, delimiter=";")
        hdr = next(rd)
        ix = {c: i for i, c in enumerate(hdr)}
        g = lambda row, c: row[ix[c]] if c in ix else ""  # noqa: E731
        for row in rd:
            if len(row) != len(hdr):
                yield None, None
                continue
            yield lote, (row, g)


def convertir(row, g, lote):
    did = bp.CANON.get(g(row, "Nombre Delitos").strip().lower())
    if did is None:
        return None, g(row, "Nombre Delitos")
    try:
        q = int(g(row, "Cantidad") or 1)
    except ValueError:
        q = 1
    if q <= 0:
        q = 1
    fecha = anio = mes = ""
    m = bp.RE_FECHA.match(g(row, "Fecha").strip())
    if m:
        dd, mm, yy = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mm <= 12 and 1 <= dd <= 31:
            fecha, anio, mes = f"{yy:04d}-{mm:02d}-{dd:02d}", str(yy), str(mm)
    hora = ""
    mh = RE_HM.search(g(row, "Hora"))
    if mh and 0 <= int(mh.group(1)) <= 23:
        hora = f"{int(mh.group(1)):02d}:{mh.group(2)}"
    cod = g(row, "Hechos.CODIGO_DANE").strip()
    dane = cod[:-3].zfill(5) if cod.isdigit() and len(cod) >= 6 else ""
    dep = dane[:2] if dane[:2] in bp.DEPTOS else ""
    mun = g(row, "Hechos.MUNICIPIO_HECHO").strip()
    return [
        LABEL[did], did, bp.limpio(g(row, "ListaC.DESCRIPCION_CONDUCTA")), q,
        fecha, anio, mes, bp.limpio(g(row, "Día")), hora,
        dep, bp.DEPTOS.get(dep, ""), dane, bp.bonito(mun) if mun else "",
        bp.limpio(g(row, "Hechos.ZONA")).upper(),
        bp.limpio(g(row, "Hechos.BARRIOS_HECHO")),
        bp.limpio(g(row, "Hechos.COMUNAS_ZONAS_DESCRIPCION")),
        bp.limpio(g(row, "Clase de sitio")), bp.limpio(g(row, "Arma empleada")),
        bp.limpio(g(row, "Conduc.MOVIL_AGRESOR")), bp.limpio(g(row, "Móvil Victima")),
        bp.limpio(g(row, "Person.GENERO")).upper(),
        bp.limpio(g(row, "Bienes.CLASE_BIEN")), bp.limpio(g(row, "TIPO_BIEN")),
        lote,
    ], None


LEEME = """BASE DE DELITOS DENUNCIADOS ANTE LA POLICÍA NACIONAL · HECHO POR HECHO
2015 – agosto de 2026 · entrega de ricardoruiz.co

FUENTE
Policía Nacional (SIEDCO), entregada en respuesta a derechos de petición:
  · lote 2015-2024: base consolidada de 2015 a 2024
  · lote 2025-2026: año 2025 completo y enero a agosto de 2026
2026 es un año PARCIAL (enero a agosto).

ARCHIVOS
Un CSV por año (delitos_AAAA.csv) y delitos_sin_fecha.csv con los hechos que la
fuente entrega sin año. UTF-8 con BOM, separados por coma. Cada año cabe en Excel
(menos de 1.048.576 filas); para unirlos usa Python, R o Stata.

COLUMNAS
delito / delito_id       nombre normalizado (21 delitos). La fuente usa nombres
                         distintos según el lote; aquí ya están unificados.
conducta_codigo_penal    artículo del Código Penal que registró la Policía.
cantidad                 NÚMERO DE HECHOS DE LA FILA. No siempre es 1: para contar
                         hay que SUMAR esta columna, no contar filas.
fecha / anio / mes       fecha del hecho (AAAA-MM-DD).
dia_semana / hora        hora del hecho (HH:MM).
cod_depto / departamento  derivados del código DANE (Bogotá va aparte de
                         Cundinamarca, aunque la fuente las junte).
cod_dane_municipio       DIVIPOLA de 5 dígitos. municipio = nombre de la fuente.
zona                     URBANA / RURAL.
barrio                   barrio tal como lo escribe la Policía.
comuna_fuente            columna de comuna/zona de la fuente, tal cual. Viene
                         vacía en la mayoría de registros y con errores; en
                         Bogotá, Medellín y Cali la comuna suele venir pegada al
                         nombre del barrio como sufijo (p. ej. «BOSA E-7»,
                         «EL POBLADO C-14», «LILI E17»).
clase_sitio, arma, movil_agresor, movil_victima, sexo_victima,
clase_bien, tipo_bien    como los registra la fuente.
lote_fuente              2015-2024 o 2025-2026.

ADVERTENCIAS QUE CAMBIAN RESULTADOS (medidas sobre la propia base)
1. HECHOS SIN AÑO. {sin_fecha} hechos vienen sin fecha y no son aleatorios: se
   concentran en amenazas, hurto a comercios y delitos sexuales (cerca de la
   mitad de esos delitos en el lote 2015-2024). Las tendencias de esos tres
   delitos no son comparables año a año.
2. LA MEDIANOCHE ES UN VALOR POR DEFECTO. La fuente escribe 00:00 cuando no
   conoce la hora. En homicidios la hora 0 es real; en amenazas, violencia
   intrafamiliar y delitos sexuales está inflada de 5 a 9 veces. Excluye la
   hora 00:00 antes de analizar la distribución horaria de esos delitos.
3. CINCO DELITOS EMPIEZAN EN 2024: lesiones en accidentes de tránsito, hurto
   de bicicletas, hurto de ganado, piratería terrestre y hurto a entidades
   financieras. Antes de 2024 no hay registro, no son ceros.
4. «BARRIO PENDIENTE POR ASIGNAR» es el valor nulo de la fuente, no un barrio.
   En 2026 se dispara (Bogotá cerca de la mitad de los hechos, Medellín un
   tercio); en esos registros la comuna que trae la fuente es un valor por
   defecto y no se debe usar.
5. BARRIOS «VERTEDERO». BELLA SUIZA (Bogotá) y PARQUE NORTE (Medellín)
   concentran durante unos años registros que no son suyos: el sistema los usó
   como valor por defecto. Bella Suiza llega al 14 % de los hechos de Bogotá en
   el periodo y luego casi desaparece. Exclúyelos de cualquier análisis por
   barrio o comuna.
6. BOGOTÁ 2023. Varios delitos (homicidios, lesiones, amenazas, delitos
   sexuales, extorsión, hurto de motos) llegan sin barrio utilizable en las 20
   localidades a la vez. No es una caída real del delito.

7. delitos_2010.csv: 8.103 hurtos de automotores que la fuente fecha en 2010,
   fuera del periodo declarado. Se entregan aparte por si sirven.

RESUMEN DE LA ENTREGA
{resumen}

Columnas de la fuente que no se incluyen: edad, estado civil, país de
nacimiento, profesión, clase de empleado, escolaridad y color, marca y modelo
del bien.
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limite", type=int, default=0)
    ap.add_argument("--salida", default=str(bp.RAIZ / "Bases de datos" / "PONAL-entregas"))
    a = ap.parse_args()
    out = Path(a.salida)
    out.mkdir(parents=True, exist_ok=True)
    zpath = out / "PONAL_delitos_hecho_por_hecho_2015-2026.zip"

    tmp = out / "_tmp"
    tmp.mkdir(exist_ok=True)
    handles, writers = {}, {}

    def writer(nombre):
        if nombre not in writers:
            fh = (tmp / nombre).open("w", encoding="utf-8-sig", newline="")
            w = csv.writer(fh)
            w.writerow(COLS)
            handles[nombre], writers[nombre] = fh, w
        return writers[nombre]

    hechos = Counter()          # archivo -> hechos
    filas_n = Counter()         # archivo -> filas
    por_delito = Counter()      # (delito_id, anio) -> hechos
    raras, malas, n = Counter(), 0, 0
    fuentes = [(bp.SRC, "2015-2024"), (bp.SRC_2, "2025-2026")]
    for path, lote in fuentes:
        for lt, item in filas(path, lote):
            n += 1
            if a.limite and n > a.limite:
                break
            if item is None:
                malas += 1
                continue
            row, g = item
            reg, rara = convertir(row, g, lt)
            if reg is None:
                raras[rara] += 1
                continue
            nombre = f"delitos_{reg[5]}.csv" if reg[5] else "delitos_sin_fecha.csv"
            writer(nombre).writerow(reg)
            hechos[nombre] += reg[3]
            filas_n[nombre] += 1
            por_delito[(reg[1], reg[5] or "sin fecha")] += reg[3]
            if n % 1_000_000 == 0:
                print(f"  {n:,} filas…", flush=True)
    for fh in handles.values():
        fh.close()

    if raras:
        print("⚠ etiquetas de delito desconocidas:", dict(raras.most_common(10)))
        sys.exit(1)

    resumen = "\n".join(f"  {k:<26} {filas_n[k]:>10,} filas  {hechos[k]:>10,} hechos"
                        for k in sorted(hechos))
    resumen += f"\n  {'TOTAL':<26} {sum(filas_n.values()):>10,} filas  {sum(hechos.values()):>10,} hechos"
    leeme = LEEME.format(sin_fecha=f"{hechos.get('delitos_sin_fecha.csv', 0):,}", resumen=resumen)

    with zipfile.ZipFile(zpath, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        z.writestr("LEEME.txt", leeme)
        for k in sorted(hechos):
            z.write(tmp / k, arcname=k)
    for k in hechos:
        (tmp / k).unlink()
    tmp.rmdir()

    (out / "control.json").write_text(json.dumps({
        "filas_descartadas_por_columnas": malas,
        "hechos": dict(hechos), "filas": dict(filas_n),
        "por_delito_anio": {f"{d}|{y}": v for (d, y), v in sorted(por_delito.items())},
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    print(leeme.split("RESUMEN DE LA ENTREGA")[1])
    print(f"filas con columnas de más o de menos (descartadas): {malas:,}")
    print(f"→ {zpath}  ({zpath.stat().st_size/1e6:,.0f} MB)")


if __name__ == "__main__":
    main()
