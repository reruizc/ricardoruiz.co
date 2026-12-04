/* La ponencia mayoritaria para primer debate, radicada el 2 de diciembre de 2026.
   Todo lo de aquí sale del informe de ponencia (586 páginas): la justificación del pliego (pp. 86-100),
   el texto propuesto (pp. 419-577) y las firmas (pp. 411-417). Cada dato lleva su página.
   aplicaPonencia(E) la mete al estado del seguimiento mientras el rastreo diario no la traiga: si el
   estado ya dice que la mayoritaria está radicada, no toca nada. */

export const PON = {
  fecha: '2026-12-02', dia: '2 de diciembre', paginas: 586, articulos: 152,
  url: 'https://www.camara.gov.co/wp-content/uploads/2026/12/proyectos-ley/publicaciones/proyecto-36548/INFORME-DE-PONENCIA-02_12_2026-VF.pdf',
  fuente: 'Ponencia mayoritaria para primer debate, 2 de diciembre de 2026',
  quien: 'Los coordinadores y ponentes de las cuatro comisiones económicas, con el aval de Hacienda',
  firmas: 'No la firmaron Catherine Juvinao, David Pinilla ni Santiago Osorio (este firmó la alternativa). Santiago Castro firmó con una salvedad: no acompaña la sobretasa de 5 puntos a las empresas. David Barguil, sin el artículo de derogatorias.',
  // la justificación del pliego, numeral por numeral (pp. 86-100)
  sinCambio: [3, 7, 9, 10, 12, 13, 14, 15, 16, 18, 19, 47, 48, 49, 50, 51, 52, 58, 60, 61, 62, 70, 73, 74, 75, 76, 77, 78, 81, 82, 84, 85, 87, 88, 89, 90, 91, 92, 94, 95, 96, 97],
  forma: [1, 17, 55, 71, 83, 98, 105],
  elimina: {
    28: 'La ponencia lo elimina. El impuesto al consumo de licores queda en $560 por grado de alcohol y 30%, no en $750 y 35% como en el radicado.',
    33: 'La ponencia lo elimina: metía las bebidas sin alcohol al impuesto de la cerveza.',
    34: 'La ponencia lo elimina: metía las bebidas sin alcohol al impuesto de la cerveza.',
    38: 'La ponencia lo elimina: era la devolución del IVA (EfectIVA). Los ponentes dicen que no está comprobado que funcione y que el ministro pidió replantearla.',
    39: 'La ponencia lo elimina, junto con toda la devolución del IVA (EfectIVA).',
    40: 'La ponencia lo elimina, junto con toda la devolución del IVA (EfectIVA).',
    66: 'La ponencia lo elimina: el impuesto al patrimonio se deroga desde 2027.',
    67: 'La ponencia lo elimina: el impuesto al patrimonio se deroga desde 2027.',
    68: 'La ponencia lo elimina: el impuesto al patrimonio se deroga desde 2027.'
  },
  cambia: {
    2: 'Se quita la prohibición de programar gasto de mandatos legales sin concepto favorable del CONFIS.',
    4: 'El proyecto de ley para revisar gastos, rentas atadas y fondos se adelanta de 2028 a 2027.',
    5: 'Queda claro que el estudio del gasto se entrega al Congreso.',
    6: 'Más transparencia y un informe anual de Hacienda al Congreso.',
    8: 'La austeridad en publicidad también cobija a departamentos y municipios.',
    11: 'CISA puede vender los activos del Estado uno por uno o en paquetes.',
    20: 'La exoneración de aportes queda solo para trabajadores de hasta 3 salarios mínimos; por encima, la empresa paga solo sobre lo que pase de 3.',
    21: 'La cotización a salud del trabajador sube por tramos más finos: 4% hasta 2 mínimos, 4,5% hasta 3, 5% hasta 4 y hasta 9% para quien gana más de 20. En el radicado iba de 5,5% (entre 2 y 4 mínimos) a 8%.',
    22: 'Las cajas de compensación pasan a la salud medio punto, no uno.',
    25: 'Los costos del salario mínimo por encima de la inflación se informan también a las Comisiones Séptimas.',
    26: 'El traslado del FAPC a Colpensiones se hace una vez al año.',
    32: 'Suma vapeadores, tabaco calentado y nicotina oral. El cigarrillo paga $9.500 por cajetilla.',
    35: 'La cerveza suma un impuesto por volumen y grado de alcohol.',
    36: 'La cerveza paga $40 por grado de alcohol en 330 ml (el texto escribe «sesenta pesos ($40)»).',
    37: 'Lo que dejan de más licores y cerveza va a la ADRES.',
    41: 'IVA a los premios inmediatos y a los juegos por internet sobre la ganancia bruta del juego.',
    42: 'Ya no reescribe la lista de bienes sin IVA: la canasta y los insumos del campo siguen como hoy. Los celulares y computadores baratos sí pierden la exclusión, desde que rija la ley.',
    43: 'El ACPM queda con IVA de 5% al productor; el IVA a la gasolina sigue como en el radicado.',
    44: 'El ACPM queda con IVA de 5% al productor; el distribuidor minorista no es responsable.',
    45: 'Ya no reescribe la lista de servicios sin IVA: siguen sin IVA la prepagada, el internet de estratos 1 y 2 y las boletas de hasta 4 UVT. Se suma la veterinaria de perros y gatos.',
    46: 'Ya no reescribe la lista de exentos: siguen en 0% carne, leche, huevos y medicamentos. Sale la gasolina.',
    53: 'Se puede no causar el 100% del impuesto al carbono, no solo el 25%.',
    54: 'Carbono: 0,97 UVT por tonelada en 2027, subiendo hasta 1,87 en 2030.',
    56: 'Bebidas: solo cuenta el azúcar añadido (salen los edulcorantes) y se paga desde 4 gramos por 100 ml.',
    57: 'La renta de las empresas se queda en 35%, no baja a 31%. De 2027 a 2030, 5 puntos más para las de renta líquida de 38.000 UVT o más.',
    59: 'El ahorro operacional cuenta también los rendimientos financieros.',
    63: 'En el cambio de gobierno se protegen seguridad y servicios sociales básicos.',
    64: 'Municipios de categoría 1 y 2 también pueden titularizar rentas.',
    65: 'Plazo de 4 meses para la metodología del FONPET.',
    69: 'El RUGE precisa las reglas de minería e hidrocarburos y abre la puerta a sociedades ya constituidas.',
    72: 'La regla fiscal mira una senda y la deuda del año anterior.',
    79: 'El CARF se sigue designando como hoy; el Banco de la República no manda terna.',
    80: 'Hacienda publica cada año los pagos y saldos de la Nación.',
    86: 'Ajustes de la DIAN a las reglas de los activos digitales.',
    93: 'A quien no facture se le puede bloquear la página web; se protege a los animales si se cierra una veterinaria o un refugio.',
    99: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    100: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    101: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    102: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    103: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    104: 'Alivios más generosos en intereses y sanciones, también ante la UGPP.',
    106: 'Jueces, magistrados y profesores conservan su exención. Se deroga el impuesto al patrimonio desde 2027.'
  },
  // lo nuevo que no estaba en el radicado (justificación, pp. 94-100)
  nuevos: ['un arancel y una tasa judicial para descongestionar la justicia', 'un piloto de «IVA Cero» por 12 meses para una muestra de hogares pobres y vulnerables', 'un impuesto de 3% a las remesas que llegan del exterior (se cayó en primer debate)', 'un impuesto de 16% al alojamiento turístico por plataformas', 'una regla para acercar el precio de la gasolina y el ACPM al internacional', 'las ganancias por loterías y apuestas, de 20% a 30% (se cayó en primer debate)', 'el impuesto al consumo de carros y bienes de lujo, de 8% a 10% y de 16% a 18%', 'el SOAT sin descuentos', 'el subsidio familiar solo para quien gane hasta 2 mínimos', 'cambios al régimen simple', 'penas más duras contra el contrabando'],
  // los siete títulos del texto propuesto (pp. 419-577): [número, nombre corto, artículos, nombre oficial]
  titulos: [['I', 'Recorte del Estado y seguridad social', 'arts. 1-44', 'Reducción del Estado y recomposición de las fuentes del sistema de seguridad social'], ['II', 'IVA, renta de personas y otros impuestos', 'arts. 45-73', 'Medidas para la progresividad tributaria en materia social y la obtención de ingresos'], ['III', 'Renta de empresas, regiones e inversión', 'arts. 74-93', 'Medidas para promover la economía'], ['IV', 'Grandes inversiones (RUGE) y normalización', 'arts. 94-96', 'Disposiciones para atracción de capitales y promoción de la inversión extranjera'], ['V', 'Regla fiscal, pensiones y salud', 'arts. 97-108', 'Medidas para la credibilidad y solidez fiscal'], ['VI', 'Contrabando, evasión y alivios', 'arts. 109-150', 'Instrumentos dirigidos a combatir el contrabando, la evasión y fortalecer el control fiscal'], ['VII', 'Disposiciones finales', 'arts. 151-152', 'Disposiciones finales']],
  resumen: 'Sin IVA a la canasta ni a los insumos del campo; se cae la devolución del IVA; renta de empresas en 35% con 5 puntos más para las grandes; se deroga el impuesto al patrimonio; sube el cigarrillo, y la cerveza y los licores suben menos que en el radicado; y aparecen impuestos nuevos a las remesas y al alojamiento por plataformas.'
};

