/* candidato-360-territorio-barrios.js — el territorio por comuna y por barrio (panel 12)
   --------------------------------------------------------------------------
   Solo donde hay fuentes públicas a ese nivel. Hoy: Cartagena
   (tools/candidato-360/territorio/build_cartagena.py → candidato-360/territorio/13001.json).
   Sumar otra ciudad es una entrada en CIUDADES con el mismo formato.

   Cada indicador dice de qué año es y a qué nivel existe: el ICFES solo se
   publica por UCG; la seguridad por barrio va solo en 2025 (en 2026 la Policía
   dejó casi todo sin barrio). Un barrio sin dato va en gris, nunca en cero. */
(function (global) {
  'use strict';
  const LOCAL = new URLSearchParams(location.search).has('terrlocal');
  const S3 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/candidato-360/territorio';
  const CIUDADES = { '13001': LOCAL ? 'Bases%20de%20datos/candidato-360/territorio-cartagena/cartagena.json' : `${S3}/13001.json?v=20261222` };
  const RAMPA = ['#e3efe9', '#b5d8cc', '#7dbcab', '#3f9784', '#0f5f55'];
  const PLAN = 'Secretaría de Planeación de Cartagena';
  const IND = [
    { id: 'ipm', nom: 'Pobreza', tit: 'Pobreza multidimensional', suf: '%', dec: 1, anio: 2018, f: PLAN, que: 'de cada 100 personas, cuántas viven en hogares con varias carencias a la vez (educación, salud, trabajo, vivienda)', mal: true, ucg: 'promedio de sus barrios, ponderado por personas' },
    { id: 'dcn', nom: 'Falta de vivienda', tit: 'Hogares que necesitan una vivienda nueva', suf: '%', dec: 1, anio: 2018, f: PLAN, que: 'déficit cuantitativo: hogares cuya casa habría que reemplazar o que comparten techo con otro hogar', mal: true },
    { id: 'dcu', nom: 'Vivienda por mejorar', tit: 'Hogares con vivienda por mejorar', suf: '%', dec: 1, anio: 2018, f: PLAN, que: 'déficit cualitativo: la casa se puede arreglar, pero le faltan servicios, pisos, espacio o cocina adecuados', mal: true },
    { id: 'td', nom: 'Desempleo', tit: 'Desempleo por barrio', suf: '%', dec: 1, anio: 2018, f: PLAN, que: 'de cada 100 personas que trabajan o buscan trabajo, cuántas no lo tenían. No se compara con la tasa mensual del DANE de abajo: es otra medición', mal: true, ucg: 'promedio de sus barrios, ponderado por personas' },
    { id: 'epe', nom: 'Espacio público', tit: 'Espacio público por persona', suf: ' m²', dec: 1, anio: 2025, f: PLAN, que: 'metros cuadrados de parques, plazas y plazoletas por habitante', mal: false },
    { id: 'icf', nom: 'ICFES', tit: 'Puntaje promedio en la prueba Saber 11', suf: '', dec: 0, anio: 2024, f: PLAN, que: 'puntaje global de 0 a 500 de los colegios de la UCG. No se publica por barrio', mal: false, soloUcg: true },
    { id: 'sv', nom: 'Choques con víctimas', tit: 'Siniestros viales con heridos o muertos', suf: '', dec: 0, anio: 2025, f: 'Distrito de Cartagena, datos.gov.co', que: 'ubicados en el mapa por la coordenada del siniestro', mal: true, conteo: true },
    { id: 'hp', nom: 'Hurtos', tit: 'Hurtos a personas denunciados', suf: '', dec: 0, anio: 2025, f: 'Policía Nacional', que: 'los que la Policía ubica en un barrio', mal: true, conteo: true },
    { id: 'ho', nom: 'Homicidios', tit: 'Homicidios', suf: '', dec: 0, anio: 2025, f: 'Policía Nacional', que: 'los que la Policía ubica en un barrio', mal: true, conteo: true },
    { id: 'em', nom: 'Emergencias', tit: 'Familias atendidas por emergencias', suf: '', dec: 0, anio: 2026, f: 'Oficina de Gestión del Riesgo, datos.gov.co', que: 'inundaciones, mar de leva, incendios y techos levantados, de enero a octubre', mal: true, conteo: true },
  ];
  const cache = {};
  const hay = dane => !!CIUDADES[dane];
  function cargar(dane) { return cache[dane] || (cache[dane] = fetch(CIUDADES[dane]).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(e => { delete cache[dane]; throw e; })); }

  const fmt = (v, I) => v == null ? '—' : v.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: I.dec }) + I.suf;
  /* En un conteo, un barrio sin registro es cero hechos ubicados; en una tasa, es «sin dato». */
  const valor = (o, I) => o[I.id] != null ? o[I.id] : (I.conteo ? 0 : null);
  function cortes(vals) { const s = [...vals].sort((a, b) => a - b); return [.2, .4, .6, .8].map(q => s[Math.min(s.length - 1, Math.floor(q * s.length))]); }
  const tono = (v, C) => v == null ? null : C.reduce((k, c) => k + (v > c ? 1 : 0), 0);
  const ordena = (l, I) => l.filter(x => x.v != null).sort((a, b) => I.mal ? b.v - a.v : a.v - b.v);

  function frases(D) {
    const U = Object.entries(D.ucg).map(([k, o]) => ({ k, ...o })), B = D.barrios.filter(b => (b.pob || 0) >= 1500), out = [];
    const ext = (l, id) => { const s = l.filter(x => x[id] != null).sort((a, b) => b[id] - a[id]); return [s[0], s[s.length - 1]]; };
    const n1 = x => x.toLocaleString('es-CO', { maximumFractionDigits: 1 }), nom = b => b.n;
    const [a, z] = ext(B, 'ipm'); if (a && z) out.push(`En ${nom(a)}, ${n1(a.ipm)} de cada 100 personas viven en pobreza multidimensional; en ${nom(z)}, ${n1(z.ipm)} (2018, el dato por barrio más reciente).`);
    const [i1, i2] = ext(U, 'icf'); if (i1 && i2) out.push(`Un estudiante de la UCG ${i1.k} saca en promedio ${Math.round(i1.icf - i2.icf)} puntos más en el ICFES que uno de la UCG ${i2.k} (${Math.round(i1.icf)} contra ${Math.round(i2.icf)}, 2024).`);
    const [e1, e2] = ext(U, 'epe'); if (e1 && e2) out.push(`Quien vive en la UCG ${e2.k} tiene ${n1(e2.epe)} metros cuadrados de espacio público; en la UCG ${e1.k} son ${n1(e1.epe)} (2025).`);
    return out;
  }

  async function montar(caja, { dane, lugar, esc, frasesEn }) {
    if (!hay(dane)) return null;
    const D = await cargar(dane);
    let modo = 'barrio', ind = IND[0], sel = null, todos = false;
    const uNom = k => D.ucg[k]?.n || `UCG ${k}`;
    const [s, n, o, e] = D.ventana, W = 620, kx = Math.cos((s + n) / 2 * Math.PI / 180), H = Math.round(W * (n - s) / ((e - o) * kx));
    const X = x => (x - o) / (e - o) * W, Y = y => (n - y) / (n - s) * H;
    const d = D.geo.map(ps => ps.map(r => 'M' + r.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('L') + 'Z').join(''));
    const unidades = () => modo === 'ucg'
      ? Object.entries(D.ucg).map(([k, x]) => ({ id: k, n: uNom(k), v: valor(x, ind), o: x }))
      : D.barrios.map((b, i) => ({ id: String(i), n: b.n, u: b.u, v: valor(b, ind), o: b }));

    caja.innerHTML = `<span class="panel-num">01 · Por UCG y por barrio</span><h3>${esc(lugar)} no es una sola: mírala barrio por barrio.</h3>
      <p>Lo que las entidades publican a este nivel, con su año. Escoge un indicador y toca un barrio para ver su ficha completa.</p>
      <div class="tb-barra" role="group" aria-label="Nivel"><button type="button" data-modo="barrio">Por barrio</button><button type="button" data-modo="ucg">Por UCG</button></div>
      <div class="tb-ind" role="group" aria-label="Indicador">${IND.map(i => `<button type="button" data-ind="${i.id}">${i.nom} <small>${i.anio}</small></button>`).join('')}</div>
      <div class="tb-dos"><div class="te-graf"><h4 id="tbTit"></h4><p id="tbSub"></p><svg viewBox="0 0 ${W} ${H}" id="tbMapa" role="img" aria-label="Mapa de ${esc(lugar)}"></svg><div class="tb-ley" id="tbLey"></div></div>
      <div><div class="tb-ficha" id="tbFicha" aria-live="polite"></div><h4 class="tb-h" id="tbListaTit"></h4><ol class="tb-lista" id="tbLista"></ol><button type="button" class="te-copiar" id="tbMas"></button></div></div>
      <div class="te-aviso" id="tbAviso"></div>
      <div class="te-aviso"><b>Cartagena pasa de tres a cinco localidades.</b> El Concejo lo aprobó el 5 de diciembre de 2026 y el Distrito tiene seis meses para reglamentarlo. La ficha dice a cuál va cada UCG. Si te lanzas a una Junta Administradora Local, revisa el acuerdo antes de inscribirte: los demás paneles todavía usan las tres localidades de siempre.</div>`;
    const $ = id => caja.querySelector('#' + id);

    function ficha() {
      const x = sel && unidades().find(u => u.id === sel);
      if (!x) { $('tbFicha').innerHTML = `<p>Toca ${modo === 'ucg' ? 'una UCG' : 'un barrio'} en el mapa o en la lista.</p>`; return; }
      const u = modo === 'ucg' ? D.ucg[x.id] : D.ucg[x.u];
      const loc = u?.loc27 ? `localidad nueva: ${esc(D.localidades_2027[u.loc27])}` : 'zona rural e insular';
      $('tbFicha').innerHTML = `<b>${esc(x.n)}</b><span>${modo === 'ucg' ? '' : `${esc(uNom(x.u))} · `}${loc}${x.o.pob ? ` · ${x.o.pob.toLocaleString('es-CO')} personas (2018)` : ''}</span><dl>` +
        IND.filter(i => modo === 'ucg' || !i.soloUcg).map(i => `<div${i === ind ? ' class="on"' : ''}><dt>${i.nom} <small>${i.anio}</small></dt><dd>${fmt(valor(x.o, i), i)}</dd></div>`).join('') + '</dl>';
    }
    function pintar() {
      if (ind.soloUcg) modo = 'ucg';
      const L = unidades(), con = L.filter(x => x.v != null), C = cortes(con.map(x => x.v)), por = Object.fromEntries(L.map(x => [x.id, x]));
      caja.querySelectorAll('[data-modo]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.modo === modo); b.disabled = b.dataset.modo === 'barrio' && !!ind.soloUcg; });
      caja.querySelectorAll('[data-ind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ind === ind.id));
      $('tbTit').textContent = `${ind.tit} · ${ind.anio}`;
      $('tbSub').textContent = `${ind.que[0].toUpperCase() + ind.que.slice(1)}. Fuente: ${ind.f}.${modo === 'ucg' && ind.ucg ? ` Por UCG es el ${ind.ucg}.` : ''}`;
      $('tbMapa').innerHTML = D.barrios.map((b, i) => {
        const id = modo === 'ucg' ? String(b.u) : String(i), x = por[id], t = tono(x?.v, C);
        return `<path d="${d[i]}" data-id="${id}" class="${id === sel ? 'sel' : ''}" fill="${t == null ? '#e4e2dc' : RAMPA[t]}"><title>${esc(x.n)}: ${fmt(x.v, ind)}</title></path>`;
      }).join('');
      const lim = [Math.min(...con.map(x => x.v)), ...C, Math.max(...con.map(x => x.v))];
      $('tbLey').innerHTML = `<span>${fmt(lim[0], ind)}</span>${RAMPA.map(c => `<i style="background:${c}"></i>`).join('')}<span>${fmt(lim[5], ind)}</span>${con.length < L.length ? '<i style="background:#e4e2dc;margin-left:14px"></i><span>sin dato</span>' : ''}`;
      const R = ordena(modo === 'barrio' && !ind.conteo ? L.filter(x => (x.o.pob || 0) >= 500) : L, ind), max = Math.max(...R.map(x => x.v)) || 1, ver = todos ? R : R.slice(0, 12);
      $('tbListaTit').textContent = `${ind.mal ? 'De más a menos' : 'De menos a más'}${modo === 'barrio' && !ind.conteo ? ' · barrios de 500 personas o más' : ''}`;
      $('tbLista').innerHTML = ver.map(x => `<li><button type="button" data-id="${x.id}" class="${x.id === sel ? 'sel' : ''}"><span>${esc(x.n)}${modo === 'barrio' ? ` <small>UCG ${x.u}</small>` : ''}</span><i><b style="width:${Math.max(2, x.v / max * 100).toFixed(1)}%"></b></i><em>${fmt(x.v, ind)}</em></button></li>`).join('');
      $('tbMas').hidden = R.length <= 12; $('tbMas').textContent = todos ? 'Ver solo los primeros 12' : `Ver los ${R.length}`;
      const P = D.pendiente[ind.id], S = D.sin_ubicar;
      $('tbAviso').innerHTML = P ? `<b>Lo que falta en este mapa.</b> De ${P.ciudad.toLocaleString('es-CO')} casos de 2025 en la ciudad, ${P.sin_barrio.toLocaleString('es-CO')} llegaron sin barrio y no están aquí. El conteo no descuenta cuánta gente pasa por el lugar: el Centro recibe turistas y trabajadores de toda la ciudad. 2026 no va por barrio porque la Policía dejó sin ubicar buena parte de los hechos.`
        : ind.id === 'em' ? `<b>Lo que falta en este mapa.</b> De ${S.emergencias.familias.toLocaleString('es-CO')} familias atendidas, ${(S.emergencias.familias - S.emergencias.familias_ubicadas).toLocaleString('es-CO')} están en registros cuyo lugar no corresponde a un barrio del mapa.`
        : ind.id === 'sv' ? `<b>Cómo leerlo.</b> Los choques se concentran en las avenidas, no en quien vive en el barrio. ${S.siniestros.sin_barrio} de ${S.siniestros.total.toLocaleString('es-CO')} no se pudieron ubicar.`
        : `<b>De qué fecha es.</b> ${ind.anio === 2018 ? 'El último censo del país es de 2018: por barrio no hay nada más nuevo. Sirve para comparar un barrio con otro, no para decir cómo está hoy.' : `Es el dato de ${ind.anio}, el último publicado a este nivel.`} El mapa muestra la zona urbana; las islas y los corregimientos están en la lista.${['ipm', 'dcu', 'dcn'].includes(ind.id) && S.contradictorios?.length ? ` En ${S.contradictorios.length} barrios las dos capas de Planeación se contradicen: van sin dato.` : ''}`;
      ficha();
    }
    caja.addEventListener('click', ev => {
      const t = ev.target.closest('[data-modo],[data-ind],[data-id],#tbMas'); if (!t) return;
      if (t.dataset.modo) { if (modo !== t.dataset.modo) { modo = t.dataset.modo; sel = null; todos = false; } }
      else if (t.dataset.ind) { const antes = modo; ind = IND.find(i => i.id === t.dataset.ind); todos = false; if (ind.soloUcg && antes !== 'ucg') sel = null; }
      else if (t.id === 'tbMas') todos = !todos;
      else sel = t.dataset.id;
      pintar();
    });
    pintar(); caja.classList.remove('hidden');
    if (frasesEn) frasesEn.insertAdjacentHTML('beforeend', frases(D).map(f => `<li>${esc(f)}</li>`).join(''));
    return D;
  }
  global.C360TerBarrios = { hay, cargar, montar, frases, IND, cortes, tono, valor };
})(window);
