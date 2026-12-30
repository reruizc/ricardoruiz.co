#!/usr/bin/env python3
"""
build_empleo_local.py — el empleo por dentro, para el panel 12 de Candidato 360:
localidad en Bogotá, comuna en Medellín, UCG en Cartagena, municipio en el Quindío.

    python3 tools/candidato-360/territorio/build_empleo_local.py \
        "Bases de datos/dane-empleo/raw/anex-EM-personas-2025.xlsx" \
        "Bases de datos/dane-empleo/raw/medellin-geih-comunas-2014-2025.xlsx" \
        "Bases de datos/dane-empleo/raw/anexo-censal-pobreza-municipal-2018.xlsx" \
        "Bases de datos/dane-empleo/raw/anex-GEIHDepartamentos-2025.xls" \
        "Bases de datos/candidato-360/territorio-cartagena"
    → candidato-360-data/empleo-local.json   (chico: va en el repo, no en S3)

Solo donde hay dato público a ese nivel (revisado 29-dic-2026):

  Bogotá   · Encuesta Multipropósito 2025, DANE y Secretaría de Planeación,
             cuadro 322A (localidades urbanas) y 322B (de ahí sale Sumapaz, que
             es rural y no entra en el total urbano).
             https://www.dane.gov.co/files/operaciones/EM/anex-EM-personas-2025.xlsx
             ⚠ Los «%» del cuadro son sobre la población en edad de trabajar, NO
             la tasa de desempleo: se calcula desocupados / (ocupados + desocupados).
             ⚠ La informalidad no viene tabulada.
  Medellín · GEIH por comuna, convenio DANE y Alcaldía, anual 2014-2025.
             https://www.medellin.gov.co/es/centro-documental/estadisticas-mercado-laboral-medellin/
             ⚠ No publica coeficientes de variación por comuna.

  Cartagena · «EC_Mercado_Laboral_2018» de la Secretaría de Planeación, por
             barrio (lo mismo que ya pinta la sección 01 del panel). Se promedia por
             población a UCG y a las localidades nuevas (Acuerdo del 5-dic-2026).
  Quindío  · NADIE publica desempleo por municipio. Va el del departamento (GEIH
             anual 2025) y, por municipio, dos privaciones del censo 2018 (hogares).
             ⚠ DESCARTADO: la muestra pública del Sisbén IV (datos.gov.co hq2v-5umk,
             corte 2022) da «desempleo» de 72% en Buenavista y 14% en Montenegro:
             refleja cuándo se encuestó cada municipio, no el empleo.
             ⚠ El empleo formal por municipio de TerriData (FILCO) se quedó en 2016.

Ninguna se compara con la GEIH mensual de la ciudad: otra muestra, otro periodo.
Las llaves son los códigos de comuna de ponal/ciudades-mes/{dane}.json.
"""
import json
import sys
import unicodedata
from pathlib import Path

import openpyxl

SAL = Path(__file__).resolve().parents[3] / "candidato-360-data" / "empleo-local.json"
BOG = {"Antonio Nariño": 15, "Tunjuelito": 6, "Rafael Uribe Uribe": 18, "La Candelaria": 17, "Barrios Unidos": 12,
       "Teusaquillo": 13, "Puente Aranda": 16, "Los Mártires": 14, "Usaquén": 1, "Chapinero": 2, "Santa Fe": 3,
       "San Cristóbal": 4, "Usme": 5, "Ciudad Bolívar": 19, "Bosa": 7, "Kennedy": 8, "Fontibón": 9, "Engativá": 10, "Suba": 11}
MED = {"popular": 1, "santa cruz": 2, "manrique": 3, "aranjuez": 4, "castilla": 5, "doce de octubre": 6, "robledo": 7,
       "villa hermosa": 8, "buenos aires": 9, "la candelaria": 10, "laureles estadio": 11, "la america": 12, "san javier": 13,
       "poblado": 14, "guayabal": 15, "belen": 16, "san sebastian de palmitas": 50, "san cristobal": 60, "altavista": 70,
       "san antonio de prado": 80, "santa elena": 90}
