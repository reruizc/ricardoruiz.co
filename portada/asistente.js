/* Ricardo, el guía de la portada. Vive en el cuadro de la tarjeta azul (#escena): camina, cambia de actitud y va diciendo avisos
   cortos que llevan a partes de la página. No es un chat: no recibe preguntas ni llama a ningún servicio. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, esc = document.getElementById('escena'); if (!esc) return;
  const DIR = 'portada/ricardo/', POSES = DIR + 'ricardo-poses-v5.webp', PASOS = esc.dataset.pasos ? DIR + esc.dataset.pasos : '', FONDO = '#f5f3de';
  const POSE = { atento: 0, saluda: 1, escucha: 2, piensa: 3, explica: 4, lupa: 5, idea: 6, celebra: 7 };
  /* Avisos: lo que dice, la actitud y adónde lleva. Todo sale de lo que ya hay en la página. */
  const AVISOS = [
    ['Hola, soy Ricardo. ¿Quieres saber más de mí?', 'saluda', 'perfil.html', 'Abre mi perfil'],
    ['Baja un poco: los puestos de votación arman el mapa de Colombia.', 'explica', '#hist', 'Ver el mapa'],
    ['Aquí están los resultados desde 2010, hasta la mesa.', 'lupa', 'electoral.html', 'Ir a Electoral'],
    ['¿Tienes campaña en 2027? Candidato 360 te muestra tu territorio y tu meta de votos.', 'idea', 'candidato-360.html', 'Conocer Candidato 360'],
    ['La reforma tributaria pasó a sanción presidencial. Sigo su trámite día a día.', 'piensa', 'ley-de-rescate-avance.html', 'Ver en qué va'],
    ['También puedes recorrer la reforma en un museo en 3D.', 'celebra', 'ley-de-rescate-museo.html', 'Entrar al museo'],
    ['Abajo está el Laboratorio: ocho módulos para diseñar una política pública.', 'explica', 'analisis-estructural.html', 'Entrar al Lab'],
    ['También dicto clases de inteligencia artificial aplicada a proyectos.', 'idea', 'https://calendar.app.google/PGDbTQfmNmtgPud8A', 'Pedir un taller'],
    ['¿Hablamos de tu proyecto? Son 30 minutos.', 'escucha', 'https://calendar.app.google/PGDbTQfmNmtgPud8A', 'Agendar']];
  const css = document.createElement('style'); css.textContent = `
.esc{position:relative;background:${FONDO}!important;overflow:hidden}
.asi-g{position:absolute;top:12px;left:12px;right:12px;background:var(--quiet);color:var(--ink);border:1px solid var(--line);border-radius:20px 20px 20px 6px;padding:14px 16px 13px;box-shadow:0 8px 26px #0d10171f;font-size:15.5px;line-height:1.38;transition:opacity .28s,transform .28s;z-index:3}
.asi-g[hidden]{display:block!important;opacity:0;transform:translateY(8px) scale(.97);pointer-events:none}
.asi-g p{margin:0;max-width:none}.asi-g a{display:inline-block;margin-top:7px;color:var(--blue);font-weight:500}
.asi-m{position:absolute;left:0;bottom:0;height:min(74%,350px);aspect-ratio:360/400;padding:0;cursor:pointer;display:block;transform:translateX(var(--x,24px));transition:transform var(--d,0s) linear,height .3s}
.asi-m i{position:absolute;inset:0;background:url(${POSES}) 0 0/400% 200% no-repeat;transition:opacity .22s ease}
.asi-m i.b{opacity:0}.asi-m.cruce i.a{opacity:0}.asi-m.cruce i.b{opacity:1}
.asi-m .w{position:absolute;inset:0;opacity:0;transition:opacity .16s;background-repeat:no-repeat;background-size:400% 200%}
.asi-m.anda .w{opacity:1}.asi-m.anda i{opacity:0!important}.asi-m.izq .w{transform:scaleX(-1)}
.asi-m.bal{animation:asi-bal .5s ease-in-out infinite}@keyframes asi-bal{0%,100%{margin-bottom:0}50%{margin-bottom:5px}}
@media(prefers-reduced-motion:reduce){.asi-g,.asi-m,.asi-m i,.asi-m .w{transition:none}.asi-m.bal{animation:none}}`; document.head.append(css);
  esc.innerHTML = `<div class="asi-g" id="asi-g" role="status" aria-live="polite" hidden><p id="asi-t"></p></div><button class="asi-m" id="asi-p" aria-label="Ricardo, el guía de la página: muestra el siguiente aviso"><i class="a"></i><i class="b"></i><span class="w"></span></button>`;
  const $ = i => document.getElementById(i), g = $('asi-g'), t = $('asi-t'), m = $('asi-p'), [ca, cb] = m.querySelectorAll('i'), w = m.querySelector('.w'), esperar = ms => new Promise(r => setTimeout(r, ms));
  const celda = i => `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 100}%`;
  /* Cambio de actitud con fundido entre dos capas, para que no salte de una pose a otra. */
  let cara = 0, actual = -1; const pose = n => { const i = POSE[n]; if (i === actual) return; actual = i; const sig = cara ? ca : cb; sig.style.backgroundPosition = celda(i); cara ^= 1; m.classList.toggle('cruce', !!cara); };
  ca.style.backgroundPosition = celda(0); actual = 0;
  const talla = () => requestAnimationFrame(() => { const alto = esc.clientHeight, libre = g.hidden ? alto : alto - g.offsetHeight - 22; m.style.height = Math.max(110, Math.min(350, alto * .74, libre)) + 'px'; });
  let n = -1; const decir = i => { n = (i + AVISOS.length) % AVISOS.length; const [txt, p, h, e] = AVISOS[n]; t.innerHTML = `${txt}<br><a href="${h}">${e} →</a>`; g.hidden = false; pose(p); talla(); };
  const callar = () => { g.hidden = true; pose('atento'); talla(); };

  /* Caminata: con lámina de pasos de perfil, ocho cuadros a un ritmo atado a la distancia, para que el pie no resbale. Sin ella, se desliza con un balanceo. */
  let x = 24, visible = true, pasos = false, reloj = 0;
  if (PASOS) { const im = new Image(); im.onload = () => { pasos = true; w.style.backgroundImage = `url(${PASOS})`; }; im.src = PASOS; }
  /* La figura ocupa el tercio central de su casilla: se deja que la casilla sobresalga para que camine de borde a borde. */
  const rango = () => [-m.offsetWidth * .28, Math.max(-m.offsetWidth * .28, esc.clientWidth - m.offsetWidth * .72)], poner = (v, seg = 0) => { x = v; m.style.setProperty('--d', seg + 's'); m.style.setProperty('--x', v + 'px'); };
  const andar = async hasta => { const dist = hasta - x, lejos = Math.abs(dist); if (lejos < 40) return;
    /* Cada paso avanza 0,445 de la altura (la separación de los pies en el cuadro de contacto). Cuatro cuadros = dos pasos. */
    const CUADRO = 200, SEQ = [0, 1, 3, 5], seg = lejos / (pasos ? m.offsetHeight * .89 / (SEQ.length * CUADRO / 1000) : 120);
    pose('atento'); await esperar(140); m.classList.toggle('izq', dist < 0);
    if (pasos) { let f = 0; w.style.backgroundPosition = celda(SEQ[0]); m.classList.add('anda'); reloj = setInterval(() => { f = (f + 1) % SEQ.length; w.style.backgroundPosition = celda(SEQ[f]); }, CUADRO); } else m.classList.add('bal');
    poner(hasta, seg); await esperar(seg * 1000); clearInterval(reloj); m.classList.remove('anda', 'bal'); await esperar(180); };
  const centro = () => { const [a, b] = rango(); return a + (b - a) * .42; };
  new IntersectionObserver(es => visible = es[0].isIntersecting, { threshold: .2 }).observe(esc);
  addEventListener('resize', () => { talla(); const [a, b] = rango(); poner(Math.min(b, Math.max(a, x))); });
  let turno = 0; m.onclick = () => { turno++; decir(n + 1); };
  if (quieto) { poner(centro()); decir(0); return; }
  (async () => {
    poner(-m.offsetWidth * .8); await esperar(400); await andar(centro()); decir(0);
    for (;;) { const mio = turno; await esperar(6200); if (turno !== mio) continue; if (!visible || document.hidden) continue;
      callar(); await esperar(500); const [a, b] = rango(), mitad = (a + b) / 2; /* cruza siempre al otro lado, para que el paseo se note */
      await andar(x < mitad ? mitad + (b - mitad) * (.35 + .65 * Math.random()) : a + (mitad - a) * .65 * Math.random()); if (turno !== mio) continue; decir(n + 1); }
  })();
})();
