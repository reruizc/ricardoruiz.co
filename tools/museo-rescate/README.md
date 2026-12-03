# Objetos, caras y luz del museo de la Ley de Rescate (Blender 5.3)

1. **Objetos y figuras:** `blender -b -P tools/museo-rescate/objetos.py` (incluye `figuras.py`) → `museo-rescate/luz/objetos.{json,binz}`.
   Con `-- hoja.png [prefijo…]` hace una hoja de contacto. El int16 alcanza ±2,18 m: una figura más alta sale aplastada.
   ⚠ En los hogares, los tonos de piel, la ropa y los accesorios van repartidos a propósito sin relación con el grupo de ingreso. No reordenar.
2. **Caras del Congreso:** foto oficial de cada congresista en grande (`Bases de datos/museo-rescate/fotos/{slug}.jpg`, no se publica; sale de las mismas
   fuentes de `build_personas.py`), `caras.swift` (ojos y contorno) y `mascara.swift` (persona contra fondo), los dos con Vision y sin internet;
   `atlas_caras.py caras.jsonl slugs.json` → `luz/caras.{webp,json}`. El orden de `slugs.json` es el de `votos.bloques[*].plantilla`.
   `caras.jsonl` y `slugs.json` quedan en `Bases de datos/museo-rescate/`. Las correcciones a ojo (pelo largo, luz morada) van al inicio de `atlas_caras.py`.
   Quien no tiene foto oficial (Santiago Castro) sale sin rostro. Si cambia la plantilla de las comisiones, rehacer este paso.
3. **Luz:** abrir el museo con `?sinluz`, mandar `__museo.exportaLuz(i)` de cada sala a `carpeta/<luz>.json` y `tools/museo-rescate/todas.sh carpeta 320 [sala…]`
   (~1 min por sala; hornea.py usa la GPU y limpia el ruido; empaca.py fija la exposición y escribe webp + bin + json).
   `focos` en `salas.js` son luces extra: [destino xyz, desde xyz, potencia, ángulo].
- Si cambia una pieza fija hay que rehacer el paso 3 de esa sala. La página compara el conteo de vértices y, si no cuadra, deja la luz simple y avisa en consola;
  si solo se corre una pieza sin cambiar el conteo, NO lo detecta. Textos, cifras y colores de postura cambian sin rehacer nada.
- Al rehacer archivos de `luz/`, subir `VL` en `motor.js`; al tocar motor.js o salas.js, subir el `?v=`.
- **Ascensor (sala 1):** `M.alAscensor(i)` en el HTML lleva a una sala; el tablero lee los nombres de las salas. **Desagüe (sala 2):** los billetes se animan por código y no se hornean;
  16,3 (ingresos) y 22,7 (gasto) son de 2025, Gráfico 3 de la exposición de motivos (p. 8); la diferencia y «72 y 28 de cada 100» son cuenta nuestra. La pila se arma con el mismo número de caras en
  celular y en escritorio: si cambia, la luz horneada deja de casar.
- **Viaje en el ascensor:** `viaja(i)` en el HTML (9 s, con música y los dos carteles; «Llegar ya» y «Silenciar»). La música es `museo-rescate/audio/ascensor.mp3`: 10 s de un video de YouTube sin licencia declarada; para cambiarla basta reemplazar ese archivo.
- **Cuadro de la entrada:** `museo-rescate/obras/yeisongnz.webp`, imagen tomada de la cuenta de Instagram @yeisongnz.
- **Precios del mercado:** `PRE` en `salas.js`. Los de hoy son de referencia; el resultado sale de las tarifas del proyecto (arts. 27-37, 42, 45, 46, 56 y 106) y del Estatuto vigente (22 UVT celular, 50 UVT computador, internet estratos 1-3). Cerveza: Fedecom vía RCN. Licores y cigarrillos: exposición, pp. 66 y 71.
- **Ascensores:** `asc: [muro, z]` en cada sala; la cabina (3 × 3,4 m) la arma `Sala.ascensor()` en motor.js detrás del muro, con las mismas texturas en todas. `viaja(i)` pasa de una cabina a otra a mitad del viaje, con las puertas cerradas. Si se mueve un ascensor hay que rehacer la luz de esa sala (el muro cambia).
- **Cuadro de la sala 2:** una barra que se arrastra funde `obras/venus-{2014,2024,2026,2030}.webp` (sátira hecha con IA sobre Botticelli, rotulada; `venus.webp` es el original, de reserva). Se alinearon entre sí para que el difuminado no salte. Para sumar otro año, agregarlo en `LZ` y `FIG` de salas.js.