MED_NOM = {1: "Popular", 2: "Santa Cruz", 3: "Manrique", 4: "Aranjuez", 5: "Castilla", 6: "Doce de Octubre", 7: "Robledo",
           8: "Villa Hermosa", 9: "Buenos Aires", 10: "La Candelaria", 11: "Laureles Estadio", 12: "La América", 13: "San Javier",
           14: "El Poblado", 15: "Guayabal", 16: "Belén", 50: "Palmitas", 60: "San Cristóbal", 70: "Altavista",
           80: "San Antonio de Prado", 90: "Santa Elena"}


def plano(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    return " ".join("".join(c if c.isalnum() else " " for c in s if unicodedata.category(c) != "Mn").split())


def r1(x):
    return round(float(x), 3)


def bogota(ruta):
    wb = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
    ws = wb["Cuadro 322A"]
    filas = {str(r[0]).strip(): r for r in ws.iter_rows(values_only=True) if r[0] and isinstance(r[1], (int, float))}
    tot = filas.pop("Total")
    assert set(filas) == set(BOG), set(filas) ^ set(BOG)

    def uno(r):
        pet, oc, de = r[1], r[5], r[12]
        assert abs(pet - oc - de - r[19]) < .01, r[0]
        return {"td": r1(de / (oc + de) * 100), "to": r1(oc / pet * 100), "tgp": r1((oc + de) / pet * 100)}
    u = {str(BOG[n]): {"n": n, **uno(r), "cv": round(r[13], 1)} for n, r in filas.items()}
    for i in (5, 12):   # la suma de las localidades es el total de la ciudad
        assert abs(sum(r[i] for r in filas.values()) - tot[i]) < .1
    sz = next(r for r in wb["Cuadro 322B"].iter_rows(values_only=True) if r[0] and str(r[0]).strip() == "Sumapaz")
    u["20"] = {"n": "Sumapaz", **uno(sz), "cv": round(sz[13], 1), "rural": True}
    return {"n": "Bogotá", "todo": "toda Bogotá", "unidad": "localidad", "plural": "localidades", "inds": ["td", "to"],
            "nota": "Es otra encuesta y otro periodo: no se compara con la cifra mensual de arriba. Una diferencia de uno o dos puntos entre localidades puede deberse a la muestra, y donde dice «aprox.» la muestra es pequeña.", "anio": 2025, "encuesta": "Encuesta Multipropósito 2025",
            "fuente": "DANE y Secretaría Distrital de Planeación", "periodo": "recogida entre agosto de 2025 y marzo de 2026",
            "url": "https://www.dane.gov.co/index.php/estadisticas-por-tema/pobreza-y-condiciones-de-vida/encuesta-multiproposito",
            "ciudad": uno(tot), "u": u}


def medellin(ruta):
    wb = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
    QUE = {"td": "td", "to": "to", "tgp": "tgp", "t informalidad": "inf"}

    def bloques(hoja):
        nom, prev, anios, out = None, None, [], {}
        for r in wb[hoja].iter_rows(values_only=True):
            t = r[1]
            if t == "Concepto":
                nom, anios = prev, [int(a) for a in r[2:14]]
                out[nom] = {}
            elif t and nom and plano(t) in QUE and QUE[plano(t)] not in out[nom]:
                out[nom][QUE[plano(t)]] = [r1(v) if isinstance(v, (int, float)) else None for v in r[2:14]]
            elif t and nom and plano(t) in ("ocupados", "desocupados"):
                out[nom][plano(t)] = [v if isinstance(v, (int, float)) else None for v in r[2:14]]
            if t:
                prev = str(t).strip()
        return anios, out
    anios, com = bloques("IML 16 Comunas ")
    _, cor = bloques("IML 5 Corregimientos")
    _, tot = bloques("IML Total Medellín")
    ciudad = next(iter(tot.values()))
    todo = {plano(k): v for k, v in {**com, **cor}.items() if plano(k) in MED}
    assert set(todo) == set(MED), set(todo) ^ set(MED)
    assert anios[-1] == 2025

    def uno(v):
        oc, de = v["ocupados"][-1], v["desocupados"][-1]
        assert abs(de / (oc + de) * 100 - v["td"][-1]) < .06
        return {k: v[k][-1] for k in ("td", "to", "tgp", "inf")}
    for k in ("ocupados", "desocupados"):   # comunas + corregimientos = ciudad
        assert abs(sum(v[k][-1] for v in todo.values()) / ciudad[k][-1] - 1) < .005, k
    return {"n": "Medellín", "todo": "toda Medellín", "unidad": "comuna", "plural": "comunas y corregimientos", "inds": ["td", "to", "inf"],
            "nota": "Es solo Medellín y el promedio de todo el año: no se compara con la cifra mensual de arriba, que suma el área metropolitana. Una diferencia de uno o dos puntos entre comunas puede deberse a la muestra.", "anio": 2025, "encuesta": "Gran Encuesta Integrada de Hogares, ampliada por comuna",
            "fuente": "DANE y Alcaldía de Medellín", "periodo": "enero a diciembre de 2025",
            "url": "https://www.medellin.gov.co/es/centro-documental/estadisticas-mercado-laboral-medellin/",
            "anios": anios, "ciudad": {**uno(ciudad), "serie": ciudad["td"]},
            "u": {str(MED[k]): {"n": MED_NOM[MED[k]], **uno(v), "serie": v["td"]} for k, v in todo.items()}}


def cartagena(carpeta):
    sys.path.insert(0, str(Path(__file__).parent))
    from build_cartagena import nm
    c = json.loads((Path(carpeta) / "cartagena.json").read_text())
    crudo = {}
    filas = json.loads((Path(carpeta) / "raw" / "EC_Mercado_Laboral_2018.json").read_text())
    for x in sorted(filas, key=lambda x: x.get("Area_ha") or 0):   # si un nombre se repite, queda el de mayor área
        if x.get("TO_"):
            crudo[nm(x["Nmbr_Tr"])] = x
    B = []
    for b in c["barrios"]:
        x = crudo.get(nm(b["n"]))
        if b.get("td") is not None and b.get("pob") and x:
            assert abs(x["TD"] - b["td"]) < .06, b["n"]
            B.append({"u": b["u"], "pob": b["pob"], "td": b["td"], "tdf": x["TD_F"], "tdm": x["TD_M"], "to": x["TO_"]})

    def prom(bs):
        p = sum(b["pob"] for b in bs)
        return {k: r1(sum(b[k] * b["pob"] for b in bs) / p) for k in ("td", "tdf", "tdm", "to")}
    urb = [b for b in B if b["u"] != 20]
    u, loc = {}, {}
    for k, o in c["ucg"].items():
        if o.get("td") is None:
            continue
        u[k] = {"n": o["n"], **prom([b for b in B if b["u"] == int(k)])}
        assert abs(u[k]["td"] - o["td"]) < .15, (k, u[k]["td"], o["td"])   # la misma cifra de la sección 01
        loc.setdefault(str(o["loc27"]), []).append(int(k))
    return {"n": "Cartagena", "todo": "toda Cartagena", "unidad": "UCG", "plural": "UCG", "anio": 2018, "inds": ["td", "tdf", "to"],
            "encuesta": "Mercado laboral por barrio", "fuente": "Secretaría de Planeación de Cartagena", "periodo": "2018",
            "url": "https://services5.arcgis.com/NH8goQnevWdS65Vx/arcgis/rest/services/EC_Mercado_Laboral_2018/FeatureServer",
            "nota": "Es de 2018, el dato por barrio más reciente que hay: sirve para ver qué zonas estaban peor, no para decir cuánto desempleo hay hoy. Cada cifra es el promedio de sus barrios según cuánta gente vive en ellos. La zona rural e insular no tiene dato.",
            "ciudad": prom(urb), "u": u,
            "otro": {"btn": "Por localidad nueva", "unidad": "localidad nueva", "plural": "localidades nuevas",
                     "de": {str(x): k for k, l in loc.items() for x in l},
                     "u": {k: {"n": c["localidades_2027"][k], **prom([b for b in urb if b["u"] in l])} for k, l in sorted(loc.items())}}}


def quindio(censo, geih):
    import xlrd
    ws = openpyxl.load_workbook(censo, read_only=True, data_only=True)["6_Privaciones IPM Dpt-Mpio"]
    it = ws.iter_rows(values_only=True)
    next(it)
    cab = [str(c).strip() if c else "" for c in next(it)]
    ih, dep = cab.index("Trabajo informal"), cab.index("Tasa de dependencia")
    u = {r[0]: {"n": NOM_QUI[r[0]], "ih": r1(r[ih]), "dep": r1(r[dep])} for r in it if r[0] and str(r[0]).startswith("63")}
    assert set(u) == set(NOM_QUI)
    lib = xlrd.open_workbook(geih)

    def serie(hoja):
        s = lib.sheet_by_name(hoja)
        i = next(i for i in range(s.nrows) if str(s.cell_value(i, 0)).strip().startswith("Quind"))
        an = {int(v): c for c, v in enumerate(s.row_values(i + 2)) if isinstance(v, float) and v > 2000}
        fila = lambda t: next(s.row_values(k) for k in range(i, i + 14) if t in str(s.cell_value(k, 0)))
        return an, fila("(TD)"), fila("(TO)")
    an, td, to = serie("Departamentos anual")
    ult = max(an)
    assert ult == 2025
    return {"n": "Quindío", "todo": "todo el Quindío", "depto": True, "unidad": "municipio", "plural": "municipios", "anio": 2018, "inds": ["ih", "dep"],
            "encuesta": "Censo 2018, medida de pobreza por municipio", "fuente": "DANE", "periodo": "2018",
            "url": "https://www.dane.gov.co/index.php/estadisticas-por-tema/pobreza-y-condiciones-de-vida/pobreza-y-desigualdad/medida-de-pobreza-multidimensional-de-fuente-censal",
            "url2": "https://www.dane.gov.co/index.php/estadisticas-por-tema/mercado-laboral/mercado-laboral-por-departamentos",
            "nota": "El DANE mide el desempleo de Armenia y el de todo el departamento, no el de los demás municipios. Lo de cada municipio viene del censo de 2018 y cuenta hogares, no personas; sirve para comparar municipios entre sí, no para decir cómo están hoy.",
            "general": {"anio": ult, "td": r1(td[an[ult]]), "to": r1(to[an[ult]]), "tdPrev": r1(td[an[ult - 1]]),
                        "tdf": r1(serie("Departamentos anual mujeres")[1][an[ult]]), "tdm": r1(serie("Departamentos anual hombres")[1][an[ult]]),
                        "anios": [a for a in sorted(an) if a >= 2015], "serie": [r1(td[an[a]]) for a in sorted(an) if a >= 2015]},
            "ciudad": {}, "u": u}


NOM_QUI = {"63001": "Armenia", "63111": "Buenavista", "63130": "Calarcá", "63190": "Circasia", "63212": "Córdoba", "63272": "Filandia",
           "63302": "Génova", "63401": "La Tebaida", "63470": "Montenegro", "63548": "Pijao", "63594": "Quimbaya", "63690": "Salento"}


def main():
    a = sys.argv
    d = {"v": "2026-12-29", "ciudades": {"11001": bogota(a[1]), "05001": medellin(a[2]), "13001": cartagena(a[5])},
         "deptos": {"63": quindio(a[3], a[4])}}
    SAL.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    print(f"✓ {SAL.name} · {SAL.stat().st_size / 1024:.1f} KB")
    for c in [*d["ciudades"].values(), *d["deptos"].values()]:
        k = c["inds"][0]
        o = sorted(c["u"].values(), key=lambda x: -x[k])
        print(f"  {c['n']}: {len(o)} · {k} · general {c['ciudad'].get(k)} {c.get('general', '')} · más {o[0]['n']} {o[0][k]} · menos {o[-1]['n']} {o[-1][k]}")


if __name__ == "__main__":
    main()
