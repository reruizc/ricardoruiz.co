/* Movimiento de la portada de Caudal (caudal-portada.html y caudal-pronto.html).
   Todo es mejora progresiva: sin este archivo la página se lee igual. Respeta
   prefers-reduced-motion (y body.motion-paused, si alguna página lo pone).
   Los estilos viven al final de caudal-ui.css y de caudal-public.css. */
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
  /* ── 6. Categorías y píldora de «El problema»: entran al verse ── */
  const cats=document.querySelector('.caudal-landing .cats');
  const cuadros=document.querySelector('.caudal-landing .senal-pildora');
  const ver2=new IntersectionObserver(es=>{
    es.forEach(e=>{ if(!e.isIntersecting) return; ver2.unobserve(e.target); e.target.classList.add('visto');
      // pasada la entrada escalonada, las filas responden sin retraso
      if(e.target===cats) setTimeout(()=>cats.classList.add('listo'),1400); });
  },{threshold:.18});
  [cats,cuadros].forEach(el=>el&&ver2.observe(el));

  /* ── 7. Así funciona: un reloj de arena de puntos que se vuelve radar al bajar ──
     Los cuatro pasos de la página pasan uno por uno junto al dibujo, que avanza
     con el scroll: las fuentes se recogen en el reloj (01), la arena cae y solo
     queda la señal (02), el vidrio se abre en círculos (03) y termina en la Rosa
     de los Vientos (04). Sin este bloque quedan los cuatro pasos en fila. */
  (function(){
    const sec=document.getElementById('como-funciona'), grid=sec&&sec.querySelector('.step-grid');
    const pasos=grid?[...grid.querySelectorAll('.feat')]:[]; if(pasos.length<4) return;
    const flujo=document.createElement('div'); flujo.className='flujo';
    const pin=document.createElement('div'); pin.className='flujo-pin';
    const c=document.createElement('canvas'); c.className='flujo-lienzo'; c.setAttribute('aria-hidden','true');
    const marcas=document.createElement('div'); marcas.className='flujo-marcas'; marcas.setAttribute('aria-hidden','true');
    marcas.innerHTML=pasos.map(()=>'<i></i>').join('');
    /* El título de la sección entra a la escena fija: así la pantalla queda
       completa (título, paso y dibujo) en vez de mostrar el título arriba, un
       hueco y el reloj cortado mientras se llega. */
    const cab=sec.querySelector('.sec-head'), texto=document.createElement('div'); texto.className='flujo-texto';
    grid.parentNode.insertBefore(flujo,grid); flujo.appendChild(pin); if(cab) texto.appendChild(cab); texto.appendChild(grid); pin.append(texto,c,marcas);
    /* El mapa del fondo va en una capa fija del alto de la ventana. Puesto como
       fondo de la sección, que ahora mide tres pantallas, `cover` lo estiraba al
       triple y se veía pixelado. */
    const fondo=document.createElement('div'); fondo.className='flujo-fondo'; fondo.setAttribute('aria-hidden','true'); sec.insertBefore(fondo,sec.firstChild);
    sec.classList.add('flujo-on');
    const g=c.getContext('2d'), ticks=[...marcas.children];
    const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), tr=(p,a,b)=>{ const t=lim((p-a)/(b-a)); return t*t*(3-2*t); };
    // azar con semilla: el dibujo es el mismo en cada visita
    let sem=20261224; const az=()=>{ sem=(sem*1664525+1013904223)>>>0; return sem/4294967296; };

    /* Geometría en unidades del radio de la escena. El reloj son dos bulbos de
       vidrio que se encuentran en un cuello; ancho(y) da el medio ancho a cada
       altura, con la panza redonda de un reloj de verdad. */
    const HW=.56, HH=.88, CUELLO=.035, TAPA=.07;
    const ancho=y=>CUELLO+(HW-CUELLO)*Math.pow(Math.sin(Math.min(1,Math.abs(y)/HH)*1.5708),1.35);
    const vidrio=[], arena=[], ANILLOS=[.3,.6,.92];
    (function armar(){
      // el vidrio: puntos parejos a lo largo de cada costado (más juntos = trazo fino)
      const NL=150;
      for(const lado of [-1,1]) for(let i=0;i<=NL;i++){ const y=-HH+2*HH*i/NL; vidrio.push({hx:lado*ancho(y),hy:y}); }
      // las dos tapas, con su grosor: dos filas de puntos cada una
      const NT=44;
      for(const y of [-HH-TAPA,-HH,HH,HH+TAPA]) for(let i=0;i<=NT;i++) vidrio.push({hx:(-HW-.09)+(2*HW+.18)*i/NT,hy:y});
      // en el radar, el vidrio se reparte en tres círculos, en proporción a su largo
      const tot=ANILLOS.reduce((a,b)=>a+b,0); let k=0;
      ANILLOS.forEach((r,j)=>{ const n=j===ANILLOS.length-1?vidrio.length-k:Math.round(vidrio.length*r/tot);
        for(let i=0;i<n&&k<vidrio.length;i++,k++){ const a=i/n*6.2832-1.5708; vidrio[k].rx=Math.cos(a)*r; vidrio[k].ry=Math.sin(a)*r; } });
      vidrio.forEach(m=>{ m.f=az()*6.28; });
      /* La arena: arriba descansa sobre el cuello con la superficie casi plana;
         abajo forma un montón, más alto en el centro. */
      const NS=560, arriba=[], abajo=[];
      while(arriba.length<NS){ const y=-HH*(.05+.5*Math.pow(az(),.7)), x=(az()*2-1)*ancho(y)*.94; arriba.push([x,y]); }
      while(abajo.length<NS){ const x=(az()*2-1)*HW*.92, cima=HH*(.52+.4*Math.pow(Math.abs(x)/(HW*.92),1.3)), y=cima+az()*(HH*.985-cima);
        if(Math.abs(x)<ancho(y)*.95) abajo.push([x,y]); }
      arriba.sort((a,b)=>b[1]-a[1]);       // sale primero lo que está junto al cuello
      abajo.sort((a,b)=>b[1]-a[1]);        // y se asienta de abajo hacia arriba
      for(let i=0;i<NS;i++){
        arena.push({tx:arriba[i][0],ty:arriba[i][1],bx:abajo[i][0],by:abajo[i][1], o:i/NS, d:az(), f:az()*6.28, r:.75+az()*.6, k:Math.floor(az()*3), s:false});
      }
      // las pocas que quedan como señal: van a un punto del radar
      const SEN=[[.2,-.42],[.5,-.3],[.62,.16],[-.3,-.22],[-.52,.3],[.16,.5],[-.14,.7],[.36,.74],[-.66,-.34]];
      SEN.forEach((q,j)=>{ const p=arena[Math.floor((j+.5)/SEN.length*NS)]; p.s=true; p.rx=q[0]; p.ry=q[1]; });
    })();

    let W=0,H=0,R=1,cx=0,cy=0,P=0,Q=0,ve=false,ult=-1,px=1;
    const medir=()=>{ const d=Math.min(devicePixelRatio||1,3); W=c.clientWidth; H=c.clientHeight; if(!W||!H) return;
      c.width=Math.round(W*d); c.height=Math.round(H*d); g.setTransform(d,0,0,d,0,0);
      R=Math.min(W*.42,H*.43); cx=W/2; cy=H/2; px=Math.max(.8,Math.min(1.25,R/230)); ult=-1; };
    const prog=()=>{ const rec=flujo.offsetHeight-pin.offsetHeight; return rec>40?lim(-flujo.getBoundingClientRect().top/rec):1; };
    // la llegada: de 0 a 1 mientras la escena sube hasta quedar fija. Con eso se
    // recoge la arena, para que el reloj ya esté lleno cuando la pantalla se fija.
    const llegada=()=>lim(1-flujo.getBoundingClientRect().top/(innerHeight*.8));
    const VENT=[[-1,.2],[.2,.48],[.48,.74],[.74,2]];
    const TINTA='31,252,227', ALFA=[.5,.75,1];

    function dibujar(seg){
      g.clearRect(0,0,W,H);
      // una sombra suave detrás, para que los puntos se lean sobre el mapa del fondo
      const som=g.createRadialGradient(cx,cy,R*.2,cx,cy,R*1.3); som.addColorStop(0,'rgba(51,51,51,.86)'); som.addColorStop(1,'rgba(51,51,51,0)');
      g.fillStyle=som; g.fillRect(0,0,W,H);
      const cae=tr(P,.08,.44), abre=tr(P,.5,.74), rosa=tr(P,.72,.9), reloj=1-tr(P,.48,.58);
      // círculos, ejes y barrido del radar
      if(abre>0){ g.lineWidth=1;
        ANILLOS.forEach((r,j)=>{ g.strokeStyle=`rgba(${TINTA},${.16*abre*(j===2?1.4:1)})`; g.beginPath(); g.arc(cx,cy,r*R,0,6.2832); g.stroke(); }); }
      if(rosa>0){
        g.lineWidth=1; g.strokeStyle=`rgba(${TINTA},${.22*rosa})`; g.beginPath();
        g.moveTo(cx-R*.98*rosa,cy); g.lineTo(cx+R*.98*rosa,cy); g.moveTo(cx,cy-R*.98*rosa); g.lineTo(cx,cy+R*.98*rosa); g.stroke();
        const a=seg*.9, grad=g.createConicGradient?g.createConicGradient(a,cx,cy):null;
        if(grad){ grad.addColorStop(0,`rgba(${TINTA},0)`); grad.addColorStop(.82,`rgba(${TINTA},0)`); grad.addColorStop(1,`rgba(${TINTA},${.26*rosa})`);
          g.fillStyle=grad; g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,ANILLOS[2]*R,0,6.2832); g.fill(); }
        // la estrella de cuatro puntas del centro
        const e=R*.2*rosa; g.fillStyle=`rgba(${TINTA},${.95*rosa})`; g.beginPath();
        [[0,-1],[.16,-.16],[1,0],[.16,.16],[0,1],[-.16,.16],[-1,0],[-.16,-.16]].forEach((q,i)=>g[i?'lineTo':'moveTo'](cx+q[0]*e,cy+q[1]*e)); g.closePath(); g.fill();
        g.fillStyle=`rgba(255,255,255,${.9*rosa})`; g.font=`600 ${Math.max(11,R*.075)}px elza,Helvetica,Arial,sans-serif`; g.textAlign='center'; g.textBaseline='middle';
        [['N',0,-1],['E',1,0],['S',0,1],['O',-1,0]].forEach(q=>g.fillText(q[0],cx+q[1]*R*1.08,cy+q[2]*R*1.08));
      }
      /* El vidrio, primero como trazo continuo y fino (se ve nítido a cualquier
         tamaño) y encima los puntos, que son los que después arman los círculos. */
      if(reloj>0){
        g.lineWidth=1; g.lineJoin='round'; g.strokeStyle=`rgba(255,255,255,${.34*reloj})`;
        for(const lado of [-1,1]){ g.beginPath(); for(let i=0;i<=60;i++){ const y=-HH+2*HH*i/60; g[i?'lineTo':'moveTo'](cx+lado*ancho(y)*R,cy+y*R); } g.stroke(); }
        g.strokeStyle=`rgba(255,255,255,${.5*reloj})`;
        for(const s of [-1,1]){ g.strokeRect(cx-(HW+.09)*R, cy+s*HH*R-(s<0?TAPA*R:0), (2*HW+.18)*R, TAPA*R); }
        // el brillo del vidrio: un arco corto en cada bulbo
        g.strokeStyle=`rgba(255,255,255,${.16*reloj})`;
        for(const s of [-1,1]){ g.beginPath(); for(let i=0;i<=20;i++){ const y=s*HH*(.5+.38*i/20); g[i?'lineTo':'moveTo'](cx-ancho(y)*R*.8,cy+y*R); } g.stroke(); }
        // el hilo de arena que baja por el cuello mientras cae
        if(cae>0&&cae<1){ const hilo=Math.min(1,cae*6)*Math.min(1,(1-cae)*6);
          g.strokeStyle=`rgba(${TINTA},${.55*hilo})`; g.beginPath(); g.moveTo(cx,cy-HH*.04*R); g.lineTo(cx,cy+HH*.9*R); g.stroke(); }
      }
      const rp=1.05*px;
      g.fillStyle=`rgba(255,255,255,${.5+.28*abre})`; g.beginPath();
      for(const m of vidrio){
        const x=cx+(m.hx+(m.rx-m.hx)*abre)*R+Math.sin(seg*1.1+m.f)*.5*abre, y=cy+(m.hy+(m.ry-m.hy)*abre)*R+Math.cos(seg*.9+m.f)*.5*abre;
        g.moveTo(x+rp,y); g.arc(x,y,rp,0,6.2832);
      }
      g.fill();
      // la arena, en tres tonos para que el montón tenga cuerpo
      const senales=[], G=1-abre;
      for(let b=0;b<3&&G>.02;b++){
        g.fillStyle=`rgba(${TINTA},${ALFA[b]*G})`; g.beginPath();
        for(const p of arena){
          if(p.k!==b||p.s&&abre>0) continue;
          /* 01 · el reloj se va llenando mientras llega: cada grano aparece y cae
             un tramo corto hasta su sitio, del cuello hacia arriba. Antes venían
             de todos lados y a Ricardo le pareció desordenado. */
          const u=tr(Q,p.o*.6,.4+p.o*.6); if(u<.03) continue;
          let x=p.tx, y=p.ty-(1-u)*.28;
          const e=lim(cae*1.7-p.o*.7);                           // 02 · cae por el cuello
          if(e>0){ const k=e*e*(3-2*e);
            if(k<.5){ const t=k*2; x=p.tx*(1-t); y=p.ty*(1-t); }
            else{ const t=(k-.5)*2; x=p.bx*t; y=p.by*t; } }
          y+=abre*.1;                                            // 03 · se desvanece lo que no es señal
          const X=cx+x*R, Y=cy+y*R, r=p.r*px*u; g.moveTo(X+r,Y); g.arc(X,Y,r,0,6.2832);
        }
        g.fill();
      }
      if(abre>0) for(const p of arena){ if(!p.s) continue;
        senales.push([cx+(p.bx+(p.rx-p.bx)*abre)*R, cy+(p.by+(p.ry-p.by)*abre)*R, p.f]); }
      // 04 · las señales laten en el radar
      for(const s of senales){
        const lat=.5+.5*Math.sin(seg*2.2+s[2]), r=(1.6+2.2*abre)*px;
        g.fillStyle=`rgba(${TINTA},${.2*abre})`; g.beginPath(); g.arc(s[0],s[1],r+(4+6*lat*rosa)*px,0,6.2832); g.fill();
        g.fillStyle='#fff'; g.beginPath(); g.arc(s[0],s[1],r,0,6.2832); g.fill();
      }
    }
    function cuadro(ms){
      if(!ve) return;
      P=prog(); Q=llegada();
      if(W&&H) dibujar(ms/1000);
      if(P!==ult){ ult=P;
        pasos.forEach((el,i)=>{ const [a,b]=VENT[i], o=tr(P,a,a+.045)*(1-tr(P,b-.045,b));
          el.style.opacity=o; el.style.visibility=o>.01?'visible':'hidden'; el.style.transform=`translateY(${(1-o)*(P<(a+b)/2?18:-18)}px)`;
          ticks[i].style.setProperty('--p',lim((P-Math.max(0,a))/(Math.min(1,b)-Math.max(0,a)))); });
      }
      requestAnimationFrame(cuadro);
    }
    new ResizeObserver(medir).observe(c); medir();
    new IntersectionObserver(es=>{ const antes=ve; ve=es[0].isIntersecting; if(ve&&!antes) requestAnimationFrame(cuadro); },{rootMargin:'120px'}).observe(flujo);
  })();
})();
