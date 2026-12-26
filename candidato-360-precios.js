/* candidato-360-precios.js — la ÚNICA tabla de precios de Candidato 360.
   ------------------------------------------------------------------------
   Antes había cuatro: la documentación (199.000), el brief (360.000), el modal
   del CRM (480.000) y el worker (sin precio). Ahora el brief, el muro del CRM,
   la página de Planes y el worker leen de aquí. Si cambia un precio se cambia
   en este archivo y en ningún otro.

   El catálogo (decisión de Ricardo, 13-dic-2026; concejos y escucha, 24-dic-2026):
     · Candidato 360   todo el tablero, por NIVEL (corporación + censo del territorio)
     · Escucha de redes  añadido aparte, en dos planes fijos que escoge el cliente
     · Acompañamiento  Ricardo o alguien de su equipo, por cotización

   El nivel no se escoge: se calcula con la corporación y el censo electoral
   2026 del territorio (TRAMOS, generado). Un municipio que no esté en TRAMOS
   tiene menos de 25.000 votantes, así que un nombre que no case nunca le sube
   el precio a nadie.

   Este archivo corre igual en el navegador (window.C360Precios) y en el worker
   rr-auth, que guarda una copia en src/c360-precios.cjs:
     bash tools/candidato-360/precios/sincronizar_worker.sh
   Prueba: node tools/candidato-360/prueba-precios.mjs                          */
