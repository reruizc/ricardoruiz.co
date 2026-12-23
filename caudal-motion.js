/* Movimiento de la portada de Caudal (caudal-portada.html y caudal-pronto.html).
   Todo es mejora progresiva: sin este archivo la página se lee igual. Respeta
   «Pausar movimiento» (body.motion-paused) y prefers-reduced-motion, igual que
   caudal-ui.js. Los estilos viven al final de caudal-ui.css. */
(function(){
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stopped=()=>reduced.matches||document.body.classList.contains('motion-paused');
  if(reduced.matches||!('IntersectionObserver' in window)) return;
  document.body.classList.add('mov');

  /* ── 1. Títulos que suben palabra por palabra ── */
  function partir(el){
    let k=0;
    (function walk(n){
      [...n.childNodes].forEach(c=>{
        if(c.nodeType===3){
          const frag=document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(p=>{
            if(!p) return;
            if(/^\s+$/.test(p)){ frag.appendChild(document.createTextNode(' ')); return; }
            const o=document.createElement('span'); o.className='pal';
            const i=document.createElement('span'); i.textContent=p; i.style.setProperty('--i',k++);
            o.appendChild(i); frag.appendChild(o);
          });
          n.replaceChild(frag,c);
        } else if(c.nodeType===1){
          if(c.classList.contains('rota')){ c.style.setProperty('--i',k++); return; }
          if(c.tagName!=='BR') walk(c);
        }
      });
    })(el);
  }
  const titulos=[...document.querySelectorAll('.caudal-landing .hero h1, .caudal-landing .sec-head h2, .caudal-landing .final h2')];
  titulos.forEach(partir);

  /* ── 2. Lo que se marca como visto al entrar en pantalla ── */
  const ver=new IntersectionObserver(es=>{
    es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visto'); ver.unobserve(e.target); } });
  },{threshold:.25});
  [...titulos, ...document.querySelectorAll('.caudal-landing .feat')].forEach(el=>ver.observe(el));

  /* ── 3. La palabra que cambia en el titular ── */
  const rota=document.querySelector('.caudal-landing .rota');
  if(rota){
    const palabras=(rota.dataset.palabras||'').split('|').filter(Boolean);
    const dentro=document.createElement('span'); dentro.className='rota-in'; dentro.textContent=rota.textContent;
    rota.textContent=''; rota.appendChild(dentro);
    const ancho=t=>{ const m=document.createElement('span'); m.className='rota-in'; m.style.cssText='position:absolute;visibility:hidden';
      m.textContent=t; rota.appendChild(m); const w=m.getBoundingClientRect().width; m.remove(); return w; };
    const fijar=()=>{ rota.style.width=ancho(dentro.textContent)+'px'; };
    let i=0;
    if(palabras.length>1 && dentro.animate){
      (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(fijar);
      addEventListener('resize',fijar);
      setInterval(()=>{
        if(stopped()||document.hidden) return;
        i=(i+1)%palabras.length;
        const sale=dentro.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-.4em)'}],{duration:280,easing:'ease-in',fill:'forwards'});
        sale.onfinish=()=>{
          dentro.textContent=palabras[i]; fijar(); sale.cancel();
          dentro.animate([{opacity:0,transform:'translateY(.45em)'},{opacity:1,transform:'translateY(0)'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'});
        };
      },2900);
    }
  }

  /* ── 4. Cifras del hero que cuentan hasta su valor ──
     El número final es SIEMPRE el texto que ya traía la página (viene de
     caudal-cifras.js): aquí solo se anima el camino, nunca se calcula la cifra. */
  const miles=v=>String(v).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  const cifras=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(!e.isIntersecting) return; cifras.unobserve(e.target);
      const el=e.target, texto=el.textContent.trim();
      if(!/^\d{1,3}(\.\d{3})*$/.test(texto)||stopped()) return;
      const fin=parseInt(texto.replace(/\./g,''),10), t0=performance.now(), dur=1500;
      /* Mientras cuenta, el lector de pantalla y quien copie el texto reciben la cifra
         real: el conteo va en un span aria-hidden y la real en uno solo para lectores. */
      const real=document.createElement('span'); real.className='solo-lector'; real.textContent=texto;
      const vis=document.createElement('span'); vis.setAttribute('aria-hidden','true'); vis.textContent='0';
      el.textContent=''; el.append(real,vis);
      (function paso(t){
        const p=Math.min(1,(t-t0)/dur), s=1-Math.pow(1-p,3);
        if(p<1 && !stopped() && vis.isConnected){ vis.textContent=miles(Math.round(fin*s)); requestAnimationFrame(paso); }
        else if(vis.isConnected){ el.textContent=texto; }
      })(t0);
    });
  },{threshold:.6});
  document.querySelectorAll('.caudal-landing .stat .n').forEach(el=>cifras.observe(el));

  /* ── 5. Línea de avance de lectura bajo la barra ── */
  const nav=document.querySelector('.caudal-landing .electoral-nav');
  if(nav){
    const barra=document.createElement('span'); barra.className='progreso'; barra.setAttribute('aria-hidden','true'); nav.appendChild(barra);
    let pend=false;
    const pinta=()=>{ pend=false; const h=document.documentElement, max=h.scrollHeight-h.clientHeight;
      barra.style.transform='scaleX('+(max>0?Math.min(1,h.scrollTop/max):0)+')'; };
    addEventListener('scroll',()=>{ if(!pend){ pend=true; requestAnimationFrame(pinta); } },{passive:true});
    pinta();
  }
})();
