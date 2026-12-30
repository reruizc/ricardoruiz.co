/* candidato-360-territorio-empleo.js — el empleo por dentro del territorio (panel 12)
   --------------------------------------------------------------------------
   Solo donde hay dato público a ese nivel: Bogotá por localidad, Medellín por
   comuna, Cartagena por UCG y por localidad nueva (2018) y el Quindío por
   municipio. Los datos llegan en `I.empLocal` (candidato-360-data/
   empleo-local.json, tools/candidato-360/territorio/build_empleo_local.py) y
   el dibujo es el mismo del mapa de delitos.

   En el Quindío nadie mide el desempleo por municipio: va el de todo el
   departamento (`E.general`) y, por municipio, lo que dejó el censo de 2018.
   Ninguno se compara con la cifra mensual de la ciudad: es otra encuesta y otro
   periodo; cada lugar trae su propia nota. Variación > 15% va «aprox.».

   API: C360TerEmpleo.montar(caja, { I, esc, lineas }) */
(function (global) {
  'use strict';
  const T = global.C360Territorio, { f1 } = T;
  const PRIMERAS = 5, IMPRECISO = 15;
  const QUE = {
    td: { btn: 'Desempleo', tit: 'Desempleo', sub: 'De cada 100 personas que trabajan o buscan trabajo, cuántas no lo tienen.' },
    to: { btn: 'Ocupación', tit: 'Ocupación', sub: 'De cada 100 personas en edad de trabajar, cuántas trabajan.' },
    tdf: { btn: 'Desempleo de mujeres', tit: 'Desempleo de las mujeres', sub: 'De cada 100 mujeres que trabajan o buscan trabajo, cuántas no lo tenían.' },
    inf: { btn: 'Informalidad', tit: 'Informalidad', sub: 'De cada 100 personas que trabajan, cuántas lo hacen en la informalidad.' },
    ih: { btn: 'Trabajo informal', tit: 'Hogares con trabajo informal', sub: 'De cada 100 hogares, en cuántos hay al menos una persona que trabaja sin cotizar a pensión.' },
    dep: { btn: 'Dependencia', tit: 'Hogares que dependen de pocos ingresos', sub: 'De cada 100 hogares, en cuántos hay tres personas o más por cada una que trabaja.' },
  };

  function montar(caja, { I, esc, lineas }) {
    const E = I.empLocal, U = global.C360TerMapa?.util, Lf = global.L, cm = I.cm;
    if (!E) { caja.classList.add('hidden'); return; }
    const uid = id => caja.querySelector(`#${id}`), pl = E.plural, hay = E.inds, G = E.general;
    const propio = E.depto ? (I.r.nivel === 'departamento' ? null : I.munDane) : I.com, com = E.u[propio] ? String(propio) : null;
    let que = hay[0], sel = com, todos = false, mapa = null, capa = null, crudos = new Map(), bounds = null, N = E;   /* N: la escala que se ve */
    /* Una localidad nueva se pinta con los polígonos de sus UCG. */
    const ids = { get: f => { const x = crudos.get(f); return N.de ? N.de[x] : x; } };
    const pc = x => x == null ? '—' : `${f1(x)}%`, aprox = z => z.cv > IMPRECISO ? ' <small>aprox.</small>' : '';
    caja.classList.remove('hidden');
    caja.innerHTML = `<h4 class="tb-h" style="font-size:19px;margin-top:26px">El empleo ${com ? `en ${esc(E.u[com].n)} y en ${E.depto ? 'los' : 'las'} demás ${pl} ${E.depto ? 'del' : 'de'} ${esc(E.n)}` : `por ${esc(E.unidad)} en ${E.depto ? 'el ' : ''}${esc(E.n)}`}</h4>
      <p id="elCopy"></p><div class="tb-barra" id="elNiv" role="group" aria-label="Escala"></div><div class="tb-ind" id="elQue" role="group" aria-label="Indicador"></div>
      <div class="tb-dos"><div class="te-graf"><h4 id="elTit"></h4><p id="elSub"></p><div class="tm-mapa" id="elMapa"></div><div class="tb-ley" id="elLey"></div></div>
      <div><div class="tb-ficha" id="elFicha" aria-live="polite"></div><h4 class="tb-h" id="elListaTit"></h4><ol class="tb-lista todas" id="elLista"></ol><button type="button" class="te-copiar" id="elMas" hidden></button>${G && lineas ? `<div class="te-graf" style="margin-top:18px"><h4>Desempleo en ${esc(E.todo)}</h4><p>Cada año, de ${G.anios[0]} a ${G.anio}, según el DANE.</p>${lineas([{ v: G.serie, color: '#1b3fd0' }], G.anios.map(String), { alto: 170, sufijo: '%', cero: false })}</div>` : ''}</div></div>
      <p class="panel-nota">${esc(E.encuesta)}, ${esc(E.fuente)}, ${esc(E.periodo)}. <a href="${esc(E.url)}" target="_blank" rel="noopener">Ver la fuente</a>.${E.url2 ? ` Desempleo del departamento: DANE, ${G.anio}. <a href="${esc(E.url2)}" target="_blank" rel="noopener">Ver la fuente</a>.` : ''} ${esc(E.nota)}</p>`;
    const yo = com && E.u[com], R0 = Math.round, son = E.anio < 2024 ? 'estaban' : 'están';
    uid('elCopy').innerHTML = G
      ? `En ${esc(E.todo)}, de cada 100 personas que trabajan o buscan trabajo, <b>${R0(G.td)} están desempleadas</b> (${pc(G.td)} en ${G.anio}; un año antes, ${pc(G.tdPrev)}). Entre las mujeres es ${pc(G.tdf)} y entre los hombres, ${pc(G.tdm)}. `
        + (yo ? `En <b>${esc(yo.n)}</b>, en <b>${R0(yo.ih)} de cada 100 hogares</b> había alguien que trabajaba sin cotizar a pensión (censo de ${E.anio}).` : `Por municipio, el censo de ${E.anio} muestra en cuántos hogares alguien trabaja sin cotizar a pensión:`)
      : yo ? `En <b>${esc(yo.n)}</b>, de cada 100 personas que ${son === 'están' ? 'trabajan o buscan' : 'trabajaban o buscaban'} trabajo, <b>${R0(yo.td)} ${son} desempleadas</b> (${pc(yo.td)}${E.anio < 2024 ? `, ${E.anio}` : ''}). En toda la ciudad ${son === 'están' ? 'son' : 'eran'} ${R0(E.ciudad.td)} (${pc(E.ciudad.td)}).`
      : `En ${esc(E.todo)}, de cada 100 personas que ${son === 'están' ? 'trabajan o buscan' : 'trabajaban o buscaban'} trabajo, <b>${R0(E.ciudad.td)} ${son} desempleadas</b> (${pc(E.ciudad.td)}${E.anio < 2024 ? `, ${E.anio}` : ''}). Por dentro cambia así:`;

    let color = () => U?.VACIO;
    const estilo = f => { const id = ids.get(f), on = id === sel, mio = id === com; return { color: on || mio ? '#0d1017' : '#fff', weight: on ? 2.6 : mio ? 2.2 : .9, fillColor: color(N.u[id]), fillOpacity: .95 }; };
    function pintar() {
      const Z = Object.entries(N.u).map(([id, z]) => ({ id, ...z })), propia = N === E ? com : com && N.de?.[com];
      uid('elNiv').innerHTML = E.otro ? [['0', `Por ${E.unidad}`], ['1', E.otro.btn]].map(([k, x]) => `<button type="button" data-niv="${k}" aria-pressed="${(k === '1') === (N !== E)}">${esc(x)}</button>`).join('') : '';
      uid('elQue').innerHTML = hay.map(k => `<button type="button" data-que="${k}" aria-pressed="${k === que}">${QUE[k].btn}</button>`).join('');
      uid('elTit').textContent = `${QUE[que].tit} por ${N.unidad} · ${E.anio}`; uid('elSub').textContent = E.anio < 2024 ? QUE[que].sub.replace('trabajan o buscan', 'trabajaban o buscaban').replace('no lo tienen', 'no lo tenían').replace('cuántas trabajan', 'cuántas trabajaban') : QUE[que].sub;
      const R = Z.filter(z => z[que] != null).sort((a, b) => b[que] - a[que]), max = R[0][que], parejo = max - R[R.length - 1][que] < 2 && R.length < 6;
      /* Con medio punto entre una y otra, cinco tonos inventarían una diferencia. */
      if (parejo) uid('elSub').textContent += ` Casi no cambia de una ${N.unidad} a otra.`;
      if (U) {
        const C = U.cortes(R.map(z => z[que]));
        color = z => z?.[que] == null ? U.VACIO : parejo ? U.RAMPA[2] : U.RAMPA[C.reduce((k, c) => k + (z[que] > c ? 1 : 0), 0)];
        uid('elLey').innerHTML = parejo ? `<i style="background:${U.RAMPA[2]}"></i><span>${pc(R[R.length - 1][que])} a ${pc(max)}</span>` : `<span>${pc(R[R.length - 1][que])}</span>${U.RAMPA.map(c => `<i style="background:${c}"></i>`).join('')}<span>${pc(max)}</span>`;
      }
      const ver = todos ? R : R.slice(0, PRIMERAS), fila = (z, k) => `<li><button type="button" data-u="${z.id}" class="${z.id === sel ? 'sel' : ''}"><span>${k + 1}. ${esc(z.n)}${que === 'td' ? aprox(z) : ''}</span><i><b style="width:${(z[que] / max * 100).toFixed(1)}%;background:#1b3fd0"></b></i><em>${pc(z[que])}</em></button></li>`;
      uid('elListaTit').textContent = `Dónde hay más ${QUE[que].btn.toLowerCase()}`;
      /* La propia siempre se ve, con su puesto, aunque no esté entre las primeras. */
      const mia = !todos && propia ? R.findIndex(z => z.id === propia) : -1;
      uid('elLista').innerHTML = ver.map(fila).join('') + (mia >= PRIMERAS ? fila(R[mia], mia) : '');
      uid('elMas').hidden = R.length <= PRIMERAS; uid('elMas').textContent = todos ? `Ver solo los primeros ${PRIMERAS}` : `Ver los ${R.length} lugares`;
      const z = sel && N.u[sel], F = uid('elFicha');
      if (!z) F.innerHTML = `<p>Toca ${N.unidad === 'municipio' ? 'un' : 'una'} ${esc(N.unidad)} en el mapa o en la lista.</p>`;
      else {
        const dt = (t, v, c) => v == null ? '' : `<div><dt>${t}</dt><dd>${pc(v)} ${c == null ? '' : `<small style="font-weight:400;color:var(--muted)">${esc(E.n)} ${pc(c)}</small>`}</dd></div>`;
        F.innerHTML = `<b>${esc(z.n)}</b>${z.rural ? '<span>zona rural</span>' : ''}<dl>${hay.map(k => dt(QUE[k].tit, z[k], E.ciudad[k])).join('')}</dl>` + (z.cv > IMPRECISO ? '<span style="margin-top:8px">El desempleo de aquí es aproximado: se encuestó a pocas personas.</span>' : '')
          + (z.serie && lineas ? `<span style="margin-top:12px"><strong style="color:#1b3fd0">Desempleo aquí</strong> y en toda la ciudad (punteada), ${E.anios.find((_, i) => z.serie[i] != null)} a ${E.anio}</span>${lineas([{ v: z.serie, color: '#1b3fd0' }, { v: E.ciudad.serie, color: '#5a5558', punteada: true, ancho: 1.8 }], E.anios.map(String), { alto: 170, sufijo: '%', cero: false })}` : '');
      }
      if (capa) { capa.setStyle(estilo); [com, sel].forEach(x => x && capa.eachLayer(l => { if (ids.get(l.feature) === x) l.bringToFront(); })); }
    }
    caja.onclick = ev => {
      const b = ev.target.closest('[data-que],[data-u],[data-niv],#elMas'); if (!b) return;
      if (b.dataset.que) que = b.dataset.que; else if (b.dataset.niv) { const antes = N; N = b.dataset.niv === '1' ? E.otro : E; if (N !== antes) { sel = N === E ? com : com && N.de[com]; todos = false; } } else if (b.dataset.u) sel = b.dataset.u; else todos = !todos;
      const foco = b.dataset.niv ? `[data-niv="${b.dataset.niv}"]` : b.dataset.que ? `[data-que="${b.dataset.que}"]` : b.dataset.u ? `[data-u="${b.dataset.u}"]` : '';
      pintar(); if (foco) caja.querySelector(foco)?.focus({ preventScroll: true });
    };
    pintar();

    /* El dibujo, cuando la persona llega. Sin mapa, la lista y la ficha bastan. */
    const M = uid('elMapa');
    const encuadrar = () => { if (mapa && bounds?.isValid()) U.ajustar(mapa, M, bounds); };
    async function dibujar() {
      try {
        const g = E.depto ? await U.geoDepto(I.r.depElec) : await U.geo(cm.geo.com, cm.rot);
        crudos = new Map(g.features.map((f, i) => [f, E.depto ? f.properties.mpio_cdpmp : String(cm.com_feat[i])]));
        mapa = Lf.map(M, { attributionControl: false, scrollWheelZoom: false, zoomSnap: .25, dragging: !Lf.Browser.mobile }).setView([4.6, -74.1], 6);
        capa = Lf.geoJSON(g, { style: estilo, onEachFeature: (f, l) => {
          l.bindTooltip(() => { const z = N.u[ids.get(f)]; return z?.[que] != null ? `<b>${esc(z.n)}</b> · ${pc(z[que])}` : 'sin dato'; }, { sticky: true, className: 'tp' });
          l.on('click', () => { if (N.u[ids.get(f)]) { sel = ids.get(f); pintar(); } });
        } }).addTo(mapa);
        bounds = E.depto ? capa.getBounds() : U.marco(cm, capa, f => ids.get(f), capa.getBounds());
        pintar(); setTimeout(encuadrar, 0);
        if (global.ResizeObserver) { let w = 0; new ResizeObserver(es => { const n = Math.round(es[0].contentRect.width); if (n && n !== w) { w = n; encuadrar(); } }).observe(M); }
      } catch (e) { M.hidden = true; uid('elLey').hidden = true; uid('elSub').textContent += ' No pudimos cargar el mapa; la lista está completa.'; console.warn('[territorio] mapa de empleo', e); }
      M.classList.remove('cargando');
    }
    if (!U || !Lf || !(cm || E.depto)) { M.parentElement.classList.add('hidden'); return; }
    M.classList.add('cargando');
    if (!global.IntersectionObserver) { dibujar(); return; }
    const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); dibujar(); } }, { rootMargin: '700px' }); o.observe(M);
  }

  global.C360TerEmpleo = { montar };
})(window);
