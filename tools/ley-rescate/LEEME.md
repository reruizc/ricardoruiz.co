# Rastreo de la Ley de Rescate (PL 477 de 2026 Cámara)

Alimenta el seguimiento público con identidad Caudal × Cauce: hub `ley-de-rescate-avance.html` y seis páginas
(`-reloj` · `-votos` · `-fuerzas` · `-discusion` · `-articulos` · `-voces` · `-bitacora`), con `ley-rescate-base.css` y `.js` compartidos.
Al tocar la base, subir el `?v=` en las ocho.

```
temas.json          libro de códigos: 26 temas que agrupan los 152 artículos de la ponencia (nombre, artículos, página, nota;
                    `radicado` guarda los del texto radicado). La copia del radicado: temas-radicado.json
articulos.json      los 152 artículos con página, tema, `antes` (número en el radicado) y `cambio` (igual|cambia|nuevo)
                    · lo genera build_articulos.py. El del radicado: articulos-radicado.json
mapa-radicado-ponencia.json  correspondencia radicado → ponencia (46 iguales, 52 cambian, 54 nuevos, 8 salen)
proyecto.json       ficha fija del proyecto. `ponentes_senado`: los del Senado según la prensa (los de la Cámara salen de su ficha);
                    `coordinadores_camara` · `coordinacion`; `primer_debate.previsto` (fecha que busca el Gobierno, la usan el hub y el
                    reloj); `cambios`: lo anunciado que aún no está en el texto (tipo sale|queda|estudio, `an` = artículos que marca el
                    mapa con ⚑). Desde el 2-dic está vacío: lo anterior quedó en `cambios_radicado`. `comparacion`: radicado contra ponencia
                    por tema; `pilares_2027`: lo que Hacienda mostró a los ponentes («no cerrado», no se suma); `ajuste` es del radicado.
hitos.json          bitácora curada a mano. Un hito con "etapa":"pon|inf|anu|c1|p2|c3|p4|con|san" marca esa etapa como hecha
verificaciones.json lo que dijo un actor contra el texto radicado (Tabla 14, p. 204). El hub pinta la más reciente
voces.json          declaraciones verificadas una por una (p: a apoya · r rechaza · m reparos · i sin definir · g: con congreso · pub público · pri privado · n: nivel 5-2 del eje de poder · k: rótulo corto · al: nombres para contar menciones)
                    ⚠ g, n y k son obligatorios en cada voz: sin ellos se cae ley-de-rescate-fuerzas.html (pasó el 10-nov).
personas.json       fotos y créditos · lo genera build_personas.py (foto oficial de Senado y Cámara; Wikipedia solo con licencia libre)
votos.json          bancadas de las Comisiones Terceras y su postura inicial. Solo se marca sí/no si habló la bancada
                    ⚠ La plantilla del Senado sale de la ficha de la Comisión Tercera (/commissions), no del commission_id de
                    cada senador: venía dañado para dos de los 15 y la gráfica mostró 13 (build_personas.py aborta si no cuadra).
redes.mjs           X, TikTok, Instagram y Facebook por Apify → redes-crudo.json. Reusa los actores de candidato-360/escucha/perfil.mjs
rastreo.py          trámite + prensa + clasificación + cálculo → estado.json
.github/workflows/ley-rescate-rastreo.yml   corrida diaria, 06:15 de Bogotá
```

Solo `estado.json` se publica, copiado a `ley-rescate-data/estado.json` en el repo (lo sirve
GitHub Pages; el workflow lo commitea a diario). En Actions el corpus viaja como **artefacto**
`ley-rescate-estado` de una corrida a la siguiente: las llaves de S3 del repositorio no pueden escribir en prefijos
nuevos. ⚠️ En un repo público cualquier cuenta de GitHub puede bajar un artefacto, así que el corpus se guarda sin
usuarios ni enlaces de personas comunes, y `redes-crudo.json`, que sí los trae, no se sube. ⚠️ `upload-artifact` omite
las carpetas ocultas: por eso es `lr-datos/` y no `.lr/` (así se perdió la primera lectura). `?local=1` lee el JSON del disco.

## Operar

- Correr a mano: pestaña Actions → «Ley de Rescate · rastreo diario» → Run workflow (`tope_usd` sube el tope de Apify
  solo esa vez; `sin_redes` no gasta).