/* qué le pasa en la ponencia al artículo n del texto radicado */
export function estadoArt(n) {
  if (PON.elimina[n]) return { e: 'elim', t: PON.elimina[n] };
  if (PON.cambia[n]) return { e: 'cambia', t: 'En la ponencia: ' + PON.cambia[n] };
  if (PON.sinCambio.includes(n)) return { e: 'sin', t: 'La ponencia lo deja igual.' };
  if (PON.forma.includes(n)) return { e: 'forma', t: 'La ponencia solo le hace cambios de forma.' };
  return { e: null, t: 'La justificación de la ponencia no lo menciona: compárelo en el texto propuesto.' };
}

export function aplicaPonencia(E) {
  const P = E.proyecto || (E.proyecto = {}); E.ponencia = PON;
  const L = P.ponencias || (P.ponencias = []); let may = L.find(q => q.id === 'mayoritaria'); if (!may) { may = { id: 'mayoritaria', t: 'Mayoritaria' }; L.unshift(may); }
  if (may.estado !== 'radicada') Object.assign(may, { estado: 'radicada', fecha: PON.fecha, quien: PON.quien, x: `${PON.articulos} artículos en ${PON.paginas} páginas. ${PON.resumen} ${PON.firmas}`, fuente: 'Ponencia, pp. 86-100 y 411-417', url: PON.url });
  const T = E.tramite || (E.tramite = {}), D = T.debates || (T.debates = []); if (!D.length) D.push({ nombre: 'Primer Debate Cámara', ponentes: [], publicaciones: [] });
  const pub = D[0].publicaciones || (D[0].publicaciones = []); if (!D.some(d => (d.publicaciones || []).some(p => /ponencia/i.test(p.texto) && /mayoritaria/i.test(p.texto)))) pub.push({ texto: 'Ponencia Primer Debate, Mayoritaria', fecha: PON.fecha });
  return E;
}