## El mercado: islas y taquilla (30-nov-2026)

- Tres islas (`isla()` en la sala 4): base y mesón en forma de estadio (van en el atlas), dos niveles de producto instanciado que mira hacia afuera, columna de listones y letrero redondo. Los empaques son genéricos, sin marcas (la caja de pago sí lleva un logo, ver abajo). Los precios salen de `PRE`, la misma tabla de los estantes.
- Taquilla de teatro: hoy las boletas están excluidas (Estatuto, art. 476, num. 18) y la lista nueva del art. 45 del proyecto (pp. 252-254) no las trae. Boleta de $60.000 (referencia) → $71.400. Si la ponencia las devuelve a la lista, hay que cambiar la ficha.
- Mover una isla o la taquilla exige volver a hornear `mercado` y subir `VL`.

## El plano, con bifurcaciones (30-nov-2026)

- Las salas ya no van en fila. Cada una trae `x0` y `z0`, y `PLANO.pasos` (en `salas.js`) dice qué muro de una sala va con qué muro de otra: `[sala, muro, posición local, sala, muro, posición local]`. El motor arma solo los huecos, marcos, letreros y corredores (rectos, en L o en Z) y deja libres las puertas.
- Recorrido: 1 → 2 → {3, 4}; 3 ↔ 4; 3 → 6; 4 → 5; 5 y 6 → 7; 7 → {8, 9, 10}; 8 y 9 → 10. `PLANO.rio` son los brazos del cauce.
- La vecindad es `M.dist[i][j]` (puertas de distancia), no la resta de números de sala. El botón «Salas» muestra el plano con el punto rojo donde está el visitante.
- Mover una puerta o una sala exige hornear otra vez las salas tocadas. `exportaLuz` ya resta `x0`.
- Las paredes del Congreso agrupan los logos según `E.votos.bloques[].post`; si una bancada cambia de postura, cambia de pared sola. Paz y étnicas y ASI van con su nombre porque no hay logo en `assets/img/partidos/`.

## Secretos (`museo-rescate/secretos.js`)

Huevo de oro (sala 4, encima del estante), mico (sala 6, colgado de la lámpara del fondo), campana que hace la ola (sala 7, junto a la puerta de Las anteriores) y patico que baja por el cauce. El conteo va en `localStorage['museo-secretos']`; con los cuatro llueven billetes. Los sonidos se hacen con WebAudio: no hay archivos.

## Personajes con los que se habla (30-nov-2026)

- Modelos por piezas en `personajes.py` (lo ejecuta `objetos.py`): `g_` guía (sala 1), `k_` archivista (sala 6), `j_` comodín de la taquilla (sala 4) y `glo_` Don Déficit (sala 2). Los brazos tienen el origen en la articulación y cuelgan hacia −Z; `brazo()` en `museo-rescate/personajes.js` los mueve con dos huesos. Van con `movil`, así que no cambian el conteo de la luz, pero sí proyectan sombra al hornear.
- La cara del guía, la archivista y el comodín se dibuja en un lienzo. Para ponerle una cara propia se pasa `foto: 'ruta'` (frontal, ojos al 47 % del alto y separados un tercio del ancho).
- Cada personaje deja una obra con `charla: { nombre, boton, pasos, per, r }`. Un paso es un texto o `{ t, v (panza), ir (obra a la que camina), opciones, unica, todos, va, elige(sel) → pasos que siguen }`. El HTML pinta el globo (`charla`, `dice`, `opciones`, `sigue`, `finCharla`) y `vecinos()` muestra el botón al acercarse (tecla E).
- El guía lee `proyecto.cambios` y `proyecto.ponencias`: cuando cambien, cambia lo que dice. Cuando la mayoritaria pase de `falta` a otro estado, revisar el texto.
- Don Déficit (antes «el glotón»): 22,7% y 16,3% (2025, Gráfico 3, p. 8), intereses 28,6 de cada 100 (Gráfico 6, p. 11), deuda con y sin la ley (Gráfico 13, p. 23), ancla 55 y límite 71, y 78,1% del CARF. La correa va de 50 a 90 y la panza se infla con la deuda.
- **Artículos en lenguaje llano:** `articulos_llano.py` → `museo-rescate/articulos.json` (título corto, explicación, perfiles y qué le pasa a cada uno). Se leyó del texto radicado; si la ponencia cambia un artículo, se cambia su fila y se vuelve a correr. Al regenerarlo, subir el `?v=` del fetch en el HTML.
- **Taquilla:** cine y deportes solo dependen del art. 476, num. 18, del Estatuto. Teatro, danza, circo y conciertos tienen además la exclusión del art. 6 de la Ley 1493 de 2011, que el art. 106 no deroga por su nombre. Los precios son de ejemplo.