- Bajar el corpus para mirarlo: `gh run download <id> -n ley-rescate-estado -D "Bases de datos/ley-rescate"`.
- Apagar las redes sin apagar lo demás: variable `LR_REDES=off` en GitHub.

## Costo

| Capa | Costo | Tope |
|---|---|---|
| Prensa | gratis | no aplica |
| Clasificación DeepSeek | centavos por corrida | no aplica |
| Redes Apify | medido: US$0,97 y US$1,06 solo en publicaciones; con comentarios, hasta US$1,5 | `LR_TOPE_USD` 1,5 por corrida (reserva US$0,40 para comentarios) · `LR_TOPE_MES_USD` 45 |

## Reglas

- **Eje de poder del esquema de fuerzas:** lectura propia con regla fija, y la página la dice. 5 escribieron el proyecto, presiden o votan en una Comisión Tercera. 4 los demás congresistas y jefes de partido. 3 gremios grandes, sindicatos e instituciones. 2 los demás. El otro eje, presencia, sí es medición.

- **Inclinaciones (nov-6):** una voz `p:'i'` puede llevar `t` (a · m · r) y `tr` (la razón); un bloque `post:'sin'` puede llevar `tiende` (si · aj · no · null) y `por`. Salen de lo que dijo su bancada u organización, nunca del modelo, y la página las pinta con borde punteado: no son postura declarada. Cuando el actor habla, se cambia `p` y se borra `t`.
- **La ficha manda.** La prensa nunca marca una etapa como hecha. Una señal de prensa va a la bitácora rotulada «sin verificar».
- **La postura es frente a la medida, no frente al Gobierno.** «Informa» no es neutralidad del medio: es que el titular no toma partido.
- **Sin modelo no hay postura.** Sin `DEEPSEEK_API_KEY` el tema sale por palabras y la postura queda vacía.
- **Las llaves solo se leen del entorno.** No se traen de la Lambda ni de archivos.
- **Personas comunes sin nombre.** Ni en la página ni en el corpus: citas sin `@`, enlaces ni teléfonos. El autor solo se guarda si es verificado o tiene 50.000 seguidores.
- Un orden del día escaneado no significa que el proyecto no esté: va a `agenda_no_leida`.
- Al cambiar el libro de códigos o el prompt, subir `CLAS_VERSION`: reclasifica todo.
- Cuando salga la ponencia, actualizar `temas.json`, porque el articulado cambia.

## Texto de los artículos y Word (nov-3-2026)

Pedido de Pablo: el PDF radicado pesa 3 MB y tiene 334 páginas, y abrirlo desde el mapa de artículos tardaba mucho.
`python3 tools/ley-rescate/build_texto_articulos.py` saca el texto de los 106 artículos de
`Bases de datos/reforma-tributaria/capa-i/pl477-2026.txt` y escribe:
- `ley-rescate-data/texto-articulos.json` (378 KB): título propio `t` o, si el artículo es «Modifíquese el artículo…»,
  un rótulo derivado `d` («Modifica el artículo 424 del Estatuto Tributario»), página `p` y párrafos `x`;
- `ley-rescate-data/word/articulo-NNN.docx` (106) y `articulado-completo.docx` (135 KB).
`ley-de-rescate-articulos.html` muestra la ficha con el texto en la misma página (`#art=N`), con el Word y el PDF
oficial como opciones. El texto se recorre en secuencia: hay artículos en mayúscula («ARTÍCULO 51.») y otros que
citan artículos de otras leyes. Solo hay que volver a correrlo si el proyecto cambia (texto de ponencia).
El barco de carga (`LR.mar`) es copia del de `caudal-comun.js`; reemplaza el «Cargando…» en las 11 páginas.

## Las fuerzas de antes (nov-6-2026)

`ley-de-rescate-antecedentes.html`: postura de 34 actores (gremios, centros de pensamiento, sindicatos y partidos)
en las ocho tributarias desde 2016 y en la Ley de Rescate. Se arma en `tools/ley-rescate/historia/` y queda en
`fuerzas-historicas.json`, que `rastreo.py` mete a `estado.json` como `fuerzas_hist`.

