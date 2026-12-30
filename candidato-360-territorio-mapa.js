/* candidato-360-territorio-mapa.js — dónde se denuncia, en el mapa (panel 12)
   --------------------------------------------------------------------------
   Los mismos JSON públicos de la Policía que lee la tabla del panel:
     · Las nueve ciudades con mes a mes → por barrio y por localidad, comuna o
       UCG (ponal/ciudades-mes/{dane}.json).
     · Un departamento, o un municipio sin ese detalle → por municipio
       (ponal/municipios-tramo.json, tools/ponal/build_municipios_tramo.py).
   En un departamento, tocar una de las nueve ciudades deja verla por dentro.

   Reglas:
     · 2026 se lee hasta `compara` (un mes antes del corte): el último mes
       llega a medio llenar.
     · Dentro de una ciudad el cambio se mide en PESO (qué parte de lo ubicado
       cae en cada zona) y no en casos: en 2026 llegan muchos más hechos sin
       barrio y todas las zonas «bajarían».
     · Lo que el mapa no alcanza a ubicar se cuenta en el aviso, nunca se
       reparte. En Bogotá es más de la mitad de las denuncias de 2026.
     · El delito va amarrado a la tabla de arriba en los dos sentidos.

   API: C360TerMapa.montar(caja, { I, esc, delito, alCambiar })
        → { delito(id), listo }   (el objeto vuelve de una vez; `listo` es la
        promesa del primer pintado, que espera a que la persona llegue al mapa) */
