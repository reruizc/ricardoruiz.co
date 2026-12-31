/* ═══════════════════════════════════════════════════════════════════════════
   CANDIDATO 360 · chasis de los paneles
   ───────────────────────────────────────────────────────────────────────────
   Lo que los paneles necesitan por igual y no pertenece a ninguno: sesión,
   acceso, el vínculo de la cuenta (de ahí salen el nombre y el territorio de
   la campaña), el helper contra el worker y el encabezado.

   Cada panel es su propio HTML a propósito. Meterlos en el CRM los habría
   convertido en acordeones de una página que ya es larga.

   Los paneles de prensa y de redes eran dos —candidato-360-medios.html y
   candidato-360-redes.html— y se fusionaron en candidato-360-escucha.html: son
   la misma pregunta vista por sus dos mitades, «qué se dice de usted», y
   partida obligaba a mirar en dos sitios lo que se lee junto. Los dos archivos
   viejos quedaron como redirección.

   ⚠️ Al tocar este archivo hay que bumpear su ?v= en los HTML que lo cargan
   (hoy solo candidato-360-escucha.html), o el navegador sirve la copia vieja
   sin dar ningún error.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const AUTH_API = (global.RR_RUNTIME_CONFIG && global.RR_RUNTIME_CONFIG.authBase) || 'https://rr-auth.reruizc.workers.dev';
  const CAUDAL_API = `${AUTH_API}/caudal/api`;
  const SOPORTE_POR_DEFECTO = 'hola@ricardoruiz.co';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const num = n => Number(n || 0).toLocaleString('es-CO');

  const SESION = { token: null, user: null, acceso: false, fuente: 'ninguno', vinculo: null, soporte: SOPORTE_POR_DEFECTO, error: null };

  async function api(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (SESION.token) headers.Authorization = `Bearer ${SESION.token}`;
    const r = await fetch(`${AUTH_API}${window.C360Cand ? C360Cand.url(path) : path}`, Object.assign({}, opts, { headers }));
    let data = null; try { data = await r.json(); } catch {}
    return { status: r.status, ok: r.ok && data?.ok !== false, data: data || {} };
  }
  /* La lectura de prensa pasa por el mismo proxy de Caudal: es la fuente que ya
     alimenta el briefing (Google News RSS del lado del servidor). */
  async function caudal(payload) {
    const headers = { 'Content-Type': 'application/json' };
    if (SESION.token) headers.Authorization = `Bearer ${SESION.token}`;
    const r = await fetch(CAUDAL_API, { method: 'POST', headers, body: JSON.stringify(payload) });
    if (r.status === 429) throw new Error('Demasiadas consultas seguidas. Espera un minuto.');
    const d = await r.json();
    if (d?.error) throw new Error(String(d.error));
    return d;
  }

  /* Los lugares llegan de la Registraduría gritando ("MEDELLÍN", "COMUNA 11
     LAURELES") y el departamento en tipo oración: en la misma línea quedaba
     «Ana Pérez · TEUSAQUILLO · BOGOTÁ, D.C. · Bogotá D.C.». Solo cambia cómo se
     MUESTRAN; lo que se consulta sigue siendo el nombre original. */
  const MENUDAS = /\b(De|Del|La|Las|Los|Y|El|En)\b/g;
  function lugar(nombre) {
    return String(nombre || '').toLowerCase().replace(/(^|[\s(\-·])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase())
      .replace(MENUDAS, w => w.toLowerCase()).replace(/^(\w)/, c => c.toUpperCase())
      .replace(/\b(?:[a-záéíóúñüA-ZÁÉÍÓÚÑÜ]\.){2,}/g, sigla => sigla.toUpperCase())
      /* Y la sigla entre comillas: los partidos se llaman «… "MAIS"». */
      .replace(/"([a-záéíóúñü]{2,6})"/g, (m, w) => `"${w.toUpperCase()}"`)
      /* Siglas sin punto: la unidad de Cartagena se llama UCG, y «Ucg 5» no es
         nada. Van enumeradas —«tres letras en mayúscula es sigla» dejaría USME
         y BOSA gritando—. */
      .replace(/\b(Ucg|Jal)\b/g, w => w.toUpperCase())
      /* La Registraduría escribe sin tilde y «La» es parte del nombre. */
      .replace(/\bCalarca\b/g, 'Calarcá').replace(/\bGenova\b/g, 'Génova').replace(/\bCordoba\b/g, 'Córdoba').replace(/\bla Tebaida\b/g, 'La Tebaida');
  }
  /* El territorio se arma con lo que el vínculo guardó de la campaña: es lo que
     hace que la lectura sea de SU municipio y no del país entero. */
  function territorio(v = SESION.vinculo) {
    const c = v?.campana; if (!c) return { texto: '', partes: [] };
    /* Sin repetir el lugar: Bogotá es municipio y departamento a la vez y salía
       «Bogotá, D.C. · Bogotá D.C.». */
    const vistos = new Set(), partes = [c.localidad, c.municipio, c.departamentoNombre].filter(Boolean)
      .filter(x => { const k = norm(x).replace(/\bD C\b/g, '').trim(); if (vistos.has(k)) return false; vistos.add(k); return true; });
    return { texto: partes.map(lugar).join(' · '), partes, municipio: c.municipio || c.departamentoNombre || '', localidad: c.localidad || '' };
  }
  function nombreCandidatura(v = SESION.vinculo) {
    if (!v) return '';
    return v.tipo === 'nuevo' ? (v.nuevo?.nombre || 'tu candidatura') : (v.candidato?.nombre || 'tu candidatura');
  }
  function nombrePublico(v = SESION.vinculo) { return v?.tipo === 'nuevo' ? (v.nuevo?.nombrePublico || '') : ''; }


  /* ═══ El territorio de la candidatura ═════════════════════════════════════
     PUERTO FIEL de tools/candidato-360/briefing/motor.py (funciones
     `territorio_de`, `prensa`, `puntaje_local`). Esa es la fuente de verdad: si
     allá cambian las reglas, hay que cambiarlas acá — y al revés.

     Se duplica a propósito. El briefing corre en Python en GitHub Actions y este
     panel corre en el navegador; unificarlos hoy significaría reescribir el
     motor del briefing, que funciona. Lo que sí se gana duplicando con
     fidelidad: lo que el candidato ve en pantalla es EXACTAMENTE lo que le va a
     llegar al correo cada tres días. Una lectura que contradiga al briefing
     valdría menos que no tenerla.

     La escala la manda la corporación, que es la pregunta de fondo:
       · JAL          → su localidad, dentro de la ciudad
       · Concejo      → su municipio (o Bogotá)
       · Alcaldía     → su municipio (o Bogotá)
       · Asamblea     → su departamento
       · Gobernación  → su departamento                                        */
  const CORP_LABEL = { jal: 'Junta Administradora Local', concejo: 'Concejo', alcaldia: 'Alcaldía', asamblea: 'Asamblea Departamental', gobernacion: 'Gobernación' };
  const CORP_DEPARTAMENTAL = new Set(['asamblea', 'gobernacion']);
  const RUIDO_TOK = new Set(['PARA', 'DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'MUNICIPIO', 'DISTRITO', 'CAPITAL', 'SANTA', 'SAN', 'JOSE', 'MARIA', 'LOCALIDAD', 'COMUNA', 'BOGOTA', 'CIUDAD', 'CANDIDATO', 'CANDIDATA']);
  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
  const toks = (s, min = 4) => norm(s).split(' ').filter(t => t.length >= min && !RUIDO_TOK.has(t));
  /* La RNEC y el SECOP escriben en MAYÚSCULA SOSTENIDA; en pantalla es un grito. */
  function oracion(s) {
    const t = String(s ?? '').replace(/\s+/g, ' ').trim();
    const letras = [...t].filter(c => /[a-zá-úñ]/i.test(c));
    if (!letras.length || letras.filter(c => c === c.toUpperCase()).length / letras.length < .7) return t;
    /* Cada palabra con su mayúscula —«Barrios Unidos», no «Barrios unidos»—
       salvo las menudas, que van en minúscula salvo al inicio. */
    return t.toLowerCase().replace(/(^|[\s(\-·/])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()).replace(MENUDAS, w => w.toLowerCase()).replace(/^(\w)/, c => c.toUpperCase());
  }

  /* La prensa escribe «Gobernación del Quindío»: «de Quindío» entre comillas no trae nada. */
  const deDep = d => norm(d) === 'QUINDIO' ? 'del Quindío' : `de ${d}`;
  function territorioDe(v = SESION.vinculo) {
    const c = v?.campana || {};
    let corp = String(c.corp || '').toLowerCase();
    let depNombre = c.departamentoNombre || '', mun = c.municipio || '', loc = c.localidad || '';
    /* Ruta «misma corporación»: la campaña no trae territorio y se deriva del
       corp del historial ("JAL · TEUSAQUILLO · BOGOTÁ D.C. · 2015"). */
    if (!mun && !depNombre && v?.candidato) {
      const corpHist = String(v.candidato.corp || '');
      corp = corp || Object.keys(CORP_LABEL).find(k => norm(corpHist).toLowerCase().includes(k)) || '';
      const partes = corpHist.split('·').map(p => p.trim()).filter(p => p && !/^20\d\d$/.test(p));
      if (CORP_DEPARTAMENTAL.has(corp)) depNombre = partes[1] || '';
      else if (corp === 'jal') { loc = loc || partes[1] || ''; mun = partes[2] || ''; }
      else mun = partes[1] || '';
      if (!depNombre && norm(mun).includes('BOGOTA')) depNombre = 'Bogotá D.C.';
    }
    const munLimpio = mun.replace(/,?\s*D\.?\s*C\.?$/i, '').trim();
    const esBogota = norm(mun).includes('BOGOTA') || norm(depNombre).includes('BOGOTA');
    const departamental = CORP_DEPARTAMENTAL.has(corp);
    const base = departamental ? depNombre : (esBogota ? 'Bogotá' : oracion(munLimpio));
    return {
      corp, corpLabel: CORP_LABEL[corp] || 'Candidatura', depNombre, mun, munLimpio, loc, esBogota, departamental, base,
      etiqueta: departamental ? depNombre : ((corp === 'jal' && loc ? `${oracion(loc)} · ` : '') + base),
      entidad: departamental ? `Gobernación ${deDep(depNombre)}` : `Alcaldía de ${base}`,
      cuerpo: departamental ? `Asamblea ${deDep(depNombre)}` : `Concejo de ${base}`,
    };
  }

  /* Las consultas del territorio: el lugar y quienes lo gobiernan. Entre
     comillas, porque sin ellas «Concejo de Tunja» trae concejos de todo el país. */
  function consultasTerritorio(t) {
    const q = [];
    if (t.departamental) q.push(`"${t.depNombre}"`, `"${t.entidad}"`, `"${t.cuerpo}"`);
    else {
      /* Un municipio con nombre ambiguo va con su departamento, y además se
         le pregunta uno por uno a los medios de la zona. */
      const Z = zonaDe(t), dep = Z ? ` ${Z.nombre}` : '';
      if (t.corp === 'jal' && t.loc) q.push(`"${oracion(t.loc)}" ${t.base}${dep}`);
      q.push(`"${t.entidad}"${dep}`, `"${t.cuerpo}"${dep}`);
      if (!t.esBogota) q.push(`"${t.base}"${dep}`);
      if (Z) Z.sitios.forEach(s => q.push(`"${t.base}" site:${s}`));
    }
    return q;
  }
  /* candidato-360-data/prensa-local.js: departamentos cuyos municipios se
     llaman como otra cosa (hoy, el Quindío). Sin el archivo, todo sigue igual. */
  function zonaDe(t) { return t.departamental || t.esBogota ? null : window.C360PrensaLocal?.[norm(t.depNombre)] || null; }
  /* ¿El titular habla de ESTE municipio y no del país, el alias o el otro
     departamento que se llama igual? `medio` puede faltar: ahí decide el texto. */
  function esDeLaZona(n, t, medio) {
    const Z = zonaDe(t); if (!Z) return true;
    const mun = norm(t.munLimpio);
    if ((Z.trampas[mun] || []).some(x => n.includes(x))) return false;
    if (!Z.estrictos.includes(mun)) return true;
    const m = norm(medio);
    return Z.medios.some(x => m.includes(x)) || Z.senas.some(x => n.includes(x));
  }
  /* ── Lo que habla todo el mundo ─────────────────────────────────────────
     No hay un «top» que pedir: Google News entrega titulares por consulta, no
     un ranking. Así que se pregunta por los anclajes más anchos de la agenda
     nacional —el país y las dos ramas que la ocupan— y el ranking se CALCULA:
     una historia importa cuando la publican muchos medios distintos. Esa es la
     definición operativa de «de la que habla todo el mundo», y es medida, no
     declarada. */
  const CONSULTAS_NACIONALES = ['"Colombia"', '"Gobierno Nacional"', '"Congreso de la República"'];
  function consultasNacionales() { return CONSULTAS_NACIONALES.slice(); }

  const VACIAS = new Set(['PARA', 'POR', 'CON', 'LOS', 'LAS', 'DEL', 'QUE', 'UNA', 'UNO', 'SUS', 'ESTE', 'ESTA', 'ESTOS', 'ESTAS', 'COMO', 'MAS', 'PERO', 'SOBRE', 'ENTRE', 'DESDE', 'HASTA', 'TRAS', 'ANTE', 'SEGUN', 'SOLO', 'YA', 'HOY', 'ASI', 'FUE', 'SER', 'SON', 'HAY', 'VA', 'VAN', 'TIENE', 'TRAS']);
  /* Las palabras se cortan a seis letras: cada medio conjuga el mismo hecho a
     su manera —«sanciona», «sancionó», «sancionada»— y sin el corte la misma
     historia se parte en tres. */
  const clave = titulo => new Set(toks(titulo, 5).filter(w => !VACIAS.has(w)).map(w => w.slice(0, 6)));
  const parecido = (a, b) => { if (!a.size || !b.size) return 0; let comunes = 0; for (const w of a) if (b.has(w)) comunes++; return comunes / Math.min(a.size, b.size); };
  /* Agrupa titulares que cuentan la MISMA historia y ordena por cuántos medios
     distintos la publicaron. Sin el conteo por medio, un solo portal que
     repite la nota cinco veces se llevaría el primer puesto.

     ⚠️ Se compara contra CADA titular del grupo, no contra la unión de sus
     palabras: la unión crece con cada titular que entra y el parecido se
     diluye, así que el cuarto medio que cuenta la misma historia se quedaba
     por fuera. */
  function agruparPorCobertura(items, umbral = 0.45) {
    const grupos = [];
    for (const it of items) {
      const k = clave(it.titulo);
      if (k.size < 2) continue;
      const g = grupos.find(x => x.claves.some(c => parecido(c, k) >= umbral));
      if (g) { g.items.push(it); g.claves.push(k); }
      else grupos.push({ claves: [k], items: [it] });
    }
    return grupos.map(g => {
      const medios = new Set(g.items.map(x => norm(x.medio)).filter(Boolean));
      const ordenados = g.items.slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
      return { titular: ordenados[0], medios: medios.size, titulares: g.items.length, otros: ordenados.slice(1, 4) };
    }).sort((a, b) => (b.medios - a.medios) || (b.titulares - a.titulares) || String(b.titular.fecha).localeCompare(String(a.titular.fecha)));
  }

  function terminosLocales(t) {
    const base = t.departamental ? toks(t.depNombre)
      : (t.esBogota ? ['BOGOTA'] : toks(t.munLimpio)).concat(t.corp === 'jal' && t.loc ? toks(t.loc) : []);
    return base.filter(Boolean);
  }

  const INSTITUCIONAL = ['ALCALD', 'CONCEJO', 'CONCEJAL', 'GOBERN', 'ASAMBLEA', 'DIPUTAD', 'DISTRIT', 'SECRETAR', 'EDIL', ' JAL', 'PLAN DE DESARROLLO',
    'PRESUPUESTO', 'CONTRAT', 'LICITA', 'PERSONER', 'CONTRALOR', 'OBRA', 'VIA ', 'VIAS ', 'TRANSMILENIO', 'METRO', 'ACUEDUCTO', 'HOSPITAL',
    'COLEGIO', 'SEGURIDAD', 'HOMICID', 'HURTO', 'PROTESTA', 'PARO', 'ELECCI', 'CANDIDAT', 'CAMPAÑA', 'CAMPANA', 'PARTIDO '];
  const RUIDO_TITULAR = /\b(CLIMA|LOTER|HOROSCOP|CORTES? DE LUZ|PICO Y PLACA|SORTEO|BALOTO|VACANTES|PRONOSTICO|TEMPERATURA|CHANCE|MILLONARIOS VS|VS MILLONARIOS)\b/;
  const CIUDADES_GRANDES = new Set(['MEDELLIN', 'CALI', 'BARRANQUILLA', 'CARTAGENA']);

  /* Cuánto le importa el titular a ESTE territorio. 0 = no cuenta.
     En Bogotá, Medellín o Cali el nombre de la ciudad aparece en cualquier cosa
     —el clima, una vacante, un partido—, así que ahí se exige la localidad o un
     actor institucional; en un municipio pequeño basta el nombre. */
  function puntajeLocal(titulo, t, locales, medio = '') {
    const n = ' ' + norm(titulo) + ' ';
    if (RUIDO_TITULAR.test(n)) return 0;
    if (!locales.some(x => n.includes(x))) return 0;
    if (!esDeLaZona(n, t, medio)) return 0;
    let p = 0;
    if (t.corp === 'jal' && t.loc && toks(t.loc).some(x => n.includes(x))) p += 3;
    if (INSTITUCIONAL.some(k => n.includes(k))) p += 2;
    if (locales.some(x => n.includes(x))) p += 1;
    const grande = t.esBogota || CIUDADES_GRANDES.has(norm(t.munLimpio));
    return (p >= 2 || !grande) ? p : 0;
  }
  /* Un titular «lo nombra» si trae nombre + apellido (o los dos apellidos). */
  function terminosPersona(v = SESION.vinculo) {
    return [nombreCandidatura(v), nombrePublico(v)].map(n => toks(n, 3)).filter(tk => tk.length >= 2);
  }
  function mencionaPersona(titulo, personas) {
    const n = norm(titulo);
    return personas.some(tk => tk.filter(x => n.includes(x)).length >= 2);
  }

  /* ── Tradicionales y alternativos ──────────────────────────────────────────
     Google News no dice qué clase de medio es cada uno; lo decidimos por
     nombre, con dos listas curadas a mano. Lo que no está en ninguna es
     «otro» y NO se descarta: la prensa regional pequeña —que es justo la que
     importa en un municipio— casi nunca está en una lista nacional. */
  const MEDIOS_TRADICIONALES = ['EL TIEMPO', 'EL ESPECTADOR', 'SEMANA', 'CARACOL', 'RCN', 'BLU RADIO', 'LA FM', 'W RADIO', 'PORTAFOLIO', 'LA REPUBLICA',
    'EL COLOMBIANO', 'EL PAIS', 'EL HERALDO', 'EL UNIVERSAL', 'VANGUARDIA', 'LA OPINION', 'EL NUEVO SIGLO', 'EL NUEVO DIA', 'LA PATRIA', 'EL PILON',
    'DIARIO DEL MAGDALENA', 'DIARIO DEL HUILA', 'DIARIO DEL SUR', 'LA CRONICA', 'EL MERIDIANO', 'DIARIO OCCIDENTE', 'EL DIARIO', 'Q HUBO', 'QHUBO', 'ADN',
    'CITY TV', 'CITYTV', 'CANAL 1', 'CANAL UNO', 'TELEANTIOQUIA', 'TELECARIBE', 'TELEPACIFICO', 'TELEMEDELLIN', 'CANAL CAPITAL', 'EXTRA', 'EL INFORMADOR',
    'LA NACION', 'EL PERIODICO', 'CRONICA DEL QUINDIO', 'TELECAFE', 'DINERO', 'VALORA ANALITIK', 'NOTICIAS UNO', 'RED MAS', 'CM&', 'CMI'];
  const MEDIOS_ALTERNATIVOS = ['LA SILLA VACIA', 'LAS2ORILLAS', 'LAS 2 ORILLAS', 'CUESTION PUBLICA', 'VORAGINE', 'CEROSETENTA', '070', 'MUTANTE', 'PARES',
    'PAZ Y RECONCILIACION', 'RUTAS DEL CONFLICTO', 'COLOMBIACHECK', 'COLOMBIA CHECK', 'LA LIGA CONTRA EL SILENCIO', 'RAZON PUBLICA', 'KIENYKE', 'PULZO',
    'INFOBAE', 'VERDAD ABIERTA', 'CONSONANTE', 'BAUDO', 'MANIFIESTA', 'VOLCANICAS', 'LA COLA DE RATA', 'HACEMOS MEMORIA', 'PERIFERIA', 'DE LA URBE',
    'MINUTO30', 'MINUTO 30', 'CONFIDENCIAL COLOMBIA', 'CONTAGIO RADIO', 'PACIFISTA', 'EL UNICORNIO', 'CAMBIO', 'LOS DANIELES', 'AGENDA PROPIA',
    'EL CUARTO MOSQUETERO', 'LA NUEVA PRENSA', 'PUBLIMETRO', 'CANAL TRECE', 'ALPONIENTE', 'AL PONIENTE', 'LA ORIGINAL', 'ANALISIS URBANO', 'EL QUINDIANO', 'LA CUYABRA'];
  function tipoMedio(medio) {
    /* Google News trae unos por nombre («La República») y otros por dominio
       («LaRepublica.co»): se compara también sin espacios. */
    const n = norm(medio); if (!n) return 'otro';
    const pegado = n.replace(/ /g, ''), calza = m => n.includes(norm(m)) || pegado.includes(norm(m).replace(/ /g, ''));
    if (MEDIOS_ALTERNATIVOS.some(calza)) return 'alternativo';
    if (MEDIOS_TRADICIONALES.some(calza)) return 'tradicional';
    return 'otro';
  }
  /* Cómo se llama la escala del territorio en la boca del candidato: la JAL
     habla de su localidad (o comuna), el concejo de su ciudad, la asamblea de
     su región. Es la etiqueta de la pregunta «Noticias de mi …». */
  function escalaLabel(t) {
    if (t.corp === 'jal') return t.esBogota ? 'localidad' : 'comuna';
    if (t.corp === 'concejo') return 'ciudad o municipio';
    if (t.corp === 'alcaldia') return 'municipio o ciudad';
    if (t.departamental) return 'región';
    return 'territorio';
  }

  function pintarNav(pagina) {
    const nav = $('navAuth'); if (!nav) return;
    const next = encodeURIComponent(pagina);
    if (!SESION.token || !SESION.user) {
      nav.innerHTML = `<a class="nav-login" href="login.html?next=${next}">Iniciar sesión</a><a class="nav-register" href="register.html?next=${next}">Registrarse</a>`;
      return;
    }
    /* El «← CRM» ya está a la izquierda de la barra: acá solo el plan y el perfil. */
    nav.innerHTML = `<span class="nav-plan${SESION.acceso ? ' ok' : ''}">${SESION.acceso ? 'Candidato 360' : esc(SESION.user.plan || 'free')}</span>${window.C360Cand && (SESION.acceso || C360Cand.lista.length) ? C360Cand.selector() : ''}<a class="nav-login" href="dashboard.html">Mi perfil</a>`;
  }

  /* Un panel sin vínculo no tiene de quién hablar. En vez de una página vacía,
     se dice qué falta y se manda al sitio donde se resuelve. */
  function muro(motivo, accion) {
    const caja = $('panelMuro'); if (!caja) return;
    caja.innerHTML = `<div class="c360-vitrina"><p>${motivo}</p>${accion}</div>`;
    caja.classList.remove('hidden');
    $('panelCuerpo')?.classList.add('hidden');
  }

  /* Quién administra lo decide el worker (`fuente:'admin'` de /c360/me, o el
     `isAdmin` de /auth/me en la caché). Sin correos en este archivo público. */
  function esAdmin() { return SESION.fuente === 'admin' || SESION.user?.isAdmin === true; }
  /* Desata la cuenta de la candidatura actual con la ruta de soporte que ya
     existe. Deja copia 400 días del lado del worker. Solo administración. */
  async function soltarVinculo() {
    if (!esAdmin() || !SESION.user?.email) return;
    if (!confirm(`¿Soltar la candidatura ${nombreCandidatura()} de esta cuenta? Queda copia en soporte.`)) return;
    const r = await api(`/c360/admin/vinculo?email=${encodeURIComponent(SESION.user.email)}&motivo=${encodeURIComponent('pruebas: cuenta de administración')}`, { method: 'DELETE' });
    if (!r.ok) { alert(`No se pudo soltar: ${r.data?.error || r.status}`); return; }
    location.reload();
  }
  /* ── Modo pruebas ────────────────────────────────────────────────────────
     La cuenta de administración no escribe vínculos en el worker: la
     candidatura que abre en candidato-360.html vive en sessionStorage de la
     pestaña (`c360-vinculo-pruebas`, la misma llave de allá). Sin leerla acá,
     los paneles decían «su cuenta no tiene candidatura» justo a quien está
     probando el producto. Manda sobre el vínculo real de la cuenta, igual que
     en el CRM; lo que se guarda (ideas, preferencias, cuentas) vuelve a esa
     copia, no al servidor. */
  const VINCULO_LOCAL_KEY = 'c360-vinculo-pruebas' + (window.C360Cand?.sufijo() || '');
  /* ⚠️ Manda la copia de localStorage, no la de la pestaña (sep-29-2026). Cada
     apertura escribe en las dos, así que la de localStorage es SIEMPRE la más
     reciente; la de sessionStorage puede ser vieja. Con la pestaña primero,
     Nury creó su candidatura nueva a la Alcaldía de Cartagena y el panel de
     arquetipos —abierto en una pestaña donde antes se probó a Fabio
     Aristizábal— le seguía mostrando Medellín. Costo aceptado: quien pruebe
     dos candidaturas a la vez en dos pestañas ve en los paneles la última. */
  function leerVinculoLocal() {
    try { const v = JSON.parse(localStorage.getItem(VINCULO_LOCAL_KEY) || sessionStorage.getItem(VINCULO_LOCAL_KEY) || 'null'); return v && v.local && v.tipo ? v : null; } catch { return null; }
  }
  function persistirVinculoLocal() {
    if (!SESION.vinculo?.local) return;
    try { const j = JSON.stringify(SESION.vinculo); sessionStorage.setItem(VINCULO_LOCAL_KEY, j); localStorage.setItem(VINCULO_LOCAL_KEY, j); } catch {}
  }
  /* La ruta «misma corporación» guarda la campaña SIN territorio: se deriva del
     historial (territorioDe). Los paneles que leen campana.departamento o
     campana.municipio directo —el del electorado, sexo y edad— quedaban en «la
     campaña no tiene territorio definido» (oct-19-2026, concejal de Bogotá con
     la misma corporación). Se completa aquí, una vez, para todos los paneles. */
  function completarCampana(v) {
    if (!v) return;
    const c = v.campana = v.campana || {};
    const t = territorioDe(v);
    if (!c.corp && t.corp) c.corp = t.corp;
    if (!c.departamentoNombre && t.depNombre) c.departamentoNombre = t.depNombre;
    if (!c.municipio && !t.departamental && t.mun) c.municipio = t.esBogota ? 'BOGOTÁ, D.C.' : t.mun;
    if (!c.localidad && t.loc) c.localidad = t.loc;
    if (!c.departamento) {
      if (t.esBogota) c.departamento = '16';
      else {
        /* El departamento electoral va en el slug territorial (CONC2023-16-…);
           se toma el de la candidatura más reciente. */
        const deps = (v.candidato?.slugs || []).map(s => { const m = String(s).match(/^(?:ASAM|GOB|ALC|JAL|CONC)(\d{4})-(\d+)-/); return m ? [Number(m[1]), m[2]] : null; }).filter(Boolean).sort((x, y) => y[0] - x[0]);
        if (deps.length) c.departamento = String(deps[0][1]).padStart(2, '0');
      }
    }
  }

  async function arrancar(pagina) {
    try { SESION.token = localStorage.getItem('rr-token') || null; SESION.user = JSON.parse(localStorage.getItem('rr-user') || 'null'); } catch {}
    if (SESION.token) {
      try {
        const r = await api('/c360/me');
        if (r.status === 401) { localStorage.removeItem('rr-token'); localStorage.removeItem('rr-user'); SESION.token = null; SESION.user = null; }
        else if (r.ok) {
          SESION.acceso = !!r.data.acceso; SESION.fuente = r.data.fuente || 'ninguno'; SESION.expiraEn = r.data.expiraEn || null;
          SESION.modulos = r.data.modulos; SESION.vinculo = r.data.vinculo || null; window.C360Cand?.recibir(r.data);
          if (r.data.soporte) SESION.soporte = r.data.soporte;
          if (r.data.email) SESION.user = Object.assign({}, SESION.user || {}, { email: r.data.email, plan: r.data.plan });
        } else SESION.error = r.data?.error || `HTTP ${r.status}`;
      } catch (e) { SESION.error = String(e); }
    }
    if (SESION.token && esAdmin()) { const local = leerVinculoLocal(); if (local) SESION.vinculo = local; }
    pintarNav(pagina);
    // Solo el editor de aliados admite un borrador sin acceso activo.
    if (pagina === 'candidato-360-endoso.html' && !SESION.acceso) {
      let borrador;
      try {
        const dato=JSON.parse(localStorage.getItem('c360-pendiente'+(window.C360Cand?.sufijo()||''))||'null');
        if (dato?.campana && ['nuevo','historial'].includes(dato.tipo) && Date.now()-dato.ts<30*864e5) borrador=dato;
      } catch {}
      SESION.vinculo=borrador||SESION.vinculo;
      if (!SESION.vinculo) {
        muro('Primero elige el territorio de tu campaña.', '<a class="wall-btn primary" href="candidato-360.html">Crear mi candidatura</a>');
        return false;
      }
      const cab=$('panelCandidatura');
      if(cab) cab.textContent='Vista previa · '+(territorio().texto||'Tu campaña');
      return true;
    }
    const next = encodeURIComponent(pagina);
    if (!SESION.token) return muro('Este panel trabaja sobre <b>tu</b> candidatura, así que primero hay que saber quién eres.', `<a class="wall-btn primary" href="login.html?next=${next}">Iniciar sesión</a><a class="wall-btn" href="register.html?next=${next}">Crear cuenta</a>`), false;
    /* Prueba o cortesía vencida: su propio mensaje, con la fecha. */
    const vence = SESION.fuente === 'vencido' && SESION.expiraEn ? new Date(SESION.expiraEn) : null;
    if (!SESION.acceso && vence && !isNaN(vence)) return muro(`Tu acceso de prueba a Candidato 360 terminó el ${vence.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}. Tu candidatura y lo que configuraste se conservan.`, `<a class="wall-btn primary" href="candidato-360.html?comprar=1">Ver los planes</a>`), false;
    if (!SESION.acceso) return muro('Tu cuenta todavía no tiene acceso a Candidato 360.', `<a class="wall-btn primary" href="candidato-360.html?comprar=1">Ver qué incluye</a>`), false;
    completarCampana(SESION.vinculo);
    if (!SESION.vinculo) return muro('Tu cuenta todavía no tiene una candidatura abierta: los paneles se arman sobre tu territorio y tu nombre.', `<a class="wall-btn primary" href="candidato-360.html?abrir=1">Abrir mi candidatura</a>`), false;
    const cab = $('panelCandidatura');
    if (cab) {
      const t = territorio();
      /* Los paneles leen el vínculo del SERVIDOR, así que el modo pruebas de
         candidato-360.html no los afecta: si la cuenta de administración quedó
         atada a una candidatura vieja, es la que se ve acá. Por eso el botón
         para soltarla vive también en esta cabecera. */
      cab.innerHTML = `<b>${esc(nombreCandidatura())}</b>${t.texto ? ` · ${esc(t.texto)}` : ''}` +
        (SESION.vinculo.local ? ' · modo pruebas: lo que configures queda en esta pestaña' : '') +
        (esAdmin() && !SESION.vinculo.local ? ` <button type="button" class="soltar-vinculo" onclick="C360Panel.soltarVinculo()">soltar</button>` : '');
    }
    return true;
  }

  async function guardarEscucha(datos) {
    if (SESION.vinculo?.local) {
      const e = Object.assign({}, SESION.vinculo.escucha || {});
      if (datos.ideas) e.ideas = datos.ideas;
      if (datos.preferencias) e.preferencias = datos.preferencias;
      if (datos.redes) e.redes = Object.assign({ validado: (datos.redes.perfiles || []).some(p => p.veredicto && p.veredicto !== 'sin_validar') }, datos.redes);
      SESION.vinculo.escucha = e; persistirVinculoLocal();
      return { status: 200, ok: true, data: { ok: true, vinculo: SESION.vinculo, local: true } };
    }
    const r = await api('/c360/escucha', { method: 'POST', body: JSON.stringify(datos) });
    if (r.ok && r.data?.vinculo) SESION.vinculo = r.data.vinculo;
    return r;
  }

  global.C360Panel = { SESION, api, caudal, arrancar, guardarEscucha, territorio, lugar, nombreCandidatura, nombrePublico, muro, $, esc, num,
    territorioDe, consultasTerritorio, zonaDe, consultasNacionales, agruparPorCobertura, terminosLocales, esAdmin, soltarVinculo, terminosPersona, puntajeLocal, mencionaPersona, oracion, norm, toks,
    tipoMedio, escalaLabel, completarCampana };
})(window);
