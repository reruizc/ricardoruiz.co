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
  const prog = () => { if (quieto) return 1; const rec = hist.offsetHeight - c.clientHeight; return rec > 40 ? lim((c.parentElement.getBoundingClientRect().top - hist.getBoundingClientRect().top) / rec) : 1; };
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
     Cada dato sale del producto o de sus fuentes, con la fecha del cálculo: [dato, explicación, de dónde sale]. Los seis se apilan en la misma celda para que el cuadro no cambie de alto.
     · Arquetipos y ejemplo de la estrategia: arquetipos-bogota.json v2026-10-19 (nombre, barrios, quien, decide, oficio).
     · Territorio: matriz por puesto del Concejo de Bogotá 2023, familias de partidos-bloques.js (derecha y centroderecha), barrio del puesto.
     · Rivales: C360Contendientes.leer para la Alcaldía de Bogotá (23-dic-2026): 4 en la lista, 2 excluidos.
     · Meta: VoteTarget.estimate, Concejo de Cali sin partido (23-dic-2026).
     · Estrategia: fases del calendario del banco de estrategia. · Electorado: censo del Congreso de 2026. */
  { const FASES = [['2027-02-28', 'posicionamiento', 'construir el lugar que ocupas antes de la campaña, porque la persuasión se hace temprano'], ['2027-07-30', 'precampaña', 'cerrar aval, renglón y tipo de lista, e inscribirte'], ['2027-10-23', 'campaña', 'movilizar a quien ya te prefiere y concentrar la pauta cerca del día'], ['2027-10-31', 'Día D', 'sacar a votar y cuidar el voto']];
    const hoy = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10), fase = FASES.find(x => hoy <= x[0]), faltan = Math.round((Date.UTC(2027, 9, 31) - Date.parse(hoy)) / 864e5);
    const ARQ = 'El mensaje cambia según el arquetipo de cada barrio. En Bogotá, en los 99 barrios de «Voto Libre» nadie tiene el voto amarrado: rinde hacerte conocer primero. En los 125 de «Fiel a la Causa» se vota por el partido: rinde enseñar a marcar tu número además del logo.';
    const VAL = [
      ['En Bogotá, los candidatos de derecha al Concejo sacaron sus mayores votaciones de 2023 en <b>Usaquén, Niza Norte y Santa Bárbara Central</b>.', 'Entre los tres barrios sumaron 18.558 votos. La plataforma hace esa cuenta para tu partido, barrio por barrio y puesto por puesto, y te muestra dónde ya hay fuerza y dónde quedan votos por buscar.', 'Concejo de Bogotá 2023: 539 barrios, según el barrio de cada puesto de votación.'],
      ['Para la Alcaldía de Bogotá, la plataforma arranca con <b>4 rivales probables</b>: Juan Daniel Oviedo, Gustavo Bolívar, Claudia López y Hollman Morris.', 'De cada uno verás su familia política, en qué zonas se cruza con tu base y el mapa de dónde se disputa el voto, puesto por puesto. Si vas en lista, también quién compite contigo dentro de ella.', 'Sale de su votación anterior en la ciudad. Quien hoy ocupa un cargo no entra en la lista.'],
      ['Para entrar al Concejo de Cali en 2027, la meta es de <b>12.100 votos</b>.', 'En 2023, entrar por una lista típica costó 11.294 votos; la meta sube con el censo y la participación que se esperan. La misma cuenta da 17.600 votos en Bogotá y 8.210 en Medellín.', 'Cálculo de la plataforma para una candidatura sin partido definido, a diciembre de 2026.'],
      fase && [fase[1] === 'posicionamiento' ? `Faltan <b>${nf.format(faltan)} días</b> para la elección. Lo primero es posicionarte: hasta febrero se construye el lugar que vas a ocupar, porque la persuasión se hace temprano.` : `Faltan <b>${nf.format(faltan)} días</b> para la elección. Hoy la fase es de ${fase[1]}: ${fase[2]}.`, (fase[1] === 'posicionamiento' ? 'Después, el' : 'El') + ARQ.slice(2), 'Calendario de 2027 y arquetipos del Concejo de Bogotá, medidos con la votación de 2023.'],
      ['Bogotá tiene <b>8 tipos de barrio</b> según cómo vota al Concejo. En los 44 de «Convicción Propia» no se gana puerta a puerta.', 'Están en Usaquén, Chapinero, Teusaquillo y el norte de Suba: votan mucho, casi no marcan listas cerradas y eligen por posiciones y por lo que ven en medios y redes. La plataforma te dice cuál es el arquetipo más afín a tu votación.', 'Arquetipos medidos con la votación de 2023. También los hay en Medellín (5) y Cartagena (8).'],
      ['En Bogotá pueden votar <b>6.101.479 personas</b>, y una de cada cuatro tiene entre 18 y 30 años.', 'La plataforma cruza el censo por sexo y edad, lo pinta en el mapa por localidad y por puesto, y muestra dónde creció entre 2023 y 2026.', 'Censo electoral del Congreso de 2026, Registraduría.']].filter(Boolean);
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

  /* El Legislativo lee los archivos que el sitio actualiza a diario. Si no cargan, quedan las cifras escritas en la página con su fecha. */
  { const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], B = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/legislativo/';
    const dia = (m, d) => `${+d} de ${MES[+m - 1]}`, hora = Math.floor(Date.now() / 3600000);
    fetch(B + 'ritmo-legislaturas.json?v=' + hora).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const s = j.series || {}, a = Object.keys(s).sort((x, y) => y - x), v = s[a[0]], ant = s[a[1]]; if (!v || !v.total) return;
      $('lg-n').textContent = nf.format(v.total); $('lg-s').textContent = nf.format(v.total_senado); $('lg-c').textContent = nf.format(v.total_camara);
      const h = String((j.ventana || {}).hasta || '').split('-'); if (h.length === 2) $('lg-v').textContent = dia(h[0], h[1]);
      if (ant && ant.total) $('lg-x').textContent = `En el mismo tramo de ${a[1]} iban ${nf.format(ant.total)}.`; }).catch(() => {});
    /* Qué ha pasado con los proyectos: el monitor trae la etapa de cada uno (1 radicado … 4 aprobado en primer debate … 6 pasa a la otra cámara). */
    fetch(B + 'monitor-congreso.json?v=' + hora).then(r => r.ok ? r.json() : null).then(j => { const P = j && j.proyectos; if (!P || !P.length) return;
      const fin = t => P.filter(p => (p.etapa || {}).fin === t).length, n = [P.filter(p => (p.pon || []).length).length, P.filter(p => (p.etapa || {}).n >= 4).length + fin('Pasa a sanción presidencial'), fin('Archivado o retirado'), fin('Pasa a sanción presidencial')];
      n.forEach((v, i) => { $('lg-e' + i).textContent = nf.format(v); $('lg-b' + i).style.setProperty('--w', Math.max(.6, v / P.length * 100) + '%'); });
      const f = (j.movimientos || []).map(x => String(x.f || '')).sort().pop(), m = (f || '').match(/(\d{4})-(\d{2})-(\d{2})/);
      $('lg-u').textContent = `Trámite de los ${nf.format(P.length)} proyectos que sigue el monitor del Congreso.${m ? ` Último movimiento: ${dia(m[2], m[3])}.` : ''}`; }).catch(() => {}); }

  /* 4. Las barras de votación entran cuando el bloque se ve. */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('ya')), { threshold: .35 }); document.querySelectorAll('.entra-v').forEach(e => quieto ? e.classList.add('ya') : io.observe(e));
}