(function (global) {
  'use strict';
  const S3 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output';
  const T = global.C360Territorio, { N, f1, fP, MESES } = T;
  const BASE_MIN = 10;   /* con menos casos un cambio no dice nada */
  const PRIMERAS = 5;    /* filas de la lista antes de «Ver los N» */
  const RAMPA = ['#dfe6fb', '#b3c2f3', '#7f97ea', '#4a68dd', '#1b3fd0'];
  const VACIO = '#efe3dc';
  /* Baja (verde) → parejo → sube (rojo). Cortes fijos: se comparan delitos. */
  const DIV = [[-.3, '#0f5f55', 'baja más de 30%'], [-.1, '#7dbcab', 'baja 10 a 30%'], [.1, '#e6dfd3', 'parecido'], [.3, '#e8a08f', 'sube 10 a 30%'], [Infinity, '#b8392b', 'sube más de 30%']];
  const PLURAL = { localidad: 'localidades', comuna: 'comunas', UCG: 'UCG' };
  /* El casco urbano de Bogotá (ya girado): con Sumapaz la ciudad sale diminuta. */
  const BOG_URBANA = [[4.5, -74.275], [4.745, -73.885]];
  /* La fuente trae estas localidades y comunas sin tilde. */
  const TILDES = { Usaquen: 'Usaquén', Fontibon: 'Fontibón', Engativa: 'Engativá', 'San Cristobal': 'San Cristóbal', 'Los Martires': 'Los Mártires', 'Ciudad Bolivar': 'Ciudad Bolívar', Candelaria: 'La Candelaria', 'El Jardin': 'El Jardín', 'El Rocio': 'El Rocío', 'Norte - Centro Historico': 'Norte - Centro Histórico', 'Comuna Garcia Rovira': 'Comuna García Rovira', 'Comuna san José': 'Comuna San José', 'Comuna la Macarena': 'Comuna La Macarena' };
  /* La Policía escribe «Ciudad Salitre Ii» y «Villa De Leyva»; la cartografía, «MEDELLÍN». */
  const bonito = n => {
    let s = String(n || '').trim();
    if (s && s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, m => m.toUpperCase());
    return s.replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii)\b/g, x => x.toUpperCase()).replace(/ (De|Del|La|Las|Los|El|Y)(?= )/g, (x, p, i, t) => /^(De|Del|Y)$/.test(p) || / (De|Del)$/.test(t.slice(0, i)) ? x.toLowerCase() : x);
  };
  const GEO_DEPTO = e => `${S3}/mapas-2026/Departamentos-mps/${e}.json`;
  const cache = {};
  const j = url => cache[url] || (cache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).catch(e => { delete cache[url]; throw e; }));
  const suma = (a, i, k) => { let s = 0; for (let x = i; x < k; x++) s += a?.[x] || 0; return s; };

  /* Bogotá va girada 90°, como en el resto del proyecto. */
  function rotar(g) {
    const f = c => Array.isArray(c[0]) ? c.map(f) : [-74.08 - (c[1] - 4.65), 4.65 + (c[0] + 74.08)];
    return { ...g, features: g.features.map(x => ({ ...x, geometry: x.geometry && { ...x.geometry, coordinates: f(x.geometry.coordinates) } })) };
  }
  const girada = {};
  const geo = async (url, rot) => { const g = await j(url); return rot ? (girada[url] || (girada[url] = rotar(g))) : g; };
  /* Cinco grupos del mismo tamaño. */
  function cortes(v) { const s = [...v].sort((a, b) => a - b); return [.2, .4, .6, .8].map(q => s[Math.min(s.length - 1, Math.floor(q * s.length))]); }

  function marcoCiudad(cm, lay, comDe, base) {
    const Lf = global.L, v = cm.ventana, e = cm.encuadre;
    if (v) return Lf.latLngBounds([v[0], v[2]], [v[1], v[3]]);
    if (cm.rot) return Lf.latLngBounds(BOG_URBANA);
    if (Array.isArray(e)) { const b = Lf.latLngBounds([]); lay.eachLayer(l => { const c = comDe(l.feature); if (c && e.map(Number).includes(Number(c))) b.extend(l.getBounds()); }); if (b.isValid()) return b; }
    return base;
  }
  /* El alto sigue la forma del lugar: Bogotá es ancha y Cali es alta. */
  function ajustar(mapa, M, bounds) {
    const p = mapa.project(bounds.getNorthEast(), 10), q = mapa.project(bounds.getSouthWest(), 10);
    M.style.height = `${Math.round(Math.min(600, innerHeight * .75, Math.max(300, M.clientWidth * (q.y - p.y) / (p.x - q.x) + 20)))}px`;
    mapa.invalidateSize(false); mapa.fitBounds(bounds, { padding: [8, 8], animate: false });
  }

  /* El aviso sobre 2025, igual en el mapa y en la nota al pie. */
  function notaRevision(meta) {
    const e = meta?.extraccion_2025, ap = meta?.anio_parcial; if (!e || !ap) return '';
    const [a, m] = e.split('-').map(Number);
    return `<b>Las cifras de ${ap.anio - 1} están en revisión.</b> Es normal: muchas denuncias entran tarde y las entidades tardan en actualizarlas. Estas son las que hoy entrega la Policía, extraídas en ${MESES[m - 1]} de ${a}, y coinciden casi por completo con las que publica el Ministerio de Defensa. Quien las pida va a encontrar estas mismas. Ya solicitamos la extracción más reciente.`;
  }

  /* ── Datos por zona: {id, n, d} ─────────────────────────────────────
     d[delito] = { y25: 2025 entero, a: 2025 y b: 2026 en el mismo tramo } */
  function juntar(rec, fn) {
    const o = { d: {} };
    Object.entries(rec || {}).forEach(([id, s]) => { const [y25, a, b] = fn(s); o.d[id] = { y25, a, b }; });
    return o;
  }
  function escoger(z, del) {
    const l = del === 'todos' ? Object.values(z.d) : [z.d[del] || { y25: 0, a: 0, b: 0 }];
    return l.reduce((s, x) => ({ y25: s.y25 + x.y25, a: s.a + x.a, b: s.b + x.b }), { y25: 0, a: 0, b: 0 });
  }

  async function ambitoCiudad(dane, I, com) {
    /* La ciudad de la campaña ya la bajó el panel: no se pide dos veces. */
    const cm = (dane === I.munDane && I.cm) || await j(`${T.PONAL}/ciudades-mes/${dane}.json?v=${encodeURIComponent(I.meta.v)}`);
    const M = cm.meses, fin = cm.compara ? M.indexOf(cm.compara) + 1 : M.length, a26 = I.meta.anio_parcial.anio;
    const iA = M.indexOf(`${a26}-01`), iB = M.indexOf(`${a26 - 1}-01`), n = fin - iA;
    const fn = s => [suma(s, iB, iB + 12), suma(s, iB, iB + n), suma(s, iA, fin)];
    const nombreCom = c => { const x = cm.com_nom[c] || ''; return TILDES[x] || x; };
    const comunas = Object.entries(cm.comunas).map(([k, r]) => ({ id: k, n: nombreCom(k) || k, ...juntar(r, fn) }));
    /* Varios nombres de la denuncia caen en un polígono: se suman. */
    const porP = {}, fuera = [];
    cm.barrios.forEach(([nom, p, c, r]) => {
      const x = { n: bonito(nom), com: c == null ? '' : String(c), ...juntar(r, fn) };
      if (p == null || p < 0) { fuera.push({ ...x, id: `f${fuera.length}`, fuera: true }); return; }
      const o = porP[p]; if (!o) { porP[p] = { ...x, id: String(p) }; return; }
      Object.entries(x.d).forEach(([id, v]) => { const w = o.d[id] || (o.d[id] = { y25: 0, a: 0, b: 0 }); w.y25 += v.y25; w.a += v.a; w.b += v.b; });
    });
    return {
      tipo: 'ciudad', dane, n: cm.n, cm, com, zonas: { comuna: comunas, barrio: Object.values(porP).concat(fuera) },
      ciudad: juntar(cm.ciudad, fn), pend: juntar(cm.pend, fn), delitos: cm.delitos,
      niveles: [['comuna', `Por ${cm.tipo}`], ['barrio', 'Por barrio']], nivel: com ? 'barrio' : 'comuna',
      tramo: `enero a ${MESES[Number(M[fin - 1].slice(5)) - 1]}`, nombreCom,
    };
  }
  async function ambitoDepto(dep, I, propio) {
    const [tr, muns, pob, idx] = await Promise.all([j(`${T.PONAL}/municipios-tramo.json?v=${encodeURIComponent(I.meta.v)}`), j(`${T.PONAL}/municipios.json`), j(`${T.PONAL}/poblacion.json`), j(`${T.PONAL}/ciudades-mes/index.json`)]);
    const a25 = tr.anios[0], i25 = muns.anios.indexOf(a25), ip = pob.anios.indexOf(a25), ciud = new Set(idx.ciudades.map(c => c.dane));
    const zonas = Object.entries(muns.muns).filter(([, m]) => m.dp === dep).map(([k, m]) => {
      const d = {}; Object.entries(m.d).forEach(([id, x]) => { const t = tr.muns[k]?.[id] || [0, 0]; d[id] = { y25: x.y[i25] || 0, a: t[0], b: t[1] }; });
      return { id: k, n: bonito(m.n), d, pob: pob.muns[k]?.p?.[ip] || null, dentro: ciud.has(k) };
    });
    return { tipo: 'depto', dep, propio, n: I.nomDep, zonas: { municipio: zonas }, delitos: I.meta.delitos.map(x => x.id), niveles: [['municipio', 'Por municipio']], nivel: 'municipio', tramo: `enero a ${MESES[tr.hasta_mes - 1]}` };
  }

  const PINTA = {
    ciudad: [['b', 'Casos de 2026'], ['y25', 'Casos de 2025'], ['cambio', 'Cambio']],
    depto: [['tasa', 'Por 100.000 habitantes'], ['b', 'Casos de 2026'], ['y25', 'Casos de 2025'], ['cambio', 'Cambio']],
  };

  function montar(caja, { I, esc, delito, alCambiar }) {
    const Lf = global.L;
    const lab = Object.fromEntries(I.meta.delitos.map(d => [d.id, d.label])), a26 = I.meta.anio_parcial.anio, a25 = a26 - 1;
    const enCiudad = I.r.nivel !== 'departamento' && !!I.seg?.mes;
    /* `del` es el delito pedido (el de la tabla); `dv`, el que de verdad se pinta. */
    let A = null, del = delito || 'hurto_personas', dv = del, pinta = enCiudad ? 'b' : 'tasa', sel = null, todos = false, tok = 0, armado = false;
    let mapa = null, capa = null, borde = null, previa = null, bounds = null, pintado = '', ids = new Map(), V = { por: {}, color: () => VACIO, local: false };
    const uid = id => caja.querySelector(`#${id}`);
    caja.innerHTML = `<span class="panel-num">02 · En el mapa · Policía Nacional</span><h3 id="tmTit">Dónde se denuncia.</h3><p id="tmCopy">Leyendo el mapa…</p>
      <div class="tm-ctl"><label for="tmDel">Delito</label><select id="tmDel"></select></div>
      <div class="tb-barra" id="tmNiv" role="group" aria-label="Escala"></div>
      <div class="tb-ind" id="tmPin" role="group" aria-label="Qué pinta"></div>
      <div class="tb-dos"><div class="te-graf"><h4 id="tmMapaTit"></h4><p id="tmMapaSub"></p><div class="tm-mapa" id="tmMapa"></div><div class="tb-ley" id="tmLey"></div></div>
      <div><div class="tb-ficha" id="tmFicha" aria-live="polite"></div><h4 class="tb-h" id="tmListaTit"></h4><ol class="tb-lista" id="tmLista"></ol><button type="button" class="te-copiar" id="tmMas" hidden></button></div></div>
      <div class="te-aviso" id="tmFalta" hidden></div><div class="te-aviso">${notaRevision(I.meta)}</div>`;

    const unidad = () => A.tipo === 'depto' ? 'municipio' : A.nivel === 'barrio' ? 'barrio' : A.cm.tipo;
    const una = u => u === 'municipio' || u === 'barrio' ? 'un' : 'una';
    /* Las zonas del nivel, con el valor de lo que se pinta. */
    function filas() {
      const L = A.zonas[A.nivel].map(z => ({ ...z, c: escoger(z, dv) }));
      const tA = L.reduce((s, z) => s + z.c.a, 0), tB = L.reduce((s, z) => s + z.c.b, 0);
      L.forEach(z => {
        z.wA = tA ? z.c.a / tA : 0; z.wB = tB ? z.c.b / tB : 0;
        z.tasa = z.pob ? z.c.y25 / z.pob * 1e5 : null;
        z.cambio = z.c.a < BASE_MIN ? null : A.tipo === 'depto' ? (z.c.b - z.c.a) / z.c.a : z.wB / z.wA - 1;
        z.v = pinta === 'tasa' ? z.tasa : pinta === 'cambio' ? z.cambio : z.c[pinta];
      });
      return L;
    }
    const signo = x => x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${fP(x)}`;
    const fmt = v => v == null ? '—' : pinta === 'cambio' ? signo(v) : pinta === 'tasa' ? f1(v) : N(v);
    const divC = v => DIV.find(([t]) => v <= t)[1];

    function ficha(L) {
      const z = sel && L.find(x => x.id === sel);
      if (!z) { uid('tmFicha').innerHTML = `<p>Toca ${una(unidad())} ${esc(unidad())} en el mapa o en la lista.</p>`; return; }
      const top = Object.entries(z.d).filter(([, x]) => x.b).sort((p, q) => q[1].b - p[1].b).slice(0, 3);
      const dt = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
      const sub = A.nivel === 'barrio' ? `${esc(A.nombreCom(z.com)) || `sin ${esc(A.cm.tipo)}`}${z.fuera ? ' · no está en el dibujo' : ''}` : z.pob ? `${N(z.pob)} habitantes en ${a25}` : '';
      uid('tmFicha').innerHTML = `<b>${esc(z.n)}</b><span>${sub}</span><dl>` +
        dt(`Casos en ${a25}`, N(z.c.y25)) + dt(`De ${esc(A.tramo)} de ${a25}`, N(z.c.a)) + dt(`De ${esc(A.tramo)} de ${a26}`, N(z.c.b)) +
        (A.tipo === 'depto' ? dt('Cambio', signo(z.cambio)) + dt(`Por 100.000 hab. <small>${a25}</small>`, z.tasa == null ? '—' : f1(z.tasa))
          : dt(`Peso en la ciudad <small>${a25}</small>`, `${f1(z.wA * 100)}%`) + dt(`Peso en la ciudad <small>${a26}</small>`, `${f1(z.wB * 100)}%`)) + '</dl>' +
        (top.length ? `<span style="margin-top:8px">Lo más denunciado en ${a26}: ${top.map(([id, x]) => `${esc((lab[id] || id).toLowerCase())} (${N(x.b)})`).join(', ')}.</span>` : '') +
        (z.dentro ? `<button type="button" class="te-copiar" data-dentro="${z.id}">Ver ${esc(z.n)} por dentro</button>` : '');
    }

    /* El dibujo se arma una vez por escala; después solo cambia de color. */
    const estilo = f => {
      const id = ids.get(f), z = V.por[id], on = id === sel, mio = A.propio && id === A.propio, ajeno = V.local && z?.com !== String(A.com);
      return { color: on || mio ? '#0d1017' : '#fff', weight: on ? 2.6 : mio ? 2.4 : A.nivel === 'barrio' ? .4 : .9, fillColor: ajeno ? VACIO : V.color(z), fillOpacity: ajeno ? .5 : .95 };
    };
    const globo = f => {
      const id = ids.get(f), z = V.por[id];
      const nom = z?.n || (A.tipo === 'depto' ? bonito(f.properties.mpio_cnmbr) : A.nivel === 'barrio' ? bonito(f.properties[A.cm.geo.bar_campo]) : A.nombreCom(id)) || '';
      const val = !z ? (A.tipo === 'depto' ? 'sin denuncias registradas' : 'sin denuncias ubicadas') : z.v == null ? (pinta === 'cambio' ? 'pocos casos para comparar' : 'sin dato') : fmt(z.v);
      return `<b>${esc(nom)}</b> · ${val}`;
    };

    async function pintar() {
      const t = ++tok;
      const O = A.delitos.filter(d => lab[d]);
      dv = del !== 'todos' && !O.includes(del) ? 'todos' : del;
      /* Los botones se vuelven a escribir: quien navega con teclado no pierde el sitio. */
      const f = document.activeElement, foco = f && caja.contains(f) ? (f.dataset.nivel ? `[data-nivel="${f.dataset.nivel}"]` : f.dataset.pinta ? `[data-pinta="${f.dataset.pinta}"]` : f.dataset.id ? `#tmLista [data-id="${f.dataset.id}"]` : '') : '';
      uid('tmDel').innerHTML = `<option value="todos">Todos los delitos</option>` + O.map(d => `<option value="${d}">${esc(lab[d])}</option>`).join(''); uid('tmDel').value = dv;
      if (!PINTA[A.tipo].some(([k]) => k === pinta)) pinta = 'b';
      uid('tmNiv').innerHTML = (A.volver ? `<button type="button" data-volver="1">Volver a ${esc(A.volver.n)}</button>` : '') + (A.niveles.length > 1 ? A.niveles.map(([k, x]) => `<button type="button" data-nivel="${k}" aria-pressed="${k === A.nivel}">${esc(x)}</button>`).join('') : '');
      uid('tmPin').innerHTML = PINTA[A.tipo].map(([k, x]) => `<button type="button" data-pinta="${k}" aria-pressed="${k === pinta}">${x}</button>`).join('');
      const u = unidad(), us = PLURAL[u] || `${u}s`, nom = dv === 'todos' ? 'Todos los delitos' : lab[dv], local = !!A.com && A.nivel === 'barrio';
      const lugar = local ? A.nombreCom(A.com) : A.n;
      uid('tmTit').textContent = `Dónde se denuncia en ${A.com ? A.nombreCom(A.com) : A.n}.`;
      uid('tmCopy').innerHTML = (A.tipo === 'depto'
        ? (A.propio ? `Todavía no tenemos el mapa por barrio de ${esc(I.nomMun)}. Aquí está tu municipio, con borde oscuro, al lado de los demás de ${esc(A.n)}.` : `Cada municipio de ${esc(A.n)}, con los delitos que se denuncian ante la Policía.`)
        : `Los delitos que la Policía ubica en cada ${esc(A.cm.tipo)} y en cada barrio de ${esc(A.n)}.${A.com ? ` El borde oscuro es ${esc(A.nombreCom(A.com))}.` : ''}`)
        + (dv !== del ? ` <b>La Policía no ubica ${esc((lab[del] || del).toLowerCase())} por barrio en ${esc(A.n)}</b>: aquí van todos los delitos.` : '');
      const L = filas(), visibles = local ? L.filter(z => z.com === String(A.com)) : L, por = Object.fromEntries(L.map(z => [z.id, z]));
      const esCambio = pinta === 'cambio', vals = visibles.filter(z => z.v > 0 && !z.fuera).map(z => z.v), C = cortes(vals.length ? vals : [0]);
      const color = z => z?.v == null ? VACIO : esCambio ? divC(z.v) : z.v > 0 ? RAMPA[C.reduce((k, c) => k + (z.v > c ? 1 : 0), 0)] : VACIO;
      V = { por, color, local };
      uid('tmMapaTit').textContent = `${nom} · ${PINTA[A.tipo].find(([k]) => k === pinta)[1]}`;
      uid('tmMapaSub').textContent = pinta === 'tasa' ? `Denuncias de ${a25} por cada 100.000 habitantes. En un municipio pequeño, pocos casos suben mucho la tasa.`
        : pinta === 'b' ? `Denuncias de ${A.tramo} de ${a26}.` : pinta === 'y25' ? `Denuncias de todo ${a25}.`
        : A.tipo === 'depto' ? `Denuncias de ${A.tramo} de ${a26} contra el mismo tramo de ${a25}. Sin color, menos de ${BASE_MIN} casos.`
        : `Cuánto cambió la parte de la ciudad que cae en cada ${u}, de ${A.tramo} de ${a25} a ${a26}. Sin color, menos de ${BASE_MIN} casos.`;
      uid('tmLey').innerHTML = esCambio ? DIV.map(([, c, x]) => `<i style="background:${c}"></i><span>${x}</span>`).join('')
        : vals.length ? `<span>${fmt(Math.min(...vals))}</span>${RAMPA.map(c => `<i style="background:${c}"></i>`).join('')}<span>${fmt(Math.max(...vals))}</span>` : '<span>Sin casos ubicados.</span>';
      /* La lista: lo que más pesa primero. */
      const R = visibles.filter(z => z.v != null && (esCambio || z.v > 0)).sort((p, q) => q.v - p.v), max = Math.max(1e-9, ...R.map(z => Math.abs(z.v))), ver = todos ? R : R.slice(0, PRIMERAS);
      uid('tmListaTit').textContent = `${us[0].toUpperCase() + us.slice(1)} de ${lugar}, ${esCambio ? 'de lo que más sube a lo que más baja' : 'de más a menos'}`;
      uid('tmLista').innerHTML = ver.map(z => `<li><button type="button" data-id="${z.id}" class="${z.id === sel ? 'sel' : ''}"><span>${esc(z.n)}${A.nivel === 'barrio' && !local ? ` <small>${esc(A.nombreCom(z.com))}</small>` : ''}</span><i><b style="width:${Math.max(2, Math.abs(z.v) / max * 100).toFixed(1)}%;background:${esCambio ? divC(z.v) : '#1b3fd0'}"></b></i><em>${fmt(z.v)}</em></button></li>`).join('') || '<li>Sin casos en este periodo.</li>';
      uid('tmLista').classList.toggle('todas', todos); uid('tmMas').hidden = R.length <= PRIMERAS; uid('tmMas').textContent = todos ? `Ver solo los primeros ${PRIMERAS}` : `Ver los ${N(R.length)}`;
      ficha(L);
      if (foco) caja.querySelector(foco)?.focus({ preventScroll: true });
      /* Lo que el mapa no alcanza a ubicar: sin barrio asignado, o con un barrio
         que no casa con el dibujo (o con ninguna comuna). Se dice con la cuenta. */
      const F = uid('tmFalta');
      if (A.tipo === 'ciudad') {
        const c = escoger(A.ciudad, dv), p = escoger(A.pend, dv), q25 = c.a ? p.a / c.a : 0, q26 = c.b ? p.b / c.b : 0;
        const enMapa = L.reduce((s, z) => s + (z.fuera ? 0 : z.c.b), 0), resto = Math.max(0, c.b - enMapa - p.b), pc = x => `${f1(c.b ? x / c.b * 100 : 0)}%`;
        F.hidden = !c.b || enMapa >= c.b;
        F.innerHTML = `<b>Lo que no está en el mapa.</b> De ${N(c.b)} denuncias de ${esc(A.tramo)} de ${a26} en ${esc(A.n)}, el mapa ubica ${N(enMapa)} (${pc(enMapa)}).` +
          (p.b ? ` ${N(p.b)} (${pc(p.b)}) todavía no tienen barrio asignado; en el mismo tramo de ${a25} eran ${f1(q25 * 100)}%. Una parte se completa en las entregas siguientes.` : '') +
          (resto ? ` ${p.b ? 'Otras' : ''} ${N(resto)} traen un barrio ${A.nivel === 'barrio' ? 'cuyo nombre no coincide con el dibujo: están en la lista, no en el mapa' : `que no se puede asignar a ${una(u)} ${esc(u)}`}.` : '') +
          (q26 - q25 > .05 ? ' Por eso el botón «Cambio» compara qué parte de lo ubicado cae en cada zona, y no el número de casos.' : '');
      } else F.hidden = true;

      /* El mapa */
      const M = uid('tmMapa'), llave = `${A.dane || A.dep}-${A.nivel}`;
      if (!mapa) {
        /* En el teléfono un dedo mueve la página, no el mapa; con dos se acerca. */
        mapa = Lf.map(M, { attributionControl: false, scrollWheelZoom: false, zoomSnap: .25, dragging: !Lf.Browser.mobile }).setView([4.6, -74.1], 6);
        if (global.ResizeObserver) { let w = 0; new ResizeObserver(es => { const nw = Math.round(es[0].contentRect.width); if (nw && nw !== w) { w = nw; encuadrar(); } }).observe(M); }
      }
      try {
        if (pintado !== llave) {
          M.classList.add('cargando');
          let g, idDe, limite = null;
          if (A.tipo === 'depto') { g = await j(GEO_DEPTO(I.r.depElec)); idDe = f => f.properties.mpio_cdpmp; }
          else {
            const gc = await geo(A.cm.geo.com, A.cm.rot);
            if (A.nivel === 'comuna') { g = gc; idDe = (f, i) => String(A.cm.com_feat[i]); }
            if (A.com) limite = { ...gc, features: gc.features.filter((_, i) => String(A.cm.com_feat[i]) === String(A.com)) };
            if (A.nivel === 'barrio') {
              /* Los barrios de Bogotá pesan: mientras llegan se ve la ciudad por
                 localidades, ya encuadrada, y no un recuadro vacío. */
              if (t === tok && !previa) {
                if (capa) { capa.remove(); capa = null; } if (borde) { borde.remove(); borde = null; }
                previa = Lf.geoJSON(gc, { interactive: false, style: { color: '#fff', weight: .9, fillColor: VACIO, fillOpacity: .95 } }).addTo(mapa);
                if (limite) borde = Lf.geoJSON(limite, { interactive: false, style: { color: '#0d1017', weight: 2.2, fill: false } }).addTo(mapa);
                bounds = marco(V.local && borde ? borde.getBounds() : previa.getBounds(), previa, f => String(A.cm.com_feat[gc.features.indexOf(f)]));
                pintado = ''; encuadrar();
              }
              g = await geo(A.cm.geo.bar, A.cm.rot); idDe = (f, i) => String(i);
            }
          }
          if (previa && (t !== tok || g)) { previa.remove(); previa = null; }
          if (t !== tok) return;
          if (capa) capa.remove(); if (borde) { borde.remove(); borde = null; }
          ids = new Map(g.features.map((f, i) => [f, idDe(f, i)]));
          capa = Lf.geoJSON(g, { style: estilo, onEachFeature: (f, l) => {
            l.bindTooltip(() => globo(f), { sticky: true, className: 'tp' });
            l.on('click', () => { const id = ids.get(f); if (V.por[id]) { sel = id; pintar(); } });
          } }).addTo(mapa);
          if (limite) borde = Lf.geoJSON(limite, { interactive: false, style: { color: '#0d1017', weight: 2.2, fill: false } }).addTo(mapa);
          pintado = llave;
          bounds = marco(V.local && borde ? borde.getBounds() : capa.getBounds(), capa, f => { const id = ids.get(f); return A.nivel === 'comuna' ? id : V.por[id]?.com; });
          setTimeout(encuadrar, 0);
        } else capa.setStyle(estilo);
        M.classList.remove('cargando');
        /* El borde del municipio propio y el de la zona elegida, por encima de sus vecinos. */
        [A.propio, sel].forEach(x => x && capa.eachLayer(l => { if (ids.get(l.feature) === x) l.bringToFront(); }));
      } catch (e) { if (t === tok) { M.classList.remove('cargando'); uid('tmMapaSub').textContent = 'No pudimos cargar el mapa. La lista y la ficha sí están al día.'; console.warn('[territorio] mapa', e); } }
    }
    /* El encuadre de una ciudad: Sumapaz y los corregimientos la dejarían diminuta. */
    const marco = (base, lay, comDe) => V.local || A.tipo !== 'ciudad' ? base : marcoCiudad(A.cm, lay, comDe, base);
    function encuadrar() {
      if (mapa && bounds?.isValid()) ajustar(mapa, uid('tmMapa'), bounds);
    }

    caja.addEventListener('click', async ev => {
      const b = ev.target.closest('[data-nivel],[data-pinta],[data-id],[data-dentro],[data-volver],#tmMas'); if (!b || !armado) return;
      if (b.dataset.nivel) { if (A.nivel === b.dataset.nivel) return; A.nivel = b.dataset.nivel; sel = null; todos = false; }
      else if (b.dataset.pinta) { pinta = b.dataset.pinta; todos = false; }
      else if (b.dataset.dentro) {
        const antes = A; b.disabled = true;
        try { A = await ambitoCiudad(b.dataset.dentro, I, null); } catch (e) { b.disabled = false; b.textContent = 'No se pudo abrir. Inténtalo otra vez'; return; }
        antes.pinta = pinta; antes.sel = sel; A.volver = antes; sel = null; todos = false;
      }
      else if (b.dataset.volver) { A = A.volver; pinta = A.pinta || pinta; sel = A.sel || null; todos = false; }
      else if (b.id === 'tmMas') todos = !todos;
      else sel = b.dataset.id;
      pintar();
    });
    uid('tmDel').addEventListener('change', e => { del = e.target.value; alCambiar?.(del); pintar(); });

    const listo = (async () => {
      A = enCiudad ? await ambitoCiudad(I.munDane, I, I.com) : await ambitoDepto(I.depDane, I, I.r.nivel === 'departamento' ? null : I.munDane);
      caja.classList.remove('hidden');
      /* Quien abre por barrio (JAL) va a necesitar ese dibujo: se pide ya, mientras lee lo de arriba. */
      if (A.tipo === 'ciudad' && A.nivel === 'barrio') setTimeout(() => { geo(A.cm.geo.com, A.cm.rot).catch(() => {}); geo(A.cm.geo.bar, A.cm.rot).catch(() => {}); }, 1200);
      /* El mapa de barrios de Bogotá pesa: se baja cuando la persona llega a él. */
      if (global.IntersectionObserver) await new Promise(ok => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); ok(); } }, { rootMargin: '900px' }); o.observe(caja); });
      armado = true;
      await pintar();
    })();
    /* La tabla puede cambiar el delito antes de que el mapa exista: se guarda. */
    return { listo, delito: id => { if (id === del) return; del = id; if (armado) pintar(); } };
  }

  /* `util`: lo que comparte el mapa de empleo (candidato-360-territorio-empleo.js). */
  global.C360TerMapa = { montar, notaRevision, util: { geo, geoDepto: e => geo(GEO_DEPTO(e)), cortes, marco: marcoCiudad, ajustar, RAMPA, VACIO } };
})(window);
