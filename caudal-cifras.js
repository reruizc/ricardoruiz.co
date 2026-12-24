/* Generado por tools/caudal/build_cifras_portada.py — NO editar a mano: cada cifra
   sale de la API de Caudal y del catálogo de entidades. Volver a correrlo antes de
   presentar Caudal. */
window.CAUDAL_CIFRAS = {
 "corte": "2026-12-24",
 "corte_txt": "24 de diciembre de 2026",
 "hero": {
  "congreso": "15.546",
  "congreso_l": "registros del Congreso · 1991–2026",
  "actos": "87.529",
  "actos_l": "actos regulatorios · 18 fuentes",
  "entidades": 36,
  "entidades_l": "entidades del Estado leídas en su fuente · 10 en parte"
 },
 "entidades": {
  "conectada": 26,
  "parcial": 10,
  "sin_fuente": 1,
  "no_aplica": 0
 },
 "pilares": {
  "congreso": {
   "n": "15.546",
   "unit": "registros · 1991–2026",
   "desc": "14.440 proyectos de ley y 1.106 actos legislativos desde 1991, con su trámite, sus ponentes y el voto nominal de cada congresista. Cuántas veces se intentó, por qué se cae, quién lo empuja.",
   "fuentes": [
    {
     "n": "Senado · registro de proyectos",
     "e": "conectada",
     "l": "Todos los proyectos de ley y actos legislativos desde 1991, con su estado"
    },
    {
     "n": "Cámara · fichas de proyectos",
     "e": "conectada",
     "l": "Fecha de radicación, ponentes y trámite de cada proyecto"
    },
    {
     "n": "Votaciones nominales",
     "e": "conectada",
     "l": "API del Senado y actas de plenaria de la Cámara: cómo votó cada congresista"
    },
    {
     "n": "Órdenes del día",
     "e": "conectada",
     "l": "Comisiones y plenarias de las dos cámaras, leídas dos veces al día"
    }
   ]
  },
  "regulatorio": {
   "n": "87.529",
   "unit": "actos · 18 fuentes",
   "desc": "Resoluciones, circulares, conceptos y sanciones de las superintendencias y los reguladores —12.871 de ellos sanciones—, más lo que cada superintendencia publica en su propio sitio. Cada acto cita su resolución o comunicado.",
   "fuentes": [
    {
     "n": "Supersubsidio",
     "e": "conectada",
     "l": "Borradores propios · Circulares · Resoluciones"
    },
    {
     "n": "Supersalud",
     "e": "conectada",
     "l": "Sanciones · Registro de actos · Comunicados de intervención"
    },
    {
     "n": "SIC",
     "e": "conectada",
     "l": "Sanciones · Circulares · Resoluciones de carácter general"
    },
    {
     "n": "Supersociedades",
     "e": "conectada",
     "l": "Sanciones · Normas · Conceptos jurídicos (Tesauro, 13.002)"
    },
    {
     "n": "Superfinanciera",
     "e": "parcial",
     "l": "Sanciones del mercado de valores · Proyectos de norma y documentos técnicos · Circulares externas. Falta: conceptos"
    },
    {
     "n": "Supervigilancia",
     "e": "conectada",
     "l": "Resoluciones · Circulares · Proyectos propios"
    },
    {
     "n": "Supertransporte",
     "e": "parcial",
     "l": "Sanciones. Falta: circulares"
    },
    {
     "n": "UGPP",
     "e": "conectada",
     "l": "Resoluciones, circulares y acuerdos de su sitio · Proyectos de resolución · Noticias"
    },
    {
     "n": "DIAN",
     "e": "conectada",
     "l": "Resoluciones y circulares · Conceptos y oficios (doctrina)"
    },
    {
     "n": "UIAF",
     "e": "parcial",
     "l": "Obligaciones de reporte ALA/CFT. Falta: revisión pendiente de lo demás que publica"
    },
    {
     "n": "Banco de la República",
     "e": "parcial",
     "l": "Junta Directiva y régimen cambiario (hasta el 6 de agosto de 2026). Falta: normatividad y compendio cambiario al día"
    },
    {
     "n": "ANLA",
     "e": "conectada",
     "l": "Gaceta Ambiental: licencias, sanciones y archivos"
    },
    {
     "n": "INVIMA",
     "e": "conectada",
     "l": "Sanciones sanitarias por sector"
    },
    {
     "n": "SECOP I y II",
     "e": "conectada",
     "l": "Multas y sanciones contractuales impuestas por cada entidad"
    },
    {
     "n": "Junta Central de Contadores",
     "e": "conectada",
     "l": "Sanciones disciplinarias"
    }
   ]
  },
  "medios": {
   "n": "+1.200",
   "unit": "medios distintos leídos · en vivo",
   "desc": "No es un listado de titulares: mide a qué ritmo crece la cobertura de un tema, quién la sostiene, en qué departamentos no se cubre — y lo contrasta con lo que el Estado está tramitando en ese mismo momento. Cualquier medio indexado en Google News Colombia, sin un conector por medio: Caudal ya ha leído 1.256 distintos.",
   "fuentes": [
    {
     "n": "Google News Colombia",
     "e": "conectada",
     "l": "Prensa nacional y regional por tema, con medio, alcance y departamento"
    },
    {
     "n": "Salas de prensa oficiales",
     "e": "conectada",
     "l": "Comunicados de ministerios, superintendencias y Presidencia, leídos en su sitio"
    }
   ]
  },
  "datos": {
   "n": "5,78 M",
   "unit": "contratos · SECOP II",
   "desc": "Todos los contratos electrónicos del Estado y los procesos que los preceden, consultados en vivo y actualizados a diario, más la doctrina de Colombia Compra Eficiente. Cada uno enlaza su expediente en SECOP.",
   "fuentes": [
    {
     "n": "SECOP II · contratos",
     "e": "conectada",
     "l": "5.777.484 contratos electrónicos, con entidad, valor y modalidad"
    },
    {
     "n": "SECOP II · procesos",
     "e": "conectada",
     "l": "Licitaciones y procesos abiertos antes de adjudicarse"
    },
    {
     "n": "Colombia Compra Eficiente",
     "e": "conectada",
     "l": "Conceptos de su relatoría, circulares y convocatorias de participación"
    }
   ]
  },
  "control": {
   "n": "11.274",
   "unit": "providencias · Corte Constitucional desde 2021",
   "desc": "Sentencias y autos de la Corte Constitucional que cambian la lectura de la norma en contratación, salud, pensiones, ambiente y elecciones, más los fallos de responsabilidad fiscal de la Contraloría. Consejo de Estado y Corte Suprema entran en el siguiente corte.",
   "fuentes": [
    {
     "n": "Corte Constitucional",
     "e": "conectada",
     "l": "Sentencias y autos, con su enlace oficial"
    },
    {
     "n": "Contraloría",
     "e": "parcial",
     "l": "Fallos con responsabilidad fiscal (panel de sanciones). Falta: comunicados"
    },
    {
     "n": "Consejo de Estado",
     "e": "sin_fuente",
     "l": "Falta: sentencias y conceptos de la Sala de Consulta"
    },
    {
     "n": "Corte Suprema de Justicia",
     "e": "sin_fuente",
     "l": "Sin conectar todavía"
    },
    {
     "n": "Procuraduría",
     "e": "sin_fuente",
     "l": "Sin conectar todavía"
    }
   ]
  },
  "ejecutivo": {
   "n": "12.230",
   "unit": "normas de Presidencia · desde 2016",
   "desc": "Decretos —10.730—, leyes, directivas y circulares de la Presidencia, más las resoluciones, conceptos y borradores que publican en su propio sitio los ministerios y departamentos (10.500 normas más) y sus agendas regulatorias 2027. Cada norma enlaza su texto oficial.",
   "fuentes": [
    {
     "n": "Presidencia",
     "e": "parcial",
     "l": "Decretos, leyes y directivas del Diario Oficial y de datos.gov.co. Falta: listado oficial de normativa de su sitio"
    },
    {
     "n": "MinTrabajo",
     "e": "conectada",
     "l": "Resoluciones · Circulares · Conceptos institucionales"
    },
    {
     "n": "MinVivienda",
     "e": "conectada",
     "l": "Resoluciones y circulares · Conceptos jurídicos · Prensa"
    },
    {
     "n": "MinSalud",
     "e": "conectada",
     "l": "Borradores propios (con historial: borra los cerrados) · Análisis de impacto normativo · Normograma"
    },
    {
     "n": "MinEducación",
     "e": "conectada",
     "l": "Resoluciones, circulares y directivas · Comunicados · Agenda regulatoria (vía SUCOP)"
    },
    {
     "n": "MinCulturas",
     "e": "conectada",
     "l": "Noticias · Avisos de convocatorias"
    },
    {
     "n": "MinComercio",
     "e": "conectada",
     "l": "Borradores propios (no publica en SUCOP desde 2025) · Calendario de eventos"
    },
    {
     "n": "MinAgricultura",
     "e": "conectada",
     "l": "Resoluciones · Noticias · Decretos que no están en Presidencia"
    },
    {
     "n": "MinAmbiente",
     "e": "conectada",
     "l": "Borradores propios (no publica en SUCOP desde 2025) · Resoluciones y circulares · Decretos que no están en Presidencia"
    },
    {
     "n": "MinDeporte",
     "e": "conectada",
     "l": "Borradores propios (no publica en SUCOP desde 2025) · Resoluciones · Convocatorias"
    },
    {
     "n": "MinHacienda",
     "e": "parcial",
     "l": "Aviso de borradores propios, con título deducido de su dirección web. Falta: texto de sus borradores"
    },
    {
     "n": "MinInterior",
     "e": "parcial",
     "l": "Falta: proyectos y circulares de su sitio"
    },
    {
     "n": "MinTransporte",
     "e": "parcial",
     "l": "Falta: resoluciones y circulares de su sitio"
    },
    {
     "n": "DNP",
     "e": "conectada",
     "l": "Circulares y resoluciones · Proyectos propios que no están en SUCOP"
    },
    {
     "n": "Función Pública",
     "e": "conectada",
     "l": "Proyectos propios · Conceptos del Gestor Normativo · Circulares y resoluciones"
    },
    {
     "n": "SENA",
     "e": "conectada",
     "l": "Proyectos propios · Resoluciones, acuerdos y circulares del normograma"
    },
    {
     "n": "Servicio Público de Empleo",
     "e": "conectada",
     "l": "Resoluciones y circulares · Noticias"
    },
    {
     "n": "Agendas regulatorias 2027",
     "e": "conectada",
     "l": "931 normas anunciadas por 39 entidades, con sus cambios día a día"
    }
   ]
  },
  "sucop": {
   "n": "4.730",
   "unit": "borradores · desde 2020",
   "desc": "Proyectos de decreto y resolución abiertos a comentarios antes de expedirse: la señal más temprana de Caudal. Además de SUCOP, se leen los borradores que 15 entidades publican solo en su sitio.",
   "fuentes": [
    {
     "n": "SUCOP · DNP",
     "e": "conectada",
     "l": "4.730 borradores desde 2020; hoy 38 abiertos a comentarios"
    },
    {
     "n": "Sitios propios de las entidades",
     "e": "conectada",
     "l": "714 borradores de MinSalud, MinComercio, Supersubsidio, Colombia Compra Eficiente, SIC, Superfinanciera, Supersalud, Función Pública, UGPP, SENA, DNP, Supervigilancia, MinHacienda, MinAmbiente, MinDeporte, incluidos los que no pasan por SUCOP"
    }
   ]
  },
  "gacetas": {
   "n": "33.643",
   "unit": "gacetas del Congreso · desde 2000",
   "desc": "La Gaceta del Congreso enumerada y cruzada con el trámite: qué proyecto cita cada una y como qué documento. El Diario Oficial completo —5.442 actos de 195 entidades este año— y las gacetas de Antioquia y Medellín.",
   "fuentes": [
    {
     "n": "Gaceta del Congreso",
     "e": "conectada",
     "l": "33.643 gacetas: exposiciones de motivos, ponencias, textos aprobados y conciliaciones"
    },
    {
     "n": "Diario Oficial",
     "e": "conectada",
     "l": "Resoluciones, circulares y acuerdos de 195 entidades, leídos a diario"
    },
    {
     "n": "Gaceta Departamental de Antioquia",
     "e": "conectada",
     "l": "Decretos y resoluciones de la Gobernación"
    },
    {
     "n": "Gaceta Oficial de Medellín",
     "e": "conectada",
     "l": "Decretos, resoluciones y circulares de la Alcaldía"
    }
   ]
  },
  "territorial": {
   "n": "8.004",
   "unit": "registros · Antioquia y Medellín",
   "desc": "La Asamblea de Antioquia y el Concejo de Medellín: proyectos con su estado, ordenanzas y acuerdos, control político y sesiones programadas; y los decretos de la Gobernación y la Alcaldía por sus gacetas. Otras gobernaciones y concejos entran después.",
   "fuentes": [
    {
     "n": "Asamblea de Antioquia",
     "e": "conectada",
     "l": "Proyectos de ordenanza con su estado · Informes de ponencia · Ordenanzas (con PDF)"
    },
    {
     "n": "Concejo de Medellín",
     "e": "parcial",
     "l": "Proyectos de acuerdo con su estado · Acuerdos · Citaciones de control político. Falta: texto de cada proyecto (PDF) y su ponencia"
    },
    {
     "n": "Gobernación de Antioquia",
     "e": "conectada",
     "l": "Decretos y resoluciones por la Gaceta Departamental (98 % de la serie de decretos de 2026)"
    },
    {
     "n": "Alcaldía de Medellín",
     "e": "conectada",
     "l": "Decretos, resoluciones y circulares por la Gaceta Oficial"
    },
    {
     "n": "Otras gobernaciones y concejos",
     "e": "sin_fuente",
     "l": "Se suman una a una"
    }
   ]
  },
  "redes": {
   "n": "94",
   "unit": "entidades y gremios · cuentas verificadas",
   "desc": "Diccionario de cuentas oficiales del Estado, reguladores, cortes, Congreso y gremios, con el cargo que habla por cada uno. Las cuentas se leen del sitio oficial, no de memoria.",
   "fuentes": [
    {
     "n": "Sitio oficial de cada entidad",
     "e": "conectada",
     "l": "80 de 94 con las cuentas leídas de su pie de página"
    },
    {
     "n": "Verificación manual",
     "e": "parcial",
     "l": "9 entidades cuyo sitio no publica sus cuentas"
    }
   ]
  }
 }
};
