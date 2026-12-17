/* Banco de muestra del prototipo · Ensayo Nacional
   15 preguntas escritas para este prototipo (3 por componente).
   NO son preguntas del examen real de la Universidad Nacional.
   Cada pregunta trae su explicación escrita de antemano: es el "tutor
   nivel 1", sin inteligencia artificial en vivo.                       */

const FIG = {
  // Análisis de imagen 1 · secuencia de escaleras de cuadros (1, 3, 6, …)
  escalera: (() => {
    const c = (x, y) => `<rect x="${x}" y="${y}" width="14" height="14" rx="1.5" fill="#466B3F" opacity=".85"/>`;
    const fig = (ox, n) => {
      let s = '';
      for (let fila = 0; fila < n; fila++)
        for (let k = 0; k <= fila; k++) s += c(ox + k * 16, 70 - (n - fila) * 16 + 2);
      return s;
    };
    const rot = (x, t) => `<text x="${x}" y="92" font-size="12" fill="#565A5C" text-anchor="middle">${t}</text>`;
    return `<svg viewBox="0 0 330 100" role="img" aria-label="Tres figuras: 1, 3 y 6 cuadros en forma de escalera">
      ${fig(14, 1)}${rot(21, 'Figura 1')}
      ${fig(70, 2)}${rot(86, 'Figura 2')}
      ${fig(150, 3)}${rot(174, 'Figura 3')}
      <text x="285" y="58" font-size="26" fill="#565A5C" text-anchor="middle">…</text>${rot(285, 'Figura 4')}
    </svg>`;
  })(),

  // Análisis de imagen 2 · figura a rotar
  forma: (t) => `<svg viewBox="-36 -36 72 72" width="88" height="88" role="img" aria-label="Figura">
      <g transform="${t}"><path d="M-24 -24 H6 V-8 H-8 V24 H-24 Z" fill="#466B3F" opacity=".85"/>
      <circle cx="-16" cy="-16" r="4" fill="#fff"/></g></svg>`,

  // Análisis de imagen 3 · triángulo con dos líneas desde el vértice
  triangulos: `<svg viewBox="0 0 240 170" role="img" aria-label="Triángulo dividido por dos líneas que salen del vértice superior">
      <path d="M120 14 L224 154 L16 154 Z" fill="none" stroke="#1D1D1B" stroke-width="3" stroke-linejoin="round"/>
      <line x1="120" y1="14" x2="88" y2="154" stroke="#1D1D1B" stroke-width="3"/>
      <line x1="120" y1="14" x2="168" y2="154" stroke="#1D1D1B" stroke-width="3"/>
    </svg>`,
};

const TEXTO = `Durante años se creyó que bastaba con llevar computadores a las escuelas rurales para cerrar la brecha con las ciudades. Los equipos llegaron, pero muchos terminaron guardados en cajas: no había conexión estable, los profesores no habían recibido formación y nadie respondía por el mantenimiento. La lección no es que la tecnología sobre, sino que un aparato no es una política. Una política incluye a quien lo usa, a quien enseña a usarlo y a quien lo repara cuando se daña. Sin esas tres personas, el computador es apenas un mueble caro.`;

/* Tres exámenes con el mismo banco: cada uno nombra sus componentes a su manera
   y toma solo las preguntas de los componentes que tiene.                     */
const EXAMENES = {
  unal: {
    nombre: 'Admisión Universidad Nacional',
    corto: 'Admisión UNAL',
    para: 'Si te vas a presentar a un pregrado de la Nacional.',
    comps: { mat:'Matemáticas', nat:'Ciencias naturales', soc:'Ciencias sociales', tex:'Análisis textual', ima:'Análisis de imagen' },
    seg: 105, ritmoReal: true,
    ritmoTxt: 'el mismo ritmo del examen real: 105 segundos por pregunta (3,5 horas para 120 preguntas)',
  },
  saber11: {
    nombre: 'Saber 11',
    corto: 'Saber 11',
    para: 'Si estás en grado 11 o ya terminaste el bachillerato.',
    comps: { tex:'Lectura crítica', mat:'Matemáticas', soc:'Sociales y ciudadanas', nat:'Ciencias naturales', ing:'Inglés' },
    seg: 105, ritmoReal: false,
    ritmoTxt: 'un ritmo de práctica de 105 segundos por pregunta',
  },
  saberpro: {
    nombre: 'Saber Pro',
    corto: 'Saber Pro',
    para: 'Si estás terminando una carrera profesional.',
    comps: { tex:'Lectura crítica', mat:'Razonamiento cuantitativo', soc:'Competencias ciudadanas', ing:'Inglés' },
    nota: 'Comunicación escrita, el quinto módulo, es un texto que se redacta y no entra en esta muestra.',
    seg: 105, ritmoReal: false,
    ritmoTxt: 'un ritmo de práctica de 105 segundos por pregunta',
  },
};

