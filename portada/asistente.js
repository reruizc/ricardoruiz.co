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
.yo .esc{position:relative;background:${FONDO}!important;overflow:hidden;container-type:size;min-height:210px}
.asi-g{position:absolute;top:50%;right:3%;width:55%;box-sizing:border-box;background:var(--quiet);color:var(--ink);border:1px solid var(--line);border-radius:20px 20px 20px 5px;padding:clamp(10px,3cqw,17px);box-shadow:0 6px 20px #0d101714;transform:translateY(-50%);transition:opacity .2s;z-index:3}
.asi-g.izq{right:auto;left:3%;border-radius:20px 20px 5px 20px}
.asi-g[hidden]{display:block!important;opacity:0;pointer-events:none;visibility:hidden}
.yo .asi-g p{margin:0;max-width:none;font-size:clamp(16px,4.15cqw,21px);line-height:1.32;text-wrap:pretty}
.asi-g a{display:block;margin-top:9px;color:var(--blue);font-weight:600}
.asi-g a:hover,.asi-g a:focus-visible{text-decoration:underline}
.asi-m{position:absolute;left:0;bottom:1%;height:min(98cqh,62cqw,430px);aspect-ratio:360/400;padding:0;border:0;background:none;cursor:pointer;display:block;transform:translateX(-50%);clip-path:inset(0 17%)}
.asi-m i,.asi-m .w{position:absolute;inset:0;background:url(${POSES}) 0 0/400% 200% no-repeat}
.asi-m .w{opacity:0}
.asi-m.anda .w{opacity:1}
.asi-m.anda i{opacity:0!important}
.asi-m.izq .w,.asi-m.derecha i{transform:scaleX(-1)}
@container (max-height:245px){.yo .asi-g p{font-size:clamp(15px,4.15cqw,18px)}.asi-g{padding:10px}}
@media(prefers-reduced-motion:reduce){.asi-g,.asi-m i,.asi-m .w{transition:none}}`;
  document.head.append(css);
  esc.innerHTML = `<div class="asi-g" id="asi-g" role="status" aria-live="polite" hidden><p id="asi-t"></p></div><button type="button" class="asi-m" id="asi-p" aria-label="Ricardo, el guía de la página: muestra el siguiente aviso"><i></i><span class="w"></span></button>`;
  const g = esc.querySelector('.asi-g'), t = g.querySelector('p'), m = esc.querySelector('button'), w = m.querySelector('.w');
  const celda = i => `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 100}%`;
  let n = -1, derecha = false, visible = true, reloj, animacion;
  const extremo = () => derecha ? 80 : 20;
  function decir(i) {
    clearTimeout(reloj);
    cancelAnimationFrame(animacion);
    n = i % AVISOS.length;
    const [txt, actitud, href, etiqueta] = AVISOS[n];
    const enlace = document.createElement('a');
    enlace.href = href;
    enlace.textContent = etiqueta;
    t.replaceChildren(txt, enlace);
    g.classList.toggle('izq', derecha);
    m.classList.toggle('derecha', derecha);
    m.style.left = extremo() + '%';
    m.style.bottom = '1%';
    m.classList.remove('anda');
    m.querySelector('i').style.backgroundPosition = celda(POSE[actitud]);
    g.hidden = false;
    if (!quieto) reloj = setTimeout(cruzar, 6800);
  }
  // La lámina mezcla contactos y pasos intermedios. Al cruzar los pies
  // se invierte el orden de las poses para completar el segundo apoyo.
  const ciclo = [0, 2, 1, 5, 6, 4, 7, 5, 1, 2];
  let listo = false;
  function cruzar() {
    if (!visible || document.hidden || g.matches(':focus-within,:hover') || m.matches(':focus-visible') || !esc.clientWidth) {
      reloj = setTimeout(cruzar, 900);
      return;
    }
    if (!listo) return decir(n + 1);
    g.hidden = true;
    const desde = extremo();
    m.classList.toggle('izq', derecha);
    derecha = !derecha;
    const distancia = Math.abs(extremo() - desde) * esc.clientWidth / 100;
    const pasos = Math.max(2, Math.round(distancia / (m.offsetHeight * .42)));
    const duracion = pasos * 490 + 150;
    const inicio = performance.now();
    m.classList.add('anda');
    function avanzar(ahora) {
      const u = Math.min(1, Math.max(0, (ahora - inicio) / duracion));
      // Arranque y frenado cortos. La distancia recorrida gobierna los pies.
      const r = .15;
      const p = (u < r ? u*u/(2*r) : u > 1-r ? 1-r - (1-u)**2/(2*r) : u-r/2) / (1-r);
      const fase = p * pasos;
      m.style.left = (desde + (extremo() - desde) * p) + '%';
      m.style.bottom = (1 + .8 * Math.sin(Math.PI * fase)**2) + '%';
      w.style.backgroundPosition = celda(ciclo[Math.round(fase * 5 + 2) % ciclo.length]);
      if (u < 1) animacion = requestAnimationFrame(avanzar);
      else decir(n + 1);
    }
    avanzar(inicio);
  }
  if (!quieto && PASOS) {
    const imagen = new Image();
    imagen.onload = () => { w.style.backgroundImage = 'url(' + PASOS + ')'; listo = true; };
    imagen.src = PASOS;
  }
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(esc);
  m.onclick = () => { if (!m.classList.contains('anda')) decir(n + 1); };
  decir(0);
})();