```
actores.py           actores con sus alias (el titular tiene que nombrarlo literal) y la ventana de cada reforma
prensa.py            titulares de Google Noticias con rango de fechas → Bases de datos/ley-rescate/historia/prensa.json
gacetas.py           ponencias de s3://caudal-legislativo/gacetas-texto/ leídas con el modelo local (ollama, qwen3.8:27b)
clasificar.py        postura de cada actor en cada titular, con el mismo modelo local
build_historia.py    junta voto nominal + gacetas + prensa + lo curado de 2026 → fuerzas-historicas.json
```
Orden: `ollama serve` · `prensa.py` · `gacetas.py` (~25 min) · `clasificar.py` (~15 min) · `build_historia.py`. Todo gratis.

- **Fuerza de cada fuente:** el voto nominal en plenaria manda para los partidos (solo Cámara 2016 y 2022 están
  completos en `congreso-claro/votos`; una bancada de menos de 3 no cuenta). Un resumen de la Gaceta pesa como dos
  titulares. Empate entre apoyo y rechazo → «con reparos».
- **Solo las ponencias de 2016 (foros) y 2018 (audiencia) resumen qué dijo cada organización.** Las de 2021, 2022 y
  2024 solo listan quién intervino: eso es el círculo vacío. Las de 2021a (retirada) y 2025 no están en Caudal.
  Cada frase de la gaceta se verifica palabra por palabra (sin contar espacios); 59 de 60 pasaron.
- **La prensa en línea guarda poco antes de 2022** (3 a 7 titulares por reforma). GDELT no sirve: no acepta fechas
  antes de 2017 y responde 429. Las consultas amplias (actor + tributaria/IVA/impuestos) solo cuentan si el titular
  es de impuestos (`TEMA`).
- ⚠ **La columna 2026 se rehace sola en cada corrida de `rastreo.py`** (`refrescar_2026`, desde voces.json y votos.json). Antes solo la escribía `build_historia.py`, y entre el 6 y el 12-nov se quedó con datos viejos (decía que Ocampo sería ponente). Las épocas anteriores siguen necesitando la corrida completa. A mano: `python3 tools/ley-rescate/historia/build_historia.py --solo-2026`.
- `EXCLUIR` en `build_historia.py`: titulares que el modelo clasificó con postura y, revisados a mano, son de otro tema.
- ⚠ `qwen3.8:27b-mlx` responde 501 con `format: json`: usar `qwen3.8:27b`.

## Revisión general del 11-nov-2026 (trampas que salieron)

- `.g{min-width:640px}` del análisis (≤720 px) se aplicaba a TODO `.g`: los filtros de la discusión y de las fuerzas y el
  termómetro del hub se desbordaban en celular. Ahora es `svg.g`. Una clase corta compartida entre módulos se pisa.
- `.res` (rótulo de las tributarias: mayúscula, sin salto) pisaba `.ficha .res`: el resumen del tema en la discusión salía
  en mayúscula y en una sola línea de 1.000 px. `.ficha .res` ahora reinicia esas propiedades.
- `.ant-scroll` necesita `position:relative`: sin eso los hijos posicionados de la matriz escapan del scroll y ensanchan la página.
- Los contadores de días usan la fecha real de Bogotá (`E.hoy` se corrige en `pagina()`; `E.dato` guarda la del dato):
  el cron de las 06:15 lo está corriendo GitHub entre el mediodía y las 4:30 p. m.
- `votos.json` trae las cuatro comisiones económicas: `senado`/`camara` = Terceras (15 y 31) y `senado4`/`camara4` =
  Cuartas (15 y 29), 90 en total. La página tiene un botón «Las cuatro / Solo las Terceras» porque está sin definir
  quién vota el primer debate (`aviso`). `build_personas.py` arma las cuatro plantillas desde la ficha de cada comisión
  del Senado y el `IdComision` de la Cámara, y aborta si no cuadra con `camaras[*].total`.
- Al tocar `ley-rescate-base.css` o `.js`, subir el `?v=` en las 12 páginas.

## Actualización del 18-nov-2026

