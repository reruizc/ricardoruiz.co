/* El primer debate en las comisiones económicas conjuntas: 3 de diciembre de 2026, de las 9:56 a. m., hasta las 4:21 a. m.
   del 4 de diciembre. Sale de la transmisión del Canal Congreso, transcrita por nosotros (Bases de datos/audiencias/
   conjuntas-rescate-2026-12-0{3,4}/resumenes.md): los conteos son los que leyó el secretario o los que se oyen; el acta
   oficial puede corregirlos. Los números de artículo son los de la ponencia (152).
   aplicaPrimerDebate(E) lo mete al estado mientras el rastreo diario no lo traiga: marca cumplidas las casillas del anuncio
   (sin anuncio no se puede votar, art. 160 C.P.) y del primer debate. */

export const PD = {
  inicio: '2026-12-03', fecha: '2026-12-04', dia: '4 de diciembre', hora: '4:21 a. m.',
  fuente: 'Transmisión del Canal Congreso, 3 y 4 de diciembre de 2026; transcripción propia, verificar contra el acta',
  url: 'https://www.youtube.com/watch?v=0ueT29rUbpA', url2: 'https://www.youtube.com/watch?v=NYLpNHeRXKk',
  // la ponencia mayoritaria, comisión por comisión (16:45-16:56 del 3 de diciembre)
  ponencia: { camara: [17, 2], senado: [9, 3], camara4: [18, 6], senado4: [11, 3] },
  // cómo le fue a cada ponencia: [corto, largo]. Basta que una comisión niegue una ponencia para que no la voten las otras.
  votoPonencias: { mayoritaria: ['aprobada', 'En primer debate fue aprobada en las cuatro comisiones: 17 a 2 en la Tercera de Cámara, 9 a 3 en la Tercera de Senado, 18 a 6 en la Cuarta de Cámara y 11 a 3 en la Cuarta de Senado.'], alternativa: ['negada', 'En primer debate la negó la Tercera de Senado, 8 a 3. La alternativa del Verde (Catherine Juvinao) la negó la Cuarta de Senado, 11 a 3.'], negativa: ['negada', 'En primer debate la negó la Tercera de Cámara, 19 a 2.'] },
  // lo que se cayó en primer debate
  fuera: {
    37: 'Se cayó en primer debate: las cuatro comisiones eliminaron este artículo. El impuesto al consumo de los licores se queda como hoy; el licor sí pasa al IVA general por el artículo 36.',
    61: 'Se cayó en primer debate: la Tercera de Senado lo negó 10 a 3 el 4 de diciembre a las 3:25 a. m.',
    62: 'Se cayó en primer debate: las comisiones aprobaron la proposición que lo eliminaba. El impuesto a los premios de loterías y apuestas no sube a 30%.',
    73: 'Se cayó en primer debate: la Tercera de Cámara lo negó 12 a 10 el 4 de diciembre a las 3:31 a. m. Las remesas no pagan el 3%.'
  },
  // lo más discutido que sí pasó
  pasa: {
    7: 'Pasó en primer debate, con mayoría calificada en las cuatro comisiones, con una meta de recorte de 2%.',
    27: 'Pasó en primer debate como venía en la ponencia; la propuesta de subir la cotización solo desde 4 mínimos quedó como constancia.',
    42: 'Pasó en primer debate, pero a la segunda: la Tercera de Cámara lo negó 20 a 5 a la 1:13 a. m.; a las 4 a. m., a pedido del ministro, lo reabrieron y lo aprobaron como venía en la ponencia.',
    67: 'Pasó en primer debate casi sin votos en contra: 21 a 0 en la Tercera de Cámara y 15 a 0 en la Cuarta de Senado.',
    94: 'Pasó en primer debate: la Tercera de Senado negó eliminarlo, 10 a 4.'
  },
  nuevos: ['más recursos para el SENA cada año', 'que los congresistas presenten proyectos al banco de proyectos del DNP', 'una renta presuntiva de 3% a las plataformas de contenido', 'que los animales domésticos no cuenten en el patrimonio', 'revisar un arancel a los envíos pequeños de países sin TLC', 'que las plataformas digitales retengan el IVA', 'Barrancabermeja con trato de zona de frontera', 'un incentivo para chatarrizar camiones de carga'],
  resumen: 'Las cuatro comisiones aprobaron la ponencia y casi todo el articulado. Se cayeron el impuesto a las remesas, el de los premios de loterías, la subida del impuesto al consumo de licores y el artículo de los intereses y la inflación. La cerveza se cayó a la 1 a. m. y volvió a las 4. Las proposiciones que no se votaron quedaron como constancia para las plenarias.'
};
PD.pasa[43] = PD.pasa[44] = PD.pasa[42]; PD.pasa[95] = PD.pasa[96] = PD.pasa[94];

export function aplicaPrimerDebate(E, LR) {
  E.primerDebate = PD;
  for (const x of (E.proyecto && E.proyecto.ponencias) || []) { const v = PD.votoPonencias[x.id]; if (v) { x.vc = v[0]; x.vl = v[1]; } }
  const H = E.hitos || (E.hitos = []);
  if (!H.some(h => h.etapa === 'c1')) H.push({ fecha: PD.fecha, etapa: 'c1', t: 'Las cuatro comisiones económicas aprueban la Ley de Rescate en primer debate, a las 4:21 a. m. ' + PD.resumen, tipo: 'tramite', fuente: PD.fuente, url: PD.url2 });
  if (LR && LR.etapas && !LR.etapas._pd) { const f = LR.etapas; LR.etapas = X => { const L = f(X), c1 = L.find(l => l.id === 'c1'), a = L.find(l => l.id === 'anu'); if (c1 && c1.hecho && a && !a.hecho) { a.hecho = true; L.forEach(l => { l.ahora = false; }); const i = L.findIndex(l => !l.hecho); if (i >= 0) L[i].ahora = true; } return L; }; LR.etapas._pd = true; }
  return E;
}
