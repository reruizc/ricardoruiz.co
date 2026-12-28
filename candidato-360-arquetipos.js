/* ═══════════════════════════════════════════════════════════════════════════
   CANDIDATO 360 · registro de arquetipos
   ───────────────────────────────────────────────────────────────────────────
   Las cinco familias psicopolíticas del modelo de Nury Astrid (cartografía
   emocional 2015-2027, módulo 05 de Proyecto DC). Es la MISMA taxonomía que usa
   la capa táctica de saliencia de Proyecto DC
   (tools/agenda-medios-recomienda/arquetipos.json): si allá cambia una
   sensibilidad, hay que cambiarla acá.

   Dos capas, y la separación es el punto:

   1. `FAMILIAS` — el perfil de cada familia: qué temas de agenda la mueven
      (sensibilidad 1-5), qué la activa, qué la desmoviliza y en qué tono se le
      habla. Esto sirve en CUALQUIER territorio.

   2. `TERRITORIOS` — cuánto pesa cada familia en un electorado concreto. Hoy
      Medellín y Cartagena (proyección 2027 por barrio), Bogotá y los doce
      municipios del Quindío (voto 2023);
      Cartagena y Bogotá traen sus propios ocho arquetipos. **Para sumar un
      territorio nuevo basta una entrada acá**: el panel de escucha la toma
      sola y pasa de «perfil de referencia» a «agenda ponderada por su
      electorado». Sin entrada, el panel lo dice en vez de suponer un reparto.

   ⚠️ Nada de esto es encuesta: es un modelo ecológico sobre voto barrial. La
   página lo declara.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  /* ⚠️ Los nombres y textos de estas cinco familias son los PROPIOS de
     Candidato 360 (los de «Protección con resultados…», «Castigo y
     alternancia»…). Los nombres nuevos de la entrega del 1-oct-2026
     (Resultados Primero, Ojo Abierto, Confianza Cercana, Hogar Seguro, Orgullo
     de Barrio) son SOLO de Proyecto DC: el 20-oct se arrastraron acá y el
     estudio pidió devolverlos (22-oct). No volver a copiarlos de proyecto-dc.
     `sens` sigue siendo la matriz de mayo.
     Las llaves de `sens` son los temas de agenda que clasifica
     candidato-360-saliencia.js (TEMAS). Los temas sin llave acá (política,
     ambiente, vivienda y obras) no mueven la sintonía de ninguna familia. */
  const FAMILIAS = [
    { slug: 'proteccion', color: '#2563eb', nombre: 'Protección con resultados', largo: 'Protección con resultados y orden competente',
      tagline: 'Orden que se ve · resultados verificables',
      sens: { seguridad: 5, corrupcion: 3, empleo: 4, servicios: 4, movilidad: 4, salud_educacion: 3, participacion: 2, cultura: 2 },
      activa: 'Resultados visibles, seguridad barrial y autoridad eficaz',
      desmoviliza: 'Promesa vacía, burocracia y deterioro urbano',
      fuga: 'Si la seguridad o la gestión no se sienten en el barrio, migra a castigo o supervivencia económica',
      tono: 'Firme, serio, ejecutivo, verificable y territorial',
      canales: 'WhatsApp, Facebook, radio y TV local, líderes de seguridad y comercio' },
    { slug: 'castigo', color: '#dc2626', nombre: 'Castigo y alternancia', largo: 'Castigo a la restauración y demanda de alternancia',
      tagline: 'Desencanto activo · vigilancia ciudadana',
      sens: { seguridad: 4, corrupcion: 5, empleo: 4, servicios: 3, movilidad: 3, salud_educacion: 3, participacion: 4, cultura: 3 },
      activa: 'Denuncia sustentada, control ciudadano y alternativa confiable',
      desmoviliza: 'Rabia vacía, opacidad y excusas',
      fuga: 'Puede migrar a continuidad si hay beneficios visibles o a pertenencia si emerge un liderazgo local fuerte',
      tono: 'Crítico, documentado, vigilante, cívico y argumentativo',
      canales: 'WhatsApp, YouTube, Facebook, medios digitales, debates, vocerías ciudadanas' },
    { slug: 'continuidad', color: '#16a34a', nombre: 'Continuidad pragmática', largo: 'Continuidad pragmática y gestión barrial',
      tagline: 'Vínculo que funciona · gestión semanal',
      sens: { seguridad: 3, corrupcion: 2, empleo: 3, servicios: 5, movilidad: 4, salud_educacion: 4, participacion: 5, cultura: 3 },
      activa: 'Respuesta cercana, trámites, programas y gestión semanal',
      desmoviliza: 'Ruptura del vínculo o abandono del territorio',
      fuga: 'Si la continuidad no resuelve, migra a supervivencia económica o a castigo',
      tono: 'Cercano, funcional, barrial, concreto y continuista con mejoras',
      canales: 'WhatsApp, reuniones pequeñas, llamadas, líderes comunitarios, casa a casa, JAL' },
    { slug: 'supervivencia', color: '#b45309', nombre: 'Supervivencia económica', largo: 'Supervivencia económica y servicios cotidianos',
      tagline: 'Bolsillo apretado · soluciones inmediatas',
      sens: { seguridad: 3, corrupcion: 2, empleo: 5, servicios: 5, movilidad: 4, salud_educacion: 4, participacion: 2, cultura: 2 },
      activa: 'Empleo, alivios, subsidios, transporte y servicios',
      desmoviliza: 'Lenguaje abstracto, tecnocracia y promesa lejana',
      fuga: 'Puede ser capturado por maquinarias locales o por propuestas con beneficios muy tangibles',
      tono: 'Directo, sencillo, útil, empático y resolvedor',
      canales: 'WhatsApp, TikTok, radio popular, activaciones territoriales, voz a voz' },
    { slug: 'pertenencia', color: '#a21caf', nombre: 'Pertenencia comunitaria', largo: 'Pertenencia comunitaria y autonomía territorial',
      tagline: 'Voz del barrio · identidad y arraigo',
      sens: { seguridad: 4, corrupcion: 3, empleo: 3, servicios: 4, movilidad: 3, salud_educacion: 3, participacion: 5, cultura: 5 },
      activa: 'Reconocimiento, participación, cultura y liderazgo local',
      desmoviliza: 'Invisibilización, centralismo y falta de escucha',
      fuga: 'Si no hay liderazgo confiable, puede migrar a protección o a castigo',
      tono: 'Comunitario, reconocedor, participativo, identitario y esperanzador',
      canales: 'WhatsApp comunitario, Facebook, Instagram, encuentros barriales, colectivos culturales' },
  ];

  const S3 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/bases+de+datos/Proyecto+DC/arquetipos';

  /* Cada territorio: cómo reconocerlo desde el territorio de la candidatura
     (`calza`) y de dónde sale el peso de cada familia (`cargar`, que devuelve
     `{ slug: fracción }` sumando ~1). */
  const S3_CTG = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/bases+de+datos/Proyecto+DC/arquetipos-cartagena';
  const S3_BOG = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/arquetipos-bogota';

  const S3_QUI = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/arquetipos-quindio';
  const QUINDIO = { ARMENIA: '001', BUENAVISTA: '005', CALARCA: '010', CIRCASIA: '020', CORDOBA: '025', FILANDIA: '030', GENOVA: '040', 'LA TEBAIDA': '050', MONTENEGRO: '060', PIJAO: '070', QUIMBAYA: '080', SALENTO: '090' };
  const munQuindio = t => QUINDIO[norm(t?.munLimpio || t?.base)] || '';

  const TERRITORIOS = [
    /* Cartagena trae su PROPIA taxonomía: ocho arquetipos de Nury, no las
       cinco familias de arriba. Por eso `cargar` devuelve también `familias`,
       y el panel de escucha usa esas en vez de FAMILIAS. La sensibilidad por
       tema sale de las palancas temáticas de Nury (tools/candidato-360/
       arquetipos/build_cartagena.py, `SENS`); `sensNury` dice qué temas
       calificó ella y cuáles se completaron leyendo su ficha.
       ⚠️ «Cartagena del Chairá» (Caquetá) NO calza: el nombre es exacto. */
    {
      id: 'cartagena', nombre: 'Cartagena',
      fuente: 'Simulación 2027 por barrio · cartografía emocional de Cartagena',
      calza: t => !t.departamental && /^CARTAGENA( DE INDIAS)?$/.test(norm(t.munLimpio || t.base)) && (!t.depNombre || norm(t.depNombre) === 'BOLIVAR'),
      cargar: async () => {
        const r = await fetch(`${S3_CTG}/arquetipos-cartagena.json?v=20261020`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json();
        const familias = (d.orden || Object.keys(d.familias)).map(slug => {
          const f = d.familias[slug];
          return { slug, color: f.color, nombre: f.nombre, largo: f.nombre, tagline: f.lema, sens: f.sens || {}, sensNury: f.sens_nury || [],
            emocion: f.emocion, decide: f.decide || '', sube: f.sube || '', baja: f.baja || '', perfil: f.perfil || '', palancas: f.palancas || [], tematicas: f.tematicas || [] };
        });
        return { pesos: { ...(d.ciudad_share?.['2027'] || {}) }, familias };
      },
    },
    /* Bogotá (oct-19-2026): los 8 arquetipos de comportamiento electoral de la
       corporación de la campaña (la JAL usa los del Concejo). No hay estudio
       emocional: la sensibilidad por tema es criterio del equipo
       (tools/candidato-360/arquetipos-bogota/publicar.py, `SENS`), y la tarjeta
       lo dice (`heuristica`). Los pesos son el voto 2023 de la ciudad. */
    {
      id: 'bogota', nombre: 'Bogotá', heuristica: true,
      fuente: 'Arquetipos de comportamiento electoral de Bogotá, voto 2023',
      calza: t => !t.departamental && Boolean(t.esBogota),
      clave: t => (t?.corp === 'alcaldia' ? 'alcaldia' : 'concejo'),
      cargar: async t => {
        const corp = t?.corp === 'alcaldia' ? 'alcaldia' : 'concejo';
        const r = await fetch(`${S3_BOG}/arquetipos-bogota.json?v=20261027`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json();
        const familias = (d.orden?.[corp] || []).map(slug => {
          const f = d.familias[slug];
          return { slug, color: f.color, nombre: f.nombre, largo: f.nombre, tagline: f.lema, sens: f.sens || {}, heuristica: true,
            decide: f.decide || '', oficio: f.oficio || '', perfil: f.quien || '', sube: '', baja: '', palancas: [], tematicas: [] };
        });
        return { pesos: { ...(d.share?.[corp] || {}) }, familias };
      },
    },
    /* Quindío (dic-28-2026): los doce municipios. La tipología es del
       departamento y los pesos son los del MUNICIPIO de la campaña (puestos.w ×
       mezcla), que es a quien se le habla. Sensibilidad: criterio del equipo. */
    {
      id: 'quindio', nombre: 'Quindío', heuristica: true,
      fuente: 'Arquetipos de comportamiento electoral del Quindío, voto 2023',
      calza: t => !t.departamental && norm(t.depNombre) === 'QUINDIO' && Boolean(munQuindio(t)),
      clave: t => `${munQuindio(t)}:${t?.corp === 'alcaldia' ? 'alcaldia' : 'concejo'}`,
      cargar: async t => {
        const corp = t?.corp === 'alcaldia' ? 'alcaldia' : 'concejo', mun = munQuindio(t);
        const r = await fetch(`${/[?&]arqlocal=1/.test(global.location?.search || '') ? 'Bases%20de%20datos/arquetipos-quindio/publicar' : S3_QUI}/arquetipos-quindio.json?v=20261228`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json(), pesos = {}; let total = 0;
        Object.values(d.barrios).filter(b => b.mun === mun && b.w).forEach(b => { total += b.w; Object.entries(b[corp.charAt(0)]?.m || {}).forEach(([id, p]) => { pesos[id] = (pesos[id] || 0) + b.w * p; }); });
        Object.keys(pesos).forEach(id => { pesos[id] /= total || 1; });
        const familias = (d.orden?.[corp] || []).map(slug => {
          const f = d.familias[slug];
          return { slug, color: f.color, nombre: f.nombre, largo: f.nombre, tagline: f.lema, sens: f.sens || {}, heuristica: true,
            decide: f.decide || '', oficio: f.oficio || '', perfil: f.quien || '', sube: '', baja: '', palancas: [], tematicas: [] };
        });
        return { pesos, familias, nombre: d.municipios?.[mun]?.n };
      },
    },
    {
      id: 'medellin', nombre: 'Medellín',
      fuente: 'Proyección 2027 por barrio · cartografía emocional de Medellín 2015-2027',
      calza: t => !t.departamental && norm(t.munLimpio || t.base) === 'MEDELLIN',
      cargar: async () => {
        const r = await fetch(`${S3}/proyeccion-2027-resumen.json`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json(), pesos = {};
        for (const a of d?.ciudad_2027?.arquetipos || []) pesos[a.familia] = Number(a.pct_ciudad) || 0;
        return pesos;
      },
    },
  ];

  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();

  /* Devuelve `{ territorio, pesos, familias }` (familias = null si el
     territorio usa las cinco de arriba) o null si el territorio todavía no tiene
     arquetipos construidos. Se cachea por sesión. */
  const cache = new Map();
  async function deTerritorio(t) {
    const def = TERRITORIOS.find(x => { try { return x.calza(t); } catch { return false; } });
    if (!def) return null;
    /* `cargar` devuelve los pesos solos, o `{ pesos, familias }` cuando el
       territorio tiene su propia taxonomía. */
    /* Bogotá lee una tipología por corporación: la caché va por territorio y clave. */
    const id = def.clave ? `${def.id}:${def.clave(t)}` : def.id;
    if (!cache.has(id)) cache.set(id, def.cargar(t).then(r => (r && r.pesos && typeof r.pesos === 'object' && !Array.isArray(r.pesos) && r.familias)
      ? { territorio: r.nombre ? { ...def, nombre: r.nombre } : def, pesos: r.pesos, familias: r.familias }
      : { territorio: def, pesos: r, familias: null }).catch(() => null));
    return cache.get(id);
  }

  global.C360Arquetipos = { FAMILIAS, TERRITORIOS, deTerritorio };
})(window);