Lo curado a mano se había quedado en el 13-nov mientras el rastreo seguía. Se sumaron ponentes (18 en la ficha de la Cámara,
16 del Senado según Semana; la prensa cuenta 31 y difiere en dos nombres de la Cámara: manda la ficha), el retiro del IVA a la
canasta, insumos, prepagada y mascotas, la renta de empresas en 35 % y la votación prevista para el 1 o 2 de diciembre.
- Los «27 billones» del hueco que reporta La Silla Vacía no dicen de qué años son: no se usan como cifra anual en «Cuadre la cuenta».
- El análisis por hogares sigue calculado con el texto radicado (con IVA a la comida) y lo dice arriba; se rehace con la ponencia.
- Regenerar sin gastar: bajar el artefacto (`gh run download <id> -n ley-rescate-estado -D <dir>`) y
  `LR_DATOS=<dir> python3 tools/ley-rescate/rastreo.py --solo-calcular --publicar`.

## Actualización del 23-nov-2026

- La corrida del 23 falló en el `git pull --rebase`: otra sesión había commiteado `estado.json` con las voces de la audiencia.
  Se regeneró a mano con el artefacto de esa corrida (`--solo-calcular`). Si vuelve a pasar, mismo procedimiento.
- Hitos del 18 al 30-nov verificados en la nota original. **La ponencia no está radicada al 23-nov** (un titular de El Nuevo Siglo
  dijo que sí): Ape Cuello espera anunciarla el 30-nov y votar el 1 y 2 de diciembre.
- ⚠ Desde el 19-nov **la ficha de la Cámara trae también a los ponentes del Senado** (35 en total). El hub sumaba la lista de
  prensa encima y mostraba 51; ahora solo suma los que la ficha no tiene (36). Los coordinadores del Senado salen de `ponentes_senado`.
- `tramite.cambios` registraba un «cambio» cada vez que la ficha publicaba algo aunque el estado fuera el mismo, y la bitácora decía
  «cambió de “Trámite en Comisión” a “Trámite en Comisión”». Ahora cada cambio guarda `pub` (lo publicado) y la bitácora muestra eso.
- `?local=1` lee `Bases de datos/ley-rescate/estado.json`, no `ley-rescate-data/`: para ver lo recién publicado, abrir sin el parámetro.

## Actualización del 30-nov-2026

- **La etapa «Ponencia» salía cumplida sin estarlo**: `etapas()` buscaba la palabra «ponencia» en la ficha y la marcaron la alternativa
  (25-nov) y la negativa (26-nov). Ahora solo la cumple una que no sea ninguna de las dos. `proyecto.json → ponencias` pinta las tres en el hub.
- Las dos ponencias son escaneadas: se leyeron con `tools/pliegos-choco/ocr_vision.swift` (compilado con `swiftc -O`). Copias en
  `Bases de datos/ley-rescate/ponencias/` con el Pronunciamiento 20 del CARF.
- **`cuadra` daba el hueco por cubierto** (comida = $5,2 billones, cálculo propio). El CARF publicó $19,2 billones netos (punto medio) por canasta e
  insumos y $10,4 por la renta en 35%: faltan $8-9,6. La devolución (EfectIVA) baja a $12,5-17,1 billones.
- `votos.json → individuales`: voto de una persona distinto al de su bancada (Santiago Osorio). Lo leen el hub y `votos`.
- Voces de Cali y Barranquilla: solo gremios y congresistas identificables; nombres de congresistas contra el registro oficial, citas
  copiadas de la transcripción. Las personas comunes y los nombres dudosos quedaron fuera.
- Internet de estratos 1-3: lo dijo Castellanos, Hacienda no lo ha confirmado; va como «en estudio».
- La ficha escribe «Yesid» Pulgar y el Senado «Yessid»: `proyecto.json → alias` los une (el hub contaba 38 ponentes; son 37).
- El hub llamaba «sesión» y «orden del día» a la citación de ponentes a Hacienda. Ahora distingue reunión, agenda semanal y orden del día.
- ⚠ Desde el 25-nov DeepSeek responde 402 (sin saldo): los titulares entran al corpus sin leer su postura y el hub lo avisa. Al recargar, la corrida siguiente
  clasifica lo pendiente. Las redes están apagadas desde el 24 con la variable `LR_REDES=off`.

## Museo en 3D (30-nov-2026)