## Los hogares: el barrio (sala 5, museo-rescate/hogares.js)

- Seis casas con vecinos de ejemplo (inventados) y una casa vacía que se llena con cinco preguntas de la vecina. El recibo va en pesos al mes: compras (IVA y los otros impuestos al consumo) y devolución salen de `analisis.propia` según el gasto por persona del hogar; salud y renta usan las mismas fórmulas de `ley-de-rescate.html`. Si cambian allá, cambiarlas aquí.
- No entra lo que paga o gana por empresas y patrimonio, ni la renta de independientes. La devolución se topa en 5,5 UVT por persona. El botón «Todo con factura» usa `plena` en vez de `efectiva`.
- Cuando haya ponencia: rehacer `analisis.propia` (IVA a la canasta) y revisar los textos.
- Los tonos de piel y la ropa de los vecinos no tienen relación con el ingreso.

## Sonido por sala

`AMB` en el HTML: sala → archivo. `audio/mercado.mp3` son 10 s de un video de YouTube (canal VIABEL, min. 2:00), con el final fundido en el comienzo para que se repita sin corte; el video no declara licencia libre. Para cambiarlo, reemplazar el archivo. El botón del parlante apaga todo.

## Mercado, ring y ujier (30-nov-2026)

- Modelos en `mercado2.py` (lo ejecuta `objetos.py`): `f_` frutas y verduras, `k_bolsa k_cajita k_costal k_molino k_greca k_pocillo k_frasco` café, `caja_pago`, y personas `x_` cajera, `u_` ujier, `w_` árbitro, `b0_`/`b1_` boxeadores, `s_publico s_piernas s_vip` público.
- **Mercado (`mercado.js`):** `frutero()` llena cajones con un solo producto cada uno; `caja()` es la caja de pago. La cajera usa `PRE` (precios de referencia): hoy, con lo anunciado y con el texto radicado. El logo está en `obras/caja-logo.webp`: es una marca registrada ajena y el letrero de la caja aclara que los precios no son de esa tienda. `sankey()`: cifras de `ley-de-rescate-cuadra.html` (CARF, Pronunciamiento 20); si cambian allá, cambiarlas aquí. «Se devuelve menos IVA» (5,0) es la resta 24,2 − 19,2.
- **Ring (`ring.js`, sala 8):** todo sale de `E.voces`. Postura `p` = esquina o color de camisa; suben al cuadrilátero los seis de más poder (`n`) de cada lado, con un líder fijo en `LID`. VIP = grupo gremial u organización con `n` ≥ 3; popular = reparos y sin definir. Si entran muchas voces nuevas, revisar cupos (54 sillas VIP, 55 de popular, 16 y 45 de barra).
- **Ujier (`ujier.js`, sala 7):** busca entre los 285 de `legislativo-electos.js`; responde con la voz propia, si no con `votos.individuales` y si no con la postura de la bancada. El diálogo admite un paso con `campo` (texto libre) y `responde(texto) → pasos`.
- **Sala 2:** los billetes suben por un tubo y una banda colgada del techo se los lleva a Don Déficit; todo se anima por código.
- **Don Déficit (`deficit.py`):** `carne()` junta formas, las rehace como una sola piel (remesh), sube arrugas y verrugas y guarda la hondura en el atributo `cav` (color `h`). La cabeza gira sobre la bisagra de la quijada. El globo va sin prueba de profundidad para que la bandeja no lo tape.

## Caras del ring, vaca y cuadros (30-nov-2026)

- **Caras del ring:** `fotos_voces.py` (Senado, Cámara, Wikimedia libre; a Miguel Gómez Martínez, la del Banco de la República) → `caras.swift` y `mascara.swift` → `SALE=caras-voces atlas_caras.py caras-voces.jsonl slugs-voces.json`. Quien no tiene foto verificable lleva rostro de estatua (clave `_`): nunca se inventa una cara. Fuentes en `Bases de datos/museo-rescate/voces.json`.
- **Logos:** `atlas_logos.py` → `luz/logos-voces.{webp,json}`. Cada logo salió de la página de la organización (`Bases de datos/museo-rescate/logos/`); sin logo, sale el nombre. Las camisetas de partido se definen en `PAR` (ring.js). Cuidado: cgtcolombia.org y academiacolombianadecine.org ya no son de esas organizaciones.
- **Sala 3, la vaca (`vaca.js`, `vaca.py`):** cien monedas repartidas según `proyecto.ajuste` (Tabla 14, 2030), sobre la suma de lo que aporta; las rebajas van en el balde. Mover una mesa exige hornear `dedonde`.
- **La República (corredor 2→3):** cifras en `republica()`: TES a agosto de 2026 (El Nuevo Siglo), deuda a septiembre (El Colombiano), PIMCO y JP Morgan (Portafolio, 25-nov). Se actualizan a mano.
- **Horizontes (sala 6):** DANE, ECV 2025. Lo de las mascotas (67%) es de prensa; no se halló la tabla del DANE.
- **Goyeneche (`ujier.js`):** sátira. Vivió de 1886 a 1978 y fue candidato entre 1958 y 1974. Los datos de la ley no son palabras suyas.
- **Archivista:** `FAMILIA` y `DEFAM` en personajes.js; si la ponencia cambia un artículo, cambiar su texto.

