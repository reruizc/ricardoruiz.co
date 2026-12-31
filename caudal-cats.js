/* Categorías de Caudal en lista (dic-2026).
   Un mismo componente para la portada (caudal-portada.html, caudal-pronto.html) y
   para el inicio de la plataforma (caudal.html): una línea por categoría y un
   panel con el detalle de la seleccionada. Los estilos viven en caudal-ui.css.

   caudalCats(el, {
     pillars,            // [{id,name,status,n,unit,desc,fuentes}]
     destino(p),         // href de «Abrir esta categoría», o '' si no se puede abrir
     abrir(p, ev),       // opcional: intercepta el clic (el router de caudal.html)
     detalle(p),         // opcional: «Ver las N fuentes» (el diálogo de la portada)
     vista(p),           // opcional: HTML del panel para otra lista del sitio
     inicial,            // id de la fila que se abre al montar la lista
     rotulo,             // rótulo accesible de la lista
     arte: true|false,   // la ilustración de la categoría arriba del panel
     auto: true|false    // avanza sola mientras nadie toca (solo en la portada)
   })                                                                         */
(function(){
  'use strict';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ── Una ilustración por categoría, hecha de puntos ───────────────────────
     Mismo lenguaje del reloj de arena y del radar de la portada: cada figura es
     un conjunto de puntos, y al cambiar de categoría los puntos de una se
     reacomodan para formar la siguiente (la primera vez llegan sueltos y se
     arman). Reemplazan las fotos, que eran oscuras, y la primera versión de
     línea, que a Ricardo le pareció simplista.
     Cada figura se dibuja en una caja de 320 × 170 y devuelve {p, l}:
       p  puntos [x, y, tipo]   tipo 0 tenue · 1 claro · 2 turquesa · 3 late
       l  trazos finos [x1,y1,x2,y2] que aparecen cuando la figura ya se armó */
  const TAU=Math.PI*2;
  const linea=(x1,y1,x2,y2,n,t=1)=>Array.from({length:n},(_,i)=>[x1+(x2-x1)*i/(n-1||1), y1+(y2-y1)*i/(n-1||1), t]);
  const arco=(cx,cy,rx,ry,a0,a1,n,t=1)=>Array.from({length:n},(_,i)=>{ const a=a0+(a1-a0)*i/(n-1||1); return [cx+Math.cos(a)*rx, cy+Math.sin(a)*ry, t]; });
  const malla=(x,y,cols,filas,dx,dy,t=1)=>{ const o=[]; for(let f=0;f<filas;f++) for(let c=0;c<cols;c++) o.push([x+c*dx,y+f*dy,t]); return o; };
  const marco=(x,y,w,h,paso,t=1)=>[...linea(x,y,x+w,y,Math.round(w/paso)+1,t),...linea(x+w,y,x+w,y+h,Math.round(h/paso)+1,t),...linea(x+w,y+h,x,y+h,Math.round(w/paso)+1,t),...linea(x,y+h,x,y,Math.round(h/paso)+1,t)];
  const COLOMBIA=[173,11.6,0,159,17.2,0,164.6,17.2,0,139.4,22.8,0,145,22.8,0,150.6,22.8,0,156.2,22.8,0,161.8,22.8,0,136.6,28.4,0,142.2,28.4,0,147.8,28.4,0,153.4,28.4,0,159,28.4,0,139.4,34,0,145,34,0,150.6,34,0,156.2,34,0,131,39.6,0,136.6,39.6,0,142.2,39.6,0,147.8,39.6,0,153.4,39.6,0,159,39.6,0,128.2,45.2,0,133.8,45.2,2,139.4,45.2,2,145,45.2,0,150.6,45.2,0,156.2,45.2,0,161.8,45.2,0,119.8,50.8,0,125.4,50.8,2,131,50.8,2,136.6,50.8,2,142.2,50.8,2,147.8,50.8,0,153.4,50.8,0,159,50.8,0,164.6,50.8,0,117,56.4,0,122.6,56.4,0,128.2,56.4,2,133.8,56.4,2,139.4,56.4,2,145,56.4,2,150.6,56.4,0,156.2,56.4,0,161.8,56.4,0,167.4,56.4,0,119.8,62,0,125.4,62,2,131,62,2,136.6,62,2,142.2,62,2,147.8,62,0,153.4,62,0,159,62,0,164.6,62,0,170.2,62,0,175.8,62,0,181.4,62,0,187,62,0,122.6,67.6,0,128.2,67.6,2,133.8,67.6,2,139.4,67.6,2,145,67.6,2,150.6,67.6,0,156.2,67.6,0,161.8,67.6,0,167.4,67.6,0,173,67.6,0,178.6,67.6,0,184.2,67.6,0,189.8,67.6,0,195.4,67.6,0,201,67.6,0,206.6,67.6,0,212.2,67.6,0,119.8,73.2,0,125.4,73.2,0,131,73.2,2,136.6,73.2,2,142.2,73.2,0,147.8,73.2,0,153.4,73.2,0,159,73.2,0,164.6,73.2,0,170.2,73.2,0,175.8,73.2,0,181.4,73.2,0,187,73.2,0,192.6,73.2,0,198.2,73.2,0,203.8,73.2,0,209.4,73.2,0,122.6,78.8,0,128.2,78.8,0,133.8,78.8,0,139.4,78.8,0,145,78.8,0,156.2,78.8,0,161.8,78.8,0,167.4,78.8,0,173,78.8,0,178.6,78.8,0,184.2,78.8,0,189.8,78.8,0,195.4,78.8,0,201,78.8,0,206.6,78.8,0,119.8,84.4,0,125.4,84.4,0,131,84.4,0,136.6,84.4,0,142.2,84.4,0,147.8,84.4,0,153.4,84.4,0,159,84.4,0,164.6,84.4,0,170.2,84.4,0,175.8,84.4,0,181.4,84.4,0,187,84.4,0,192.6,84.4,0,198.2,84.4,0,203.8,84.4,0,122.6,90,0,128.2,90,0,133.8,90,0,139.4,90,0,145,90,0,150.6,90,0,156.2,90,0,161.8,90,0,167.4,90,0,173,90,0,178.6,90,0,184.2,90,0,189.8,90,0,195.4,90,0,201,90,0,206.6,90,0,119.8,95.6,0,125.4,95.6,0,131,95.6,0,136.6,95.6,0,142.2,95.6,0,147.8,95.6,0,153.4,95.6,0,159,95.6,0,164.6,95.6,0,170.2,95.6,0,175.8,95.6,0,181.4,95.6,0,187,95.6,0,192.6,95.6,0,198.2,95.6,0,203.8,95.6,0,209.4,95.6,0,111.4,101.2,0,117,101.2,0,122.6,101.2,0,128.2,101.2,0,133.8,101.2,0,139.4,101.2,0,145,101.2,0,150.6,101.2,0,156.2,101.2,0,161.8,101.2,0,167.4,101.2,0,173,101.2,0,178.6,101.2,0,184.2,101.2,0,189.8,101.2,0,195.4,101.2,0,201,101.2,0,206.6,101.2,0,212.2,101.2,0,108.6,106.8,0,114.2,106.8,0,119.8,106.8,0,125.4,106.8,0,131,106.8,0,136.6,106.8,0,142.2,106.8,0,147.8,106.8,0,153.4,106.8,0,159,106.8,0,164.6,106.8,0,170.2,106.8,0,175.8,106.8,0,181.4,106.8,0,187,106.8,0,192.6,106.8,0,198.2,106.8,0,203.8,106.8,0,215,106.8,0,111.4,112.4,0,117,112.4,0,122.6,112.4,0,128.2,112.4,0,133.8,112.4,0,139.4,112.4,0,145,112.4,0,150.6,112.4,0,156.2,112.4,0,161.8,112.4,0,167.4,112.4,0,173,112.4,0,178.6,112.4,0,184.2,112.4,0,119.8,118,0,125.4,118,0,131,118,0,136.6,118,0,142.2,118,0,147.8,118,0,153.4,118,0,159,118,0,164.6,118,0,170.2,118,0,175.8,118,0,181.4,118,0,187,118,0,139.4,123.6,0,145,123.6,0,150.6,123.6,0,156.2,123.6,0,161.8,123.6,0,167.4,123.6,0,173,123.6,0,178.6,123.6,0,184.2,123.6,0,147.8,129.2,0,153.4,129.2,0,159,129.2,0,164.6,129.2,0,170.2,129.2,0,175.8,129.2,0,181.4,129.2,0,187,129.2,0,156.2,134.8,0,161.8,134.8,0,167.4,134.8,0,173,134.8,0,178.6,134.8,0,184.2,134.8,0,189.8,134.8,0,159,140.4,0,164.6,140.4,0,170.2,140.4,0,175.8,140.4,0,181.4,140.4,0,187,140.4,0,192.6,140.4,0,161.8,146,0,167.4,146,0,184.2,146,0,189.8,146,0,187,151.6,0,184.2,157.2,0], MEDELLIN=[136.2, 65];
  const FIGURA={
    urna(){
      const p=[...marco(91,72,138,83,5.5), ...linea(121,85,199,85,16,2)];
      p.push(...marco(126,12,68,63,5.4,0), ...linea(138,42,154,58,6,2), ...linea(154,58,182,27,10,2));
      p.push(...linea(91,98,229,98,26,0), ...linea(104,110,104,144,7,0), ...linea(216,110,216,144,7,0));
      return {p,l:[[121,85,199,85]]};
    },
    descarga(){
      const p=[...marco(90,16,140,136,5.5,0), ...linea(160,27,160,101,20,2)];
      p.push(...linea(130,72,160,102,11,2), ...linea(160,102,190,72,11,2));
      p.push(...linea(117,111,117,128,5), ...linea(117,128,203,128,20), ...linea(203,128,203,111,5));
      return {p,l:[[130,72,160,102],[160,102,190,72]]};
    },
    comparador(){
      const p=[];
      for(const [i,h] of [8,14,11,6,13,9].entries()){
        const x=50+i*38;
        p.push(...malla(x,144-h*8,4,h,6,8,i%2?2:1));
      }
      p.push(...linea(32,146,288,146,46,0));
      return {p,l:[[32,146,288,146]]};
    },
    /* El hemiciclo: siete filas de curules en abanico, partidas por cuatro
       pasillos; cada sector con el tono de una bancada, la mesa directiva al
       centro y el muro del recinto alrededor. */
    congreso(){
      const p=[], cx=160, cy=152, pas=[36,72,108,144].map(g=>g*Math.PI/180), tono=[2,1,0,1,2];
      for(let f=0;f<7;f++){ const r=40+f*13.4, n=Math.round(r*Math.PI/5.6);
        for(let i=0;i<n;i++){ const a=Math.PI*(i+.5)/n; if(pas.some(q=>Math.abs(a-q)<.05)) continue;
          const sec=pas.filter(q=>a>q).length; p.push([cx-Math.cos(a)*r*1.12, cy-Math.sin(a)*r, tono[sec]]); } }
      p.push(...arco(cx,cy,150,134,Math.PI,TAU,64,0));                        // el muro del recinto
      p.push(...arco(cx,cy,24,18,Math.PI,TAU,13,1), ...linea(cx-24,cy,cx+24,cy,11,1));   // la mesa directiva
      p.push([cx,cy-9,3],[cx-11,cy-7,3],[cx+11,cy-7,3]);                      // presidente y secretarios
      p.push(...linea(18,cy+7,302,cy+7,48,0));
      return {p, l:pas.map(a=>[cx-Math.cos(a)*30*1.12, cy-Math.sin(a)*30, cx-Math.cos(a)*128*1.12, cy-Math.sin(a)*128])};
    },
    /* Un sello oficial: doble aro, borde dentado, visto bueno al centro y, a
       los lados, los actos que quedan sellados. */
    regulatorio(){
      const p=[], cx=160, cy=85;
      p.push(...arco(cx,cy,60,60,0,TAU,72,1), ...arco(cx,cy,50,50,0,TAU,58,0));
      for(let i=0;i<36;i++){ const a=TAU*i/36, r=i%2?70:66; p.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r, 0]); }
      p.push(...linea(cx-22,cy+2,cx-7,cy+17,9,2), ...linea(cx-7,cy+17,cx+24,cy-16,17,2), ...linea(cx-20,cy-2,cx-7,cy+11,8,2), ...linea(cx-7,cy+11,cx+21,cy-19,16,2));
      p.push(...arco(cx,cy,55,55,-2.2,-.94,9,3).filter((_,i)=>i%4===0));
      for(const x of [14,248]) for(let f=0;f<6;f++) p.push(...linea(x,40+f*18,x+(f%3===2?34:58),40+f*18,f%3===2?7:11,f===2?1:0));
      return {p, l:[[14,31,72,31],[248,31,306,31]]};
    },
    /* La página de un diario: cabezote, foto, columnas de texto; y a un lado,
       la señal que se propaga. */
    medios(){
      const p=[...marco(52,12,176,146,5.6,0)];
      p.push(...malla(64,24,24,2,6.6,5,1));                                   // el cabezote
      p.push(...malla(64,44,10,7,6,6,2));                                     // la foto
      for(let f=0;f<7;f++) p.push(...linea(134,44+f*6,216,44+f*6,f===6?8:13,0));
      for(let c=0;c<3;c++) for(let f=0;f<6;f++) p.push(...linea(64+c*52,98+f*8.6,64+c*52+(f===5?26:44),98+f*8.6,f===5?5:8,0));
      for(let k=0;k<3;k++) p.push(...arco(250,86,20+k*16,26+k*20,-1.05,1.05,10+k*5,k===0?2:1));
      p.push([248,86,3]);
      return {p, l:[[64,36,216,36],[64,92,216,92]]};
    },
    /* Barras de contratación que crecen, hechas de puntos, con su eje, sus
       líneas de referencia y la tendencia por encima. */
    datos(){
      const p=[], hs=[4,7,6,10,9,13,12,17], cima=[];
      hs.forEach((h,i)=>{ const x=52+i*29; p.push(...malla(x,146-h*6.6,3,h,5.6,6.6,i===hs.length-1?2:(i%2?1:0)).map(q=>[q[0],q[1]+6.6,q[2]])); cima.push([x+5.6,146-h*6.6-6]); });
      p.push(...linea(34,152,292,152,47,1), ...linea(34,20,34,152,24,0));
      for(const y of [108,64]) p.push(...linea(40,y,292,y,24,0).filter((_,i)=>i%2===0));
      for(let i=0;i<cima.length-1;i++) p.push(...linea(cima[i][0],cima[i][1],cima[i+1][0],cima[i+1][1],5,2).slice(0,4));
      p.push([cima[7][0],cima[7][1],3]);
      return {p, l:cima.slice(0,-1).map((c,i)=>[c[0],c[1],cima[i+1][0],cima[i+1][1]])};
    },
    /* Un palacio de justicia: frontón con su emblema, friso, seis columnas con
       capitel y base, y la escalinata. */
    control(){
      const p=[...linea(64,56,160,14,26,1),...linea(160,14,256,56,26,1),...linea(64,56,256,56,36,1)];
      for(let f=0;f<4;f++){ const y=26+f*8, m=(y-14)*(96/42); p.push(...linea(160-m+10,y+3,160+m-10,y+3,Math.max(2,Math.round((m-10)/6)),0)); }
      p.push([160,40,3], ...linea(70,63,250,63,34,1), ...linea(74,69,246,69,32,0));
      for(let c=0;c<6;c++){ const x=82+c*31.2; p.push(...linea(x-5,75,x+5,75,3,1), ...malla(x-3,81,2,9,6,5.6,c%2?0:1), ...linea(x-5,133,x+5,133,3,1)); }
      [[66,188,139],[56,208,146],[46,228,153]].forEach(([x,w,y],i)=>p.push(...linea(x,y,x+w,y,Math.round(w/6.4),i===2?1:0)));
      return {p, l:[[64,56,256,56],[46,153,274,153]]};
    },
    /* Un decreto: el pliego con su escudo, el título, el articulado, la firma y
       el sello; detrás asoman los que se expidieron antes. */
    ejecutivo(){
      const p=[...marco(104,12,112,146,5.4,1)];
      p.push(...linea(222,22,232,22,3,0),...linea(232,22,232,150,24,0),...linea(238,32,248,32,3,0),...linea(248,32,248,142,20,0));
      p.push(...linea(88,22,98,22,3,0),...linea(88,22,88,150,24,0));
      p.push(...arco(160,30,9,9,0,TAU,14,2), [160,30,3], ...linea(134,47,186,47,10,1), ...linea(142,54,178,54,7,1));
      for(let f=0;f<8;f++) p.push(...linea(116,66+f*7.6,f===7?164:204,66+f*7.6,f===7?9:16,0));
      p.push(...Array.from({length:18},(_,i)=>[118+i*2.6, 140+Math.sin(i*.9)*4-(i>12?(i-12)*1.2:0), 2]));
      p.push(...arco(192,136,12,12,0,TAU,18,1), ...arco(192,136,6,6,0,TAU,8,2));
      return {p, l:[[116,60,204,60]]};
    },
    /* Un borrador (trazo abierto) y las observaciones que recibe: dos globos de
       diálogo, uno con la respuesta todavía pendiente. */
    sucop(){
      const p=[...marco(34,22,104,128,5.6,0).filter((_,i)=>i%3!==2)];
      p.push(...linea(46,36,104,36,10,1));
      for(let f=0;f<9;f++) p.push(...linea(46,50+f*10,f%4===3?92:126,50+f*10,f%4===3?8:13,0));
      const globo=(x,y,w,h,t,cola)=>{ const o=[...linea(x+8,y,x+w-8,y,Math.round(w/6),t),...arco(x+w-8,y+8,8,8,-1.57,0,4,t),...linea(x+w,y+8,x+w,y+h-8,Math.round(h/7),t),...arco(x+w-8,y+h-8,8,8,0,1.57,4,t),
          ...linea(x+w-8,y+h,x+8,y+h,Math.round(w/6),t),...arco(x+8,y+h-8,8,8,1.57,3.14,4,t),...linea(x,y+h-8,x,y+8,Math.round(h/7),t),...arco(x+8,y+8,8,8,3.14,4.71,4,t)];
        const cx=cola>0?x+w-26:x+26; o.push(...linea(cx,y+h,cx+cola*4,y+h+13,4,t),...linea(cx+cola*4,y+h+13,cx+cola*14,y+h,4,t)); return o; };
      p.push(...globo(160,16,128,54,2,1), [198,43,3],[224,43,3],[250,43,3]);
      p.push(...globo(178,92,112,50,1,-1), ...linea(192,108,276,108,13,0), ...linea(192,120,252,120,10,0));
      return {p, l:[[138,60,160,48],[138,110,178,116]]};
    },
    /* Gacetas apiladas: la de encima abierta, con su cabezote, sus columnas y
       la cinta que marca la página. */
    gacetas(){
      const p=[];
      for(let k=3;k>=1;k--){ const x=92+k*11, y=40-k*9; p.push(...linea(x,y,x+132,y,k===3?19:21,0), ...linea(x+132,y,x+132,y+112,k===3?15:17,0)); }
      p.push(...marco(92,40,132,116,5.6,1), ...malla(104,50,18,2,6.4,5,2), ...linea(104,68,212,68,18,1));
      for(let c=0;c<2;c++) for(let f=0;f<9;f++) p.push(...linea(104+c*58,78+f*8,104+c*58+(f===8?28:50),78+f*8,f===8?5:8,0));
      p.push(...linea(208,40,208,62,5,2),[208,66,3]);
      return {p, l:[[158,76,158,148]]};
    },
    /* Colombia en puntos, con Antioquia encendida y Medellín latiendo. */
    territorial(){
      const p=[]; for(let i=0;i<COLOMBIA.length;i+=3) p.push([COLOMBIA[i],COLOMBIA[i+1],COLOMBIA[i+2]]);
      p.push([MEDELLIN[0],MEDELLIN[1],3]);
      for(let k=0;k<3;k++) p.push(...arco(MEDELLIN[0],MEDELLIN[1],13+k*10,13+k*10,-2.5,.9,8+k*4,k?0:1));
      p.push(...linea(224,40,296,40,10,1), ...linea(224,50,280,50,8,0), ...linea(224,60,290,60,9,0), ...linea(224,98,296,98,10,1), ...linea(224,108,270,108,7,0), ...linea(224,118,286,118,9,0));
      return {p, l:[[MEDELLIN[0]+4,MEDELLIN[1]-3,222,40],[MEDELLIN[0]+4,MEDELLIN[1]+3,222,98]]};
    },
    /* Una red de cuentas oficiales: un centro, sus voceros alrededor y los
       vínculos entre ellos. */
    redes(){
      const p=[], n=[[160,84,13],[74,40,8],[62,118,7],[118,146,6],[214,142,8],[262,96,7],[246,34,9],[154,20,6],[18,78,5],[302,58,5],[292,144,5]];
      const e=[[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[1,7],[1,2],[2,3],[4,5],[5,6],[6,7],[1,8],[2,8],[6,9],[5,9],[4,10],[5,10]];
      e.forEach(([a,b],k)=>{ const A=n[a],B=n[b], d=Math.hypot(B[0]-A[0],B[1]-A[1]), m=Math.max(3,Math.round(d/8));
        p.push(...linea(A[0],A[1],B[0],B[1],m+2,0).slice(1,-1)); });
      n.forEach((q,i)=>{ p.push(...arco(q[0],q[1],q[2],q[2],0,TAU,Math.round(q[2]*1.5)+4,i===0||i===6?2:1)); if(q[2]>6) p.push(...arco(q[0],q[1],q[2]*.45,q[2]*.45,0,TAU,5,i===0?2:0)); p.push([q[0],q[1],i===0||i===4?3:1]); });
      return {p, l:e.slice(0,7).map(([a,b])=>[n[a][0],n[a][1],n[b][0],n[b][1]])};
    }
  };

  /* El lienzo: un solo canvas que vive mientras viva el panel. `ir(id)` lleva los
     puntos de la figura actual a la nueva. Con movimiento reducido, la pinta ya
     armada. */
  function lienzoArte(caja){
    const c=document.createElement('canvas'); c.setAttribute('aria-hidden','true'); caja.appendChild(c);
    const g=c.getContext('2d'), quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache={}, N=620; let sem=7;
    const az=()=>{ sem=(sem*1664525+1013904223)>>>0; return sem/4294967296; };
    const figura=id=>{ if(cache[id]) return cache[id];
      const f=FIGURA[id]?FIGURA[id]():{p:[],l:[]};
      // ordenados de izquierda a derecha: al transformarse, los puntos viajan cerca y no se cruzan en desorden
      const p=f.p.slice(0,N).sort((a,b)=>(a[0]+a[1]*.08)-(b[0]+b[1]*.08)), n=p.length||1;
      // se completa hasta N con puntos invisibles encima de los reales, para que todos tengan a dónde ir
      const todos=Array.from({length:N},(_,i)=>{ const q=p[Math.floor(i*n/N)]||[160,85,-1]; return i%Math.ceil(N/n)===0||n>=N?q:[q[0],q[1],-1]; });
      // cada punto real aparece exactamente una vez
      const visto=new Set(); todos.forEach((q,i)=>{ const k=Math.floor(i*n/N); if(visto.has(k)) todos[i]=[q[0],q[1],-1]; else { visto.add(k); todos[i]=p[k]||q; } });
      return cache[id]={p:todos,l:f.l||[]}; };
    const P=Array.from({length:N},()=>({x:160+(az()-.5)*420,y:85+(az()-.5)*260,t:-1,ox:0,oy:0,ot:-1,tx:160,ty:85,tt:-1,d:az(),f:az()*TAU}));
    let W=0,H=0,k=1,ox=0,oy=0,t0=0,lin=[],ve=true,andando=false,actual='';
    const medir=()=>{ const d=Math.min(devicePixelRatio||1,3); W=c.clientWidth; H=c.clientHeight; if(!W||!H) return;
      c.width=Math.round(W*d); c.height=Math.round(H*d); g.setTransform(d,0,0,d,0,0); k=Math.min(W/320,H/170); ox=(W-320*k)/2; oy=(H-170*k)/2; if(!andando) pintar(performance.now()); };
    const DUR=1250, ALFA=[.34,.86,1,1], RAD=[1.05,1.3,1.55,2.1], COL=['240,240,240','240,240,240','31,252,227','255,255,255'];
    function pintar(ahora){
      g.clearRect(0,0,W,H);
      const T=quieto?1:Math.min(1,(ahora-t0)/DUR), seg=ahora/1000;
      // trazos finos, cuando la figura ya casi está
      const tl=Math.max(0,(T-.72)/.28);
      if(tl>0){ g.lineWidth=1; g.strokeStyle=`rgba(31,252,227,${.3*tl})`; g.beginPath();
        for(const [x1,y1,x2,y2] of lin){ g.moveTo(ox+x1*k,oy+y1*k); g.lineTo(ox+(x1+(x2-x1)*tl)*k,oy+(y1+(y2-y1)*tl)*k); } g.stroke(); }
      const lotes=[[],[],[],[]];
      for(const q of P){
        const u=Math.max(0,Math.min(1,(T*1.45-q.d*.45))), e=1-Math.pow(1-u,3), arcoY=Math.sin(u*Math.PI)*-10*(q.d-.3);
        q.x=q.ox+(q.tx-q.ox)*e; q.y=q.oy+(q.ty-q.oy)*e+arcoY;
        const de=q.ot<0?0:1, a=q.tt<0?0:1, vis=de+(a-de)*e; if(vis<.03) continue;
        const tipo=e>.5?(q.tt<0?q.ot:q.tt):(q.ot<0?q.tt:q.ot); if(tipo<0) continue;
        lotes[tipo].push(q.x,q.y,vis,q.f);
      }
      lotes.forEach((L,t)=>{ if(!L.length) return;
        for(let i=0;i<L.length;i+=4){ const X=ox+L[i]*k, Y=oy+L[i+1]*k, vis=L[i+2];
          let r=RAD[t]*Math.max(.8,Math.min(1.5,k)), al=ALFA[t]*vis;
          if(t===2&&!quieto) al*=.78+.22*Math.sin(seg*1.6+L[i+3]);
          if(t===3){ const lat=quieto?.5:.5+.5*Math.sin(seg*2.4+L[i+3]); g.fillStyle=`rgba(31,252,227,${.22*vis})`; g.beginPath(); g.arc(X,Y,r+3+5*lat,0,TAU); g.fill(); }
          g.fillStyle=`rgba(${COL[t]},${al})`; g.beginPath(); g.arc(X,Y,r,0,TAU); g.fill(); } });
      return T;
    }
    function cuadro(ahora){ if(!c.isConnected||!ve){ andando=false; return; } pintar(ahora); requestAnimationFrame(cuadro); }
    const arrancar=()=>{ if(quieto){ pintar(performance.now()); return; } if(!andando){ andando=true; requestAnimationFrame(cuadro); } };
    if('ResizeObserver' in window) new ResizeObserver(medir).observe(c);
    if('IntersectionObserver' in window) new IntersectionObserver(es=>{ ve=es[0].isIntersecting; if(ve) arrancar(); },{threshold:.05}).observe(c);
    return { ir(id){ if(id===actual) return; actual=id; const f=figura(id); lin=f.l;
      P.forEach((q,i)=>{ q.ox=q.x; q.oy=q.y; q.ot=q.tt; q.tx=f.p[i][0]; q.ty=f.p[i][1]; q.tt=f.p[i][2]; });
      t0=performance.now(); medir(); arrancar(); } };
  }

  window.caudalCats=function(el,opt){
    if(!el||!opt||!(opt.pillars||[]).length) return;
    const P=opt.pillars, DUR=5000;
    const prefijo = opt.vista ? el.id+'-' : '';
    const panelId = prefijo+'catPanel', tabId = p => prefijo+'cat-'+p.id;
    el.className='cats'+(opt.arte?' con-arte':'');
    el.innerHTML=`<div class="cats-list" role="tablist" aria-label="${esc(opt.rotulo||'Categorías de Caudal')}" aria-orientation="vertical">${P.map((p,i)=>
      `<button type="button" role="tab" class="cat" id="${esc(tabId(p))}" data-id="${esc(p.id)}" aria-selected="false" aria-controls="${esc(panelId)}" tabindex="-1" style="--i:${i}">
        <span class="cat-k">${String(i+1).padStart(2,'0')}</span><span class="cat-name">${esc(p.name)}</span><span class="cat-n">${esc(p.n||'')}</span>
      </button>`).join('')}</div>
      <div class="cats-panel" id="${esc(panelId)}" role="tabpanel" tabindex="0"></div>`;
    const lista=el.querySelector('.cats-list'), panel=el.querySelector('.cats-panel'), tabs=[...lista.querySelectorAll('.cat')];
    /* Con ilustración, el panel tiene dos partes: arriba el lienzo, que vive
       siempre (así los puntos de una figura pueden volverse la siguiente), y
       abajo el texto, que es lo único que se repinta. */
    let arte=null, cuerpo=panel;
    if(opt.arte){ const caja=document.createElement('div'); caja.className='cp-arte'; cuerpo=document.createElement('div'); panel.append(caja,cuerpo); arte=lienzoArte(caja); }
    const estrecho=matchMedia('(max-width:860px)'), quieto=matchMedia('(prefers-reduced-motion: reduce)');
    let actual=-1, tocado=!opt.auto, reloj=0, visible=false;
    function pinta(i){
      const p=P[i], todas=p.fuentes||[], f=todas.filter(x=>x.e!=='sin_fuente').map(x=>x.n), vis=f.slice(0,4), ir=opt.destino?opt.destino(p):'';
      panel.setAttribute('aria-labelledby',tabId(p));
      if(arte) arte.ir(p.figura||p.id);
      if(opt.vista){ cuerpo.innerHTML=opt.vista(p); return; }
      cuerpo.innerHTML=`<div class="cp-in">
        <span class="cp-k">Categoría ${String(i+1).padStart(2,'0')} de ${P.length} · ${p.status==='live'?'activa':'en preparación'}</span>
        <h3 class="cp-name">${esc(p.name)}</h3>
        ${p.n?`<p class="cp-n">${esc(p.n)}<small>${esc(p.unit||'')}</small></p>`:''}
        <p class="cp-desc">${esc(p.desc)}</p>
        ${vis.length?`<p class="cp-src"><b>Fuentes</b>${esc(vis.join(' · '))}${f.length>vis.length?' · +'+(f.length-vis.length):''}</p>`:''}
        <div class="cp-acts">${ir?`<a class="cp-go" href="${esc(ir)}" data-abrir="${esc(p.id)}">Abrir esta categoría <span aria-hidden="true">→</span></a>`:''}
          ${opt.detalle?`<button type="button" class="cp-fuentes" data-detalle="${esc(p.id)}">${todas.length?`Ver las ${todas.length} fuentes`:'Ver el detalle'}</button>`:''}</div>
      </div>`;
    }
    function sel(i,o={}){
      i=(i+P.length)%P.length;
      tabs.forEach((t,k)=>{ const on=k===i; t.classList.toggle('on',on); t.classList.remove('auto'); t.setAttribute('aria-selected',String(on)); t.tabIndex=on?0:-1; });
      if(estrecho.matches) tabs[i].after(panel); else if(panel.parentNode!==el) el.appendChild(panel);
      if(i!==actual){ actual=i; pinta(i); }
      if(o.foco) tabs[i].focus({preventScroll:true});
      if(o.auto){ void tabs[i].offsetWidth; tabs[i].classList.add('auto'); }
    }
    const parar=()=>{ tocado=true; clearInterval(reloj); tabs.forEach(t=>t.classList.remove('auto')); };
    const andar=()=>{ clearInterval(reloj);
      if(tocado||quieto.matches||estrecho.matches||!visible) return;
      el.style.setProperty('--cat-dur',DUR+'ms'); sel(actual,{auto:true});
      reloj=setInterval(()=>{ if(!document.hidden) sel(actual+1,{auto:true}); },DUR); };
    lista.addEventListener('click',e=>{
      const t=e.target.closest('.cat'); if(!t) return;
      parar(); sel(tabs.indexOf(t));
      if(opt.vista && estrecho.matches && panel.getBoundingClientRect().bottom>innerHeight)
        t.scrollIntoView({block:'start',behavior:'instant'});
    });
    lista.addEventListener('pointerover',e=>{ if(e.pointerType!=='mouse'||(opt.vista&&estrecho.matches)) return; const t=e.target.closest('.cat'); if(!t||tabs.indexOf(t)===actual) return; parar(); sel(tabs.indexOf(t)); });
    lista.addEventListener('keydown',e=>{
      const k={ArrowDown:actual+1,ArrowUp:actual-1,Home:0,End:P.length-1}[e.key];
      if(k===undefined) return; e.preventDefault(); parar(); sel(k,{foco:true}); });
    panel.addEventListener('pointerenter',parar); panel.addEventListener('focusin',parar);
    panel.addEventListener('click',e=>{
      const a=e.target.closest('[data-abrir]'), b=e.target.closest('[data-detalle]');
      if(a&&opt.abrir){ const p=P.find(x=>x.id===a.dataset.abrir); if(p) opt.abrir(p,e); }
      if(b&&opt.detalle){ const p=P.find(x=>x.id===b.dataset.detalle); if(p) opt.detalle(p); }
    });
    const cambiarAncho=()=>{ const i=actual; actual=-1; sel(i); andar(); };
    if(opt.vista) el.__cerrarLista=()=>estrecho.removeEventListener('change',cambiarAncho);
    estrecho.addEventListener('change',cambiarAncho);
    if(opt.auto&&'IntersectionObserver' in window)
      new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible) andar(); else clearInterval(reloj); },{threshold:.35}).observe(el);
    sel(Math.max(0,P.findIndex(p=>p.id===opt.inicial)));
  };
})();