`ley-de-rescate-museo.html` + `museo-rescate/` (`motor.js` = salas, paneles, caminar, rutas · `salas.js` = las diez salas y sus
textos · `three.module.min.js` r170, MIT). Lee `ley-rescate-data/estado.json`: etapas, votos, voces, cambios y artículos se actualizan
solos. ⚠ Van escritas a mano en `salas.js` y hay que revisarlas cuando llegue la ponencia: los estantes del mercado (sala 4), la
balanza (19,2 contra 10,4) y las columnas del CARF (sala 2). Al tocar `motor.js` o `salas.js`, subir el `?v=` en el HTML y en los
dos `import` de `salas.js` (si no coinciden, se cargan dos copias del motor). `window.__museo` queda expuesto para depurar.

**Ponencia mayoritaria en el museo (2-dic-2026).** `museo-rescate/ponencia.js` guarda lo que dice la ponencia radicada el 2 de diciembre
(586 páginas, 152 artículos; PDF `INFORME-DE-PONENCIA-02_12_2026-VF.pdf`, copia en `Bases de datos/ley-rescate/ponencias/`): qué hace con cada uno
de los 106 artículos del radicado según la justificación del pliego (pp. 86-93: 42 sin cambios, 9 eliminados, el resto cambia), lo nuevo y las
firmas (pp. 411-417). `aplicaPonencia(E)` la mete al estado al cargar si el rastreo todavía no la trae (marca la mayoritaria como radicada y
agrega la publicación, así el reloj cumple la etapa). **Al fusionar (3-dic) quedó así:** el museo va con la numeración de la ponencia que trae
`estado.json` (152 artículos, `cambio`/`antes` por artículo), así que `estadoArt()` (numeración del radicado) y `aplicaPonencia()` ya no se usan;
de `ponencia.js` solo sale `PON` para la segunda pila de la sala 1 (586 hojas, junto a la del radicado). No volver a mezclar números del
radicado en el muro, la archivista ni el mercado. ⚠ Lo que no tiene cifra pública (licores en la ponencia, el total de recaudo) se dice así, no se estima.
⚠ La cerveza: el texto propuesto escribe «sesenta pesos ($40)»; la justificación dice $40 y el museo usa $40 con la salvedad.

**Primer debate en el museo (4-dic-2026).** `museo-rescate/primerdebate.js` guarda lo que dejó la sesión conjunta del 3 y 4 de diciembre (transcripción propia en `Bases de datos/audiencias/conjuntas-rescate-2026-12-0{3,4}/`; los conteos se verifican contra el acta cuando salga). `aplicaPrimerDebate(E, LR)` agrega el hito `c1` del 4-dic y marca cumplido el anuncio (sin anuncio no se vota, art. 160 C.P.); si el rastreo ya trae el hito, no duplica. Usa la numeración de la ponencia (152): se cayeron el 37 (consumo de licores), 61 (intereses e inflación), 62 (premios de loterías) y 73 (remesas), tachados en la sala 6; la cerveza (42-44) se negó a la 1:13 a. m. y volvió a las 4. La sala 7 muestra el voto de cada comisión a la ponencia (17-2, 9-3, 18-6, 11-3); los escritorios siguen con la postura de bancada.

## Actualización del 1-dic-2026

- Museo enlazado desde el hub (franja bajo el título), la barra de secciones de todas las páginas (`SECCIONES` en `ley-rescate-base.js`) y la calculadora.
- `proyecto.json → cambios` admite dos tipos más: `entra` (no estaba en el texto) y `descarta` (se propuso y se cayó). El hub los ordena del más reciente al más viejo.
- El título de «Los textos en la mesa» cambia solo cuando la ficha trae la mayoritaria o `ponencias[mayoritaria].estado` pasa a `radicada`.
- Lo de la reunión de Barranquilla (30-nov) sale de congresistas, no de un texto. Al radicarse la ponencia: borrar de `cambios` lo que entre, rehacer
  `temas.json`, `articulos.json`, la calculadora, `cuadra`, el análisis y los estantes del museo.
- «Un punto a las 10.000 empresas = $7 billones» no cuadra con el CARF ($2,6 billones por punto para todas). Los medios se contradicen; la página lo dice.

## La ponencia para primer debate (2-dic-2026)

