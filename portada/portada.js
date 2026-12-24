/* Portada: palabra que cambia, puestos que forman el mapa al bajar y cuadros con datos que rotan. */
{
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, $ = i => document.getElementById(i), nf = new Intl.NumberFormat('es-CO');
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tr = (p, a, b) => { const t = lim((p - a) / (b - a)); return t * t * (3 - 2 * t); };
  const pct = v => nf.format(Math.round(v * 1000) / 10) + '%';

  /* 1. Historial electoral: un mar de puestos que arma el mapa a medida que se baja. */
  const hist = $('hist'), c = $('puntos'), g = c.getContext('2d'), pasos = [...document.querySelectorAll('.paso')], nota = $('nota'), txtNota = nota.textContent;
  const { p, m } = window.MAPA2V, N = p.length / 5, MW = 12200, MH = 16900, ord = Array.from({ length: N }, (_, i) => i).sort((a, b) => p[a * 5 + 1] - p[b * 5 + 1]);
  const sx = new Float32Array(N), sz = new Float32Array(N), mx = new Float32Array(N), my = new Float32Array(N), rv = new Float32Array(N), dem = new Float32Array(N);
  let W = 0, H = 0, k = 1, ox = 0, oy = 0, P = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; if (!W || !H) return; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const ang = W < 620, bx = ang ? 14 : W * .43, by = ang ? Math.max(340, H * .5) : 18, bw = W - bx - (ang ? 14 : 22), bh = H - by - 18;
    k = Math.min(bw / MW, bh / MH); ox = ang ? bx + (bw - MW * k) / 2 : bx + bw - MW * k; oy = by + (bh - MH * k) / 2;
    const nc = Math.ceil(Math.sqrt(N * Math.max(1.1, W / H * .8))), nr = Math.ceil(N / nc);
    for (let f = 0; f < nr; f++) { const fila = ord.slice(f * nc, f * nc + nc).sort((a, b) => p[a * 5] - p[b * 5]);
      fila.forEach((i, j) => { sx[i] = (j + .5) / nc - .5; sz[i] = 1 - (f + .5) / nr; mx[i] = ox + p[i * 5] * k; my[i] = oy + p[i * 5 + 1] * k; rv[i] = Math.sqrt(p[i * 5 + 2]) * k * .95; dem[i] = p[i * 5 + 1] / MH; }); }
  };
  const INK = [13, 16, 23], COL = [[211, 38, 47], [0, 71, 255]], mez = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
  /* En pantallas grandes y altas no hay recorrido de scroll (ver el @media de la página): el mapa se arma solo, en unos 12 s, desde que se ve. */
  const solo = matchMedia('(min-width:1101px) and (min-height:880px)'), pista = $('pista'), txtPista = pista ? pista.textContent : ''; let ini = 0;
  const rotular = () => { if (pista) pista.textContent = solo.matches ? 'Mira cómo se arma el mapa.' : txtPista; }; rotular(); solo.addEventListener('change', rotular);
  const prog = () => { if (quieto) return 1; const rec = hist.offsetHeight - c.clientHeight; if (rec > 40) return lim((c.parentElement.getBoundingClientRect().top - hist.getBoundingClientRect().top) / rec); if (!solo.matches) return 1;
    if (!ini) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight * .85 || document.hidden) return 0; ini = performance.now(); } return lim((performance.now() - ini - 1200) / 12000); };
  const dibujar = seg => {
    const f = tr(P, .05, .56), col = tr(P, .62, .72), tam = tr(P, .78, .9), base = Math.max(.7, k * 26);
    g.clearRect(0, 0, W, H);
    /* La tierra se va descubriendo de norte a sur, detrás de la línea de puestos que ya llegó. */
    if (f > .3) { g.save(); g.beginPath(); g.rect(0, 0, W, oy + MH * k * lim((f - .3) / .7) + 2); g.clip(); g.fillStyle = '#f8e2aa'; g.beginPath(); for (const t of window.TIERRA) { for (let i = 0; i < t.length; i += 2) g[i ? 'lineTo' : 'moveTo'](ox + t[i] * k, oy + t[i + 1] * k); g.closePath(); } g.fill(); g.restore(); }
    if (tam) g.globalAlpha = 1 - .3 * tam;
    const ex = Math.max(W, 720), hz = H * (W < 620 ? .3 : .34), amp = 21 * Math.min(1, H / 760) * (1 + .5 * (1 - tr(P, 0, .15))), fijos = f >= 1;
    for (const q of [0, 1]) { g.fillStyle = mez(INK, COL[q], col); g.beginPath();
      for (let i = 0; i < N; i++) { if (p[i * 5 + 3] !== q) continue;
        const u = fijos ? 1 : lim((f - dem[i] * .7) / .3), e = u * u * (3 - 2 * u); let x = mx[i], y = my[i], r = base + (rv[i] - base) * tam;
        if (e < 1) { const z = sz[i], pr = 1 / (.32 + z * 1.9), a1 = sx[i] * 9, a2 = z * 13;
          const ola = (Math.sin(a1 + seg * .8 + a2 * .35) + .7 * Math.sin(a2 - seg * 1.05 + a1 * .4) + .35 * Math.sin(a1 * 2.3 - a2 * 1.4 + seg * 1.5)) * amp;
          const mxx = W / 2 + sx[i] * ex * pr * 1.02, myy = hz + (H * .235 - ola) * pr, mr = .5 + pr * .7 + Math.max(0, ola) * .012 * pr;
          x = mxx + (x - mxx) * e; y = myy + (y - myy) * e; r = (mr + (r - mr) * e) * (1 - .4 * Math.sin(3.1416 * e)); if (y > H + 9 || x < -9 || x > W + 9) continue; }
        if (r < 1.3) g.rect(x - r, y - r, r * 2, r * 2); else { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.283); } }
      g.fill(); }
    g.globalAlpha = 1;
  };
  const VENT = [[-1, .2], [.26, .66], [.72, 2]];
  let ult = -1; const cuadro = ms => {
    P = prog(); const r = hist.getBoundingClientRect(), visible = r.bottom > 0 && r.top < innerHeight;
    if (visible && (P < .6 || P !== ult)) dibujar(ms / 1000);
    if (P !== ult) { ult = P; pasos.forEach((e, i) => { const [a, b] = VENT[i], o = quieto ? +(i === 2) : tr(P, a, a + .05) * (1 - tr(P, b - .05, b)); e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; }); }
    if (!quieto) requestAnimationFrame(cuadro);
  };
  new ResizeObserver(() => { medir(); ult = -1; if (quieto) cuadro(0); }).observe(c); medir(); requestAnimationFrame(cuadro);
  c.parentElement.addEventListener('pointermove', ev => {
    if (P < .97) return; const r = c.getBoundingClientRect(), x = (ev.clientX - r.x - ox) / k, y = (ev.clientY - r.y - oy) / k; let mi = -1, md = (14 / k) ** 2;
    for (let i = 0; i < p.length; i += 5) { const q = (p[i] - x) ** 2 + (p[i + 1] - y) ** 2; if (q < md) { md = q; mi = p[i + 4]; } }
    if (mi < 0) { nota.textContent = txtNota; return; } const u = m[mi], t = u[2] + u[3];
    nota.textContent = `${u[0]}, ${u[1]}: De la Espriella ${pct(u[2] / t)}, Cepeda ${pct(u[3] / t)}`;
  });
  c.parentElement.addEventListener('pointerleave', () => nota.textContent = txtNota);

  /* 2. La palabra que cambia. */
  if (!quieto) { const pal = $('pal'), L = ['decisiones', 'políticas', 'estrategias', 'planes', 'elecciones']; let n = 0;
    setInterval(() => { pal.className = 'sale'; setTimeout(() => { n = (n + 1) % L.length; pal.textContent = L[n]; pal.className = 'entra'; void pal.offsetWidth; pal.className = ''; }, 380); }, 2600); }

  /* 3. Candidato 360: fotos de campaña que cambian cada 2 s y, al lado, un dato de valor por cada frente de la plataforma (sin pestañas: el tema lo dice el texto).
     Cada dato sale del producto o de sus fuentes, con la fecha del cálculo: [dato, de dónde sale en lenguaje llano, fuente]. La explicación no da por sabido qué es un arquetipo ni cómo se arma la cuenta (pedido de Ricardo, 23-dic). Los seis se apilan en la misma celda para que el cuadro no cambie de alto.
     · Arquetipos y ejemplo de la estrategia: arquetipos-bogota.json v2026-10-19 (nombre, barrios, quien, decide, oficio).
     · Territorio: matriz por puesto del Concejo de Bogotá 2023, familias de partidos-bloques.js (derecha y centroderecha), barrio del puesto.
     · Rivales: C360Contendientes.leer para la Alcaldía de Bogotá (23-dic-2026): 4 en la lista, 2 excluidos.
     · Meta: VoteTarget.estimate, Concejo de Cali sin partido (23-dic-2026).
     · Estrategia: fases del calendario del banco de estrategia. · Electorado: censo del Congreso de 2026. */
  { const FASES = [['2027-02-28', 'posicionamiento', 'construir el lugar que ocupas antes de la campaña, porque la persuasión se hace temprano'], ['2027-07-30', 'precampaña', 'cerrar aval, renglón y tipo de lista, e inscribirte'], ['2027-10-23', 'campaña', 'movilizar a quien ya te prefiere y concentrar la pauta cerca del día'], ['2027-10-31', 'Día D', 'sacar a votar y cuidar el voto']];
    const hoy = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10), fase = FASES.find(x => hoy <= x[0]), faltan = Math.round((Date.UTC(2027, 9, 31) - Date.parse(hoy)) / 864e5);
    const VAL = [
      ['En Bogotá, los candidatos de derecha al Concejo sacaron sus mayores votaciones de 2023 en <b>Usaquén, Niza Norte y Santa Bárbara Central</b>.', '<b>¿De dónde sale?</b> La Registraduría publica los votos de cada puesto de votación. Ubicamos cada puesto en su barrio y sumamos los votos de los partidos de derecha. La plataforma hace esa misma cuenta con tu partido.', 'Resultados oficiales del Concejo de Bogotá 2023, en 539 barrios.'],
      ['Para la Alcaldía de Bogotá, la plataforma arranca con <b>4 rivales probables</b>: Juan Daniel Oviedo, Gustavo Bolívar, Claudia López y Hollman Morris.', '<b>¿De dónde sale?</b> Miramos quiénes sacaron más votos en la ciudad en las elecciones pasadas y podrían volver a lanzarse. Quien hoy ocupa un cargo no entra. Es un punto de partida, no un pronóstico.', 'Votaciones anteriores en Bogotá, Registraduría.'],
      ['Para entrar al Concejo de Cali en 2027, la meta es de <b>12.100 votos</b>.', '<b>¿De dónde sale?</b> En 2023, entrar al Concejo de Cali por una lista típica costó 11.294 votos. En 2027 habrá más personas habilitadas para votar, así que la cifra sube. Con la misma cuenta, en Bogotá son 17.600 votos y en Medellín 8.210.', 'Resultados de 2023 y censo electoral, Registraduría. Cálculo a diciembre de 2026.'],
      fase && [fase[1] === 'posicionamiento' ? `Faltan <b>${nf.format(faltan)} días</b> para la elección. Lo primero es posicionarte: que la gente sepa quién eres y qué defiendes antes de que empiece la campaña.` : `Faltan <b>${nf.format(faltan)} días</b> para la elección. Hoy la fase es de ${fase[1]}: ${fase[2]}.`, 'Después, el mensaje se ajusta a cada barrio, porque no todos votan igual. En Bogotá hay 99 barrios donde la gente vota mucho y no le es fiel a ningún concejal: ahí gana quien se da a conocer primero. En otros 125 se vota por el partido, y lo que toca es enseñar a marcar tu número.', 'Agrupamos los barrios según cómo votaron en 2023. A cada grupo lo llamamos arquetipo.'],
      ['No todos los barrios votan igual. En Bogotá encontramos <b>8 formas de votar</b> al Concejo.', '<b>¿De dónde sale?</b> Comparamos barrio por barrio cuánta gente vota, si marca al partido o al candidato y cuántos votos se pierden, y juntamos los barrios que se parecen. En 44 de ellos, en Usaquén, Chapinero y Teusaquillo, se elige por lo que el candidato dice en medios y redes, no por las visitas puerta a puerta.', 'Votación del Concejo de Bogotá 2023. A cada grupo lo llamamos arquetipo; también los hay en Medellín y Cartagena.'],
      ['En Bogotá pueden votar <b>6.101.479 personas</b>, y una de cada cuatro tiene entre 18 y 30 años.', '<b>¿De dónde sale?</b> Del censo electoral, la lista oficial de quienes pueden votar en cada puesto. Viene por sexo y por edad, y la plataforma lo pone en el mapa para que veas quién vota en cada zona.', 'Censo electoral de 2026, Registraduría.']].filter(Boolean);
    const val = $('val'), vp = $('vp'); let vi = 0;
    val.innerHTML = VAL.map((v, i) => `<div${i ? ' aria-hidden="true"' : ' class="on"'}><p>${v[0]}</p><p>${v[1]}</p><small>${v[2]}</small></div>`).join('');
    vp.innerHTML = VAL.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
    const pon = i => { vi = i; [...val.children].forEach((e, j) => { e.classList.toggle('on', j === i); j === i ? e.removeAttribute('aria-hidden') : e.setAttribute('aria-hidden', 'true'); }); [...vp.children].forEach((e, j) => e.classList.toggle('on', j === i)); };
    const fotos = $('fotos'), FOT = ['puerta', 'reunion', 'equipo', 'mercado']; let fi = 0, ve = false;
    if (!quieto) {
      new IntersectionObserver(es => ve = es[0].isIntersecting, { threshold: .25 }).observe($('pan'));
      setInterval(() => { if (!ve || document.hidden) return; pon((vi + 1) % VAL.length); }, 9000);
      /* Las otras fotos se piden cuando la página ya cargó, para no competir con el mapa. */
      const cargar = () => { FOT.slice(1).forEach(n => { const i = document.createElement('i'); i.style.backgroundImage = `url(portada/img/campana-${n}.webp)`; fotos.append(i); });
        setInterval(() => { if (!ve || document.hidden) return; const k = fotos.children; k[fi].classList.remove('on'); fi = (fi + 1) % k.length; k[fi].classList.add('on'); }, 2000); };
      document.readyState === 'complete' ? cargar() : addEventListener('load', cargar);
    }
  }

  /* El Laboratorio: el título queda fijo y debajo rota lo que se puede hacer en él. */
  { const LAB = ['Empieza por el problema, con evidencia oficial de 1.108 municipios.', 'Mira quién puede mover o frenar una política antes de proponerla.', 'Compara alternativas con miles de simulaciones antes de decidir.', 'Mide el impacto de una norma antes de expedirla.', 'Evalúa con 14 métodos y calcula el costo-beneficio.', 'Al final, un informe reúne todo el análisis en un solo documento.'];
    const lr = $('lr'), ld = $('ld'); let li = 0, ve = false; ld.innerHTML = LAB.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
    if (!quieto) { new IntersectionObserver(es => ve = es[0].isIntersecting, { threshold: .3 }).observe(lr);
      setInterval(() => { if (!ve || document.hidden) return; lr.classList.add('sale'); setTimeout(() => { li = (li + 1) % LAB.length; lr.textContent = LAB[li]; [...ld.children].forEach((e, j) => e.classList.toggle('on', j === li)); lr.classList.remove('sale'); }, 300); }, 4200); }
  }

  /* El Legislativo: láminas de gráficos que rotan. La primera viene escrita en la página; las demás se arman con los archivos que el sitio
     actualiza a diario y solo aparecen si cargan. Todas se apilan en la misma celda para que el cuadro no cambie de alto. */
  { const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], B = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/legislativo/';
    const dia = (m, d) => `${+d} de ${MES[+m - 1]}`, hora = Math.floor(Date.now() / 3600000), lz = $('lz'), lzp = $('lzp'); let la = 0, ve = false;
    const puntos = () => lzp.innerHTML = lz.children.length > 1 ? [...lz.children].map((_, i) => `<i${i === la ? ' class="on"' : ''}></i>`).join('') : '';
    /* La primera lámina es Mi Congreso: mientras está a la vista, el cuadro entero lleva a mi-congreso.html y el pie lo dice (data-h y data-p de la lámina). */
    const tarjeta = lz.closest('a'), pie = $('lg-pie'), dest = tarjeta.getAttribute('href'), txtPie = pie.textContent;
    const destino = () => { const e = lz.children[la]; tarjeta.setAttribute('href', (e && e.dataset.h) || dest); pie.textContent = (e && e.dataset.p) || txtPie; };
    const pon = i => { la = i; [...lz.children].forEach((e, k) => { e.classList.toggle('on', k === i); k === i ? e.removeAttribute('aria-hidden') : e.setAttribute('aria-hidden', 'true'); }); puntos(); destino(); };
    destino();
    const suma = (orden, html) => { const d = document.createElement('div'); d.className = 'lam'; d.dataset.o = orden; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html; lz.insertBefore(d, [...lz.children].find(e => +e.dataset.o > orden) || null); la = [...lz.children].findIndex(e => e.classList.contains('on')); puntos(); destino(); };
    if (!quieto) { new IntersectionObserver(es => ve = es[0].isIntersecting, { threshold: .3 }).observe(lz); setInterval(() => { if (ve && !document.hidden && lz.children.length > 1) pon((la + 1) % lz.children.length); }, 7000); }
    const barra = (t, v, max) => `<div class="vt"><span>${t}</span><i><u style="--w:${Math.max(.6, v / max * 100).toFixed(1)}%"></u></i><em>${nf.format(v)}</em></div>`;

    /* Diagrama de flujo (Sankey de un nivel): de todos los radicados a donde está hoy cada uno. El grosor es proporcional de punta a punta;
       cada destino ocupa al menos un renglón para que su rótulo se lea. Azul de claro a oscuro según avanza; gris para lo que salió del trámite. */
    const sankey = (F, total) => { const H = 176, G = 4, MIN = 18, libre = H - G * (F.length - 1); let e = libre / total;
      for (let k = 0; k < 8; k++) { const gr = F.filter(f => f[1] * e >= MIN), n = gr.reduce((a, f) => a + f[1], 0); if (!n) break; e = (libre - (F.length - gr.length) * MIN) / n; }
      const g = v => Math.max(1.5, v * e); let yi = (H - F.reduce((a, f) => a + g(f[1]), 0)) / 2, yd = 0, svg = '', rot = '';
      F.forEach(([t, v, c]) => { const a = g(v), r = Math.max(MIN, a), y = yd + (r - a) / 2;
        svg += `<path d="M9 ${yi}C150 ${yi} 150 ${y} 291 ${y}V${y + a}C150 ${y + a} 150 ${yi + a} 9 ${yi + a}Z" fill="${c}" opacity=".42"><title>${t}: ${nf.format(v)}</title></path><rect x="0" y="${yi}" width="9" height="${a}" fill="#0d1017"/><rect x="291" y="${y}" width="9" height="${a}" fill="${c}"/>`;
        rot += `<span style="top:${(yd + r / 2).toFixed(1)}px"><b>${nf.format(v)}</b>${t}</span>`; yi += a; yd += r + G; });
      return `<div class="sk"><svg viewBox="0 0 300 ${H}" preserveAspectRatio="none" role="img" aria-label="Diagrama de flujo: dónde está hoy cada proyecto radicado">${svg}</svg>${rot}</div>`; };

    /* Radicados acumulados por día hábil: la legislatura actual contra el mismo tramo de la anterior. Un solo eje; cada línea se nombra en su punta. */
    const lineas = (S, hasta) => { const ac = d => { let t = 0; return d.map(x => t += x.n); }, L = S.map(([a, d, c]) => [a, ac(d), c]), max = Math.max(...L.map(l => l[1].at(-1))), W = 300, H = 138, y = v => H - v / max * (H - 6);
      return `<div class="ln"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Proyectos radicados acumulados, ${L.map(l => `${l[0]}: ${nf.format(l[1].at(-1))}`).join('; ')}">${L.map(([a, d, c]) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${d.map((v, i) => `${(i / (d.length - 1) * W).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`).join('')}</svg>${L.map(([a, d, c]) => `<i style="top:${y(d.at(-1)).toFixed(1)}px;background:${c}"></i><span style="top:${y(d.at(-1)).toFixed(1)}px"><b>${nf.format(d.at(-1))}</b> en ${a}</span>`).join('')}</div><div class="ej"><span>20 de julio</span><span>${hasta}</span></div>`; };

    fetch(B + 'ritmo-legislaturas.json?v=' + hora).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const s = j.series || {}, a = Object.keys(s).sort((x, y) => y - x), v = s[a[0]], ant = s[a[1]]; if (!v || !v.total) return;
      $('lg-n').textContent = nf.format(v.total); $('lg-s').textContent = nf.format(v.total_senado); $('lg-c').textContent = nf.format(v.total_camara);
      const h = String((j.ventana || {}).hasta || '').split('-'), hasta = h.length === 2 ? dia(h[0], h[1]) : ''; if (hasta) $('lg-v').textContent = hasta;
      if (ant && ant.total && (v.dias || []).length > 1 && (ant.dias || []).length === v.dias.length) suma(2, `<p class="eti">A qué ritmo se radica</p>${lineas([[a[1], ant.dias, '#9a9597'], [a[0], v.dias, '#1b3fd0']], hasta)}<p class="nt">Proyectos radicados desde el 20 de julio, sumados día a día. En el mismo tramo de ${a[1]} iban ${nf.format(ant.total)}.</p>`); }).catch(() => {});
    /* El monitor trae la etapa de cada proyecto (1 radicado · 2 en comisión · 3 en primer debate · 4 aprobado en primer debate · 5 en segundo debate · 6 pasa a la otra cámara) o cómo terminó. */
    fetch(B + 'monitor-congreso.json?v=' + hora).then(r => r.ok ? r.json() : null).then(j => { const P = j && j.proyectos; if (!P || !P.length) return;
      const en = (...n) => P.filter(p => n.includes((p.etapa || {}).n) && !(p.etapa || {}).fin).length, fin = (...t) => P.filter(p => t.includes((p.etapa || {}).fin)).length, T = nf.format(P.length);
      const n = [P.filter(p => (p.pon || []).length).length, en(4, 5, 6) + fin('Pasa a sanción presidencial'), fin('Archivado o retirado'), fin('Pasa a sanción presidencial')];
      n.forEach((v, i) => { $('lg-e' + i).textContent = nf.format(v); $('lg-b' + i).style.setProperty('--w', Math.max(.6, v / P.length * 100) + '%'); });
      const f = (j.movimientos || []).map(x => String(x.f || '')).sort().pop(), m = (f || '').match(/(\d{4})-(\d{2})-(\d{2})/);
      $('lg-u').textContent = `Trámite de los ${T} proyectos que sigue el monitor del Congreso.${m ? ` Último movimiento: ${dia(m[2], m[3])}.` : ''}`;
      const F = [['En comisión, sin debate', en(1, 2), '#b9c6f3'], ['En primer debate', en(3), '#8ea2ec'], ['Aprobados en primer debate', en(4), '#5f7be3'], ['Segundo debate u otra cámara', en(5, 6), '#1b3fd0'], ['A sanción presidencial', fin('Pasa a sanción presidencial'), '#0f2580'], ['Fuera del trámite', fin('Archivado o retirado', 'Acumulado a otro proyecto'), '#b5b1b3']].filter(x => x[1]);
      if (F.reduce((a, x) => a + x[1], 0) === P.length) suma(1, `<p class="eti">Dónde está hoy cada proyecto</p>${sankey(F, P.length)}<p class="nt">De los ${T} proyectos radicados, a la etapa en la que va cada uno. Fuera del trámite: archivados, retirados o acumulados a otro.</p>`);
      /* Por comisión: el registro del Senado y el de la Cámara las nombran distinto, así que se unifican por el ordinal. */
      const ORD = [['PRIMERA', 'Primera · justicia'], ['SEGUNDA', 'Segunda · exterior'], ['TERCERA', 'Tercera · impuestos'], ['CUARTA', 'Cuarta · presupuesto'], ['QUINTA', 'Quinta · agro y ambiente'], ['SEXTA', 'Sexta · transporte'], ['S[ÉE]PTIMA', 'Séptima · salud y trabajo']];
      const C = ORD.map(([re, t]) => [t, P.filter(p => new RegExp(re, 'i').test(p.com || '')).length]).sort((x, y) => y[1] - x[1]).slice(0, 5);
      if (C[0][1]) suma(3, `<p class="eti">A qué comisión llegan más proyectos</p>${C.map(c => barra(c[0], c[1], C[0][1])).join('')}<p class="nt">Cada comisión estudia unos temas. Suma las comisiones del Senado y de la Cámara.</p>`); }).catch(() => {}); }

  /* 4. Las barras de votación entran cuando el bloque se ve. */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('ya')), { threshold: .35 }); document.querySelectorAll('.entra-v').forEach(e => quieto ? e.classList.add('ya') : io.observe(e));
}