## Sala 10, anfitriones y siete secretos (30-nov-2026)

- **Sala 10 «Lo que viene» (`final.js`):** diez casillas en el piso (`LR.etapas`), ficha de parqués en la etapa actual, reloj de arena (días al 16 de diciembre sobre los días desde la radicación), tres puertas (se aprueba · se hunde · no alcanza; arts. 159 y 338 C.P.) y dos anfitriones. Mover algo fijo exige hornear `reloj`.
- **Anfitriones (`anfitriones.py`):** `rr_` es Ricardo; su cara sale de `foto.jpg` con `TW=288 TH=378 COL=1 SALE=cara-rr atlas_caras.py` → `obras/ricardo-cara.webp`. `cz_` es Cauce, con cara dibujada. Un paso de diálogo admite `url` y `enlace` (botón dentro del globo).
- **Goyeneche:** además del nombre, deja escoger partido (no me acuerdo · mi candidato no quedó · no voté). `VB` en ujier.js casa cada bloque con el grupo de `voces`.
- **Secretos:** ahora son siete (`NS` en secretos.js y «de 7» en el HTML): se suman el gato del tejado (sala 5), la lechuza (sala 9) y el cucú (sala 10).
- **La República:** fechada en 1950 (Wikipedia; «Junta Militar», de 1957, es otra obra).

## Anfitriones de la sala 10 (v73)
`anfitriones.py` modela a mano a Ricardo (camisa blanca, corbata negra, cinturón, reloj) y a Cauce (saco turquesa entallado, blusa, cadena, melena, balaca), con piernas, zapatos y pelo propios en vez de `g_cuerpo`. El patico del cauce tiene una copia quieta al lado de Cauce (`final.js`), sobre un charco turquesa. Al cambiar modelos, subir `VL` en `motor.js`.

## El Botero de la sala 4 (v74)
`bodegon(S)` en `vaca.js` cuelga «Naturaleza muerta con sopa caliente» (Fernando Botero, 1968; título y año según Sotheby's 2016, lote 16) en el muro de entrada del mercado, sin retocar (`obras/botero-sopa.webp`). Encima van seis etiquetas de precio tocables (sopa, frutas, vino, sal, gato, taza): cada una es una obra oculta con su texto y su fuente. Son mallas propias sin luz horneada: no hay que hornear. La obra tiene derechos de autor vigentes; si piden retirarla, basta quitar la llamada en `salas.js`.

## Tres cuadros y el ring con escalera (2-dic-2026)

- **Cuadros nuevos** (`cuadro()` en vaca.js, imágenes de Gemini en `museo-rescate/obras/`): Höch («Corte con el cuchillo de cocina», recortes de los arts. 7, 16 y 17 de la ponencia) en el muro derecho de la sala 3, junto a la vaca; los perros jugando póker al fondo del corredor Congreso → voces; Dalí («La persistencia del trámite», 20 de diciembre) al fondo del corredor voces → Lo que viene. Los dos últimos se arman en la sala 8, en coordenadas de esa sala.
- **Subirse al ring:** `S.tarima(x0, x1, z0, z1, h)` sube la cámara h metros donde se pise (motor.js, solo al caminar). La lona y una escalera de cuatro peldaños al frente son tarimas; las sillas VIP del frente abren un pasillo y la cuerda de adelante se abre en la mitad. Los boxeadores tienen choque.
- **Voces con la ponencia:** los firmantes del informe de ponencia (pp. 411-417, escaneadas) pasan a «apoya»; Santiago Castro y David Barguil firmaron con salvedades escritas a mano. David Pinilla, coordinador, no firmó. La barra turquesa quedó de 3 × 15 (separación .62) y las sillas VIP de 4 filas al frente: si cambian los números, revisar que quepan todos.
