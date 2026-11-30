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