const TODAS = [
  /* ── Matemáticas ── */
  {
    id: 'm1', comp: 'mat', tipo: 'Problemas con condiciones',
    enunciado: 'Una papelería vende cuadernos a $4.500. Por cada 3 cuadernos que se compran, regala 1. Laura necesita 12 cuadernos. ¿Cuánto paga?',
    opciones: ['$54.000', '$40.500', '$45.000', '$36.000'],
    correcta: 1,
    explicacion: 'Si compra 9, le regalan 3 (uno por cada 3) y completa los 12. Paga 9 × $4.500 = $40.500. El error más común es pagar los 12 ($54.000) o pensar que le regalan uno por cada 4 que se lleva.',
    repasar: 'Lectura de condiciones antes de calcular',
  },
  {
    id: 'm2', comp: 'mat', tipo: 'Porcentajes',
    enunciado: 'El pasaje de bus subió de $2.800 a $3.150. ¿En qué porcentaje subió?',
    opciones: ['12,5%', '11,1%', '3,5%', '35%'],
    correcta: 0,
    explicacion: 'El aumento es $350. El porcentaje se calcula sobre el precio de ANTES: 350 ÷ 2.800 = 0,125, o sea 12,5%. Si se divide por el precio nuevo sale 11,1%, que es el error típico.',
    repasar: 'Porcentaje de aumento: siempre sobre el valor inicial',
  },
  {
    id: 'm3', comp: 'mat', tipo: 'Geometría aplicada',
    enunciado: 'Un lote rectangular mide 30 m de largo y 20 m de ancho. Se va a cercar con 3 hilos de alambre. ¿Cuántos metros de alambre se necesitan?',
    opciones: ['600 m', '100 m', '300 m', '1.800 m'],
    correcta: 2,
    explicacion: 'El borde del lote (perímetro) mide 30 + 20 + 30 + 20 = 100 m. Con 3 hilos: 3 × 100 = 300 m. Las opciones 600 y 1.800 salen de confundir perímetro con área (30 × 20 = 600).',
    repasar: 'Diferencia entre perímetro y área',
  },

  /* ── Ciencias naturales ── */
  {
    id: 'n1', comp: 'nat', tipo: 'Física en contexto',
    enunciado: 'En un páramo a 3.500 metros de altura, el agua hierve a menos de 100 °C. ¿Por qué?',
    opciones: ['Porque allá hay menos oxígeno', 'Porque el agua tiene menos impurezas', 'Porque la temperatura del ambiente es más baja', 'Porque la presión atmosférica es menor'],
    correcta: 3,
    explicacion: 'El agua hierve cuando la presión de su vapor iguala la presión del aire. Arriba hay menos aire encima, la presión es menor y basta menos temperatura para hervir. El oxígeno y el frío del ambiente no cambian ese punto.',
    repasar: 'Presión y punto de ebullición',
  },
  {
    id: 'n2', comp: 'nat', tipo: 'Diseño experimental',
    enunciado: 'Un estudiante tiene dos plantas iguales, en el mismo tipo de tierra y con la misma agua. Deja una junto a la ventana y otra dentro de un clóset. A las dos semanas, la del clóset está amarilla. ¿Qué estaba poniendo a prueba?',
    opciones: ['El efecto de la luz', 'El efecto del agua', 'El efecto del tipo de tierra', 'El efecto del tamaño de la planta'],
    correcta: 0,
    explicacion: 'Todo se mantuvo igual (tierra, agua, plantas) menos un factor: la luz. Cuando un experimento cambia una sola cosa, eso es lo que está probando. Esa es la idea de "variable".',
    repasar: 'Variables en un experimento',
  },
  {
    id: 'n3', comp: 'nat', tipo: 'Concentraciones',
    enunciado: 'Se disuelven 20 g de sal en 180 g de agua. ¿Cuál es el porcentaje en masa de sal en la mezcla?',
    opciones: ['11,1%', '10%', '20%', '9%'],
    correcta: 1,
    explicacion: 'La mezcla completa pesa 20 + 180 = 200 g. La sal es 20 de esos 200: 20 ÷ 200 = 10%. Si se divide solo por el agua (20 ÷ 180) sale 11,1%, que es el error más frecuente.',
    repasar: 'Porcentaje en masa: se divide por el total de la mezcla',
  },

  /* ── Ciencias sociales ── */
  {
    id: 's1', comp: 'soc', tipo: 'Instituciones',
    enunciado: 'La Constitución de 1991 creó la acción de tutela. ¿Para qué sirve?',
    opciones: ['Para elegir alcaldes por voto popular', 'Para proteger de forma inmediata los derechos fundamentales', 'Para resolver pleitos entre empresas', 'Para reformar la Constitución'],
    correcta: 1,
    explicacion: 'La tutela permite que cualquier persona pida a un juez que proteja, en pocos días, un derecho fundamental vulnerado o amenazado (salud, educación, debido proceso…). La elección popular de alcaldes es anterior: viene de una reforma de 1986.',
    repasar: 'Mecanismos de protección de derechos (Constitución de 1991)',
  },
  {
    id: 's2', comp: 'soc', tipo: 'Lectura de mapas',
    enunciado: 'En un mapa a escala 1:50.000, dos veredas están a 4 cm una de otra. ¿Cuál es la distancia real?',
    opciones: ['200 m', '20 km', '0,2 km', '2 km'],
    correcta: 3,
    explicacion: 'Escala 1:50.000 quiere decir que 1 cm del mapa son 50.000 cm reales. Entonces 4 cm son 200.000 cm, que son 2.000 m, o sea 2 km.',
    repasar: 'Escalas y conversión de unidades',
  },
  {
    id: 's3', comp: 'soc', tipo: 'Análisis de fuentes',
    enunciado: 'Un historiador encuentra una carta de 1809 en la que un comerciante criollo de Santafé se queja de los impuestos de la Corona. ¿Para qué le sirve sobre todo esa carta?',
    opciones: ['Para probar que toda la población estaba contra la Corona', 'Para saber el valor exacto de los impuestos de la época', 'Para conocer cómo un grupo social veía los impuestos de su época', 'Para demostrar que la Independencia se debió solo a los impuestos'],
    correcta: 2,
    explicacion: 'Una carta muestra el punto de vista de quien la escribe y de su grupo. No permite generalizar a toda la población ni probar una sola causa de la Independencia. Leer una fuente es preguntarse quién habla y desde dónde.',
    repasar: 'Alcance y límites de una fuente histórica',
  },

  /* ── Análisis textual ── */
  {
    id: 't1', comp: 'tex', tipo: 'Idea principal', texto: TEXTO,
    enunciado: '¿Cuál es la idea principal del texto?',
    opciones: ['Las escuelas rurales no necesitan computadores', 'Entregar equipos sin conexión, formación ni mantenimiento no cierra la brecha', 'Los profesores rurales se niegan a usar tecnología', 'Los computadores se dañan más rápido en el campo'],
    correcta: 1,
    explicacion: 'El texto no dice que la tecnología sobre (lo niega expresamente). Dice que el aparato solo sirve si vienen con él la conexión, la formación y el mantenimiento. Las otras opciones toman un detalle o dicen algo que el texto no afirma.',
    repasar: 'Distinguir idea principal de detalles',
  },
  {
    id: 't2', comp: 'tex', tipo: 'Sentido de una expresión', texto: TEXTO,
    enunciado: 'En el texto, "un aparato no es una política" quiere decir que:',
    opciones: ['El gobierno no debe comprar aparatos', 'Las políticas públicas no usan tecnología', 'Un objeto solo sirve si va acompañado de personas y condiciones para usarlo', 'Los aparatos son más importantes que las políticas'],
    correcta: 2,
    explicacion: 'La frase siguiente lo explica: una política incluye a quien usa el equipo, a quien enseña a usarlo y a quien lo repara. La expresión se entiende leyendo lo que viene justo después.',
    repasar: 'Inferir el sentido por el contexto',
  },
  {
    id: 't3', comp: 'tex', tipo: 'Estructura del texto', texto: TEXTO,
    enunciado: '¿Qué función cumple la última oración ("Sin esas tres personas, el computador es apenas un mueble caro")?',
    opciones: ['Cierra el argumento con una imagen que lo resume', 'Introduce un tema nuevo', 'Presenta un dato que respalda la idea', 'Contradice lo dicho en el texto'],
    correcta: 0,
    explicacion: 'No trae información nueva ni un dato: condensa en una imagen ("mueble caro") todo lo que el texto venía diciendo. Es un cierre.',
    repasar: 'Función de las partes de un texto',
  },

  /* ── Análisis de imagen ── */
  {
    id: 'i1', comp: 'ima', tipo: 'Secuencias', figura: FIG.escalera,
    enunciado: 'Si la secuencia continúa igual, ¿cuántos cuadros tendrá la figura 4?',
    opciones: ['9', '8', '12', '10'],
    correcta: 3,
    explicacion: 'Cada figura agrega una fila con un cuadro más que la anterior: 1, luego +2 = 3, luego +3 = 6, luego +4 = 10. El error común es sumar siempre 3 (y responder 9).',
    repasar: 'Patrones que crecen de forma no constante',
  },
  {
    id: 'i2', comp: 'ima', tipo: 'Rotación', figura: FIG.forma(''),
    enunciado: '¿Cómo se ve esta figura después de girarla un cuarto de vuelta en el sentido de las manecillas del reloj?',
    opciones: [FIG.forma('rotate(90)'), FIG.forma('scale(-1,1)'), FIG.forma('rotate(-90)'), FIG.forma('rotate(180)')],
    opcionesSvg: true,
    correcta: 0,
    explicacion: 'Fíjate en el punto blanco: está arriba a la izquierda. Al girar un cuarto de vuelta a la derecha, pasa arriba a la derecha y el brazo largo queda acostado arriba. La segunda opción es un reflejo en espejo, no un giro.',
    repasar: 'Distinguir giro de reflejo',
  },
  {
    id: 'i3', comp: 'ima', tipo: 'Conteo de figuras', figura: FIG.triangulos,
    enunciado: '¿Cuántos triángulos hay en total en la figura?',
    opciones: ['3', '4', '6', '5'],
    correcta: 2,
    explicacion: 'Hay 3 triángulos pequeños, 2 formados por dos pequeños juntos y 1 grande: 3 + 2 + 1 = 6. Contar con método (primero los de una pieza, luego los de dos, luego los de tres) evita que se escape alguno.',
    repasar: 'Conteo sistemático',
  },

  /* ── Inglés (Saber 11 y Saber Pro) ── */
  {
    id: 'e1', comp: 'ing', tipo: 'Comprensión de avisos',
    texto: 'NOTICE: The school library will be closed on Monday for repairs. Students can return books at the main entrance from 7 a.m. to 3 p.m.',
    enunciado: 'What can students do on Monday?',
    opciones: ['Borrow new books', 'Study in the library', 'Return books at the main entrance', 'Repair the library'],
    correcta: 2,
    explicacion: 'El aviso dice que la biblioteca está cerrada el lunes ("closed on Monday"), pero que los libros se pueden devolver en la entrada principal ("return books at the main entrance"). No se puede estudiar ni pedir prestado.',
    repasar: 'Leer avisos cortos en inglés buscando la información clave',
  },
  {
    id: 'e2', comp: 'ing', tipo: 'Gramática',
    enunciado: 'Complete: "She ___ in Bogotá since 2019."',
    opciones: ['lives', 'is living', 'lived', 'has lived'],
    correcta: 3,
    explicacion: '"Since 2019" indica algo que empezó en el pasado y sigue hoy. En inglés eso se dice con el presente perfecto: "has lived". "Lived" serviría solo si ya no viviera allá.',
    repasar: 'Presente perfecto con "since" y "for"',
  },
  {
    id: 'e3', comp: 'ing', tipo: 'Vocabulario en contexto',
    enunciado: 'Where would you probably see this sign: "Please keep your seatbelt fastened"?',
    opciones: ['In a plane', 'In a library', 'In a supermarket', 'In a park'],
    correcta: 0,
    explicacion: '"Seatbelt" es el cinturón de seguridad y "fastened" quiere decir abrochado. De las opciones, solo en un avión se pide mantener el cinturón abrochado.',
    repasar: 'Vocabulario de avisos y lugares',
  },
];