(function (raiz) {
  'use strict';

  const VERSION = '2027-01b';
  /* Precios en pesos colombianos, por mes, IVA incluido. Se revisan cada enero.

     ⚠️ `id` y `num` NO son lo mismo, y no se pueden volver a igualar:
       · `id`  es la llave estable. Va en lo que ya está guardado (pago.nivel del
               registro de acceso, `nivel` de cada candidatura con cobro
               automático), en las llaves de los links de pago (n2_mensual) y en
               la referencia de Wompi (c360n2). NUNCA se renumera: cambiarle el
               significado a un id le cambia lo que pagó a quien ya pagó.
       · `num` es el número que ve la persona («Nivel 3 · Ciudad») y el orden
               por precio. Toda comparación «pagó menos de lo que necesita» va
               por `cubre()`, que mira `num`; comparar ids está mal.
     El nivel de 330.000 nació el 24-dic-2026 entre el 1 y el 2: por eso lleva
     id 5 y num 2. La lista va ordenada por precio (la prueba lo exige). */
  const NIVELES = [
    { id: 1, num: 1, nombre: 'Local', mensual: 220000, campana: 1760000,
      quien: 'Junta Administradora Local, concejo de un municipio con menos de 100.000 votantes o alcaldía de un municipio con menos de 25.000.' },
    { id: 5, num: 2, nombre: 'Ciudad intermedia', mensual: 330000, campana: 2640000,
      quien: 'Concejo de una ciudad con 100.000 votantes o más, distinta de Bogotá, Medellín, Cali, Barranquilla y Cartagena.' },
    { id: 2, num: 3, nombre: 'Ciudad', mensual: 880000, campana: 7040000,
      quien: 'Concejo de Bogotá, Medellín, Cali, Barranquilla o Cartagena, asamblea departamental o alcaldía de un municipio de 25.000 a 100.000.' },
    { id: 3, num: 4, nombre: 'Alcaldía y gobernación', mensual: 2200000, campana: 17600000,
      quien: 'Alcaldía de una ciudad de 100.000 a 500.000 votantes o gobernación de un departamento con menos de un millón.' },
    { id: 4, num: 5, nombre: 'Mayor', mensual: 4400000, campana: 35200000,
      quien: 'Alcaldía de Bogotá, Medellín, Cali, Barranquilla, Cartagena, Cúcuta o Bucaramanga, o gobernación de un departamento con un millón de votantes o más.' },
  ];
  /* Las cinco ciudades cuyo concejo sigue en el nivel Ciudad (decisión de
     Ricardo, 24-dic-2026), por código electoral: Bogotá, Medellín, Cali,
     Barranquilla y Cartagena. Cúcuta y Bucaramanga también pasan de 500.000
     votantes pero NO están: su concejo es Ciudad intermedia. */
  const CIUDADES_PRINCIPALES = [['16', '001'], ['01', '001'], ['31', '001'], ['03', '001'], ['05', '001']];
  /* La escucha de redes: dos planes fijos que escoge el cliente y que valen para
     cualquier nivel (decisión de Ricardo, 24-dic-2026). Antes era un añadido
     atado al nivel: 330.000 en los niveles 1 y 2 y 660.000 en el 3 y el 4.
     `llave` es la del link de pago. ⚠️ `incluye` y `limites` del plan ampliado
     son una PROPUESTA: el recolector (tools/candidato-360/escucha) todavía lee
     a todas las cuentas igual, una vez al día. Ver candidato-360.md. */
  const ESCUCHA_PLANES = [
    { id: 'basica', llave: 'escucha_basica', nombre: 'Escucha básica', mensual: 500000,
      resumen: 'Las cuatro redes una vez al día, con los comentarios clasificados.',
      incluye: [
        'X, Instagram, TikTok y Facebook: una lectura al día',
        'Hasta tres temas de campaña, además de tus propias cuentas',
        'Lo que se dice: qué se publica, quién te menciona y qué cuentas te amplifican',
        'Lo que se siente: los comentarios de las publicaciones con más reacción y de las tuyas, clasificados a favor, en contra, neutro o ataque',
      ],
      limites: { lecturasDia: 1, temas: 3, publicacionesConComentarios: 3, comentariosPorPublicacion: 30 } },
    { id: 'ampliada', llave: 'escucha_ampliada', nombre: 'Escucha ampliada', mensual: 1000000,
      resumen: 'Dos lecturas al día y el doble de comentarios leídos.',
      incluye: [
        'Todo lo de la escucha básica',
        'Dos lecturas al día en vez de una',
        'El doble de comentarios leídos por publicación, para una lectura más firme de lo que se siente',
      ],
      limites: { lecturasDia: 2, temas: 3, publicacionesConComentarios: 3, comentariosPorPublicacion: 60 } },
  ];
  /* Compatibilidad: una copia vieja de candidato-360.js que el navegador tenga
     guardada todavía lee ESCUCHA[nivel]. Quitar en febrero de 2027. */
  const ESCUCHA = Object.fromEntries(NIVELES.map(n => [n.id, ESCUCHA_PLANES[0].mensual]));
  /* «Campaña completa» = ocho mensualidades, cubre hasta el día de la elección. */
  const CAMPANA_HASTA = '2027-10-31';
  const CAMPANA_OFERTA_HASTA = '2027-02-28';
  const PRUEBA_DIAS = 3;
  const WHATSAPP = '573243036767';
  const SOPORTE = 'hola@ricardoruiz.co';
  /* Varias candidaturas (partidos y consultores). */
  const VOLUMEN = [{ desde: 30, descuento: 0.40 }, { desde: 10, descuento: 0.25 }];

  const INCLUYE = [
    'Tu historial electoral mesa a mesa y el mapa de tu territorio',
    'Meta de votos calculada con la ley y repartida por zonas',
    'Perfil del votante y arquetipos del territorio (hoy en Bogotá, Medellín y Cartagena)',
    'Tus contendientes y el endoso de tus aliados',
    'El día de la elección: en qué puestos poner testigos',
    'Tu territorio mes a mes: seguridad, empleo y educación',
    'Estrategia de campaña por fases',
    'Briefing en tu correo cada tres días',
    'Candi, tu guía dentro de la plataforma',
  ];
  const ESCUCHA_INCLUYE = 'X, Instagram, TikTok y Facebook todos los días: qué se dice de ti y de tus temas, quién lo dice y cómo lo reciben (a favor, en contra, neutro).';
  const ACOMPANAMIENTO = 'Ricardo o alguien de su equipo revisa tu tablero contigo: brief escrito a mano y sesión de estrategia. Se cotiza aparte y tiene cupo limitado.';

  /* TRAMOS:INICIO · generado por tools/candidato-360/precios/build_tramos.py (censo 2026) */
const TRAMOS = {
  /* [departamento electoral, municipio electoral, tramo, nombres]. Tramo 2 = 25.000 a 100.000 votantes,
     3 = 100.000 a 500.000, 4 = más de 500.000. Lo que no está aquí tiene menos de 25.000. */
  municipios: [["16","001",4,["BOGOTA D C"]],["01","001",4,["MEDELLIN"]],["31","001",4,["CALI","SANTIAGO DE CALI"]],["03","001",4,["BARRANQUILLA"]],["05","001",4,["CARTAGENA","CARTAGENA DE INDIAS"]],["25","001",4,["CUCUTA","SAN JOSE DE CUCUTA"]],["27","001",4,["BUCARAMANGA"]],["29","001",3,["IBAGUE"]],["24","001",3,["PEREIRA"]],["21","001",3,["SANTA MARTA"]],["52","001",3,["VILLAVICENCIO"]],["13","001",3,["MONTERIA"]],["01","049",3,["BELLO"]],["12","001",3,["VALLEDUPAR"]],["09","001",3,["MANIZALES"]],["03","052",3,["SOLEDAD"]],["15","247",3,["SOACHA"]],["23","001",3,["PASTO"]],["19","001",3,["NEIVA"]],["31","079",3,["PALMIRA"]],["26","001",3,["ARMENIA"]],["01","151",3,["ITAGUI"]],["11","001",3,["POPAYAN"]],["01","121",3,["ENVIGADO"]],["31","019",3,["BUENAVENTURA"]],["28","001",3,["SINCELEJO"]],["27","082",3,["FLORIDABLANCA"]],["27","019",3,["BARRANCABERMEJA"]],["24","025",3,["DOSQUEBRADAS"]],["31","106",3,["TULUA"]],["48","001",3,["RIOHACHA"]],["23","139",3,["TUMACO","SAN ANDRES DE TUMACO"]],["48","010",3,["MAICAO"]],["07","001",3,["TUNJA"]],["44","001",3,["FLORENCIA"]],["46","001",3,["YOPAL"]],["27","091",3,["GIRON"]],["27","160",3,["PIEDECUESTA"]],["48","016",3,["URIBIA"]],["01","214",3,["RIONEGRO"]],["31","064",3,["JAMUNDI"]],["31","034",3,["CARTAGO"]],["15","094",3,["FUSAGASUGA"]],["15","055",3,["CHIA"]],["19","061",3,["PITALITO"]],["31","121",3,["YUMBO"]],["31","022",3,["BUGA","GUADALAJARA DE BUGA"]],["15","340",3,["ZIPAQUIRA"]],["01","035",3,["APARTADO"]],["25","100",3,["VILLA DEL ROSARIO"]],["23","067",3,["IPIALES"]],["05","028",3,["MAGANGUE"]],["15","076",3,["FACATATIVA"]],["07","277",3,["SOGAMOSO"]],["01","280",3,["TURBO"]],["07","079",2,["DUITAMA"]],["01","218",2,["SABANETA"]],["03","022",2,["MALAMBO"]],["15","169",2,["MOSQUERA"]],["21","016",2,["CIENAGA"]],["13","022",2,["LORICA"]],["25","061",2,["OCANA"]],["17","001",2,["QUIBDO"]],["15","160",2,["MADRID"]],["15","109",2,["GIRARDOT"]],["11","076",2,["SANTANDER DE QUILICHAO"]],["13","037",2,["SAHAGUN"]],["31","031",2,["CANDELARIA"]],["25","054",2,["LOS PATIOS"]],["40","001",2,["ARAUCA"]],["15","088",2,["FUNZA"]],["13","010",2,["CERETE"]],["12","075",2,["AGUACHICA"]],["01","088",2,["CAUCASIA"]],["01","103",2,["COPACABANA"]],["52","005",2,["ACACIAS"]],["03","046",2,["SABANALARGA"]],["05","118",2,["TURBACO"]],["13","058",2,["TIERRALTA"]],["01","070",2,["CALDAS"]],["24","086",2,["SANTA ROSA DE CABAL"]],["01","166",2,["LA ESTRELLA"]],["15","031",2,["CAJICA"]],["13","025",2,["MONTELIBANO"]],["29","046",2,["ESPINAL"]],["48","011",2,["MANAURE"]],["26","010",2,["CALARCA"]],["05","022",2,["EL CARMEN DE BOLIVAR"]],["19","034",2,["GARZON"]],["21","031",2,["FUNDACION"]],["52","035",2,["GRANADA"]],["05","007",2,["ARJONA"]],["01","163",2,["LA CEJA"]],["09","049",2,["LA DORADA"]],["13","028",2,["PLANETA RICA"]],["01","133",2,["GIRARDOTA"]],["31","049",2,["EL CERRITO"]],["52","043",2,["PUERTO GAITAN"]],["31","055",2,["FLORIDA"]],["12","150",2,["AGUSTIN CODAZZI"]],["01","106",2,["CHIGORODO"]],["64","002",2,["PUERTO ASIS"]],["03","004",2,["BARANOA"]],["21","025",2,["EL BANCO"]],["01","178",2,["MARINILLA"]],["21","095",2,["ZONA BANANERA","ZONA BANANERA SEVILLA"]],["28","040",2,["COROZAL"]],["01","080",2,["CAREPA"]],["25","064",2,["PAMPLONA"]],["56","001",2,["SAN ANDRES"]],["13","013",2,["CIENAGA DE ORO"]],["28","200",2,["SAN MARCOS"]],["54","001",2,["SAN JOSE DEL GUAVIARE"]],["09","130",2,["VILLAMARIA"]],["28","220",2,["SAN ONOFRE"]],["09","034",2,["CHINCHINA"]],["19","049",2,["LA PLATA"]],["27","181",2,["SAN GIL"]],["01","043",2,["BARBOSA"]],["25","093",2,["TIBU"]],["03","013",2,["GALAPA"]],["01","082",2,["CARMEN DE VIBORAL","EL CARMEN DE VIBORAL"]],["05","040",2,["MARIA LA BAJA"]],["60","001",2,["LETICIA"]],["07","067",2,["CHIQUINQUIRA"]],["21","052",2,["PLATO"]],["01","142",2,["GUARNE"]],["64","001",2,["MOCOA"]],["31","082",2,["PRADERA"]],["01","117",2,["EL BAGRE"]],["29","040",2,["CHAPARRAL"]],["44","010",2,["SAN VICENTE DEL CAGUAN"]],["09","103",2,["RIOSUCIO"]],["40","025",2,["SARAVENA"]],["13","019",2,["CHINU"]],["01","192",2,["NECOCLI"]],["05","043",2,["MOMPOS","SANTA CRUZ DE MOMPOX"]],["15","292",2,["TOCANCIPA"]],["31","124",2,["ZARZAL"]],["07","214",2,["PUERTO BOYACA"]],["40","005",2,["TAME"]],["13","055",2,["SAN PELAYO"]],["03","037",2,["PUERTO COLOMBIA"]],["11","025",2,["EL TAMBO"]],["31","037",2,["DAGUA"]],["31","097",2,["SEVILLA"]],["27","121",2,["LEBRIJA"]],["15","304",2,["UBATE","VILLA DE SAN DIEGO DE UBATE"]],["48","013",2,["SAN JUAN DEL CESAR"]],["13","004",2,["AYAPEL"]],["01","019",2,["ANDES"]],["28","160",2,["SAMPUES"]],["40","010",2,["ARAUQUITA"]],["23","142",2,["TUQUERRES"]],["01","295",2,["YARUMAL"]],["11","064",2,["PUERTO TEJADA"]],["01","205",2,["PUERTO BERRIO"]],["26","060",2,["MONTENEGRO"]],["29","073",2,["LIBANO"]],["24","046",2,["LA VIRGINIA"]],["12","200",2,["BOSCONIA"]],["05","079",2,["SAN JUAN NEPOMUCENO"]],["01","259",2,["SEGOVIA"]],["29","079",2,["MELGAR"]],["12","608",2,["LA JAGUA DE IBIRICO"]],["13","032",2,["PUERTO LIBERTADOR"]],["13","040",2,["SAN ANDRES DE SOTAVENTO"]],["48","007",2,["FONSECA"]],["11","061",2,["PIENDAMO","PIENDAMO TUNIA"]],["64","023",2,["ORITO"]],["31","091",2,["ROLDANILLO"]],["12","225",2,["CURUMANI"]],["21","049",2,["PIVIJAY"]],["15","046",2,["COTA"]],["26","080",2,["QUIMBAYA"]],["01","256",2,["SANTUARIO","EL SANTUARIO"]],["11","007",2,["BOLIVAR"]],["21","010",2,["ARACATACA"]],["26","050",2,["LA TEBAIDA"]],["29","076",2,["MARIQUITA","SAN SEBASTIAN DE MARIQUITA"]],["28","060",2,["MAJAGUAL"]],["64","028",2,["VALLE DEL GUAMUEZ","VALLE DEL GUAMUEZ LA HORMIGA"]],["07","181",2,["PAIPA"]],["31","061",2,["GUACARI"]],["27","045",2,["CIMITARRA"]],["01","237",2,["SAN PEDRO DE URABA"]],["46","040",2,["AGUAZUL"]],["09","007",2,["ANSERMA"]],["01","250",2,["SANTA ROSA DE OSOS"]],["13","046",2,["SAN BERNARDO DEL VIENTO"]],["12","415",2,["EL PASO"]],["13","061",2,["VALENCIA"]],["11","088",2,["TIMBIO"]],["29","055",2,["FRESNO"]],["31","070",2,["LA UNION"]],["13","060",2,["TUCHIN"]],["46","680",2,["PAZ DE ARIPORO","PAZ DE ARIPORO MORENO"]],["15","239",2,["SIBATE"]],["13","031",2,["PUEBLO NUEVO"]],["01","262",2,["SONSON"]],["46","880",2,["VILLANUEVA"]],["28","260",2,["SINCE","SAN LUIS DE SINCE"]],["15","142",2,["LA MESA"]],["11","058",2,["PATIA","PATIA EL BORDO"]],["50","001",2,["INIRIDA"]],["31","028",2,["CAICEDONIA"]],["03","049",2,["SANTO TOMAS"]],["05","095",2,["SANTA ROSA DEL SUR"]],["19","070",2,["SAN AGUSTIN"]],["27","013",2,["BARBOSA"]],["48","004",2,["BARRANCAS"]],["11","013",2,["CAJIBIO"]],["23","037",2,["CUMBAL"]],["29","058",2,["GUAMO"]],["27","169",2,["PUERTO WILCHES"]],["12","300",2,["CHIMICHAGUA"]],["03","019",2,["LURUACO"]],["19","022",2,["CAMPOALEGRE"]],["11","016",2,["CALDONO"]],["03","043",2,["SABANAGRANDE"]],["28","300",2,["TOLU","SANTIAGO DE TOLU"]],["52","045",2,["PUERTO LOPEZ"]],["12","410",2,["EL COPEY"]],["01","283",2,["URRAO"]],["01","270",2,["TARAZA"]],["27","199",2,["SOCORRO"]],["25","004",2,["ABREGO"]],["72","006",2,["CUMARIBO"]],["25","038",2,["EL ZULIA"]],["27","193",2,["SAN VICENTE DE CHUCURI"]],["15","139",2,["LA CALERA"]],["27","174",2,["SABANA DE TORRES"]],["15","328",2,["VILLETA"]],["12","375",2,["CHIRIGUANA"]],["21","040",2,["GUAMAL"]],["27","172",2,["RIONEGRO"]],["13","043",2,["SAN ANTERO"]],["21","012",2,["ARIGUANI","ARIGUANI EL DIFICIL"]]],
  /* Departamentos con un millón de votantes o más (Bogotá no elige gobernación). */
  departamentosGrandes: [["01","ANTIOQUIA"],["31","VALLE"],["15","CUNDINAMARCA"],["03","ATLANTICO"],["27","SANTANDER"],["05","BOLIVAR"],["13","CORDOBA"],["25","NORTE DE SAN"],["23","NARINO"],["29","TOLIMA"],["21","MAGDALENA"],["11","CAUCA"],["07","BOYACA"]],
  nombresDepartamento: {"01":"ANTIOQUIA","31":"VALLE","15":"CUNDINAMARCA","03":"ATLANTICO","27":"SANTANDER","05":"BOLIVAR","13":"CORDOBA","25":"NORTE DE SAN","23":"NARINO","29":"TOLIMA","21":"MAGDALENA","11":"CAUCA","07":"BOYACA","19":"HUILA","12":"CESAR","24":"RISARALDA","52":"META","09":"CALDAS","28":"SUCRE","48":"LA GUAJIRA","26":"QUINDIO","17":"CHOCO","44":"CAQUETA","46":"CASANARE","64":"PUTUMAYO","40":"ARAUCA","54":"GUAVIARE","72":"VICHADA","60":"AMAZONAS","56":"SAN ANDRES","50":"GUAINIA","68":"VAUPES","16":"BOGOTA"},
  ambiguos: ["ARMENIA","BOLIVAR","CALDAS","CANDELARIA","EL TAMBO","FLORENCIA","GRANADA","GUAMAL","LA UNION","LIBANO","MOSQUERA","PUERTO COLOMBIA","RIOSUCIO","SABANALARGA","SAN ANDRES","SANTUARIO","VILLANUEVA"]
};
/* TRAMOS:FIN */

  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const dosDigitos = v => { const s = String(v == null ? '' : v).replace(/\D/g, ''); return s ? s.padStart(2, '0').slice(-2) : ''; };
  const tresDigitos = v => { const s = String(v == null ? '' : v).replace(/\D/g, ''); return s ? s.padStart(3, '0').slice(-3) : ''; };

  /* ¿El departamento que llega (código electoral o nombre, a veces recortado:
     «VALLE», «NORTE DE SAN») es el de este código? */
  function mismoDepartamento(entrada, cod) {
    if (entrada == null || entrada === '') return null;              /* no se sabe */
    if (/^\d+$/.test(String(entrada).trim())) return dosDigitos(entrada) === cod;
    const a = norm(entrada), b = norm(TRAMOS.nombresDepartamento[cod] || '');
    if (!a || !b) return null;
    if (cod === '16') return a.includes('BOGOTA');
    return a === b || b.startsWith(a) || a.startsWith(b);
  }
  /* El municipio por nombre: la Registraduría dice «CALI» y el DANE «SANTIAGO
     DE CALI»; la tabla trae los dos. «BOGOTA D C» y «BOGOTA» son el mismo. */
  function mismoNombre(entrada, nombres) {
    const a = norm(entrada).replace(/ D ?C$/, '').trim();
    if (!a) return false;
    return nombres.some(n => { const b = n.replace(/ D ?C$/, '').trim(); return a === b || a.endsWith(' DE ' + b) || b.endsWith(' DE ' + a); });
  }
  /* La fila de TRAMOS del municipio, o null si no está (menos de 25.000
     votantes) o no se puede saber cuál es. Con código electoral se va a la
     fija; con nombre, se exige que el departamento no contradiga (hay 17
     nombres repetidos con un municipio pequeño de otro departamento: Armenia,
     Florencia, Granada…). Ante la duda, null: el tramo más bajo. */
  function filaMunicipio({ dep, mun, munCod } = {}) {
    const d = /^\d+$/.test(String(dep == null ? '' : dep).trim()) ? dosDigitos(dep) : '';
    const m = tresDigitos(munCod);
    if (d && m) return TRAMOS.municipios.find(x => x[0] === d && x[1] === m) || null;
    const candidatos = TRAMOS.municipios.filter(x => mismoNombre(mun, x[3]));
    if (!candidatos.length) return null;
    const conDep = candidatos.filter(x => mismoDepartamento(dep, x[0]) === true);
    if (conDep.length) return conDep[0];
    /* Sin departamento que confirme: solo vale si el nombre no es de los repetidos. */
    const sinContradecir = candidatos.filter(x => mismoDepartamento(dep, x[0]) !== false);
    if (sinContradecir.length === 1 && !AMBIGUOS.has(norm(mun).replace(/ D ?C$/, '').trim())) return sinContradecir[0];
    return null;
  }
  /* Tramo de censo del municipio: 1 (menos de 25.000) a 4 (más de 500.000). */
  function tramoMunicipio(o) { const f = filaMunicipio(o); return f ? f[2] : 1; }
  /* ¿Es una de las cinco ciudades principales? Misma búsqueda y mismas
     salvaguardas del tramo: un nombre que no casa no es ninguna de las cinco. */
  const esPrincipal = f => Boolean(f) && CIUDADES_PRINCIPALES.some(c => c[0] === f[0] && c[1] === f[1]);
  function esCiudadPrincipal(o) { return esPrincipal(filaMunicipio(o)); }
  /* Nombres de la tabla que también llevan municipios pequeños de otro
     departamento (TRAMOS.ambiguos, generado). Sin departamento no se sabe cuál es. */
  const AMBIGUOS = new Set(TRAMOS.ambiguos || []);
  function departamentoGrande(dep) {
    return TRAMOS.departamentosGrandes.some(x => mismoDepartamento(dep, x[0]) === true);
  }
  /* El código electoral de la última candidatura territorial, si los slugs lo
     traen: CONC2023-16-001-…, ALC2019-01-001-…, JAL2023-31-001-…, ASAM2023-27-…,
     GOB2023-05-… Sirve cuando la persona repite corporación y la campaña no
     guardó el territorio. */
  function territorioDeSlugs(slugs, corp) {
    const PREF = { concejo: 'CONC', alcaldia: 'ALC', jal: 'JAL', asamblea: 'ASAM', gobernacion: 'GOB' }[corp];
    if (!PREF || !Array.isArray(slugs)) return {};
    const propios = slugs.map(String).filter(s => s.toUpperCase().startsWith(PREF)).sort().reverse();   /* el año más reciente primero */
    for (const s of propios) {
      const p = s.split('-');
      if (corp === 'asamblea' || corp === 'gobernacion') { if (/^\d+$/.test(p[1] || '')) return { dep: dosDigitos(p[1]) }; }
      else if (/^\d+$/.test(p[1] || '') && /^\d+$/.test(p[2] || '')) return { dep: dosDigitos(p[1]), munCod: tresDigitos(p[2]) };
    }
    return {};
  }
  /* El nivel de una candidatura. `dep` es el código electoral o el nombre del
     departamento; `mun`, el nombre del municipio; `munCod`, su código electoral
     si se tiene; `slugs`, las candidaturas del historial (respaldo). */
  function nivelDe({ corp, dep, mun, munCod, slugs } = {}) {
    corp = String(corp || '').toLowerCase();
    if (corp === 'jal') return 1;
    if (corp === 'asamblea') return 2;
    if ((!dep && !mun && !munCod) || (corp !== 'gobernacion' && !mun && !munCod)) {
      const t = territorioDeSlugs(slugs, corp);
      dep = dep || t.dep; munCod = munCod || t.munCod;
    }
    if (corp === 'gobernacion') return departamentoGrande(dep) ? 4 : 3;
    const fila = filaMunicipio({ dep, mun, munCod }), tramo = fila ? fila[2] : 1;
    /* Concejo: las cinco principales, Ciudad (id 2); las demás ciudades de
       100.000 votantes o más, Ciudad intermedia (id 5); el resto, Local. */
    if (corp === 'concejo') return tramo >= 3 ? (esPrincipal(fila) ? 2 : 5) : 1;
    if (corp === 'alcaldia') return tramo;
    return 1;
  }
  /* El piso que el worker puede exigir sin conocer el territorio. */
  const PISO_POR_CORP = { jal: 1, concejo: 1, asamblea: 2, alcaldia: 1, gobernacion: 3 };

  const nivel = id => NIVELES.find(n => n.id === Number(id)) || NIVELES[0];
  /* El id del nivel más caro: es el que se le anota a un precio acordado. */
  const NIVEL_MAYOR = NIVELES[NIVELES.length - 1].id;
  /* ¿Lo pagado (id) alcanza para lo que la candidatura necesita (id)? Por
     orden de precio, no por id: el 5 vale menos que el 2. */
  const cubre = (idPagado, idNecesario) => nivel(idPagado).num >= nivel(idNecesario).num;
  const cop = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');
  /* Lo que se paga: `ciclo` es 'mensual' o 'campana'. La escucha siempre es mensual. */
  function precio(idNivel, ciclo = 'mensual') { const n = nivel(idNivel); return ciclo === 'campana' ? n.campana : n.mensual; }
  /* El plan de escucha por su id ('basica' | 'ampliada'). Lo que no sea un
     plan —un número de nivel de una copia vieja, nada— es el básico. */
  const planEscucha = id => ESCUCHA_PLANES.find(p => p.id === id) || ESCUCHA_PLANES[0];
  const precioEscucha = id => planEscucha(id).mensual;
  function descuentoVolumen(candidaturas) { const v = VOLUMEN.find(x => Number(candidaturas) >= x.desde); return v ? v.descuento : 0; }
  const campanaEnOferta = (hoy = new Date()) => hoy <= new Date(CAMPANA_OFERTA_HASTA + 'T23:59:59-05:00');
  /* La llave de cada link de pago: n2_mensual, n2_campana (con el id, no con el
     número visible), escucha_basica y escucha_ampliada. */
  const llavePlan = (idNivel, ciclo) => `n${nivel(idNivel).id}_${ciclo === 'campana' ? 'campana' : 'mensual'}`;
  const llaveEscucha = id => planEscucha(id).llave;

  /* WhatsApp con el mensaje armado, para que no haya que preguntar de qué
     candidatura se trata. `tema`: 'pregunta' | 'acompanamiento' | 'pago' | 'volumen'. */
  function whatsapp({ tema = 'pregunta', corp = '', lugar = '', nivel: idNivel = 0, nombre = '' } = {}) {
    const CORP = { jal: 'Junta Administradora Local', concejo: 'Concejo', alcaldia: 'Alcaldía', asamblea: 'Asamblea', gobernacion: 'Gobernación' }[corp] || '';
    const cand = [CORP, lugar].filter(Boolean).join(' de ');
    const nv = idNivel ? ` (nivel ${nivel(idNivel).num} · ${nivel(idNivel).nombre})` : '';
    const detalle = [nombre && `Soy ${nombre}.`, cand && `Mi candidatura es ${cand}${nv}.`].filter(Boolean).join(' ');
    const abre = {
      pregunta: 'Hola, tengo una pregunta sobre Candidato 360.',
      acompanamiento: 'Hola, quiero acompañamiento de Ricardo o de su equipo en Candidato 360.',
      pago: 'Hola, quiero activar Candidato 360.',
      volumen: 'Hola, quiero Candidato 360 para varias candidaturas.',
    }[tema] || 'Hola, tengo una pregunta sobre Candidato 360.';
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(detalle ? `${abre} ${detalle}` : abre)}`;
  }

  const API = {
    VERSION, NIVELES, NIVEL_MAYOR, CIUDADES_PRINCIPALES, ESCUCHA_PLANES, ESCUCHA, INCLUYE, ESCUCHA_INCLUYE, ACOMPANAMIENTO, VOLUMEN, PISO_POR_CORP,
    CAMPANA_HASTA, CAMPANA_OFERTA_HASTA, PRUEBA_DIAS, WHATSAPP, SOPORTE, TRAMOS,
    nivel, cubre, nivelDe, tramoMunicipio, esCiudadPrincipal, departamentoGrande, territorioDeSlugs,
    precio, planEscucha, precioEscucha, descuentoVolumen, campanaEnOferta, llavePlan, llaveEscucha, cop, whatsapp,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.C360Precios = API;
})(typeof window !== 'undefined' ? window : globalThis);
