/* Portada mezcla: palabra que cambia, puestos que forman el mapa al bajar y paneles con datos en movimiento. */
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

  /* 3. Candidato 360: el panel del votante recorre ciudades. Censo del Congreso de 2026: [lugar, pueden votar, mujeres, 18-30, 31-60, 61+]. */
  const CEN = [["Bogotá", 6101479, 3216020, 1531877, 3297336, 1272258], ["Medellín", 1862718, 1006854, 467086, 967605, 428023], ["Cali", 1841675, 996364, 424710, 981571, 435394], ["Colombia", 40036238, 20553062, 10166426, 21164648, 8705102]];
  let ci = 0, num = CEN[0][1]; const pinta = (anim) => {
    const [lug, tot, muj, jo, ad, ma] = CEN[ci], par = [jo, ad, ma].map(v => v / (jo + ad + ma)); $('pc').textContent = lug;
    par.forEach((v, i) => { $('b' + i).style.width = v / .6 * 100 + '%'; $('v' + i).textContent = pct(v); });
    [...$('pd').children].forEach((e, i) => e.classList.toggle('on', i === ci));
    const de = num, t0 = performance.now(); num = tot; if (!anim) { $('pn').textContent = nf.format(tot); return; }
    const paso = t => { const q = lim((t - t0) / 700), e = 1 - (1 - q) ** 3; $('pn').textContent = nf.format(Math.round(de + (tot - de) * e)); if (q < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso);
  };
  $('pd').innerHTML = CEN.map(() => '<i></i>').join(''); pinta(false);
  if (!quieto) { let ve = false; new IntersectionObserver(es => ve = es[0].isIntersecting, { threshold: .3 }).observe($('pan')); setInterval(() => { if (!ve || document.hidden) return; ci = (ci + 1) % CEN.length; pinta(true); }, 4200); }

  /* Candi espera sentada y mueve la cola, mientras la tarjeta está a la vista. */
  { const ca = $('candi'); let f = 0, vis = false; if (ca && !quieto) { new IntersectionObserver(es => vis = es[0].isIntersecting, { threshold: .2 }).observe(ca);
      /* El mismo reposo del producto: quieta 1,8 s y luego mueve la cola con las poses 13, 14 y 15. Las poses 9 a 12 son de otra postura y la hacían saltar. */
      const COLA = [8, 13, 14, 15, 14, 13, 8, 8], t0 = performance.now(); setInterval(() => { if (!vis || document.hidden) return; const c = (performance.now() - t0) % 4000, i = c < 1800 ? 8 : COLA[Math.min(7, Math.floor((c - 1800) / 275))]; if (i === f) return; f = i; ca.style.backgroundPosition = `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 100 / 3}%`; }, 90); } }

  /* El Legislativo lee los archivos que el sitio actualiza a diario. Si no cargan, queda la cifra escrita en la página con su fecha. */
  { const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], B = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/legislativo/';
    const dia = (m, d) => `${+d} de ${MES[+m - 1]}`;
    fetch(B + 'ritmo-legislaturas.json?v=' + Math.floor(Date.now() / 3600000)).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const s = j.series || {}, a = Object.keys(s).sort((x, y) => y - x), v = s[a[0]], ant = s[a[1]]; if (!v || !v.total) return;
      $('lg-n').textContent = nf.format(v.total); $('lg-s').textContent = nf.format(v.total_senado); $('lg-c').textContent = nf.format(v.total_camara);
      const mx = Math.max(v.total_senado, v.total_camara); $('lg-bs').style.setProperty('--w', v.total_senado / mx * 100 + '%'); $('lg-bc').style.setProperty('--w', v.total_camara / mx * 100 + '%');
      const h = String((j.ventana || {}).hasta || '').split('-'); if (h.length === 2) $('lg-v').textContent = dia(h[0], h[1]);
      if (ant && ant.total) $('lg-x').textContent = `En el mismo tramo de ${a[1]} iban ${nf.format(ant.total)}.`; }).catch(() => {});
    fetch(B + 'en-vivo.json?v=' + Math.floor(Date.now() / 300000)).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const f = [...(j.senado || []), ...(j.camara || [])].map(x => String(x.fecha || '').replace(/\//g, '-')).filter(Boolean).sort().pop(), m = (f || '').match(/(\d{4})-(\d{2})-(\d{2})/);
      if (m) $('lg-u').textContent = `Último proyecto radicado: ${dia(m[2], m[3])}.`; }).catch(() => {}); }

  /* 4. Las barras de votación entran cuando el bloque se ve. */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('ya')), { threshold: .35 }); document.querySelectorAll('.entra-v').forEach(e => quieto ? e.classList.add('ya') : io.observe(e));
}
