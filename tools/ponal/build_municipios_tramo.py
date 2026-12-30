#!/usr/bin/env python3
"""
build_municipios_tramo.py — hechos por municipio y delito en el MISMO tramo de
los dos últimos años (enero a MES_COMPARA). Alimenta el mapa por municipio del
panel 12 de Candidato 360 (candidato-360-territorio-mapa.js).

    python3 tools/ponal/build_municipios_tramo.py
    → Bases de datos/output_ponal/municipios-tramo.json

municipios.json solo trae años enteros, así que 2026 (incompleto) no se puede
comparar con 2025. Aquí los dos años van hasta el mismo mes. Lee solo la base
2025-2026 (segundos), no la de 2015-2024.

Se comprueba contra nacional.json: la suma de los municipios más lo que llega
sin código tiene que dar el `ytd` nacional, delito por delito.
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build_ponal import CANON, SRC_2, OUT, ANIO_PARCIAL, MES_COMPARA, CORTE_DELITO, VERSION  # noqa: E402

csv.field_size_limit(10 ** 9)
ANIOS = [ANIO_PARCIAL - 1, ANIO_PARCIAL]


def main():
    muns = defaultdict(lambda: defaultdict(lambda: [0, 0]))
    nac, sin = defaultdict(lambda: [0, 0]), defaultdict(lambda: [0, 0])
    with open(SRC_2, encoding="utf-8-sig", errors="replace", newline="") as f:
        r = csv.reader(f, delimiter=";")
        ix = {c: i for i, c in enumerate(next(r))}
        iN, iQ, iF, iD = (ix[c] for c in ("Nombre Delitos", "Cantidad", "Fecha", "Hechos.CODIGO_DANE"))
        for row in r:
            if len(row) != len(ix):
                continue
            did = CANON.get(row[iN].strip().lower())
            p = row[iF].strip().split("/")
            if did is None or len(p) != 3:
                continue
            mm, yy = int(p[1]), int(p[2][:4])
            if yy not in ANIOS or mm > min(MES_COMPARA, CORTE_DELITO.get(did, 12)):
                continue
            try:
                q = max(1, int(row[iQ] or 1))
            except ValueError:
                q = 1
            k = yy - ANIOS[0]
            nac[did][k] += q
            cod = row[iD].strip()
            if cod.isdigit() and len(cod) > 3:
                muns[cod[:-3].zfill(5)][did][k] += q
            else:
                sin[did][k] += q

    ref = json.loads((OUT / "nacional.json").read_text())
    ia = [ref["anios"].index(a) for a in ANIOS]
    malos = {d: (v, [ref["ytd"]["por_delito"][d][i] for i in ia]) for d, v in nac.items()
             if v != [ref["ytd"]["por_delito"][d][i] for i in ia]}
    if malos:
        sys.exit(f"✗ no cuadra con nacional.json: {malos}")
    sal = {"v": VERSION, "anios": ANIOS, "hasta_mes": MES_COMPARA,
           "muns": {c: dict(sorted(d.items())) for c, d in sorted(muns.items())}}
    (OUT / "municipios-tramo.json").write_text(json.dumps(sal, ensure_ascii=False, separators=(",", ":")))
    print(f"✓ {len(muns)} municipios · {sum(v[1] for v in nac.values()):,} hechos de {ANIOS[1]} · "
          f"sin municipio: {sum(sum(v) for v in sin.values())} · cuadra con nacional.json en {len(nac)} delitos")


if __name__ == "__main__":
    main()