Desde la ponencia del 2 de diciembre (informe de 586 pp., texto propuesto en pp. 419-578) el texto vigente es el de la ponencia.
- `build_texto_articulos.py` toma la ponencia por omisión (`… radicado` rehace el del radicado en texto-articulos-radicado.json).
- `build_articulos.py` lee texto, temas y mapa. Los ids de los temas no cambiaron, así que no hubo que reclasificar.
- `microsim_ponencia.py` corre la microsimulación de tools/reforma-tributaria (copia principal, sin versionar) con una versión
  «ponencia» y escribe `analisis.json → propia_ponencia`. Supuestos en su docstring: saludables al 85% del radicado (pilares de 2027),
  boletas caras 30% del gasto en boletas, aportes y salud escalados por las fórmulas nuevas, sobretasa de 5 puntos sin cuantificar.
  `propia` sigue siendo la del radicado: ley-de-rescate-analisis.html la usa como comparación (gris) y para la sección 07 (EfectIVA, que salió).
- El museo usa la ponencia en todo y deja el radicado como «antes» (gris). La vaca y Don Déficit siguen con la Tabla 14 del radicado,
  rotulados así, porque la ponencia no trae cálculo fiscal.
- `onepager_ponencia.py`: one-pager del 2-dic (radicado contra ponencia).
- La calculadora (ley-de-rescate.html) usa la ponencia: salud del art. 27, aportes del art. 26 (el 27 lo contradice y se avisa en la tarjeta),
  renta de los arts. 54-59, IVA de los arts. 47, 51 y 152, y tarjetas nuevas de bebidas y remesas. Sin Sisbén: la devolución salió.
  Cada tarjeta lleva en gris lo que decía el radicado. Las fórmulas de salud y renta son las mismas de museo-rescate/hogares.js.
- ley-de-rescate-analisis.html: hogares con `propia_ponencia` y el radicado en gris; partes 1 y 3 (deuda, recaudo, inflación,
  cuenta del Gobierno) siguen con la exposición de motivos del radicado, rotuladas así.

## Las plenarias (19-dic-2026)

Las dos cámaras aprobaron la ley el 18 de diciembre con textos distintos. Página nueva: `ley-de-rescate-aprobado.html`
(diferencias, lo que coincide, los 161 artículos con su voto en cada cámara, artículos nuevos, votaciones y documentos).

```
python3.14 tools/ley-rescate/build_texto_articulos.py senado    # 164 artículos → texto-articulos-senado.json + word-senado/
python3.14 tools/ley-rescate/build_texto_articulos.py segundo   # ponencia de 161 (insumo local, no se publica)
python3 tools/ley-rescate/build_plenarias.py                    # → plenarias.json, que rastreo.py mete en estado.json
python3 tools/ley-rescate/rastreo.py --solo-calcular --publicar # con LR_DATOS = artefacto ley-rescate-estado de la última corrida
```

- Fuente del Senado: la **fe de erratas** (Gaceta 2036), que trae la compilación definitiva. La Gaceta 2035 es casi toda imagen.
- ⚠️ **Tres numeraciones.** 152 del primer debate (`articulos.json`, museo, discusión) · 161 de la ponencia que votaron las plenarias
  (`plenarias.json → arts[].n`) · 164 del texto del Senado (`sn`). No mezclarlas.
- ⚠️ El Senado numeró dos veces el **66** (arts. 240 y 903 del Estatuto): van juntos en el JSON y la página los separa.
- ⚠️ **La Cámara no ha publicado texto definitivo.** Sus cambios salen de los PDF de proposiciones aprobadas (escaneados, con OCR)
  y de la plenaria. En esos PDF cada proposición aprobada lleva sello; la de las boletas (art. 55, num. 18) está en el PDF **sin** sello.
- La tabla de renta 0-1.090-… que leyó la secretaría de la Cámara es el parágrafo de la **Fuerza Pública**, no la tabla general (720 UVT).
- Cuando haya texto conciliado: agregar los hitos con `"etapa":"con"` y luego `"san"`, rehacer `dif`/`igual` y quitar los avisos de
  «falta conciliar» de `ley-de-rescate.html` y `la-reforma-y-tu.html`.
- El museo, «Quién gana», «Cuadre la cuenta» y el texto de 152 artículos siguen en el primer debate y lo dicen en la página.
- El Worker del test solo acepta versiones que empiecen por `ponencia-`: si se cambia el prefijo, rechaza los registros sin avisar.
