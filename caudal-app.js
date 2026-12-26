/* Caudal · el script de la plataforma (salió de caudal.html el 24-dic-2026).
   Helpers compartidos, portada, búsqueda universal, SUCOP, radicados, territorial y
   la ficha del modal. Lo cargan caudal.html y caudal-congreso.html: al separar
   Congreso en su propia página, este código pasó a servir a las dos, y dos copias
   de 1.900 líneas se habrían desincronizado. Va DESPUÉS de caudal-base.js y de los
   módulos de vistas. Cada página trae solo sus vistas: todo acceso al DOM va con
   guarda de nodo ausente. */
(function(){
  'use strict';

  /* El shell vive en caudal-base.js: acceso y sesión (ACCESO · IS_GUEST ·
     HAS_SESSION), cursor, `call()` y el router `showView()`. Las vistas se
     reparten en tres archivos: caudal-pilares.js (Congreso, Regulatorio,
     Ejecutivo, Medios, Contratación), caudal-cliente.js (la Vista Cliente) y
     caudal-votos.js (bancadas, coaliciones, órganos de control).

     Acá quedan los helpers compartidos (formato, muro del freemium, mapas de
     color, gráficos del embudo), la portada, la búsqueda universal, SUCOP,
     los radicados y la ficha del modal. Todo eso lo usan los tres módulos
     como identificador suelto, que resuelve contra `window`; la publicación
     va al final de este mismo script. */

  // La página no espera a nadie, pero SÍ tiene que esperar a que el script
  // termine de evaluarse: `reveal()` → `initHome()` → `renderPillars()` toca
  // PILLARS, EJEMPLOS y compañía, que son `const` declarados más abajo. Llamarlo
  // aquí en seco revienta con "Cannot access 'PILLARS' before initialization"
  // (zona muerta temporal) — un error de ejecución que la validación con
  // `new Function` NO ve, porque la sintaxis es válida. queueMicrotask lo corre
  // apenas termina el script, sin retraso perceptible.
  queueMicrotask(reveal);


  /* ---------- helpers ---------- */
  const RES_COLOR={LEY:'var(--green)',ARCHIVADO_TIEMPO:'var(--amber)',ARCHIVADO_OTRO:'var(--red)',RETIRADO:'var(--gray)',EN_TRAMITE:'var(--blue)',OTRO:'var(--gray)',SIN_DATO:'var(--gray)'};
  const RES_TXT={LEY:'Ley',ARCHIVADO_TIEMPO:'Archivado · tiempo',ARCHIVADO_OTRO:'Archivado',RETIRADO:'Retirado',EN_TRAMITE:'En trámite',OTRO:'—',SIN_DATO:'—'};
  // F1 · lectura de intención
  const EMP_COLOR={exitoso:'var(--green)',empujado:'var(--teal)',vitrina:'var(--red)',un_debate:'var(--amber)',sin_traccion:'var(--gray)'};
  const EMP_TXT={exitoso:'Ley',empujado:'Empujado',vitrina:'Vitrina',un_debate:'1 debate',sin_traccion:'Sin tracción'};
  const TIP_COLOR={honores:'var(--amber)',fondos:'var(--red)',reforma:'var(--teal)',presupuestal:'var(--amber)',ordinaria:'var(--gray)'};
  const TIP_TXT={honores:'Honores',fondos:'Crea fondo',reforma:'Reforma',presupuestal:'Presupuestal',ordinaria:'Ordinaria'};
  const TIPO_DOC={pdly:'Proyecto de ley',pal:'Acto legislativo'};
  const COM_NAME={primera:'Primera',segunda:'Segunda',tercera:'Tercera',cuarta:'Cuarta',quinta:'Quinta',sexta:'Sexta',septima:'Séptima',afro:'Legal Afro',ordenamiento:'Ordenamiento Territorial',ddhh:'Derechos Humanos',cuentas:'Legal de Cuentas',etica:'Ética',mujer:'Equidad de la Mujer',electoral:'Vigilancia Electoral'};
  const mesAno=s=>{const M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];const p=String(s||'').split('-');return p.length>=2?M[+p[1]-1]+' '+p[0]:s;};
  const TITLE_PREF=/^\s*por\s+(?:medio\s+de\s+)?(?:el\s+medio\s+de\s+)?(?:la|el|los|las)?\s*cual(?:es)?\s+se\s+/i;
  function shortTitle(t){ let s=String(t||'').replace(TITLE_PREF,'').replace(/\s+/g,' ').trim(); if(s.length<6) s=String(t||'').replace(/\s+/g,' ').trim(); return s.charAt(0).toUpperCase()+s.slice(1).toLowerCase(); }

  /* ---------- muro del freemium ---------- */
  // Vive en caudal-comun.js (sep-2026): al sacar Contratación a su propia
  // página, el muro pasó a pintarse desde dos sitios y es lo que se cobra —
  // dos copias que se desincronizan es un fallo comercial, no cosmético.
  // De allá salen: CONTACTO_MAIL · COMPRA_URL · CORTE_LIBRE · mailtoHref ·
  // cortar · muroLista · listaConMuro · muroLectura (y esc/fmt/fmtCOP).

  // stats globales (mortandad por año de cuatrienio) — 1 fetch cacheado
  /* Global, no `let` del closure: `loadStats()` lo llena acá y el pilar
     Congreso (caudal-pilares.js) lo lee como identificador suelto al pintar
     la mortandad. Una copia local quedaría siempre en null del otro lado. */
  window.STATS=null;
  async function loadStats(){ if(STATS){ return STATS; } try{ STATS=await call({action:'stats'}); }catch(e){ STATS=null; }
    const b=document.getElementById('mort-box');
    if(b&&STATS){ b.innerHTML=mortandadChart(STATS.mortandad_por_anio_cuatrienio);
      requestAnimationFrame(()=>b.querySelectorAll('.mort-bar').forEach(s=>s.style.height=s.dataset.h+'%')); }
    if(STATS) renderLanding(STATS);
    return STATS; }

  // índice de bloqueo (sistema) — P(tratado|posición) para el landing
  let BLOQ=null;
  async function loadBloqueo(){ if(BLOQ) return BLOQ; try{ BLOQ=await call({action:'bloqueo'}); }catch(e){ BLOQ=null; }
    const el=document.getElementById('bloq-box'); if(el&&BLOQ) el.innerHTML=posChart(BLOQ); return BLOQ; }
  function posChart(s){
    if(!s||!s.p_tratado_por_posicion) return '<div class="cob-note">Sin datos.</div>';
    const labs=['1º','2º-3º','4º-6º','7º-10º','11º-15º'];
    const barras=(P,grad)=>{
      const max=Math.max(...labs.map(l=>(P[l]||{}).pct||0),1);
      return labs.map(l=>{const v=(P[l]||{}).pct||0;
        return `<div class="cx-row"><span class="cx-lab">${l} del día</span><span class="cx-bar"><span style="width:${Math.round(100*v/max)}%;background:${grad}"></span></span><span class="cx-n">${v}%</span></div>`;}).join('');
    };
    const P=s.p_tratado_por_posicion, t=s.totales||{};
    let html=`<div class="cob-note" style="margin-bottom:.7rem">Probabilidad de que un proyecto se trate según su <b>posición</b> en el orden del día · ${t.proyectos||0} proyectos, ${t.comisiones||0} comisiones de Cámara.</div>${barras(P,'linear-gradient(90deg,var(--amber),#b07d22)')}<div class="cob-note" style="margin-top:.7rem">Ser el 1º del día ≈ ${(P['1º']||{}).pct||0}%; del 4º en adelante cae a ${(P['4º-6º']||{}).pct||0}% o menos. <b>El orden de la agenda decide.</b></div>`;
    // la plenaria es la SEGUNDA cola (segundo debate): mismo cálculo, aparte
    const pl=s.plenaria;
    if(pl&&pl.p_tratado_por_posicion){
      const PP=pl.p_tratado_por_posicion, pt=pl.totales||{};
      html+=`<div style="margin-top:1.1rem;padding-top:.9rem;border-top:1px solid var(--border)">
        <div class="ga-tag" style="color:var(--teal)">◈ La otra cola · plenaria de Cámara (segundo debate)</div>
        <div class="cob-note" style="margin:.35rem 0 .7rem">${pt.proyectos||0} proyectos en ${pt.sesiones||0} órdenes del día de plenaria · mediana de <b>${pt.mediana_agend||0}</b> agendamientos por proyecto.</div>
        ${barras(PP,'linear-gradient(90deg,var(--teal),#4b86d8)')}</div>`;
    }
    // SENADO — bloque aparte (no se fusiona: la numeración de proyectos se
    // repite entre cámaras, son colas distintas). Su plenaria es la serie
    // fuerte (2018-2026); de las 7 comisiones constitucionales solo 3 publican
    // órdenes del día, y eso se declara en pantalla en vez de disimularlo.
    const sen=s.senado&&s.senado.sistema;
    if(sen){
      const spl=sen.plenaria, st=(spl&&spl.totales)||{};
      // color propio (violeta): el ámbar ya es "comisiones de Cámara" y el teal
      // "plenaria de Cámara"; con un tercer tono se lee de una que es OTRA cámara.
      html+=`<div style="margin-top:1.1rem;padding-top:.9rem;border-top:1px solid var(--border)">
        <div class="ga-tag" style="color:#6d3bd1">◈ Senado · plenaria (segundo debate)</div>`;
      if(spl&&spl.p_tratado_por_posicion){
        html+=`<div class="cob-note" style="margin:.35rem 0 .7rem">${st.proyectos||0} proyectos en ${st.sesiones||0} órdenes del día · mediana de <b>${st.mediana_agend||0}</b> agendamientos por proyecto.</div>
        ${barras(spl.p_tratado_por_posicion,'linear-gradient(90deg,#7c5cff,#8f6ee0)')}`;
      }
      // comisiones de Senado con muestra suficiente (n_obs<100 = la curva es ruido)
      const cs=(sen.comisiones||[]).filter(c=>(c.n_obs||0)>=100).map(c=>c.com);
      const chicas=(sen.comisiones||[]).filter(c=>(c.n_obs||0)<100).map(c=>c.com);
      html+=`<div class="cob-note" style="margin-top:.7rem">En Senado solo 3 de las 7 comisiones constitucionales publican orden del día; con serie usable quedan <b>${cs.join(' · ')||'—'}</b>${chicas.length?` (${chicas.join(' · ')}, muestra insuficiente)`:''}.</div></div>`;
    }
    return html;
  }

  // --- chart builders (CSS puro, sin librerías) ---
  function yearBars(intentos){
    const cnt={}; intentos.forEach(it=>{ if(it.anio) cnt[it.anio]=(cnt[it.anio]||0)+1; });
    const ys=Object.keys(cnt).map(Number).sort((a,b)=>a-b);
    if(!ys.length) return '<div class="cob-note">Sin años registrados.</div>';
    let bars;
    if(ys[ys.length-1]-ys[0] > 15){
      // >15 años: aglutina por lustros los años ≤2022; deja sueltos 2023–2026
      const bk={};
      ys.forEach(y=>{
        if(y>=2023){ bk['y'+y]={from:y,to:y,n:cnt[y],single:true}; }
        else{ const base=Math.floor(y/5)*5; const k='b'+base;
          if(!bk[k]) bk[k]={from:base,to:Math.min(base+4,2022),n:0,single:false};
          bk[k].n+=cnt[y]; }
      });
      bars=Object.values(bk).sort((a,b)=>a.from-b.from).map(b=>({
        n:b.n,
        lab:b.single?("'"+String(b.from).slice(2)):("'"+String(b.from).slice(2)+"–"+String(b.to).slice(2)),
        title:b.single?(b.from+': '+b.n+' intento(s)'):(b.from+'–'+b.to+': '+b.n+' intento(s)'),
      }));
    } else {
      bars=ys.map(y=>({n:cnt[y], lab:"'"+String(y).slice(2), title:y+': '+cnt[y]+' intento(s)'}));
    }
    const max=Math.max(...bars.map(b=>b.n));
    return `<div class="ybars">${bars.map(b=>`<div class="yb" title="${b.title}"><div class="yb-wrap"><div class="yb-bar" data-h="${Math.round(100*b.n/max)}"><span>${b.n}</span></div></div><div class="yb-lab">${b.lab}</div></div>`).join('')}</div>`;
  }
  // tooltips de categorías (ⓘ)
  const EMP_INFO=`<div class="row"><b>Ley</b> — llegó a convertirse en ley.</div><div class="row"><b>Empujado</b> — no es ley, pero superó el 2º debate: alguien lo movió de verdad.</div><div class="row"><b>Vitrina</b> — re-radicado en varios términos sin pasar del 1er debate: se radica para figurar, no para empujarlo.</div><div class="row"><b>1 debate</b> — alcanzó un solo debate y ahí quedó.</div><div class="row"><b>Sin tracción</b> — un solo intento, sin ningún debate.</div>`;
  const EMBUDO_INFO=`<div class="row">Cada fila es una <b>fase del trámite</b>, en orden: presentado → 1º y 2º debate en Senado → 1º y 2º debate en Cámara → ley.</div><div class="row">El <b>↓ %</b> dice cuántos <b>sobreviven</b> de una fase a la siguiente — ahí se ve dónde se cae el tema.</div>`;
  function infoIcon(html){ return `<span class="info-i">i<span class="info-pop">${html}</span></span>`; }
  /* `fmt`, `esc` y `fmtCOP` viven en caudal-comun.js. */

  // landing pre-búsqueda: totales del histórico + mortandad + composición
  function renderLanding(s){
    const el=document.getElementById('landing'); if(!el||!s) return;
    const vit=(s.empuje&&s.empuje.vitrina)||0;
    el.innerHTML=`
      <div class="land-h">El histórico del Congreso en números · 1990–2026</div>
      <div class="kpis">
        <div class="kpi"><div class="n">${fmt(s.n_proyectos)}</div><div class="l">Proyectos de ley</div></div>
        <div class="kpi"><div class="n">${fmt(s.n_actos)}</div><div class="l">Actos legislativos</div></div>
        <div class="kpi ley"><div class="n">${fmt(s.n_leyes)}</div><div class="l">Leyes sancionadas</div></div>
        <div class="kpi vit"><div class="n">${fmt(vit)}</div><div class="l">Proyectos de vitrina</div></div>
      </div>
      <div class="charts">
        <div class="panel"><h3>Mortandad por año de cuatrienio ${infoIcon('<div class="row">De los proyectos presentados en cada año del periodo de 4 años, qué % murió por vencimiento de términos (Art. 190).</div>')}</h3><div id="mort-land">${mortandadChart(s.mortandad_por_anio_cuatrienio)}</div></div>
        <div class="panel"><h3>Composición del histórico</h3>
          <div class="seg-sub">Tipo de proyecto</div>${segBar(s.tipologia,TIP_COLOR,TIP_TXT)}
          <div class="seg-sub">Empuje ${infoIcon(EMP_INFO)}</div>${segBar(s.empuje,EMP_COLOR,EMP_TXT)}</div>
        <div class="panel wide"><h3>Bloqueo · dónde se cae en la cola ${infoIcon('<div class="row">De los órdenes del día de las comisiones: qué % de proyectos se <b>trata</b> según su posición en la agenda. Ser el primero del día importa mucho.</div>')}</h3><div id="bloq-box"><div class="llm-load">Cargando bloqueo <span class="dots"><span></span><span></span><span></span></span></div></div></div>
      </div>`;
    requestAnimationFrame(()=>el.querySelectorAll('.mort-bar').forEach(x=>x.style.height=x.dataset.h+'%'));
    loadBloqueo();
  }
  function funnel(embudo){
    const ks=Object.keys(embudo||{}); if(!ks.length) return ''; const max=embudo[ks[0]]||1; let prev=null;
    return `<div class="funnel2">${ks.map(k=>{ const v=embudo[k]; const w=Math.max(6,Math.round(100*v/max)); const pct=(prev!=null&&prev>0)?Math.round(100*v/prev):null; prev=v;
      return `<div class="f2-row"><div class="f2-lab">${esc(k)}</div><div class="f2-track"><div class="f2-bar" data-w="${w}">${v}</div></div><div class="f2-pct">${pct!=null?'↓ '+pct+'%':''}</div></div>`; }).join('')}</div>`;
  }
  function segBar(dict,colorMap,txtMap){
    const en=Object.entries(dict||{}).sort((a,b)=>b[1]-a[1]); const tot=en.reduce((a,b)=>a+b[1],0)||1;
    return `<div class="segbar">${en.map(([k,v])=>`<div class="seg" style="width:${100*v/tot}%;background:${colorMap[k]||'var(--gray)'}" title="${esc(txtMap[k]||k)}: ${v}"></div>`).join('')}</div><div class="seg-leg">${en.map(([k,v])=>`<span class="sl"><i style="background:${colorMap[k]||'var(--gray)'}"></i>${esc(txtMap[k]||k)} ${v}</span>`).join('')}</div>`;
  }
  const COM_NICE={PRIMERA:'Primera',SEGUNDA:'Segunda',TERCERA:'Tercera',CUARTA:'Cuarta',QUINTA:'Quinta',SEXTA:'Sexta',SEPTIMA:'Séptima'};
  function comisionChart(intentos){
    // la comisión viene con casing/acentos inconsistentes en el crudo
    // (SEPTIMA vs Septima) → normalizo la llave para no duplicar filas.
    const by={};
    intentos.forEach(it=>{
      const raw=String(it.comision||'').trim();
      const key=raw?raw.toUpperCase().replace(/[ÁÀÄÂ]/g,'A').replace(/[ÉÈËÊ]/g,'E').replace(/[ÍÌÏÎ]/g,'I').replace(/[ÓÒÖÔ]/g,'O').replace(/[ÚÙÜÛ]/g,'U'):'SIN';
      const label=COM_NICE[key]||(raw?raw.charAt(0).toUpperCase()+raw.slice(1).toLowerCase():'Sin comisión');
      if(!by[key]) by[key]={t:0,l:0,label};
      by[key].t++; if(it.resultado==='LEY') by[key].l++;
    });
    const rows=Object.values(by).sort((a,b)=>b.t-a.t).slice(0,6);
    if(!rows.length) return '<div class="cob-note">Sin datos de comisión.</div>';
    return rows.map(o=>{ const pct=Math.round(100*o.l/o.t); return `<div class="cx-row"><span class="cx-lab" title="${esc(o.label)}">${esc(o.label)}</span><span class="cx-bar"><span data-w="${pct}"></span></span><span class="cx-n">${pct}% · ${o.l}/${o.t}</span></div>`; }).join('');
  }
  function mortandadChart(mort){
    if(!mort) return '<div class="llm-load">Cargando patrón general <span class="dots"><span></span><span></span><span></span></span></div>';
    const rows=Object.entries(mort); const max=Math.max(...rows.map(([,v])=>v.pct_muerte_tiempo||0),1);
    const hot=rows.reduce((m,r)=>(r[1].pct_muerte_tiempo||0)>(m[1].pct_muerte_tiempo||0)?r:m,rows[0]);
    return `<div class="mort">${rows.map(([k,v])=>`<div class="mort-col${k===hot[0]?' hot':''}"><div class="mort-wrap"><div class="mort-bar" data-h="${Math.round(100*(v.pct_muerte_tiempo||0)/max)}"><span>${v.pct_muerte_tiempo}%</span></div></div><div class="mort-lab">Año ${k}</div></div>`).join('')}</div><div class="cob-note">% que muere por vencimiento de términos (Art. 190) según el año dentro del cuatrienio. Patrón general del Congreso, no solo de este tema.</div>`;
  }
  const PARTY_COLOR=[
    [/pacto|polo|union patriotica|comunes|farc|colombia humana/i,'#d1584e'],
    [/centro democr/i,'#2f6fd0'],
    [/conservador/i,'#3d7fd6'],
    [/liberal/i,'#c0392b'],
    [/cambio radical/i,'#e0533a'],
    [/verde|alianza verde|alianza por colombia/i,'#4bb96a'],
    [/^la u$|de la u|unidad nacional/i,'#e0a03a'],
    [/mira/i,'#7c5cd0'],
    [/gobierno/i,'#6b7b87'],
  ];
  const pcolor=p=>{ for(const[re,c]of PARTY_COLOR) if(re.test(p)) return c; return '#8494a0'; };

  /* ---------- gráficos del tema, versión dic-2026 ----------
     Tres piezas que reemplazan la tira de chips, el embudo de barras y la lista
     de bancadas: las categorías de empuje EXPLICADAS (antes eran una palabra y un
     ícono de ayuda), el trámite como diagrama de flujo y las bancadas con el logo
     del partido. Los números son los mismos que ya traía el resumen. */
  const EMP_DEF={
    exitoso:'Llegó a convertirse en ley.',
    empujado:'No es ley, pero superó el segundo debate: alguien lo movió de verdad.',
    vitrina:'Se volvió a radicar varias veces sin pasar del primer debate: se presenta para figurar.',
    un_debate:'Alcanzó un solo debate y ahí quedó.',
    sin_traccion:'Un solo intento, sin ningún debate.'
  };
  /* Las tarjetas siguen siendo `.ichip-f` con su `data-f`: el filtro de la línea
     de intentos las cablea por esa clase. */
  function empCards(emp, total, extra){
    const ks=['exitoso','empujado','vitrina','un_debate','sin_traccion'].filter(k=>emp&&emp[k]);
    if(!ks.length) return '';
    return `<div class="emp-cards">
      <button type="button" class="ichip-f emp-card todo on" data-f="all"><b class="n">${total}</b><span class="t">Todos</span><span class="d">La línea completa de intentos.</span></button>
      ${ks.map(k=>`<button type="button" class="ichip-f emp-card" data-f="emp:${k}" style="--c:${EMP_COLOR[k]}">
        <b class="n">${emp[k]}</b><span class="t">${EMP_TXT[k]}</span><span class="d">${EMP_DEF[k]}</span>
        <span class="pct">${total?Math.round(100*emp[k]/total):0}%</span></button>`).join('')}
      ${extra||''}
    </div>`;
  }

  /* El trámite como diagrama de flujo (Sankey): la corriente que sigue se adelgaza
     de fase en fase y lo que se cae en cada una se desprende hacia abajo. Sale del
     mismo `embudo` del resumen: fases en orden, con cuántos llegan a cada una. */
  function sankey(embudo){
    const ks=Object.keys(embudo||{}); if(ks.length<2) return funnel(embudo);
    const v=ks.map(k=>Math.max(0,+embudo[k]||0)); if(!v[0]) return '';
    const W=1000, H=330, X0=70, X1=W-70, paso=(X1-X0)/(ks.length-1), NW=10, TOP=58, ALTO=150, BASE=TOP+ALTO+92;
    const h=n=>Math.max(n?3:0, ALTO*n/v[0]);
    let cintas='', caidas='', nodos='', textos='';
    ks.forEach((k,i)=>{
      const x=X0+i*paso, hi=h(v[i]);
      nodos+=`<rect class="sk-nodo" x="${(x-NW/2).toFixed(1)}" y="${TOP}" width="${NW}" height="${Math.max(hi,3).toFixed(1)}" rx="3"/>`;
      const pal=String(k).split(' '), l1=pal.length>2?pal.slice(0,2).join(' '):k, l2=pal.length>2?pal.slice(2).join(' '):'';
      textos+=`<text class="sk-fase" x="${x}" y="${l2?20:32}" text-anchor="middle">${esc(l1)}${l2?`<tspan x="${x}" dy="13">${esc(l2)}</tspan>`:''}</text>
        <text class="sk-n" x="${x}" y="${TOP-8}" text-anchor="middle">${v[i]}</text>`;
      if(i===ks.length-1) return;
      const x2=X0+(i+1)*paso, hn=h(v[i+1]), cae=Math.max(0,v[i]-v[i+1]), mx=(x+x2)/2;
      // lo que sigue: una cinta de borde superior recto que se adelgaza
      cintas+=`<path class="sk-sigue" style="--i:${i}" d="M${x+NW/2} ${TOP}L${x2-NW/2} ${TOP}L${x2-NW/2} ${TOP+hn}C${mx} ${TOP+hn} ${mx} ${TOP+hn} ${x+NW/2} ${TOP+hn}Z"/>`;
      if(cae>0){
        // lo que se cae aquí: baja desde la franja inferior del nodo hasta la base
        const y1=TOP+hn, y2=TOP+hi, ancho=Math.max(4,Math.min(paso*.5,(y2-y1)*.9+8)), xc=x+NW/2+paso*.42;
        caidas+=`<path class="sk-cae" style="--i:${i}" d="M${x+NW/2} ${y1}C${xc} ${y1} ${xc-ancho/2} ${y1+30} ${xc-ancho/2} ${BASE}L${xc+ancho/2} ${BASE}C${xc+ancho/2} ${y2+34} ${xc*.4+ (x+NW/2)*.6} ${y2} ${x+NW/2} ${y2}Z"/>`;
        textos+=`<text class="sk-cae-n" x="${xc}" y="${BASE+17}" text-anchor="middle">−${cae}</text>
          <text class="sk-cae-t" x="${xc}" y="${BASE+31}" text-anchor="middle">${v[i]?Math.round(100*cae/v[i]):0}% se queda aquí</text>`;
      }
    });
    const fin=v[v.length-1];
    return `<div class="sankey" role="img" aria-label="Flujo del trámite: de ${v[0]} presentados, ${fin} llegan a ${esc(ks[ks.length-1])}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" focusable="false">
        <defs><linearGradient id="skG" gradientUnits="userSpaceOnUse" x1="${X0}" x2="${X1}" y1="0" y2="0"><stop offset="0" stop-color="#78ffe8"/><stop offset="1" stop-color="#008074"/></linearGradient></defs>
        <path class="sk-base" d="M${X0} ${BASE}H${X1}"/>
        ${caidas}${cintas}${nodos}${textos}
      </svg>
      <div class="sk-pie"><span><i class="sk-i sigue"></i>Sigue en trámite hacia la fase siguiente</span><span><i class="sk-i cae"></i>Se queda en esa fase</span><span class="sk-res">De cada 100 presentados, <b>${Math.round(100*fin/v[0])}</b> ${Math.round(100*fin/v[0])===1?'llega':'llegan'} a ${esc(ks[ks.length-1])}.</span></div>
    </div>`;
  }

  /* Bancadas con el logo del partido. Los logos son los del tarjetón, reducidos,
     en imagenes/partidos/. Sin logo conocido va la inicial sobre el color del partido. */
  const PARTY_LOGO=[
    [/pacto hist/i,'pacto-historico'],[/polo/i,'polo'],[/centro democr/i,'centro-democratico'],[/conservador/i,'conservador'],
    [/nuevo liberalismo/i,'nuevo-liberalismo'],[/liberal/i,'liberal'],[/cambio radical/i,'cambio-radical'],[/alianza verde|partido verde/i,'alianza-verde'],
    [/de la u\b|unidad nacional|uni[oó]n por la gente/i,'la-u'],[/\bmira\b/i,'mira'],[/dignidad/i,'dignidad-compromiso'],[/aico|autoridades ind/i,'aico'],
    [/salvaci[oó]n nacional/i,'salvacion-nacional'],[/fuerza ciudadana/i,'fuerza-ciudadana'],[/esperanza democr/i,'esperanza-democratica']
  ];
  const pclave=p=>{ for(const[re,f]of PARTY_LOGO) if(re.test(p)) return f; return ''; };
  const plogo=p=>{ const k=pclave(p); return k?'imagenes/partidos/'+k+'.webp':''; };
  // el nombre con que se le conoce, no la razón social del roster
  const PARTY_NOMBRE={'pacto-historico':'Pacto Histórico','polo':'Polo Democrático','centro-democratico':'Centro Democrático','conservador':'Partido Conservador',
    'nuevo-liberalismo':'Nuevo Liberalismo','liberal':'Partido Liberal','cambio-radical':'Cambio Radical','alianza-verde':'Alianza Verde','la-u':'Partido de la U',
    'mira':'MIRA','dignidad-compromiso':'Dignidad y Compromiso','aico':'AICO','salvacion-nacional':'Salvación Nacional','fuerza-ciudadana':'Fuerza Ciudadana','esperanza-democratica':'Esperanza Democrática'};
  const nombrePartido=p=>String(p||'').replace(/["“”]/g,'').replace(/\s*-\s*/g,' · ').replace(/\s+/g,' ').trim()
    .toLowerCase().replace(/(^|[\s·(])([a-záéíóúñ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Del|La|Las|El|Los|Y|Por|En)\b/g,x=>x.toLowerCase()).replace(/^./,c=>c.toUpperCase());
  function bancadasHTML(lista){
    // el roster escribe el mismo partido con y sin comillas o guion: se suman
    const por={};
    (lista||[]).forEach(([p,n])=>{ const k=pclave(p)||String(p).toLowerCase().normalize('NFD').replace(/[^a-z]/g,''); if(!por[k]) por[k]={p,n:0}; por[k].n+=n; });
    const filas=Object.values(por).sort((a,b)=>b.n-a.n); if(!filas.length) return '';
    const max=filas[0].n||1, tot=filas.reduce((a,b)=>a+b.n,0)||1;
    return `<div class="bancs">${filas.map((f,i)=>{ const c=pcolor(f.p), lg=plogo(f.p), nom=PARTY_NOMBRE[pclave(f.p)]||nombrePartido(f.p);
      return `<div class="banc2" style="--c:${c};--i:${i}">
        <span class="banc2-logo">${lg?`<img src="${lg}" alt="" loading="lazy" width="36" height="36" onerror="this.remove()">`:''}<i>${esc(nom.replace(/^(Partido|Movimiento)( Político)? /,'').charAt(0))}</i></span>
        <span class="banc2-nom" title="${esc(f.p)}">${esc(nom)}</span>
        <span class="banc2-bar"><span data-w="${Math.round(100*f.n/max)}"></span></span>
        <span class="banc2-n"><b>${f.n}</b> ${Math.round(100*f.n/tot)}%</span>
      </div>`; }).join('')}</div>`;
  }


  /* ---------- home · paraguas + router de pilares ---------- */
  // Mapa de fuentes de Cauce como pilares navegables. Los 3 vivos van primero
  // (Congreso · Regulatorio · Medios); el resto se enciende por etapas.
  const PILLARS=[
    {id:'congreso',    name:'Congreso y órgano legislativo',    status:'live', n:'15.450', unit:'registros · 1991–2026', desc:'Proyectos de ley, actos legislativos y leyes. Cuántas veces se intentó, por qué se cae, quién lo empuja.'},
    {id:'regulatorio', name:'Superintendencias y comisiones',   status:'live', n:'81.735', unit:'actos · 17 fuentes', desc:'Actos de la ANLA, INVIMA, SECOP, Superfinanciera, Supersalud, Supertransporte, SIC, Contraloría y más — 7.333 de ellos sanciones. Cada uno cita su resolución o comunicado.'},
    {id:'medios',      name:'Medios nacionales y regionales',   status:'live', n:'en vivo', unit:'prensa por tema',      desc:'A qué ritmo crece la cobertura de un tema, quién la sostiene y en qué departamentos no se cubre — contrastado con lo que el Estado está tramitando en ese mismo momento.'},
    {id:'datos',       name:'Datos abiertos y contratación',    status:'live', n:'5,68 M', unit:'contratos · SECOP II', desc:'Todos los contratos electrónicos del Estado, consultados en vivo y actualizados a diario. Cada uno enlaza su proceso en SECOP.'},
    {id:'control',     name:'Órganos de control y altas cortes',status:'live', n:'11.087', unit:'providencias · Corte Constitucional', desc:'Sentencias y autos que cambian la interpretación de la norma, cosechados por 51 consultas temáticas desde 2021 — el alcance va declarado en la vista. Consejo de Estado y Corte Suprema entran en el siguiente corte.'},
    {id:'ejecutivo',   name:'Ejecutivo nacional · Presidencia y ministerios',   status:'live', n:'12.124', unit:'normas de Presidencia · desde 2016', desc:'Decretos, resoluciones, directivas, circulares y agenda regulatoria de la Presidencia. Cada norma enlaza su texto oficial.'},
    {id:'sucop',       name:'Consulta pública de normas · SUCOP',status:'live', n:'4.505', unit:'borradores · desde 2020', desc:'Proyectos de decreto y resolución abiertos a comentarios ANTES de expedirse. La señal más temprana de Caudal: acá la norma todavía se puede pelear.'},
    {id:'gacetas',     name:'Diarios y gacetas oficiales',      status:'live', n:'33.278', unit:'gacetas · desde 2000', desc:'La Gaceta del Congreso (exposición de motivos, ponencias, textos de plenaria y conciliaciones) y el Diario Oficial: las resoluciones, circulares y acuerdos de cada entidad, leídos a diario.'},
    {id:'territorial', name:'Entidades territoriales',          status:'live', n:'7.888', unit:'registros · Antioquia y Medellín', desc:'La Asamblea de Antioquia y el Concejo de Medellín: proyectos con su estado, ordenanzas y acuerdos, control político y las sesiones programadas. Gobernaciones y otros concejos entran después.'},
    {id:'redes',       name:'Redes sociales oficiales y voceros',status:'live', n:'94', unit:'entidades y gremios', desc:'Diccionario de cuentas oficiales del Estado, reguladores, cortes, Congreso y gremios, con el cargo que habla por cada uno. Leídas del sitio oficial de cada entidad.'},
  ];
  /* Cifras, textos y fuentes medidos: caudal-cifras.js (tools/caudal/build_cifras_portada.py).
     Si no carga, queda el respaldo de arriba. */
  const CF=window.CAUDAL_CIFRAS||null;
  if(CF){
    PILLARS.forEach(p=>{ const m=CF.pilares&&CF.pilares[p.id]; if(m) Object.assign(p,{n:m.n,unit:m.unit,fuentes:m.fuentes}); });
    const cov=document.getElementById('sources-cov');
    if(cov&&CF.hero) cov.textContent=`10 activas · ${CF.hero.entidades} entidades del Estado leídas en su fuente`;
  }
  const PSTAT={live:['s-live','Activo'], data:['s-data','Datos listos'], wired:['s-data','Conectado · corte mensual'], building:['s-data','En construcción'], soon:['s-soon','Próximamente']};
  /* Las categorías del inicio usan el mismo listado de la portada (caudal-cats.js):
     una línea por categoría y, al elegirla, el panel con su ilustración, su cifra
     y la entrada. Antes eran diez tarjetas con foto oscura. */
  function renderPillars(){
    const el=document.getElementById('pillars'); if(!el||typeof caudalCats!=='function') return;
    // Los pilares que viven en su propia página van por href; el resto son vistas
    // del router de caudal.html.
    const PAGINA={redes:'caudal-voceros.html', datos:'caudal-contratacion.html', medios:'caudal-medios.html', congreso:'caudal-congreso.html'};
    caudalCats(el,{
      pillars:PILLARS, arte:true, auto:false,
      destino:p=>(p.status==='live'||p.status==='data'||p.status==='building')?(PAGINA[p.id]||('#'+p.id)):'',
      abrir(p,e){
        if(PAGINA[p.id]||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;   // página propia o pestaña nueva: sigue el enlace
        e.preventDefault(); showView(p.id);
      }
    });
  }
  /* ---------- Radicados recientes (rastreo diario del Senado) ---------- */
  let RAD_DATA=null;
  const RAD_TIP={honores:'Honores',fondos:'Crea fondo',reforma:'Reforma',presupuestal:'Presupuestal',ordinaria:''};
  function radCard(r){
    const com=r.comision?`<span class="doc-badge">Comisión ${esc(r.comision)}</span>`:'';
    const tl=RAD_TIP[r.tipologia]; const tip=tl?`<span class="doc-badge pal">${esc(tl)}</span>`:'';
    const autor=(r.autor||'').replace(/^H\.?\s*[SR]\.?\s*/i,'').split(',')[0].trim();
    let prev='';
    if(r.intentos_previos>0){
      const legs=(r.intentos_previos_detalle||[]).map(x=>x.legislatura).filter(Boolean);
      const tiempo=(r.intentos_previos_detalle||[]).filter(x=>/190/.test(x.estado||'')).length;
      prev=`<div class="rad-prev">↺ ${r.intentos_previos} ${r.intentos_previos===1?'intento previo':'intentos previos'}`
        +(legs.length?` (${esc(legs.join(', '))})`:'')
        +(tiempo?` · ${tiempo} muerto${tiempo>1?'s':''} por vencimiento de términos`:'')+`</div>`;
    }
    const dl=[];
    if(r.pdf_url) dl.push(`<a class="rad-dl" href="${esc(r.pdf_url)}" target="_blank" rel="noopener">↓ Texto radicado (PDF)</a>`);
    if(r.txt_url) dl.push(`<a class="rad-dl alt" href="${esc(r.txt_url)}" target="_blank" rel="noopener">texto plano (.txt)</a>`);
    if(r.fuente_url) dl.push(`<a class="rad-src" href="${esc(r.fuente_url)}" target="_blank" rel="noopener">en el Senado ↗</a>`);
    return `<div class="sanc rad">
      <div class="sanc-top"><span class="sanc-name">PL ${esc(r.numero_senado)}</span><span class="sanc-fecha">${esc(r.fecha||'')}</span></div>
      <div class="rad-tit">${esc(r.titulo)}</div>
      <div class="sanc-tags">${com}${tip}${autor?'<span class="rad-aut">'+esc(autor)+'</span>':''}</div>
      ${prev}
      <div class="rad-dls">${dl.join('')}</div>
    </div>`;
  }
  function radCardCamara(r){
    const com=r.comision?`<span class="doc-badge">${esc(r.comision.replace(/Comisión\s*/i,'Comisión '))}</span>`:'';
    const autor=(r.autor||'').split(',')[0].trim();
    const dl=[];
    if(r.pdf_url){
      dl.push(`<a class="rad-dl" href="${esc(r.pdf_url)}" target="_blank" rel="noopener">↓ Texto radicado (Gaceta ${esc(r.gaceta||'')})</a>`);
      if(r.txt_url) dl.push(`<a class="rad-dl alt" href="${esc(r.txt_url)}" target="_blank" rel="noopener">texto plano (.txt)</a>`);
    } else {
      dl.push(`<span class="rad-pend">Texto en la Gaceta${r.gaceta?' '+esc(r.gaceta):''} · pendiente de publicación</span>`);
    }
    if(r.fuente_url) dl.push(`<a class="rad-src" href="${esc(r.fuente_url)}" target="_blank" rel="noopener">en la Cámara ↗</a>`);
    return `<div class="sanc rad">
      <div class="sanc-top"><span class="sanc-name">PL ${esc(r.numero_camara)}</span><span class="doc-badge cam">Cámara</span></div>
      <div class="rad-tit">${esc(r.titulo)}</div>
      <div class="sanc-tags">${com}${r.tipo_de_ley?`<span class="doc-badge pal">${esc(r.tipo_de_ley)}</span>`:''}${autor?'<span class="rad-aut">'+esc(autor)+'</span>':''}</div>
      <div class="rad-dls">${dl.join('')}</div>
    </div>`;
  }
  function radRender(d){
    const el=document.getElementById('rad-body'); if(!el) return;
    const rs=(d&&d.radicados)||[];
    const cam=(d&&d.radicados_camara)||[];
    if(!rs.length && !cam.length){ el.innerHTML='<div class="err">Aún no hay radicados cargados para esta legislatura.</div>'; return; }
    const reradic=rs.filter(r=>r.intentos_previos>0).length;
    const conpdf=rs.filter(r=>r.pdf_url).length + cam.filter(r=>r.pdf_url).length;
    let html=`
      <div class="kpis">
        <div class="kpi"><div class="n">${rs.length+cam.length}</div><div class="l">Radicados · ${esc(d.legislatura||'')}</div></div>
        <div class="kpi"><div class="n">${rs.length}</div><div class="l">Senado</div></div>
        <div class="kpi"><div class="n">${cam.length}</div><div class="l">Cámara</div></div>
        <div class="kpi"><div class="n">${conpdf}</div><div class="l">Con texto descargable</div></div>
      </div>`;
    if(rs.length) html+=`<div class="rad-sec">Senado · ${rs.length} · texto radicado el mismo día</div><div class="rad-list">${rs.map(radCard).join('')}</div>`;
    if(cam.length) html+=`<div class="rad-sec">Cámara · ${cam.length} · el texto radicado es la Gaceta (born-digital)</div><div class="rad-list">${cam.map(radCardCamara).join('')}</div>`;
    el.innerHTML=html;
  }
  async function radLoad(){
    const el=document.getElementById('rad-body'); if(!el) return;
    if(RAD_DATA){ radRender(RAD_DATA); return; }
    el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando radicados <span class="dots"><span></span><span></span><span></span></span></div>';
    let d; try{ d=await call({action:'radicados'}); }catch(e){ el.innerHTML='<div class="err">No se pudo cargar. Reintenta.</div>'; return; }
    RAD_DATA=d; radRender(d);
  }

  /* ---------- Búsqueda por tema ---------- */
  // Cada resultado es un tema. Las tarjetas no mezclan filtros de entidad ni
  // empresa: solo abren las fuentes que ya se consultaron para ese tema.
  const UNI_TABS=[['congreso','Congreso'],['regulatorio','Regulatorio'],['sucop','Consulta pública'],
                  ['ejecutivo','Ejecutivo'],['contratacion','Contratación'],['medios','Medios']];
  let _uniSeq=0, _uniData={};
  /* ── La conversación (sep-14-2026 · pedido de Pablo: «un Mr. Spock») ──────
     Antes cada búsqueda era de un solo tiro: al final solo había «Hacer una
     nueva pregunta», que borraba todo, y el prompt no sabía ni lo que se había
     preguntado antes ni quién preguntaba. Ahora:
       · _uniHist   turnos ya contestados [{q, l}], para el hilo y el prompt.
       · _uniCtx    la EVIDENCIA de este tema. Un seguimiento («¿y eso cómo nos
                    afecta?») reusa la misma: buscar esa frase en los seis pilares
                    traería basura. Un tema nuevo es una búsqueda nueva.
       · _uniActual la pregunta que se está contestando ahora. */
  let _uniHist=[], _uniCtx=null, _uniActual='', _uniFuentes=null, _uniFaltaron=0;
  // aviso de «la respuesta ya está pintada» para la oferta de rehacer con el
  // Congreso; lo setea cada búsqueda y lo dispara uniPintarRespuesta
  let _uniOnResp=null;
  const TEMAS_URL='https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/legislativo/temas-del-momento.json';
  async function pintarTemasDelMomento(){
    let d=null;
    try{ const r=await fetch(TEMAS_URL+'?v='+new Date().toISOString().slice(0,13).replace(/\D/g,'')); if(r.ok) d=await r.json(); }catch(e){}
    const temas=(d&&d.temas||[]).filter(t=>t&&t.tema);
    if(!temas.length) return;
    const fecha=d.hoy?new Date(d.hoy+'T12:00:00').toLocaleDateString('es-CO',{day:'numeric',month:'long'}):'';
    // ⚠️ El builder falla cerrado: si el modelo se trunca no publica y en S3
    // queda el JSON de ayer (pasó el 8-sep-2026). La guarda es correcta —mejor
    // el de ayer que basura— pero el rótulo decía «Temas del momento · 7 de
    // septiembre» a mediodía del 8, y quien lo lee no sabe si es un error o el
    // dato. Cuando no son de hoy se dice: dejan de anunciarse como del momento.
    const hoyBog=new Date().toLocaleDateString('en-CA',{timeZone:'America/Bogota'});
    const alDia=!d.hoy||d.hoy===hoyBog;
    const rotulo=alDia?('Temas del momento'+(fecha?' · '+fecha:'')):('Temas del '+fecha);
    const nota=alDia?'':'Son los últimos temas que alcanzamos a calcular; los de hoy todavía no están listos.';
    const arma=(cont, conTitulo)=>{
      if(!cont) return;
      cont.innerHTML='';
      if(conTitulo){ const lb=document.createElement('span'); lb.className='chips-label'; lb.textContent=rotulo; if(nota) lb.title=nota; cont.appendChild(lb); }
      temas.forEach(t=>{ const ch=document.createElement('button'); ch.type='button'; ch.className='chip chip-tema'; ch.textContent=t.tema; if(t.por_que) ch.title=t.por_que; ch.onclick=()=>{ const uq=document.getElementById('uq'); if(uq) uq.value=t.tema; uniSearch(t.tema); }; cont.appendChild(ch); });
    };
    arma(document.getElementById('hchips'), true);
    arma(document.getElementById('uchips'), true);
    /* En el inicio los temas van en UN renglón: se muestran todos los que quepan
       y se esconden los que caerían al segundo. Se vuelve a medir si cambia el
       ancho o cuando termina de cargar la letra. */
    const hc=document.getElementById('hchips');
    if(hc){
      const medir=()=>{ const ch=[...hc.querySelectorAll('.chip-tema')]; ch.forEach(c=>{ c.hidden=false; });
        const top=(ch[0]||{}).offsetTop; ch.forEach(c=>{ if(c.offsetTop>top+4) c.hidden=true; }); };
      medir();
      if('ResizeObserver' in window) new ResizeObserver(medir).observe(hc);
      if(document.fonts&&document.fonts.ready) document.fonts.ready.then(medir);
    }
  }
  /* ---------- la espera de la búsqueda ----------
     Una respuesta tarda 15-20 s (seis fuentes + la lectura del modelo). En vez
     de tres puntos, la espera lleva los logos, una barra infinita y datos del
     propio archivo que rotan — todos cifras ya publicadas en Caudal, ninguna
     inventada para el efecto. Un solo temporizador para las dos fases (buscar
     y leer): cambia el mensaje, no el reloj. setInterval y no rAF: en una
     pestaña de fondo rAF se congela y el dato se queda pegado. */
  const UNI_FACTS=[
    (CF&&CF.pilares)?`Caudal cruza ${CF.pilares.congreso.n} registros del Congreso desde 1991, ${CF.pilares.regulatorio.n} actos de reguladores, ${CF.pilares.ejecutivo.n} normas de Presidencia y ${CF.pilares.datos.n.replace(' M',' millones de')} contratos del Estado.`
      :'Caudal cruza 15.450 registros del Congreso desde 1991, 81.735 actos de reguladores, 12.124 normas de Presidencia y 5,68 millones de contratos del Estado.',
    'El 63,5 % de los proyectos de ley muere antes del primer debate. El cementerio es el orden del día, no la votación.',
    'Solo el 18,4 % de los proyectos de ley termina convertido en ley.',
    'En la plenaria del Senado, el primer proyecto del orden del día se trata el 70 % de las veces; el sexto, una de cada cinco.',
    'Hay un proyecto que se ha agendado 80 veces en el Senado sin evacuarse.',
    'El Congreso no titula «aborto»: ese debate vive como «derechos sexuales y reproductivos». Caudal busca con el vocabulario real de los títulos.',
  ];
  const uniLoader={
    _t:null,_i:0,
    html(msg,compact){
      return `<div class="uni-load${compact?' compact':''}" role="status" aria-live="polite">
        <div class="uni-load-logos">
          <img class="uni-load-cobrand" src="imagenes/marca/caudal-logo-papel.png" alt="Caudal · Cauce" />
          <span class="uni-load-pb">powered by</span>
          <span class="uni-load-rr"><svg class="logo-bars rr-simbolo" viewBox="0 0 22 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M3 3V21"/><path d="M11 3V14"/><path d="M19 3V7"/><path class="rr-alt" d="M19 17V21"/></svg><span class="logo-text">Ricardo Ruiz</span></span>
        </div>
        <div class="uni-bar"><span></span></div>
        <div class="uni-load-msg">${esc(msg)}</div>
        <div class="uni-load-fact" id="uni-fact"></div>
      </div>`;
    },
    mount(el,msg,compact){
      if(!el) return;
      if(el.id==='uni-summary-body'){ const sum=document.getElementById('uni-summary'); if(sum) sum.classList.remove('uni-sep'); }
      el.innerHTML=this.html(msg,compact);
      if(!this._t){ this._i=Math.floor(Math.random()*UNI_FACTS.length); this._t=setInterval(()=>this.tick(),4200); }
      this.tick(true);
    },
    tick(first){
      const f=document.getElementById('uni-fact'); if(!f){ this.stop(); return; }
      if(!first) this._i=(this._i+1)%UNI_FACTS.length;
      f.style.opacity='0';
      setTimeout(()=>{ f.textContent=UNI_FACTS[this._i]; f.style.opacity='1'; }, first?0:350);
    },
    stop(){ if(this._t){ clearInterval(this._t); this._t=null; } }
  };
  /* ── Puente búsqueda → Rosa de los Vientos ────────────────────────────
     Una búsqueda por tema responde «qué hay sobre esto»; la Rosa responde «qué
     se está moviendo en mi sector», que es la pregunta de quien va a comprar.
     El puente va aquí porque es el punto donde el visitante ya vio que hay
     dato y todavía no sabe que existe la otra vista.

     Y es lo ÚNICO que un anónimo puede abrir entero sin registrarse: los
     sectores son presets cacheados, así que darle 3 por semana no cuesta y le
     muestra el producto de verdad. El cupo lo lleva caudal-cliente.js. */
  function rosaPuente(sug){
    const cupo=(window.rosaCupo?rosaCupo():{abierto:true});
    const nom=sug&&sug.nombre;
    const linea=nom
      ? `Este tema cae en <b>${esc(nom)}</b>${sug.comision?` · Comisión ${esc(sug.comision)}`:''}. Ábrelo en la Rosa de los Vientos y mira qué se le movió al sector en las últimas 72 horas: Congreso, reguladores, contratación y prensa, ya priorizados.`
      : `Si lo tuyo es un sector y no un tema suelto, la Rosa de los Vientos cruza Congreso, reguladores, contratación y prensa, y te deja lo que mueve la aguja con una acción sugerida.`;
    const cola=cupo.abierto ? ''
      : (cupo.quedan>0
          ? `<span class="rp-cupo">${cupo.quedan} de ${cupo.max} sectores disponibles esta semana sin cuenta</span>`
          : `<span class="rp-cupo">Ya usaste los ${cupo.max} sectores de esta semana · con cuenta gratis se abren los 15</span>`);
    return `<div class="rosa-puente" id="uni-rosa-puente">
      <div class="rp-txt"><span class="rp-tag">Rosa de los Vientos</span>${linea}${cola}</div>
      <button type="button" class="rp-btn" id="uni-rosa-btn" data-sec="${esc((sug&&sug.k)||'')}">${nom?`Ver ${esc(nom)} →`:'Abrir la Rosa →'}</button>
    </div>`;
  }
  function wireRosaPuente(){
    const b=document.getElementById('uni-rosa-btn'); if(!b) return;
    b.onclick=()=>{
      const sec=b.dataset.sec;
      showView('cliente');
      // el sector sugerido se abre solo; sin sugerencia se deja escoger
      if(sec && window.cliLoad) setTimeout(()=>cliLoad({sector:sec}),60);
    };
  }
  async function uniSearch(query){
    query=(query||'').trim(); if(!query) return;
    const mine=++_uniSeq;
    _uniOnResp=null;
    _uniHist=[]; _uniCtx=null; _uniActual=query;
    showView('buscar');
    const uq=document.getElementById('uq'); if(uq) uq.value=query;
    const box=document.getElementById('uni-results');
    const amp=_ampliarEmp;
    // ⚠️ LA PANTALLA NO ESPERA A LA ÚLTIMA FUENTE (sep-8-2026). Antes esto era
    // un `await Promise.allSettled` de las seis y el recuadro quedaba en blanco
    // 4-8 s —lo que tarde la más lenta, que suele ser SECOP porque consulta en
    // vivo— antes de pintar NADA. Medido: los seis pilares tardan 7,9 s en frío
    // y ~4 s en caliente, y en ese rato no había nada que mirar. Ahora el
    // armazón sale de una y cada tarjeta se llena cuando aterriza SU fuente.
    // La respuesta sigue esperando a las seis, y tiene que ser así: se le pide
    // al modelo que conteste con la evidencia de todas, no con la que alcanzó.
    const peticiones={
      congreso: call({action:'tema', query, lectura:false, ampliar_empresa:amp}),
      regulatorio: call({action:'sanciones', query}),
      ejecutivo: call({action:'ejecutivo', query, ampliar_empresa:amp}),
      contratacion: call({action:'contratacion', query, limit:40, ampliar_empresa:amp}),
      medios: call({action:'medios', query}),
      sucop: call({action:'sucop', query, ampliar_empresa:amp}),
    };
    box.innerHTML=`
      <div class="r-sub">Tema: <b>${esc(query)}</b></div>
      <div id="uni-fallo"></div>
      <div class="lectura" id="uni-summary"><div class="tag">◈ Respuesta · sobre lo que Caudal encontró en sus fuentes</div><div id="uni-summary-body"></div><div id="uni-recalc"></div></div>
      <div class="uni-what">${ACCESO?'Explora el tema por fuente y abre los registros completos.':HAS_SESSION?'Abre una tarjeta para ver una muestra. Para acceder al archivo completo, puedes escoger un plan.':'Puedes ver algunos resultados si te registras. Crear una cuenta es gratis.'}</div>
      <div id="uni-puente"></div>
      <div id="uni-hint"></div>
      <div class="uni-cards">${UNI_TABS.map(([k,n])=>`<button class="uni-card" data-k="${k}" type="button" data-estado="cargando" disabled><span class="uni-card-name">${n}</span><b>·</b><span class="uni-card-action">Buscando…</span></button>`).join('')}</div>
      <div id="uni-tab-body"></div>
      <div class="uni-again-wrap"><button type="button" class="uni-again" id="uni-again">↺ Hacer una nueva pregunta</button></div>`;
    const again=document.getElementById('uni-again');
    if(again) again.onclick=()=>{ uniLoader.stop(); const q=document.getElementById('uq'); if(q){ q.value=''; q.focus(); } window.scrollTo({top:0,behavior:'smooth'}); };
    // la lectura tarda 15-20 s. Se pinta para todos: con la cuota gratuita el
    // anónimo y el registrado también reciben respuesta, y quién tiene cupo lo
    // decide el worker — acá no se puede adivinar sin preguntarle.
    uniLoader.mount(document.getElementById('uni-summary-body'),'Buscando en las seis fuentes de Caudal…',true);
    // Un rechazo de red NO equivale a cero resultados. Esto importa sobre todo
    // en previews `file://`: el worker solo autoriza el origen del sitio y el
    // navegador bloquea la respuesta por CORS. Antes esos seis rechazos se
    // pintaban como seis ceros, que parecía una base vacía.
    const V=x=>x&&!x.error?x:null;
    const cuentaDe={
      congreso:d=>{const r=d.resumen;return r?((r.intentos||[]).filter(i=>!i.match_texto).length):0;},
      // el total de SECOP es el universo de la búsqueda; con filtro de empresa
      // el universo YA es el de la empresa, así que en los dos casos manda
      // `total` y solo se cae a las filas traídas si el agregado falló.
      contratacion:d=>(d.total&&d.total.contratos)||d.n||0,
    };
    const datos={}, counts={};
    // `_uniData` se llena por llegada (no al final) para que una tarjeta ya
    // aterrizada se pueda abrir sin esperar a las otras cinco: `uniTabBody` lee
    // de aquí. Las que faltan simplemente no están todavía.
    _uniData={query, counts};
    const cards=[...box.querySelectorAll('.uni-card')];
    const show=k=>{ cards.forEach(t=>t.classList.toggle('on',t.dataset.k===k)); document.getElementById('uni-tab-body').innerHTML=uniTabBody(k); wireUniTab(k); };
    const pintarTarjeta=(k,d)=>{
      const btn=box.querySelector(`.uni-card[data-k="${k}"]`); if(!btn) return;
      const ok=counts[k]!==null;
      const accion=ACCESO?'Ver resultados →':HAS_SESSION?'Ver muestra →':'Ver algunos resultados →';
      btn.dataset.estado=ok?'listo':'falla';
      btn.disabled=!ok;
      btn.querySelector('b').textContent=ok?fmt(counts[k]):'—';
      btn.querySelector('.uni-card-action').textContent=ok?accion:'Fuente no disponible';
      if(ok) btn.onclick=()=>{ if(!HAS_SESSION) return pedirRegistroTema(query); show(k); };
    };
    // ⚠️⚠️ LA GENERACIÓN ARRANCA CON LAS FUENTES RÁPIDAS, NO CON LAS SEIS
    // (decisión de Ricardo, sep-8-2026). Antes se esperaba a la última —medido:
    // 5,1 s, casi siempre SUCOP o el regulador— y esos segundos eran puramente
    // serie: el modelo ni había empezado. Ahora se dispara al vencer un plazo
    // de gracia, con lo que haya llegado.
    //   ⚠️ El costo es REAL y por eso se declara en la respuesta: lo que llega
    //   tarde llena su tarjeta pero NO entra a la evidencia que lee el modelo.
    //   Escribir «no hay nada del regulador» cuando en realidad no dio tiempo a
    //   preguntarle sería el mismo error que el pilar de medios en cero.
    //   ⚠️ `UNI_MIN_FUENTES` evita el caso feo: si a los 2,5 s solo llegó una
    //   fuente, esperar es mejor que contestar con casi nada. Si al vencer el
    //   plazo no hay suficientes, cada llegada posterior vuelve a intentarlo.
    const listas=new Set(); let disparado=false, congresoFuera=false, respLista=false;
    const tIni=performance.now();
    // ⚠️ EL BOTÓN NO SE OFRECE ANTES DE TIEMPO, Y ESA ES LA GRACIA. Para prometer
    // «+20 segundos» habría que saber de antemano cuánto va a tardar el Congreso,
    // y casi nunca tarda: preguntarlo siempre sería preguntar de más en el 95% de
    // las búsquedas. Aparece SOLO cuando ya pasaron las dos cosas que lo hacen
    // una decisión real: (a) la respuesta se escribió sin el Congreso y (b) el
    // Congreso ya llegó — que es justo cuando se sabe cuántos proyectos trae y
    // cuánto cuesta de verdad rehacerla (solo la generación; ya no hay que
    // esperar a nadie). Escoge el cliente, con el dato en la mano.
    const ofrecerCongreso=()=>{
      if(!congresoFuera||!respLista||!datos.congreso||mine!==_uniSeq) return;
      const el=document.getElementById('uni-recalc'); if(!el) return;
      el.innerHTML=`<div style="padding:.2rem 0 .6rem"><button type="button" class="uni-again" id="uni-recalc-btn">↻ Rehacer con el Congreso · ${fmt(counts.congreso)} proyecto${counts.congreso===1?'':'s'} de ley · unos 20 s más</button></div>`;
      document.getElementById('uni-recalc-btn').onclick=()=>{
        el.innerHTML=''; congresoFuera=false; respLista=false;
        uniLoader.mount(document.getElementById('uni-summary-body'),
          'Rehaciendo la respuesta con el Congreso incluido · unos 20 segundos',true);
        const con=UNI_TABS.filter(([k])=>datos[k]);
        uniLoadRespuesta(query, mine, con.map(([,n])=>n), UNI_TABS.length-con.length);
      };
    };
    _uniOnResp=()=>{ respLista=true; ofrecerCongreso(); };
    const arrancarLectura=()=>{
      if(disparado||mine!==_uniSeq) return;
      const todas=listas.size===UNI_TABS.length;
      const t=performance.now()-tIni;
      // se espera a una fuente pendiente mientras su propio plazo no venza
      const enPlazo=UNI_TABS.some(([k])=>!listas.has(k)&&t<plazoDe(k));
      if(!todas && (enPlazo || listas.size<UNI_MIN_FUENTES)) return;
      disparado=true;
      congresoFuera=!datos.congreso;
      const usadas=UNI_TABS.filter(([k])=>listas.has(k));
      uniLoader.mount(document.getElementById('uni-summary-body'),
        'Leyendo las fuentes y escribiendo la respuesta · suele tomar entre 15 y 20 segundos',true);
      uniLoadRespuesta(query, mine, usadas.map(([,n])=>n), UNI_TABS.length-usadas.length);
    };
    const llegadas=UNI_TABS.map(([k])=>peticiones[k].then(v=>v,()=>null).then(v=>{
      if(mine!==_uniSeq) return;
      const d=V(v); datos[k]=d; _uniData[k]=d;
      counts[k]=d?(cuentaDe[k]?cuentaDe[k](d):(d.n||0)):null;
      pintarTarjeta(k,d);
      listas.add(k);           // una fuente que responde «no tengo nada» SÍ contestó
      arrancarLectura();
      if(k==='congreso') ofrecerCongreso();   // si llegó tarde, se ofrece rehacer
    }));
    setTimeout(arrancarLectura, UNI_ESPERA_MS);
    setTimeout(arrancarLectura, UNI_ESPERA_CONGRESO);
    await Promise.all(llegadas);
    if(mine!==_uniSeq) return;
    const cD=datos.congreso, rD=datos.regulatorio, eD=datos.ejecutivo,
          oD=datos.contratacion, mD=datos.medios, sD=datos.sucop;
    const cR=cD&&cD.resumen;
    _uniData={congreso:cD, regulatorio:rD, ejecutivo:eD, contratacion:oD, medios:mD, sucop:sD, query, counts};
    // si el usuario ya abrió una pestaña mientras cargaban las demás, se repinta
    // con el dato completo (los conteos del muro salen de aquí)
    const abierta=cards.find(t=>t.classList.contains('on'));
    if(abierta) show(abierta.dataset.k);
    // ④ la traducción marca → tema se muestra ARRIBA de las pestañas: aplica a
    // todos los pilares a la vez, no a uno. La reporta cualquiera que la resuelva.
    const emps=(cR&&cR.empresas)||(rD&&rD.empresas)||(eD&&eD.empresas)||(oD&&oD.empresas)||(sD&&sD.empresas)||null;
    const nFailed=Object.values(counts).filter(v=>v===null).length;
    const elFallo=document.getElementById('uni-fallo');
    if(elFallo) elFallo.innerHTML=nFailed===UNI_TABS.length
      ? `<div class="err">${location.protocol==='file:'
          ? 'Esta copia local está abierta como archivo y el navegador bloqueó la conexión con Caudal. Prueba la búsqueda en ricardoruiz.co; los datos no están vacíos.'
          : 'No se pudo conectar con las fuentes de Caudal. Reintenta en un momento.'}</div>`
      : nFailed?'<div class="cob-note">Una o más fuentes no respondieron; se muestran las que sí fue posible consultar.</div>':'';
    const elPuente=document.getElementById('uni-puente');
    if(elPuente) elPuente.innerHTML=rosaPuente(cR&&cR.sector_sugerido||(cD&&cD.sector_sugerido));
    const elHint=document.getElementById('uni-hint');
    if(elHint) elHint.innerHTML=empresaHint(emps,'uni-emp-hint');
    wireRosaPuente();
    wireEmpresaHint('uni-emp-hint', ()=>uniSearch(query));
    // red de seguridad: si el plazo nunca llegó a juntar el mínimo (varias
    // fuentes caídas), acá ya están todas las que iban a llegar
    arrancarLectura();
  }
  function pedirRegistroTema(query){
    const next='caudal.html?tema='+encodeURIComponent(query);
    delete modalCard.dataset.pfWizard;
    modalCard.innerHTML=`<div class="access-pop">
      <button class="modal-close" type="button" aria-label="Cerrar">✕</button>
      <div class="access-tag">Vista parcial gratuita</div>
      <h2>Puedes acceder a algunos resultados si te registras</h2>
      <p class="access-copy">Crea una cuenta gratis para abrir una muestra de <b>${esc(query)}</b>. Podrás revisar registros reales por fuente antes de decidir si necesitas el archivo completo.</p>
      <div class="access-list">
        <div class="access-item">Resultados parciales de Congreso, regulación y medios</div>
        <div class="access-item">Fuentes originales y estado de cada registro</div>
        <div class="access-item">Sin escoger un plan todavía</div>
      </div>
      <div class="access-actions">
        <a class="btn-t" href="register.html?next=${encodeURIComponent(next)}">Registrarme gratis →</a>
        <a class="btn-g" href="login.html?next=${encodeURIComponent(next)}">Ya tengo cuenta</a>
      </div></div>`;
    modal.classList.add('on');
    modalCard.querySelector('.modal-close').onclick=cerrar;
  }
  function uniPintarResumen(l){
    const el=document.getElementById('uni-summary-body'); if(!el) return;
    const blk=(h,t)=>t?`<div class="blk"><div class="h">${h}</div><div class="t">${esc(t)}</div></div>`:'';
    el.innerHTML=blk('Hallazgo',l.hallazgo)+blk('Por qué importa',l.veredicto)
      || '<div class="cob-note">Sin resumen disponible para este tema.</div>';
  }
  function uniResumenFallback(msg,agotada,destino){
    uniLoader.stop();
    // `destino`: en un seguimiento el error va en el hueco del turno nuevo, no
    // sobre toda la conversación — un fallo en la tercera pregunta no puede
    // borrar las dos primeras respuestas.
    const el=destino||document.getElementById('uni-summary-body'); if(!el) return;
    const registrado=HAS_SESSION;
    if(msg){ el.innerHTML=`<div class="cob-note">${esc(msg)}</div>`; return; }
    // Se le acabó la cuota gratuita: el muro dice exactamente qué pasó y cuál
    // es el siguiente paso, que es distinto para el anónimo (registrarse, y
    // pasa de 1 a 3 por semana) y para el registrado (un plan).
    if(agotada){
      const reg=!!agotada.registrado;
      const href=reg?COMPRA_URL:('register.html?next='+encodeURIComponent('caudal.html'));
      el.innerHTML=`<div class="uni-cuota">
        <div class="uc-t">${reg?'Usaste tus 3 respuestas de esta semana':'Ya usaste tu pregunta de muestra'}</div>
        <div class="uc-d">${reg
          ? 'La cuenta gratuita incluye 3 respuestas por semana. Con acceso a Caudal no hay límite, y además tienes el radar por cliente y las alertas al correo.'
          : 'Crear una cuenta es gratis y te da <b>3 respuestas por semana</b>. Los resultados por fuente que ves abajo siguen disponibles.'}</div>
        <a class="uc-cta" href="${href}">${reg?'Ver el acceso a Caudal →':'Crear cuenta gratis →'}</a>
      </div>`;
      return;
    }
    // El muro vende con las cifras REALES de esta búsqueda (pedido de Ricardo,
    // sep-2026): decir cuánto encontró Caudal y que el analista lo lee por ti,
    // no un aviso administrativo de que la respuesta «va con acceso».
    const c=(_uniData&&_uniData.counts)||{};
    const vals=Object.values(c).filter(v=>typeof v==='number');
    const total=vals.reduce((a,b)=>a+b,0), fuentes=vals.filter(v=>v>0).length;
    const fmt=n=>n.toLocaleString('es-CO');
    const cifra=total>0
      ? `Son <b>${fmt(total)} resultados</b> en ${fuentes} fuente${fuentes===1?'':'s'} distinta${fuentes===1?'':'s'}: más de lo que alcanza a leer una persona.`
      : 'Caudal busca a la vez en el Congreso, los reguladores, el Ejecutivo, la contratación y la prensa.';
    const href=registrado?COMPRA_URL:'register.html?next='+encodeURIComponent('caudal.html');
    const cta=registrado
      ? 'Nuestro analista los lee por ti y te dice qué importa y qué hacer. Está disponible con acceso a Caudal. <a class="bd-link" href="'+href+'">Conseguir acceso →</a>'
      : 'Nuestro analista los lee por ti y te dice qué importa y qué hacer. <a class="bd-link" href="'+href+'">Regístrate gratis aquí →</a>';
    el.innerHTML=`<div class="cob-note" style="font-size:.95rem;line-height:1.55">${cifra} ${cta}</div>`;
  }
  // RESPUESTA TRANSVERSAL: contesta la pregunta con lo que trajeron los seis
  // pilares (pedido de Pablo: "se siente muy Google"). El contexto se manda
  // compacto desde lo que ya está en _uniData — no se repiten las búsquedas.
  function uniContexto(){
    const d=_uniData||{};
    const pick=(arr,keys,n)=>(arr||[]).slice(0,n).map(x=>{const o={};keys.forEach(k=>{if(x[k]!=null)o[k]=x[k];});return o;});
    const cR=d.congreso&&d.congreso.resumen;
    return {
      congreso: pick((cR&&cR.intentos||[]).filter(i=>!i.match_texto), ['anio','resultado_txt','resultado','numero','num','titulo'], 12),
      regulatorio: pick(d.regulatorio&&d.regulatorio.resultados, ['fecha','fuente_nombre','fuente','tipo','sancionado','motivo'], 8),
      ejecutivo: pick(d.ejecutivo&&d.ejecutivo.resultados, ['fecha','tipo','numero','descripcion'], 8),
      sucop: pick(d.sucop&&d.sucop.resultados, ['entidad','titulo','objeto','estado_vista','fecha_fin','fecha_inicio','creado'], 8),
      medios: pick(d.medios&&d.medios.resultados, ['fecha','medio','titulo'], 12),
      contratacion: pick(d.contratacion&&d.contratacion.resultados, ['fecha','entidad','objeto','valor'], 5),
    };
  }
  /* ---------- las fuentes, con nombre ----------
     El modelo cita códigos cortos (M1, S1, C3…) porque así `fuentes` se puede
     verificar contra la evidencia que se le dio y no contra su memoria. Pero
     al cliente no le dice nada «prensa M1»: acá se traduce cada código al
     registro real. La numeración replica EXACTAMENTE la de _resp_contexto en
     la Lambda —mismos recortes, mismo orden, mismos cortes— o el M4 de la
     respuesta sería otro titular. Si algún día cambia allá, cambia acá. */
  function uniRefMap(){
    const d=_uniData||{}; const map={};
    const s=(v,n)=>String(v==null?'':v).replace(/\n/g,' ').trim().slice(0,n);
    const desc=(k)=>(a,b)=>{const x=k(a),y=k(b);return x<y?1:x>y?-1:0;};   // estable, como Python
    const cR=d.congreso&&d.congreso.resumen;
    const cong=((cR&&cR.intentos)||[]).filter(i=>!i.match_texto).slice(0,12).slice().sort((a,b)=>((b.anio||0)-(a.anio||0)));
    cong.slice(0,8).forEach((x,i)=>map['C'+(i+1)]={t:(x.numero||x.num||'proyecto de ley')+(x.anio?' · '+x.anio:''),tip:x.titulo||'',pilar:'Congreso'});
    const reg=((d.regulatorio&&d.regulatorio.resultados)||[]).slice(0,8).slice().sort(desc(x=>s(x.fecha,10)));
    reg.slice(0,6).forEach((x,i)=>map['R'+(i+1)]={t:x.fuente_nombre||x.fuente||'regulador',tip:[x.tipo,x.sancionado,x.motivo].filter(Boolean).join(' · '),pilar:'Reguladores'});
    const eje=((d.ejecutivo&&d.ejecutivo.resultados)||[]).slice(0,8).slice().sort(desc(x=>s(x.fecha,10)));
    eje.slice(0,6).forEach((x,i)=>map['E'+(i+1)]={t:[x.tipo,x.numero].filter(Boolean).join(' ')||'norma del Ejecutivo',tip:x.descripcion||'',url:x.url,pilar:'Ejecutivo'});
    const suc=((d.sucop&&d.sucop.resultados)||[]).slice(0,8).slice().sort(desc(x=>s(x.fecha_inicio||x.creado,10)));
    suc.slice(0,6).forEach((x,i)=>map['S'+(i+1)]={t:'consulta de '+(x.entidad||'entidad'),tip:x.titulo||x.objeto||'',url:x.url,pilar:'Consulta pública'});
    const med=((d.medios&&d.medios.resultados)||[]).slice(0,12).slice().sort(desc(x=>s(x.fecha,10)));
    med.slice(0,10).forEach((x,i)=>map['M'+(i+1)]={t:x.medio||'prensa',tip:x.titulo||'',url:x.url,pilar:'Prensa'});
    const con=((d.contratacion&&d.contratacion.resultados)||[]).slice(0,5);
    con.slice(0,4).forEach((x,i)=>map['K'+(i+1)]={t:'contrato · '+(x.entidad||'entidad'),tip:x.objeto||'',url:x.url,pilar:'Contratación'});
    return map;
  }
  function uniRefHTML(code,map,largo){
    const r=map[code]; if(!r) return esc(code);
    const txt=largo&&r.tip?`${esc(r.t)} — ${esc(r.tip.slice(0,120))}`:esc(r.t);
    return r.url?`<a class="uni-ref" href="${esc(r.url)}" target="_blank" rel="noopener" title="${esc(r.tip)}">${txt}</a>`:`<span class="uni-ref" title="${esc(r.tip)}">${txt}</span>`;
  }
  // «(M1)», «(M1, M4)», «(M1 y M4)» → «(El Tiempo, Portafolio)». Solo dentro de
  // paréntesis: una M1 suelta en prosa no se toca.
  function uniTexto(t,map){
    t=String(t||''); const re=/\(([CRESMK]\d{1,2}(?:\s*(?:[,;]|\by\b)\s*[CRESMK]\d{1,2})*)\)/g;
    let out='',last=0,m;
    while((m=re.exec(t))){ out+=esc(t.slice(last,m.index)); out+='('+m[1].split(/\s*(?:[,;]|\by\b)\s*/).map(c=>uniRefHTML(c,map)).join(', ')+')'; last=re.lastIndex; }
    return out+esc(t.slice(last));
  }
  // El perfil con el que se lee la búsqueda. Tiene llave PROPIA a propósito:
  // escoger «sin cliente» acá no puede cambiar qué cliente abre la Rosa.
  // ⚠️ Esto solo PROPONE un perfilId: el worker lo carga del KV y lo descarta si
  // la cuenta no es su dueña o no tiene acceso. Por eso el aviso «Leída para X»
  // se pinta con lo que la Lambda DICE que usó, nunca con lo que aquí se pidió.
  function uniEmail(){ try{ return (JSON.parse(localStorage.getItem('rr-user')||'null')||{}).email||'anon'; }catch(e){ return 'anon'; } }
  function uniListaPerfiles(){ return (typeof pfListaPerfiles==='function')?(pfListaPerfiles()||[]):[]; }
  // Orden: (1) lo que escogió en la búsqueda · (2) el perfil de SU organización
  // —quien trabaja en Cauce busca, por defecto, para Cauce; el último cliente que
  // abrió en la Rosa puede ser un prospecto de demostración— · (3) el último de la
  // Rosa · (4) el único que tenga. Con varios y ninguna señal, lectura general.
  const uniNorm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  // La razón social de la cuenta trae la forma societaria y el perfil casi nunca:
  // Pablo se registró como «CAUCE SAS» y el perfil se llama «Cauce». Se quita al
  // final, y solo como palabra completa (una empresa que se llame «Sasaima» no
  // pierde nada).
  const uniOrg=t=>uniNorm(t).replace(/(\s+(s\s*a\s*s|s\s*a|ltda|limitada|s\s*en\s*c|e\s*u|sas|sa|inc|llc|corp))+$/,'').trim();
  function uniPerfilId(){
    if(!ACCESO||IS_GUEST) return '';
    const lista=uniListaPerfiles();
    let elegido='', ult='', org='';
    try{ elegido=localStorage.getItem('caudal-busca-perfil:'+uniEmail())||''; }catch(e){}
    if(elegido==='ninguno') return '';
    if(elegido&&(!lista.length||lista.some(p=>p.perfilId===elegido))) return elegido;
    try{ org=uniOrg((JSON.parse(localStorage.getItem('rr-user')||'null')||{}).org); }catch(e){}
    const propio=org&&lista.find(p=>uniOrg(p.nombre)===org);
    if(propio) return propio.perfilId;
    try{ ult=localStorage.getItem('caudal-perfil-ult:'+uniEmail())||''; }catch(e){}
    if(ult&&(!lista.length||lista.some(p=>p.perfilId===ult))) return ult;
    return lista.length===1?lista[0].perfilId:'';
  }
  // Turno ya contestado, en versión compacta para el hilo.
  function uniTurnoHTML(t,map){
    return `<div class="uni-turno"><div class="uni-turno-q">Preguntaste · «${esc(t.q)}»</div>
      <div class="uni-turno-r">${uniTexto(t.l.respuesta||'',map)}</div>
      ${t.l.accion?`<div class="uni-turno-a"><b>Qué hacer:</b> ${uniTexto(t.l.accion,map)}</div>`:''}</div>`;
  }
  // Lo que viaja al prompt de cada turno anterior: la respuesta y la acción, que
  // es lo que un seguimiento suele retomar («¿y eso cuándo?», «¿con quién?»).
  function uniHistorialPrompt(){
    return _uniHist.map(t=>({q:t.q, r:[t.l.respuesta||'', t.l.accion?('Qué hacer: '+t.l.accion):''].filter(Boolean).join(' ')}));
  }
  function uniPreguntar(q, reformular){
    q=String(q||'').trim(); if(!q||!_uniCtx) return;
    if(!reformular){
      // el turno que está en pantalla pasa al hilo antes de preguntar lo nuevo
      if(_uniUltima) _uniHist.push(_uniUltima);
      _uniActual=q;
    }
    _uniUltima=null;
    const mine=_uniSeq;
    const map=uniRefMap();
    const el=document.getElementById('uni-summary-body'); if(!el) return;
    const rc=document.getElementById('uni-recalc'); if(rc) rc.innerHTML='';
    el.innerHTML=`${_uniHist.map(t=>uniTurnoHTML(t,map)).join('')}
      <div class="uni-turno-q" style="margin-top:.9rem">${_uniHist.length?'Preguntaste':'Pregunta'} · «${esc(_uniActual)}»</div>
      <div id="uni-slot"></div>`;
    const slot=document.getElementById('uni-slot');
    uniLoader.mount(slot, _uniHist.length?'Pensando la respuesta sobre la misma evidencia…':'Rehaciendo la respuesta…', true);
    uniLoadRespuesta(_uniActual, mine, _uniFuentes, _uniFaltaron, {slot, historial:uniHistorialPrompt(), ctx:_uniCtx});
  }
  let _uniUltima=null;
  function uniPintarRespuesta(l,fuentesUsadas,nFaltaron,meta){
    meta=meta||{};
    uniLoader.stop();
    const el=document.getElementById('uni-summary-body'); if(!el) return;
    _uniUltima={q:_uniActual, l};
    const map=uniRefMap();
    const cz=l.certeza||{}; const CC={alta:'var(--green)',media:'var(--amber)',baja:'var(--red)'};
    const chip=cz.nivel?`<span class="ichip" style="display:inline-block;width:auto;padding:.12rem .5rem;font-size:.62rem;color:${CC[cz.nivel]||'inherit'};border-color:${CC[cz.nivel]||'inherit'}55" title="${esc(cz.por_que||'')}">certeza ${esc(cz.nivel)}</span>`:'';
    // Cada parte de la respuesta va en su propio bloque, con su color, y TODO el
    // cuerpo con un solo tamaño de letra (lo fija .uni-b en caudal-base.css):
    // antes la respuesta iba a 1,02 rem en línea, la lista heredaba otro tamaño
    // y los demás bloques iban a 0,86, y se leía como tres documentos pegados.
    const li=a=>(a||[]).length?`<ul class="uni-b-lista">${a.map(t=>`<li>${uniTexto(t,map)}</li>`).join('')}</ul>`:'';
    const blk=(h,t,c)=>t?`<div class="uni-b uni-b-${c}"><div class="uni-b-h">${h}</div><div class="uni-b-t">${uniTexto(t,map)}</div></div>`:'';
    // cada fuente, con su registro real; si el código no casa con nada, se
    // muestra el pilar y nada más — nunca un nombre adivinado
    const fu=(l.fuentes||[]).length?`<div class="uni-b uni-b-fuentes"><div class="uni-b-h">Fuentes usadas</div><ul class="uni-fuentes">${l.fuentes.map(f=>{const c=String(f.ref||'').toUpperCase().trim();const r=map[c];return `<li><span class="uni-fu-pilar">${esc(r?r.pilar:(f.pilar||''))}</span> ${r?uniRefHTML(c,map,true):esc(c)}</li>`;}).join('')}</ul></div>`:'';
    // ⚠️ Si la respuesta se escribió sin alguna fuente, se dice CUÁLES entraron.
    // Sin esto, «no hay actos del regulador» y «no dio tiempo a preguntarle» se
    // leerían igual — que es exactamente el error que tenía el pilar de medios.
    const alcance=(nFaltaron>0&&fuentesUsadas&&fuentesUsadas.length)
      ? `<div class="cob-note" style="margin:.5rem 0 .2rem">Escrita con ${fuentesUsadas.length} de ${fuentesUsadas.length+nFaltaron} fuentes —${esc(fuentesUsadas.join(', '))}—; las demás no alcanzaron a entrar. Lo que trajeron está abajo, en sus tarjetas.</div>`
      : '';
    // Con cliente, el aviso dice PARA QUIÉN se leyó (lo que la Lambda confirma
    // que usó). Sin cliente, sigue el aviso de lectura general.
    const lista=ACCESO&&!IS_GUEST?uniListaPerfiles():[];
    const sel=lista.length?`<select class="uni-cli-sel" id="uni-cli-sel" aria-label="Cliente con el que se lee">
        ${lista.map(p=>`<option value="${esc(p.perfilId)}"${meta.cliente&&p.nombre===meta.cliente?' selected':''}>${esc(p.nombre)}</option>`).join('')}
        <option value="ninguno"${meta.cliente?'':' selected'}>Sin cliente · lectura general</option></select>`:'';
    const aviso=meta.cliente
      ? `<div class="uni-aviso uni-aviso-cli">◈ Leída para <b>${esc(meta.cliente)}</b>, con su ficha: lo que hace, las decisiones que toma, sus interlocutores y sus plazos. ${sel?`<span class="uni-cli-cambio">Leer para ${sel}</span>`:''}</div>`
      : (ACCESO&&lista.length
        ? `<div class="uni-aviso">Esta es una <b>lectura general</b>. Para leerla desde un cliente: ${sel}</div>`
        : `<div class="uni-aviso">Esta es una <b>lectura general</b> a partir de nuestras fuentes de datos. Si quieres un análisis personalizado en tu sector, visita <a id="uni-aviso-rosa">la Rosa de los Vientos</a>; si necesitas el análisis desde tu empresa, <a href="mailto:hola@ricardoruiz.co?subject=${encodeURIComponent('Caudal · análisis desde mi empresa')}">habla con nosotros</a>.</div>`);
    const hilo=_uniHist.map(t=>uniTurnoHTML(t,map)).join('');
    const etiqueta=_uniHist.length?`<div class="uni-turno-q" style="margin-top:.9rem">Preguntaste · «${esc(_uniActual)}»</div>`:'';
    const seguir=`<form class="uni-seguir" id="uni-seguir" autocomplete="off">
        <input id="uni-seguir-q" type="text" maxlength="300" placeholder="${meta.cliente?`Pregunta sobre esto — ¿qué implica para ${esc(meta.cliente)}? ¿con quién hablar?`:'Pregunta sobre esta respuesta — ¿qué implica? ¿qué sigue?'}" aria-label="Pregunta de seguimiento" />
        <button type="submit">Preguntar</button>
        <div class="uni-seguir-nota">Usa la misma evidencia de esta búsqueda${_uniHist.length?` · ${_uniHist.length+1} preguntas en esta conversación`:''}. Para un tema nuevo, busca arriba.</div>
      </form>`;
    const sum=document.getElementById('uni-summary'); if(sum) sum.classList.add('uni-sep');
    el.innerHTML=`${aviso}${alcance}${hilo}${etiqueta}<div class="uni-b uni-b-resp"><div class="uni-b-h">◈ Respuesta · sobre lo que Caudal encontró en sus fuentes</div><div class="uni-b-t">${uniTexto(l.respuesta||'',map)} ${chip}</div>${cz.por_que?`<div class="uni-b-nota">${uniTexto(cz.por_que,map)}</div>`:''}</div>
      ${(l.transversales||[]).length?`<div class="uni-b uni-b-clave"><div class="uni-b-h">Lo clave para informar</div>${li(l.transversales)}</div>`:''}
      ${blk('Qué está vivo en el Estado',l.en_tramite,'estado')}${blk('Qué dice la prensa',l.prensa,'prensa')}${blk('Qué hacer',l.accion,'hacer')}${fu}${seguir}`;
    const rosa=document.getElementById('uni-aviso-rosa'); if(rosa) rosa.onclick=()=>showView('cliente');
    const f=document.getElementById('uni-seguir');
    if(f) f.onsubmit=e=>{ e.preventDefault(); const q=document.getElementById('uni-seguir-q').value; uniPreguntar(q,false); };
    const s2=document.getElementById('uni-cli-sel');
    if(s2) s2.onchange=()=>{
      try{ localStorage.setItem('caudal-busca-perfil:'+uniEmail(), s2.value); }catch(e){}
      uniPreguntar(_uniActual,true);   // la misma pregunta, leída para otro
    };
    // «Rehacer con el Congreso» solo tiene sentido en la primera pregunta
    if(_uniOnResp&&!_uniHist.length) _uniOnResp();
  }
  // Tope del sondeo. Sube de 90 a 120 s porque ahora puede haber un
  // re-disparo de por medio (fallo + reintento del modelo).
  const UNI_RESP_MAX=120000;
  // Plazo de gracia antes de arrancar la lectura sin esperar a las seis fuentes.
  // 2.500 ms sale de la medición en producción: ejecutivo 0,9 · medios 1,3 ·
  // congreso 1,4 · contratación 1,9 · regulatorio 3,7 · sucop 5,1. Con este
  // plazo entran las cuatro primeras y se ahorran ~2,6 s de espera pura.
  // Subirlo mete más fuentes y arranca más tarde; bajarlo, al revés.
  const UNI_ESPERA_MS=2500;
  // ⚠️ EL CONGRESO TIENE PLAZO PROPIO Y MÁS LARGO (decisión de Ricardo, sep-8-2026):
  // es la fuente estructural de Caudal, no una más. Medido: llega en 1-4 s casi
  // siempre —1,4 s en la prueba del tungsteno— así que con 6 s entra en el caso
  // normal y solo se queda fuera cuando de verdad se atasca (se midió una corrida
  // de 20,9 s). Cuesta ~3 s frente a cortar a los 2,5, y compra la fuente que hace
  // que la respuesta hable de proyectos de ley y no solo de decretos y prensa.
  const UNI_ESPERA_CONGRESO=6000;
  const plazoDe=k=>k==='congreso'?UNI_ESPERA_CONGRESO:UNI_ESPERA_MS;
  // Piso duro: con menos de esto no se contesta aunque venza el plazo.
  const UNI_MIN_FUENTES=4;
  function uniLoadRespuesta(query, mine, fuentesUsadas, nFaltaron, opts){
    // Ya no se corta por ACCESO: el anónimo tiene una pregunta de muestra y la
    // cuenta registrada tres por semana. Quién tiene cupo lo sabe el worker, que
    // es donde vive el contador — acá solo se pinta lo que responda.
    opts=opts||{};
    // la evidencia del tema se congela en la primera pregunta y la reusan los
    // seguimientos; así lo que el modelo cita sigue casando con las tarjetas
    const contexto=opts.ctx||uniContexto();
    _uniCtx=contexto; _uniFuentes=fuentesUsadas; _uniFaltaron=nFaltaron;
    const falla=(m,d)=>uniResumenFallback(m,d,opts.slot||null);
    const pedido={action:'respuesta',query,contexto};
    // La empresa activa de Mi Caudal (caudal-ctx.js) manda sobre la elección
    // guardada: quien entró leyendo para Comfama pregunta para Comfama. Un
    // perfil guardado va por perfilId; una empresa predefinida, por cliente_k.
    // El worker decide si la cuenta puede usar cualquiera de los dos.
    const _cx=window.CAUDAL_CTX;
    if(_cx&&_cx.tipo==='perfil'&&_cx.id) pedido.perfilId=_cx.id;
    else if(_cx&&_cx.tipo==='empresa'&&_cx.id) pedido.cliente_k=_cx.id;
    else { const pid=uniPerfilId(); if(pid) pedido.perfilId=pid; }
    if(opts.historial&&opts.historial.length) pedido.historial=opts.historial;
    let cliente='';
    const pintar=l=>uniPintarRespuesta(l,fuentesUsadas,nFaltaron,{cliente});
    call(pedido).then(d=>{
      if(mine!==_uniSeq) return;
      if(d&&d.cliente) cliente=d.cliente;
      if(d&&d.error==='sin_cuota') return falla(null,d);
      if(d&&d.error==='accion_restringida') return falla();
      if(d&&d.estado==='lista'&&d.lectura) return pintar(d.lectura);
      if(!d||!d.key) return falla('No se pudo preparar la respuesta.');
      const key=d.key, t0=Date.now(); let disparos=0, ultErr='';
      // ⚠️ El disparo suele morir en el gateway a los 30 s y no pasa nada: la
      // Lambda termina y deja la respuesta en el caché. Pero si la generación
      // se CAE (el modelo devuelve el JSON cortado — pasó el 7-sep-2026 con
      // «ya se eligió presidente de ecopetrol?»), antes nadie volvía a
      // intentarlo y el sondeo giraba en vano hasta rendirse con «tardó más de
      // lo normal», que era falso: no era lentitud, era un error. Ahora el
      // servidor avisa con `reintentar` cuando no hay generación en vuelo.
      const disparar=()=>{ disparos++; call({action:'respuesta-lectura',key}).catch(()=>{}); };
      const tick=()=>call({action:'respuesta-lectura',key,solo_cache:true}).then(x=>{
        if(mine!==_uniSeq) return;
        if(x&&x.estado==='lista'&&x.lectura) return pintar(x.lectura);
        if(x&&x.ultimo_error) ultErr=x.ultimo_error;
        if(lecturaSinServicio(x,t0)) return falla(LECTURA_NO_DISPONIBLE);
        if(x&&x.reintentar&&disparos<3) disparar();
        // Cadencia por tramos. Un sondeo cuesta 0,13-0,43 s y la generación
        // nunca baja de ~10 s, así que preguntar cada 3,5 s desde el arranque
        // hacía dos cosas malas: sondeos inútiles al principio y, al final,
        // hasta 3,5 s de reloj muerto entre que la respuesta queda en caché y
        // el navegador se entera (1,75 s de media, sobre un total de ~25 s).
        // Ahora se espera 8 s antes del primero y luego se pregunta seguido.
        if(Date.now()-t0<UNI_RESP_MAX) setTimeout(tick, Date.now()-t0<14000?1400:2200);
        else falla(ultErr
          ? 'El modelo no alcanzó a redactar la respuesta. Vuelve a preguntar: el segundo intento suele salir.'
          : 'La respuesta tardó más de lo normal. Vuelve a preguntar en un momento.');
      }).catch(()=>falla('No se pudo consultar la respuesta.'));
      disparar();
      setTimeout(tick,8000);
    }).catch(()=>falla('No se pudo preparar la respuesta.'));
  }
  // Cámara(s) de radicación junto al estado (pedido de Ricardo, sep-2026): los
  // dos números = cruzó de cámara («Cámara · Senado»); uno solo = se quedó donde
  // nació. Sale del índice (nc/ns), no se infiere del origen del registro.
  function camarasBadge(it){
    const c=it.numero_camara, s=it.numero_senado;
    if(!c&&!s) return '';
    const tip=[c?`Cámara ${c}`:'', s?`Senado ${s}`:''].filter(Boolean).join(' · ');
    const txt=c&&s?'Cámara y Senado':c?'Cámara':'Senado';
    return `<span class="tl-cam" title="Radicado: ${esc(tip)}">${txt}</span>`;
  }
  function uniMiniRow(it){
    const rc=RES_COLOR[it.resultado]||'var(--gray)';
    const live=it.resultado==='EN_TRAMITE'?' tl-live':'';
    return `<div class="tl-item${live}" data-id="${it.id}" data-tb="${it.tb||'pdly'}">
      <span class="tl-year">${it.anio||'—'}</span>
      <div class="tl-body"><div class="tl-titulo" title="${esc(it.titulo)}">${esc(shortTitle(it.titulo).slice(0,110))}</div>
      <div class="tl-tags"><span class="doc-badge ${it.tb==='pal'?'pal':''}">${TIPO_DOC[it.tb||'pdly']}</span><span class="tl-res" style="color:${rc};border:1px solid ${rc}33;background:${rc}14">${RES_TXT[it.resultado]||'—'}</span>${camarasBadge(it)}</div></div></div>`;
  }
  function uniTabBody(k){
    const d=_uniData[k], query=_uniData.query;
    if(k==='congreso'){
      const r=d&&d.resumen; if(!r||!(r.intentos||[]).length) return '<div class="err">Sin proyectos de ley para este tema.</div>';
      const tit=(r.intentos||[]).filter(i=>!i.match_texto), txt=(r.intentos||[]).filter(i=>i.match_texto);
      // Con acceso, el tope de siempre (25). Sin acceso, 10 completos y el resto
      // detrás del muro — pero el conteo del muro es el REAL, no el del tope.
      const cC=cortar(tit);
      const vistosC=ACCESO?cC.ver.slice(0,25):cC.ver;
      const rows=(vistosC.map(uniMiniRow).join('')||'<div class="cob-note">Ninguno lo lleva en el título.</div>')
        + muroLista(cC.fuera, uniMiniRow, 'proyecto', 'proyectos', `acceso · ${query}`);
      return `<div class="cob-note" style="margin-bottom:.8rem"><b>${tit.length}</b> con «${esc(query)}» en el título · <b>${txt.length}</b> lo mencionan en el texto. <a class="bd-link" id="uni-cong-full">Ver el análisis completo (embudo, éxito, bancadas) →</a></div><div class="tl tl-scroll">${rows}</div>`;
    }
    const card={regulatorio:sancCard, ejecutivo:ejeCard, contratacion:conCard, medios:medHeadCard, sucop:sucCard}[k];
    const l=(d&&d.resultados)||[];
    const noun={regulatorio:['sanción','sanciones'], ejecutivo:['norma','normas'], contratacion:['contrato','contratos'], medios:['titular','titulares'], sucop:['borrador','borradores']}[k];
    const empty={regulatorio:'Sin sanciones para este término.', ejecutivo:'Sin normas del Ejecutivo para este término.', contratacion:'Sin contratos en SECOP para este término.', medios:'Sin cobertura de prensa reciente para este tema.', sucop:'Ningún borrador en consulta pública sobre este tema.'}[k];
    if(k==='contratacion'&&d&&d.sin_contratos)
      return `<div class="err"><b>${esc((d.empresas&&d.empresas[0]&&d.empresas[0].nombre)||query)}</b> no le vende al Estado por SECOP II. <a class="bd-link" href="caudal-contratacion.html?q=${encodeURIComponent(query)}">abrir el pilar →</a></div>`;
    if(!l.length) return `<div class="err">${empty}</div>`;
    // búsqueda flexible (sep-2026): el backend relajó el AND porque una palabra
    // no aparece en ningún registro. Se dice cuál, y por cuál se buscó — nada
    // aparece por magia (mismo principio que en Congreso).
    const fx=d.flexible;
    // Medios no filtra un blob local sino que le pregunta a Google News, que no
    // entiende preguntas: ahí relajar es QUITAR palabras, no reordenarlas, así
    // que su aviso dice con qué consulta se buscó de verdad.
    const flexMed=fx&&fx.consulta_usada?`<div class="broaden" style="margin-bottom:.6rem"><b>Búsqueda flexible</b> · la prensa no devolvió nada para la pregunta completa; se buscó por «<b>${esc(fx.consulta_usada)}</b>»${(fx.omitidas||[]).length?`, dejando fuera ${fx.omitidas.map(w=>`«${esc(w)}»`).join(', ')}`:''}. Mostrando ${fmt(d.n)} ${d.n===1?noun[0]:noun[1]}.</div>`:'';
    const flex=flexMed||(fx&&fx.anchor?`<div class="broaden" style="margin-bottom:.6rem"><b>Búsqueda flexible</b> · ${
      fx.modo==='palabras'
        ? `ninguna ${noun[0]} trae la frase exacta «${esc(query)}»; mostrando ${fmt(d.n)} que contienen todas tus palabras.`
        : `ninguna ${noun[0]} contiene ${(fx.sin_coincidencia||[]).map(w=>`«<b>${esc(w)}</b>»`).join(' ni ')||'todas tus palabras'} junto a «<b>${esc(fx.anchor.join(', '))}</b>». Mostrando ${fmt(d.n)} por ese término, las que más palabras comparten primero.`
    }</div>`:'');
    const tot=(d.total&&d.total.contratos)||d.n;
    // en SUCOP el conteo bruto no es la noticia: lo que importa es cuántos de
    // esos todavía admiten comentarios. Un 40 con 0 abiertos es archivo.
    const ab=k==='sucop'?((d.ventana&&d.ventana.abiertas)||0):0;
    const cab=k==='contratacion'
      ? `${fmt(tot)} ${tot===1?'contrato':'contratos'}${d.identidad_empresa?' <b>de la empresa</b>':''}${d.total&&d.total.valor_cop?` · ${fmtCOP(d.total.valor_cop)}`:''}${tot>l.length?` · mostrando ${fmt(l.length)}`:''}`
      : k==='sucop'
      ? `${fmt(d.n)} ${d.n===1?noun[0]:noun[1]} · ${ab?`<b style="color:var(--green)">${fmt(ab)} todavía se puede${ab===1?'':'n'} comentar</b>`:'<b>ninguno abierto hoy</b>'}`
      : `${fmt(d.n)} ${d.n===1?noun[0]:noun[1]}`;
    const cP=cortar(l);
    const vistosP=ACCESO?cP.ver.slice(0,40):cP.ver;
    return flex+`<div class="cob-note" style="margin-bottom:.8rem">${cab} · <a class="bd-link" id="uni-${k}-full">abrir en el pilar →</a></div>`
      + `<div class="sanc-list">${vistosP.map(card).join('')}</div>`
      + muroLista(cP.fuera, card, noun[0], noun[1], `acceso · ${query}`);
  }
  function wireUniTab(k){
    const query=_uniData.query;
    if(k==='congreso'){
      document.querySelectorAll('#uni-tab-body .tl-item').forEach(el=>el.onclick=()=>abrirProyecto(el.dataset.id,el.dataset.tb));
      const f=document.getElementById('uni-cong-full'); if(f) f.onclick=()=>abrirPilarConQuery('congreso',query);
      return;
    }
    const f=document.getElementById(`uni-${k}-full`); if(!f) return;
    f.onclick=()=>{
      if(k==='regulatorio'){ showView('regulatorio'); const e=document.getElementById('rq'); if(e)e.value=query; REG.q=query; regBuscar(); }
      if(k==='ejecutivo'){ showView('ejecutivo'); const e=document.getElementById('eq'); if(e)e.value=query; EJE.q=query; ejeBuscar(); }
      // contratación vive en su propia página: el término viaja en la URL y
      // allá `conInit` lo recoge, para no aterrizar en un buscador vacío.
      if(k==='contratacion'){ location.href='caudal-contratacion.html?q='+encodeURIComponent(query); }
      if(k==='medios'){ showView('medios'); const e=document.getElementById('mq'); if(e)e.value=query; MED.q=query; medBuscar(); }
      // en SUCOP se abre sin filtro de estado: el usuario venía viendo el
      // universo del tema, no solo lo abierto, y cambiárselo al saltar confunde.
      if(k==='sucop'){ showView('sucop'); const e=document.getElementById('sq'); if(e)e.value=query; SUC.q=query; SUC.estado=''; sucSyncEstados(); sucBuscar(); }
    };
  }

  /* ---------- pilar Entidades territoriales (oct-2026) ----------
     Asamblea, Concejo, Gobernación y Alcaldía (acción `territorial` de la
     Lambda; índice de tools/caudal/entidades/build.py). «Gobernación en SUCOP»
     abre el pilar SUCOP con la entidad ya buscada. */
  const TERR={q:'', corp:'', tipo:'', vivos:true};
  let _terrSeq=0, _terrListo=false;
  const TERR_F=[['corp','','Todas'],['corp','asamblea de antioquia','Asamblea'],['corp','concejo de medellin','Concejo'],
                ['corp','gobernacion de antioquia','Gobernación'],['corp','alcaldia de medellin','Alcaldía'],
                ['tipo','','Todo'],['tipo','proyecto','Proyectos'],['tipo','norma','Normas'],['tipo','citacion','Control político'],['tipo','acta','Actas']];
  const TERR_NORMAS={'Asamblea de Antioquia':'Ordenanzas','Concejo de Medellín':'Acuerdos','Gobernación de Antioquia':'Decretos y resoluciones','Alcaldía de Medellín':'Decretos, resoluciones y circulares'};
  function terrCard(r){
    const href=r.url?encodeURI(r.url):(r.pagina||'');
    const nom=`${r.tipo_nombre} ${r.numero||''}${r.anio?' de '+r.anio:''}`;
    const cls=r.en_tramite?'pal':'';
    return `<div class="sanc"><div class="sanc-top">${href?`<a class="sanc-name" href="${esc(href)}" target="_blank" rel="noopener" style="color:inherit">${esc(nom)}</a>`:`<span class="sanc-name">${esc(nom)}</span>`}
      <span class="doc-badge ${cls}">${esc(r.estado||'')}</span></div>
      <div class="sanc-motivo">${esc(r.titulo||'')}</div>
      <div class="sanc-tags"><span class="doc-badge">${esc(r.corporacion)}</span>${r.fecha?` <span class="sanc-fecha">${esc(r.fecha)}</span>`:''}${r.ordenanza?` · aprobado como Ordenanza ${esc(r.ordenanza.numero)} de ${esc(r.ordenanza.anio)}`:''}${r.proyecto?` · proyecto ${esc(r.proyecto)}`:''}${!r.url&&r.pagina?' · enlace a la tabla oficial (SIMI no da enlace por registro)':''}</div></div>`;
  }
  function terrSync(){
    document.querySelectorAll('#terr-filtros .chip[data-k]').forEach(c=>c.classList.toggle('on',TERR[c.dataset.k]===c.dataset.v));
    const v=document.querySelector('#terr-filtros .chip[data-vivos]'); if(v) v.classList.toggle('on',TERR.vivos);
  }
  async function terrBuscar(){
    const mine=++_terrSeq, el=document.getElementById('terr-res');
    if(el) el.innerHTML='<div class="llm-load" style="padding:1.4rem;justify-content:center">Leyendo las entidades territoriales <span class="dots"><span></span><span></span><span></span></span></div>';
    let d; try{ d=await call({action:'territorial',query:TERR.q,corporacion:TERR.corp,tipo:TERR.tipo,en_tramite:TERR.vivos}); }
    catch(e){ if(mine===_terrSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_terrSeq) return;
    const k=document.getElementById('terr-kpis');
    if(k) k.innerHTML=(d.por_corporacion||[]).map(c=>`${c.proyectos?`<div class="kpi"><div class="n" style="color:var(--green)">${fmt(c.en_tramite)}</div><div class="l">Proyectos en trámite · ${esc(c.corporacion)}</div></div>`:''}
      <div class="kpi"><div class="n">${fmt(c.normas)}</div><div class="l">${esc(TERR_NORMAS[c.corporacion]||'Normas')} · ${esc(c.corporacion)}</div></div>`).join('');
    const h=document.getElementById('terr-res-h');
    if(h) h.textContent=TERR.q?`${fmt(d.n)} resultados · «${TERR.q}»`:(TERR.vivos?`En trámite · ${fmt(d.n)}`:`${fmt(d.n)} registros`);
    const res=d.resultados||[];
    if(el) el.innerHTML=res.length?`<div class="sanc-list">${res.map(terrCard).join('')}</div>${d.n>res.length?`<div class="cob-note">Y ${fmt(d.n-res.length)} más: afina la búsqueda.</div>`:''}`
      :'<div class="cob-note">Nada coincide. Prueba sin «Solo en trámite» o con otra palabra.</div>';
    const p=document.getElementById('terr-prox'), px=d.proximas||[];
    if(p) p.innerHTML=px.length?`<div class="sanc-list">${px.map(e=>`<div class="sanc"><div class="sanc-top"><span class="sanc-name">${esc(e.dia)}</span><span class="doc-badge">${esc((e.categorias||[]).join(' · '))}</span></div>
      <div class="sanc-motivo">${esc(e.titulo)}</div><div class="sanc-tags">${esc(e.lugar||'')}</div></div>`).join('')}</div>`
      :'<div class="cob-note">No hay sesiones programadas que coincidan.</div>';
  }
  function terrLoad(){
    if(!_terrListo){
      _terrListo=true;
      const f=document.getElementById('terr-filtros');
      if(f){ f.innerHTML=TERR_F.map(([k,v,l])=>`<span class="chip" data-k="${k}" data-v="${v}">${l}</span>`).join('')+'<span class="chip" data-vivos="1">Solo en trámite</span>';
        f.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>{ TERR[c.dataset.k]=c.dataset.v; terrSync(); terrBuscar(); });
        f.querySelector('[data-vivos]').onclick=()=>{ TERR.vivos=!TERR.vivos; terrSync(); terrBuscar(); }; }
      const q=document.getElementById('tq'), go=document.getElementById('tgo');
      const ir=()=>{ TERR.q=(q&&q.value||'').trim(); if(TERR.q) TERR.vivos=false; terrSync(); terrBuscar(); };
      if(go) go.onclick=ir; if(q) q.addEventListener('keydown',e=>{ if(e.key==='Enter') ir(); });
      terrSync();
    }
    terrBuscar();
  }
  window.terrLoad=terrLoad;
  function terrInit(){
    const b=document.getElementById('terrBack'); if(b) b.onclick=()=>showView('home');
    const r=document.getElementById('terrRosa'); if(r) r.onclick=e=>{ e.preventDefault(); showView('cliente'); };
    document.querySelectorAll('[data-terr-sucop]').forEach(el=>el.onclick=()=>{
      const query=el.dataset.terrSucop;
      showView('sucop'); const e=document.getElementById('sq'); if(e)e.value=query; SUC.q=query; SUC.estado=''; sucSyncEstados(); sucBuscar();
    });
  }

  /* Abre un pilar con la búsqueda ya hecha. Es el mismo salto que usa la
     búsqueda universal (wireUniTab), extendido a Control y Gacetas. */
  function abrirPilarConQuery(k, query){
    if(!query) return;
    if(k==='congreso'){
      // Congreso vive en su propia página (dic-2026): desde otra se salta con la consulta
      const qi=document.getElementById('q');
      if(!qi){ location.href='caudal-congreso.html?q='+encodeURIComponent(query); return; }
      showView('congreso'); qi.value=query; buscar();
    }
    else if(k==='regulatorio'){ showView('regulatorio'); const e=document.getElementById('rq'); if(e)e.value=query; REG.q=query; regBuscar(); }
    else if(k==='ejecutivo'){ showView('ejecutivo'); const e=document.getElementById('eq'); if(e)e.value=query; EJE.q=query; ejeBuscar(); }
    else if(k==='medios'){ showView('medios'); const e=document.getElementById('mq'); if(e)e.value=query; MED.q=query; medBuscar(); }
    else if(k==='sucop'){ showView('sucop'); const e=document.getElementById('sq'); if(e)e.value=query; SUC.q=query; SUC.estado=''; sucSyncEstados(); sucBuscar(); }
    else if(k==='control'){ showView('control'); const e=document.getElementById('ctrlq'), b=document.getElementById('ctrlgo'); if(e)e.value=query; if(b) setTimeout(()=>b.click(),0); }
    else if(k==='gacetas'){ showView('gacetas'); const e=document.getElementById('gq'), b=document.getElementById('ggo'); if(e)e.value=query; if(b) setTimeout(()=>b.click(),0); }
  }

  /* ── «Buscar actualizaciones» en Congreso y SUCOP (nov-2026) ──────────────
     Dice cuándo se actualizó de verdad la fuente (hora de S3, acción
     `frescura`), cada cuánto corre el rastreo, y vuelve a consultar el módulo.
     El rastreo no se dispara desde aquí: corre cada 6 horas en el servidor
     (Cámara y Senado 02:00 · 08:00 · 14:00 · 19:30; SUCOP 01:40 · 07:40 ·
     13:40 · 19:10). El botón trae lo último que ya se cosechó. */
  let _FRESCA=null;
  function _horaCO(iso){
    if(!iso) return '—';
    const d=new Date(iso);
    return d.toLocaleString('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
  }
  function _haceCuanto(iso){
    if(!iso) return '';
    const m=Math.round((Date.now()-new Date(iso).getTime())/60000);
    if(m<60) return `hace ${Math.max(1,m)} min`;
    const h=Math.round(m/60); return h<48?`hace ${h} h`:`hace ${Math.round(h/24)} días`;
  }
  function pintarActualiza(fr, msg){
    document.querySelectorAll('.act-bar').forEach(el=>{
      const f=el.dataset.fuente, iso=fr&&fr[f], hor=(fr&&fr.horario&&fr.horario[f])||[];
      const det=f==='congreso'&&fr?` · Senado ${_horaCO(fr.senado)} · Cámara ${_horaCO(fr.camara)}`:'';
      el.innerHTML=`<span class="act-txt">${iso?`Datos al <b>${esc(_horaCO(iso))}</b> (${esc(_haceCuanto(iso))})${esc(det)}`:'Consultando cuándo se actualizó…'}
          ${hor.length?`<br><span class="act-hor">Se revisa cada 6 horas: ${esc(hor.join(' · '))}</span>`:''}
          ${msg&&msg[f]?`<br><span class="act-msg">${esc(msg[f])}</span>`:''}</span>
        <button type="button" class="act-btn">↻ Buscar actualizaciones</button>`;
      el.querySelector('.act-btn').onclick=()=>buscarActualizaciones(f, el);
    });
  }
  async function cargarFrescura(){
    try{ _FRESCA=await call({action:'frescura'}); }catch(e){ _FRESCA=null; }
    pintarActualiza(_FRESCA);
    return _FRESCA;
  }
  async function buscarActualizaciones(f, el){
    const b=el.querySelector('.act-btn'); if(b){ b.disabled=true; b.textContent='Buscando…'; }
    const antes=_FRESCA&&_FRESCA[f];
    const fr=await cargarFrescura();
    const ahora=fr&&fr[f];
    const msg={}; msg[f]=!ahora?'No pudimos consultar la fuente. Reintenta en un momento.'
      :(antes&&ahora!==antes)?'Llegaron datos nuevos: la lista de abajo ya los incluye.'
      :'No hay datos nuevos desde la última revisión. La próxima es en el horario de arriba.';
    pintarActualiza(fr, msg);
    // vuelve a consultar el módulo (la Lambda recarga el índice si cambió en S3)
    if(f==='congreso'){ const qi=document.getElementById('q'); if(qi&&qi.value.trim()) buscar(); }
    else if(f==='sucop'){
      const r=document.getElementById('suc-results');
      if(r&&r.style.display==='block') sucBuscar(); else { SUC_STATS=null; sucLoadStats(); }
    }
  }

  function initHome(){
    cargarFrescura();
    renderPillars();
    regInit();
    ejeInit();
    sucInit();
    medInit();
    cliInit();
    terrInit();
    const rc=document.getElementById('radar-cta'); if(rc) rc.onclick=e=>{ if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return; e.preventDefault(); showView('cliente'); };
    // Una página suelta (caudal-congreso.html) declara su vista de entrada; un #
    // que no sea de esta página cae en ella.
    const hv=location.hash.slice(1)==='sextante'?'cliente':location.hash.slice(1);
    const initialView=(hv&&document.getElementById('view-'+hv))?hv:(window.CAUDAL_VISTA_INICIAL||hv);
    if(initialView && document.getElementById('view-'+initialView)) showView(initialView,{initial:true});
    // (el botón «atrás» lo cablea pintarBack, que conoce la pila de vistas)
    // Punto 2: el buscador del home entra a la búsqueda UNIVERSAL (4 pilares)
    const hq=document.getElementById('hq'), hgo=document.getElementById('hgo');
    const goHome=()=>{ const v=(hq&&hq.value||'').trim(); if(!v) return; uniSearch(v); };
    if(hgo) hgo.onclick=goHome;
    if(hq) hq.addEventListener('keydown',e=>{ if(e.key==='Enter') goHome(); });
    const hc=document.getElementById('hchips');
    if(hc) EJEMPLOS.forEach(t=>{ const ch=document.createElement('button'); ch.type='button'; ch.className='chip'; ch.textContent=t; ch.onclick=()=>uniSearch(t); hc.appendChild(ch); });
    // Temas del momento (sep-2026): salen de un JSON que el cron regenera a
    // diario cruzando prensa política, radicados de la semana y consultas
    // SUCOP abiertas, con cada tema verificado contra el propio Caudal. Si el
    // JSON no llega, quedan los ejemplos fijos de arriba: nunca una caja vacía.
    pintarTemasDelMomento();
    // la pregunta de sector y empresa: solo si entra a la portada sin destino
    if(typeof window.introInit==='function') window.introInit();
    const temaInicial=(new URLSearchParams(location.search).get('tema')||'').trim();
    if(temaInicial) uniSearch(temaInicial);
    // ?q=<texto>#<pilar>: llega desde «Explorar una organización» (caudal-explorar.html)
    // ?pl=C477-26&t=<palabras del título>: llega desde el Monitoreo del Congreso.
    // Los ids de Cámara cambian cada día, así que se busca por título y se abre
    // el resultado cuyo número coincide.
    const plInicial=(new URLSearchParams(location.search).get('pl')||'').trim();
    if(plInicial) abrirProyectoPorNumero(plInicial,(new URLSearchParams(location.search).get('t')||'').trim());
    const qInicial=(new URLSearchParams(location.search).get('q')||'').trim();
    if(qInicial && initialView) abrirPilarConQuery(initialView, qInicial);
    const uq=document.getElementById('uq'), ugo=document.getElementById('ugo');
    const goUni=()=>{ const v=(uq&&uq.value||'').trim(); if(v) uniSearch(v); };
    if(ugo) ugo.onclick=goUni;
    if(uq) uq.addEventListener('keydown',e=>{ if(e.key==='Enter') goUni(); });
    const ub=document.getElementById('uniBack'); if(ub) ub.onclick=()=>showView('home');
    const cb=document.getElementById('congresoBack'); if(cb) cb.onclick=()=>showView('home');
    const rcta=document.getElementById('radCta'); if(rcta) rcta.onclick=()=>showView('radicados');
    const rbk=document.getElementById('radBack'); if(rbk) rbk.onclick=()=>showView('congreso');
    const bcta=document.getElementById('bancCta'); if(bcta) bcta.onclick=()=>showView('bancadas');
    const bbk=document.getElementById('bancBack'); if(bbk) bbk.onclick=()=>showView('congreso');
    const cct=document.getElementById('coaCta'); if(cct) cct.onclick=()=>showView('coaliciones');
    const cbk=document.getElementById('coaBack'); if(cbk) cbk.onclick=()=>showView('bancadas');
  }

  /* ---------- qué cambia esta ley (extracción del articulado) ---------- */
  // Regla de la casa: lo que el documento no dice va VACÍO y se declara vacío.
  // Por eso la tarjeta pinta al final qué campos quedaron sin dato y de qué
  // documento salió todo — un campo en blanco acá es información, no un hueco.
  const ART_BASE_NOTA={
    texto_radicado:'el texto radicado completo del proyecto',
    exposicion_motivos:'la gaceta con la exposición de motivos (el texto radicado publicado)',
    ponencia:'la gaceta de ponencia (puede traer el pliego de modificaciones, no el radicado)',
    otro_documento:'una gaceta del trámite',
    titulo:'SOLO el título del proyecto — no hay texto del articulado disponible'
  };
  const ART_FALTA_TXT={resumen:'un resumen',modifica:'qué norma modifica',obligaciones:'obligaciones nuevas',
    aplica_a:'a quién le aplica',sanciones:'sanciones',vigilancia:'quién vigila o reglamenta',vigencia:'vigencia'};
  function artHTML(a,cob){
    // Sin articulado, decir cuánto lleva leído SU cuatrienio: un campo vacío no
    // distingue "el texto no existe" de "todavía no lo hemos leído", y esa es
    // justo la diferencia por la que paga un cliente.
    if(!a){
      const d=cob?` Del cuatrienio ${esc(cob.cuatrienio)} llevamos leídos <b style="color:var(--ink2)">${cob.leidos} de ${cob.universo} proyectos (${cob.pct}%)</b>.`:'';
      return `<div class="cob-note" style="margin:1rem 0">Este proyecto todavía no tiene el articulado extraído, así que Caudal no puede decir qué obliga.${d} La extracción va por tandas, empezando por la legislatura en curso.</div>`;
    }
    const blk=(h,rows)=>rows&&rows.length?`<div class="art-blk"><div class="h">${h}</div>${rows.join('')}</div>`:'';
    const mod=(a.modifica||[]).map(m=>`<div class="art-row"><b>${esc(m.norma)}</b>${m.efecto?` — ${esc(m.efecto)}`:''}${(m.articulos||[]).length?`<div class="art-sub">Artículos: ${esc(m.articulos.join(', '))}</div>`:''}</div>`);
    const obl=(a.obligaciones||[]).map(o=>`<div class="art-row">${esc(o.obligacion)}<div class="art-sub">Recae sobre: <b style="color:var(--ink2)">${esc(o.sobre_quien||'no lo precisa')}</b>${o.plazo?` · Plazo: ${esc(o.plazo)}`:''}</div></div>`);
    const san=(a.sanciones||[]).map(s=>`<div class="art-row"><b>${esc(s.tipo||'otra')}</b>${s.cuantia?` · ${esc(s.cuantia)}`:''}${s.conducta?`<div class="art-sub">Por: ${esc(s.conducta)}</div>`:''}${s.quien_sanciona?`<div class="art-sub">Impone: ${esc(s.quien_sanciona)}</div>`:''}</div>`);
    const vig=(a.vigilancia||[]).map(v=>`<div class="art-row"><b>${esc(v.entidad)}</b> — ${esc(v.rol||'otro')}${v.plazo?`<div class="art-sub">Plazo: ${esc(v.plazo)}</div>`:''}</div>`);
    const ap=a.aplica_a||{};
    const apRows=[];
    if((ap.sectores||[]).length) apRows.push(`<div class="art-row"><div class="art-chips">${ap.sectores.map(s=>`<span class="art-chip">${esc(s)}</span>`).join('')}</div></div>`);
    if((ap.sujetos||[]).length) apRows.push(`<div class="art-row">${ap.sujetos.map(esc).join(' · ')}</div>`);
    if(ap.tamano) apRows.push(`<div class="art-row"><span class="art-sub">Por tamaño:</span> ${esc(ap.tamano)}</div>`);
    if((ap.actividades||[]).length) apRows.push(`<div class="art-row"><span class="art-sub">Actividades:</span> ${ap.actividades.map(esc).join(' · ')}</div>`);
    if(ap.ambito) apRows.push(`<div class="art-row"><span class="art-sub">Ámbito:</span> ${esc(ap.ambito)}</div>`);
    const vg=a.vigencia||{};
    const vgRows=[];
    if(vg.rige_desde) vgRows.push(`<div class="art-row">Rige ${esc(vg.rige_desde)}</div>`);
    (vg.transiciones||[]).forEach(t=>vgRows.push(`<div class="art-row"><span class="art-sub">Transición:</span> ${esc(t)}</div>`));
    const falta=(a.vacios||[]).map(k=>ART_FALTA_TXT[k]).filter(Boolean);
    const conf={alta:'alta',media:'media',baja:'baja'}[a.confianza]||'—';
    return `<div class="bloq-card art-card">
      <div class="ga-tag" style="color:var(--teal)">◈ Qué cambia esta ley</div>
      <div class="art-base">Leído de <b>${esc(ART_BASE_NOTA[a.base]||a.base_txt||'el documento')}</b>${a.fuente_txt?` · ${esc(a.fuente_txt)}`:''} · confianza de lectura <b>${conf}</b></div>
      ${a.resumen?`<div class="art-res">${esc(a.resumen)}</div>`:''}
      ${blk('Modifica normas vigentes',mod)}
      ${blk('Obligaciones nuevas · y sobre quién recaen',obl)}
      ${blk('A quién le aplica',apRows)}
      ${blk('Sanciones que establece',san)}
      ${blk('Quién vigila o reglamenta',vig)}
      ${blk('Vigencia y transiciones',vgRows)}
      ${falta.length?`<div class="art-falta">El documento <b>no dice</b> nada sobre: ${esc(falta.join(' · '))}. Los campos vacíos son vacíos de la fuente, no de la lectura — Caudal no completa lo que la norma no escribió.</div>`:''}
      <div class="cob-note">Extracción automática del texto. Para citar en un concepto, contrástala con el documento original.</div>
    </div>`;
  }

  /* ---------- ficha · esquema de fuerzas ----------
     Quién empuja y quién frena un proyecto de la legislatura viva. Todo sale de
     JSON públicos que ya publica Mi Congreso (sin backend nuevo):
       · externos: legislativo/fuerzas-externas/{C|S}-{num}-{aa}.json + index.json
         (tools/mi-congreso/build_fuerzas_externas.py). Postura SOLO con cita de
         prensa; sin cita el actor va a la franja central «sin posición».
       · internos: legislativo/fuerzas-internas-2026.json — coincidencia de voto
         ENTRE BANCADAS en las votaciones disputadas del Senado. «En contra» no
         existe: solo lo diría un voto sobre el proyecto. Cámara no tiene voto
         nominal de esta legislatura, y se dice.
       · Ley de Rescate (477/2026C · 328/2026S): su propio rastreo diario
         (ley-rescate-data/estado.json), con enlace al esquema completo.
     El proyecto se casa con su archivo por NÚMERO (Cámara o Senado), nunca por
     el id de la tabla: «477/2026C», «328/26» y «011 de 2025 Senado» → 477-26. */
  const FZ_S3='https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/legislativo';
  const _fzMemo={}; let _fzSeq=0;
  function fzJSON(url){
    if(!_fzMemo[url]) _fzMemo[url]=fetch(url).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
      .catch(e=>{ delete _fzMemo[url]; throw e; });
    return _fzMemo[url];
  }
  const fzTok=s=>{ const m=String(s||'').match(/0*(\d{1,4})\s*(?:\/|\bde\b)\s*(?:20)?(\d{2})(?!\d)/i); return m?`${+m[1]}-${m[2]}`:null; };
  const fzNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const fzToks=s=>fzNorm(s).replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(t=>t.length>2&&!/^(del|las|los)$/.test(t));
  const fzCasa=(A,B)=>{ if(A.length<2||B.length<2) return false; const [c,l]=A.length<=B.length?[A,B]:[B,A]; return c.every(t=>l.includes(t)); };
  const fzCorta=(s,n)=>{ s=String(s||''); return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s; };
  const fzFecha=s=>{ const M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']; const p=String(s||'').slice(0,10).split('-'); return p.length===3?`${+p[2]}-${M[+p[1]-1]}-${p[0]}`:String(s||''); };
  const FZ_TIPO={entidad:'Entidad pública',gremio:'Gremio',empresa:'Empresa',persona:'Persona',organizacion:'Organización',academia:'Academia',grupo:'Sector o grupo al que le aplica'};
  const FZ_CERCA={obliga:'el articulado le impone obligaciones',nombrado:'el articulado lo nombra',sector:'su sector está en el proyecto',prensa:'aparece en la conversación pública'};
  const FZ_ORD={obliga:0,nombrado:1,sector:2,prensa:3};

  /* columnas «en contra · sin posición · a favor»; cada una muestra `max` y
     esconde el resto detrás de «Ver N más» */
  function fzCols(cols){
    return `<div class="fz-cols" style="--fz-n:${cols.length}">${cols.map(c=>{
      const L=c.items, N=c.max||5;
      const cuerpo=L.length?L.map((h,i)=>i<N?h:h.replace('class="fz-act"','class="fz-act fz-oculto"')).join('')
        +(L.length>N?`<button class="fz-mas" type="button">Ver ${L.length-N} más</button>`:'')
        :`<div class="fz-vacio">${c.vacio}</div>`;
      return `<div class="fz-col c-${c.k}"><div class="fz-col-h"><span>${c.t}</span><b>${L.length}</b></div>${cuerpo}</div>`;
    }).join('')}</div>`;
  }
  function fzActorExt(a){
    const c=a.cita;
    const cita=c?`<q>${esc(c.titulo)}</q><small>${esc(c.medio||'prensa')}${c.fecha?' · '+esc(fzFecha(c.fecha)):''}${c.url?` · <a href="${esc(c.url)}" target="_blank" rel="noopener">fuente ↗</a>`:''}</small>`:'';
    const ex=!c&&(a.exige||[]).length?`<span class="fz-x">${esc(fzCorta(a.exige[0],150))}</span>`:'';
    return `<div class="fz-act"><b>${esc(a.n)}</b><small>${esc(FZ_TIPO[a.tipo]||a.tipo||'Actor')} · ${FZ_CERCA[a.cerca_por]||''}${a.peso?` · ${a.peso} titular${a.peso===1?'':'es'}`:''}</small>${cita}${ex}</div>`;
  }
  function fzExternos(X){
    const A=(X.actores||[]).slice();
    if(!A.length) return `<div class="fz-vacio">El esquema de este proyecto no encontró actores externos: ni el articulado nombra a nadie concreto ni la prensa del tema trae nombres.</div>`;
    const porPeso=(a,b)=>(b.peso||0)-(a.peso||0)||(b.cerca||0)-(a.cerca||0);
    const contra=A.filter(a=>a.postura!=null&&a.postura<0).sort(porPeso);
    const favor=A.filter(a=>a.postura!=null&&a.postura>0).sort(porPeso);
    const sin=A.filter(a=>a.postura==null||a.postura===0)
      .sort((a,b)=>(FZ_ORD[a.cerca_por]??4)-(FZ_ORD[b.cerca_por]??4)||(b.peso||0)-(a.peso||0));
    return fzCols([
      {k:'r',t:'En contra',items:contra.map(fzActorExt),vacio:'Nadie con rechazo citado en prensa.'},
      {k:'i',t:'Sin posición',items:sin.map(fzActorExt),vacio:'—',max:4},
      {k:'a',t:'A favor',items:favor.map(fzActorExt),vacio:'Nadie con apoyo citado en prensa.'},
    ])+`<div class="cob-note">Postura solo cuando un titular muestra apoyo o rechazo a este proyecto (${X.n_titulares||0} titular${X.n_titulares===1?'':'es'} del tema en los últimos ${X.dias||60} días). Sin cita, el actor va a la franja central aunque el articulado lo toque de lleno. Lo que el texto le exige a cada uno lo resume un modelo de lenguaje sobre el radicado: contrástalo con el documento antes de citarlo. Cálculo del ${esc(fzFecha(X.v))}.</div>`;
  }
  function fzRescate(E){
    const TL={a:'apoyar',m:'apoyar con cambios',r:'rechazar'};
    const V=(E.voces||[]).slice().sort((a,b)=>(b.n||0)-(a.n||0)||(b.men||0)-(a.men||0));
    const it=v=>`<div class="fz-act"><b>${esc(v.q)}</b><small>${esc([v.c,v.b].filter(Boolean).join(' · '))}${v.t?` · tiende a ${TL[v.t]||v.t}`:''}</small>${v.x?`<span class="fz-x">${esc(v.x)}</span>`:''}${v.f?`<small>${esc(v.f)}${v.u?` · <a href="${esc(v.u)}" target="_blank" rel="noopener">fuente ↗</a>`:''}</small>`:''}</div>`;
    const de=k=>V.filter(v=>v.p===k).map(it);
    return fzCols([
      {k:'r',t:'En contra',items:de('r'),vacio:'—',max:4},
      {k:'i',t:'Sin definir',items:de('i'),vacio:'—',max:4},
      {k:'m',t:'Con reparos',items:de('m'),vacio:'—',max:4},
      {k:'a',t:'Apoyan',items:de('a'),vacio:'—',max:4},
    ])+`<div class="cob-note">${V.length} jugadores del rastreo diario de la Ley de Rescate (actualizado el ${esc(fzFecha(E.hoy))}), ordenados por su poder sobre la decisión. Cada postura sale de una declaración con fuente; «sin definir» es quien no ha fijado posición.</div>
      <a class="fz-link" href="ley-de-rescate-fuerzas.html" target="_blank" rel="noopener">Ver el esquema completo de la Ley de Rescate, con filtros y el plano de poder →</a>`;
  }

  /* bancada oficial de una persona (registro del Senado y de Cámara); si no
     está, la del partido declarado — o null si es Gobierno o una entidad */
  function fzBancadas(I){
    if(I._fz) return I._fz;
    const miem=[]; ['senado','camara'].forEach(corp=>(I[corp]&&I[corp].miembros||[]).forEach(m=>miem.push({b:m.b,t:fzToks(m.n)})));
    const nombres=[...new Set(miem.map(m=>m.b).filter(Boolean))];
    const tam={}; ((I.senado||{}).miembros||[]).forEach(m=>{ tam[m.b]=(tam[m.b]||0)+1; });
    return (I._fz={miem,nombres,tam});
  }
  function fzBancadaDe(I,a){
    const Z=fzBancadas(I), T=fzToks(a.nombre);
    const o=Z.miem.find(m=>fzCasa(T,m.t)); if(o) return o.b;
    if(/minist|gobierno|presidencia|vicepresiden|departamento administrativo|fiscal|contralor|procurad|defensor|registrad|corte |consejo de estado|superintend/.test(fzNorm(a.nombre))) return null;
    const p=fzNorm(a.partido); if(!p) return undefined;
    let best=null; Z.nombres.forEach(n=>{ const core=fzNorm(n).replace(/^partido\s+/,''); if(new RegExp('\\b'+core.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(p)&&(!best||core.length>best[1])) best=[n,core.length]; });
    return best?best[0]:undefined;
  }
  function fzInternos(f,I,tC,tS){
    const camara=tC?`<div class="fz-callout"><b>Cámara no tiene voto nominal de esta legislatura</b>: sale de las actas de plenaria, con meses de rezago (lo último publicado es de junio). ${tS?'Del lado de Cámara, la lectura':'Esta lectura'} usa la coincidencia entre bancadas medida en el Senado.</div>`:'';
    if(!I) return camara+'<div class="fz-vacio">No pudimos cargar la coincidencia de voto de esta legislatura.</div>';
    const Z=fzBancadas(I), cob=(I.senado||{}).cobertura||{};
    const auts=f.autores||[];
    const pral=auts.find(a=>a.principal)||auts[0];
    // firmantes por bancada
    const cnt={}; let gob=0, sinB=0;
    auts.forEach(a=>{ const b=fzBancadaDe(I,a); if(b===null) gob++; else if(!b) sinB++; else cnt[b]=(cnt[b]||0)+1; });
    const firm=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([b,n])=>`<span class="fz-chip">${esc(b)} <small>${n}</small></span>`)
      .concat(gob?[`<span class="fz-chip k-sd">Gobierno o entidad <small>${gob}</small></span>`]:[])
      .concat(sinB?[`<span class="fz-chip k-sd">Sin bancada identificada <small>${sinB}</small></span>`]:[]).join('');
    const filaFirm=auts.length?`<div class="fz-irow"><span>Quién lo firmó</span><div class="fz-banc">${firm}</div></div>`:'';
    const B=pral?fzBancadaDe(I,pral):undefined;
    if(!B){
      const porque=B===null?`El autor (${esc(pral.nombre)}) es Gobierno o una entidad, no una bancada`:pral?`No identificamos la bancada del autor (${esc(pral.nombre)})`:'El proyecto no trae autor registrado';
      return camara+`<div>${filaFirm}</div><div class="cob-note">${porque}: no hay desde dónde medir coincidencia de voto entre bancadas. Quién lo firma sí es dato.</div>`;
    }
    // la coincidencia se mide en el Senado: solo entran bancadas con silla allá
    const otras=Z.nombres.filter(n=>n!==B&&Z.tam[n]).sort((a,b)=>(Z.tam[b]||0)-(Z.tam[a]||0));
    const g={af:[],bi:[],di:[],sd:[]};
    otras.forEach(n=>{ const r=(I.bancadas||{})[[B,n].sort().join('|')];
      if(!r) g.sd.push(n); else g[r[0]>=60?'af':r[0]>=40?'bi':'di'].push([n,r]); });
    ['af','bi','di'].forEach(k=>g[k].sort((x,y)=>y[1][0]-x[1][0]));
    const chips=(L,k)=>L.map(([n,r])=>`<span class="fz-chip k-${k}">${esc(n)} <small>${Math.round(r[0])} % · ${r[1]}</small></span>`).join('');
    const fila=(t,h)=>h?`<div class="fz-irow"><span>${t}</span><div class="fz-banc">${h}</div></div>`:'';
    return camara+`<div>${filaFirm}
      ${fila(`Suele coincidir con ${esc(B)} <small>(≥ 60 %)</small>`,chips(g.af,'af'))}
      ${fila('A veces coincide <small>(40-60 %)</small>',chips(g.bi,'bi'))}
      ${fila('Suele votar distinto <small>(&lt; 40 %)</small>',chips(g.di,'di'))}
      ${fila('Sin dato suficiente',g.sd.map(n=>`<span class="fz-chip k-sd">${esc(n)}</span>`).join(''))}</div>
      <div class="cob-note">Ancla: la bancada del autor principal (${esc(pral.nombre)} · ${esc(B)}). El porcentaje es cuántas veces la mayoría de cada bancada votó igual que la de ${esc(B)} en las <b>${cob.disputadas||0}</b> votaciones disputadas del Senado (de ${cob.votaciones||0}, ${esc(fzFecha(cob.desde))} a ${esc(fzFecha(cob.hasta))}; disputada = al menos una de cada diez manos del otro lado); después del % va con cuántas se midió (las bancadas sin silla en el Senado no se pueden medir). El Senado de esta legislatura vota casi todo por unanimidad: es señal, no regla. «En contra» no aparece porque solo lo diría un voto sobre este proyecto.</div>`;
  }

  /* Devuelve el contenedor del bloque (o '' si el proyecto no es de la
     legislatura viva) y pinta su contenido cuando bajan los JSON. */
  function fuerzasSlot(f){
    const tC=fzTok(f.numero_camara), tS=fzTok(f.numero_senado);
    const esLR=tC==='477-26'||tS==='328-26';
    const fp=String(f.fecha_presentacion||'');
    const viva=esLR||/2026\s*[-–]\s*2027/.test(f.legislatura||'')||[tC,tS].some(t=>t&&/-2[67]$/.test(t))||(/^\d{4}-\d{2}/.test(fp)&&fp>='2026-07-20');
    const reciente=[tC,tS].some(t=>t&&/-2[45]$/.test(t));
    if(!viva&&!reciente) return '';
    const seq=++_fzSeq;
    queueMicrotask(()=>pintarFuerzas(f,{tC,tS,esLR,viva},seq));
    return `<div class="bloq-card fz-card" id="fz-ficha"><div class="ga-tag" style="color:var(--teal)">◈ Esquema de fuerzas · quién empuja y quién frena</div>
      <div class="llm-load">Cargando el esquema <span class="dots"><span></span><span></span><span></span></span></div></div>`;
  }
  async function pintarFuerzas(f,{tC,tS,esLR,viva},seq){
    const cand=[tC&&'C-'+tC,tS&&'S-'+tS].filter(Boolean);
    let idx=null; try{ idx=await fzJSON(FZ_S3+'/fuerzas-externas/index.json'); }catch(e){}
    const toks=new Set((idx&&idx.toks)||[]);
    const enIdx=cand.filter(t=>toks.has(t));
    const box=()=>{ const b=document.getElementById('fz-ficha'); return seq===_fzSeq&&b?b:null; };
    if(!box()) return;
    // un proyecto de la legislatura anterior solo entra si tiene esquema
    if(!viva&&!enIdx.length){ box().remove(); return; }
    const [exts,I,LR]=await Promise.all([
      Promise.all(enIdx.map(t=>fzJSON(`${FZ_S3}/fuerzas-externas/${t}.json`).catch(()=>null))),
      fzJSON(FZ_S3+'/fuerzas-internas-2026.json').catch(()=>null),
      esLR?fzJSON('ley-rescate-data/estado.json?v='+Math.floor(Date.now()/6e5)).catch(()=>null):null,
    ]);
    const b=box(); if(!b) return;
    // si el proyecto tiene archivo en las dos cámaras, el que trae más evidencia
    const nPos=x=>(x.actores||[]).filter(a=>a.postura!=null).length;
    const X=exts.filter(Boolean).sort((a,c)=>nPos(c)-nPos(a)||(c.actores||[]).length-(a.actores||[]).length)[0];
    let ext;
    if(esLR&&LR) ext=fzRescate(LR);
    else if(X) ext=fzExternos(X);
    else if(!idx) ext='<div class="fz-vacio">No pudimos cargar el esquema de actores externos. Intenta de nuevo en un momento.</div>';
    else ext=`<div class="fz-vacio">Este proyecto todavía no tiene esquema de actores externos: el cálculo (articulado + prensa) corre por tandas y la última es del ${esc(fzFecha(idx.v))}. Caudal no completa a mano lo que la fuente no trae.</div>${esLR?'<a class="fz-link" href="ley-de-rescate-fuerzas.html" target="_blank" rel="noopener">Ver el esquema de fuerzas de la Ley de Rescate →</a>':''}`;
    b.innerHTML=`<div class="ga-tag" style="color:var(--teal)">◈ Esquema de fuerzas · quién empuja y quién frena</div>
      <div class="fz-sub">${esLR&&LR?'Los jugadores · Congreso, Gobierno y sector privado':'Fuera del Congreso · gobierno, gremios, empresas y organizaciones'}</div>${ext}
      <div class="fz-sub">Dentro del Congreso · lectura por bancadas</div>${fzInternos(f,I,tC,tS)}`;
    b.querySelectorAll('.fz-mas').forEach(btn=>btn.onclick=()=>{ btn.parentElement.querySelectorAll('.fz-oculto').forEach(el=>el.classList.remove('fz-oculto')); btn.remove(); });
  }

  /* ---------- ficha de proyecto ---------- */
  const modal=document.getElementById('modal'), modalCard=document.getElementById('modalCard');
  modal.onclick=e=>{ if(e.target===modal) cerrar(); };
  function cerrar(){
    if(modalCard.dataset.pfWizard==='1'){ PF_DRAFT=null; delete modalCard.dataset.pfWizard; }
    modal.classList.remove('on');
  }
  async function abrirProyectoPorNumero(pl,titulo){
    const m=String(pl).match(/^([CS])(\d+)-(\d{2})$/i); if(!m||!titulo) return;
    const cam=m[1].toUpperCase(), num=+m[2], aa=m[3];
    const casa=v=>{ const x=String(v||'').match(/0*(\d{1,4})\s*\/\s*(?:20)?(\d{2})/); return x&&+x[1]===num&&x[2]===aa; };
    let r; try{ r=await call({action:'buscar',query:titulo}); }catch(e){ return; }
    const h=(r&&r.resultados||[]).find(x=>cam==='C'?casa(x.nc):casa(x.ns))||(r&&r.resultados||[]).find(x=>casa(x.nc)||casa(x.ns));
    if(h) abrirProyecto(h.id,h.tb||'pdly');
  }
  async function abrirProyecto(id,tb){
    modalCard.innerHTML='<button class="modal-close">✕</button><div class="llm-load" style="padding:1.5rem">Cargando ficha <span class="dots"><span></span><span></span><span></span></span></div>';
    modal.classList.add('on'); modalCard.querySelector('.modal-close').onclick=cerrar;
    let f; try{ f=await call({action:'proyecto',id:Number(id),tb:tb||'pdly'}); }catch(e){ f=null; }
    if(!f||f.error){ modalCard.innerHTML='<button class="modal-close">✕</button><div class="err">No se pudo cargar la ficha.</div>'; modalCard.querySelector('.modal-close').onclick=cerrar; return; }
    const meta=(k,v)=>v?`<div class="m"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`:'';
    // autoría real: en ley ordinaria el 1º es el AUTOR y el resto firman en apoyo;
    // en acto legislativo (≥10 firmas) todos son coautores reales (regla Ley 5ª).
    const colectiva=f.autoria_colectiva;
    const auts=(f.autores||[]).map(a=>{
      const esPral=a.principal&&!colectiva;
      const rol=colectiva?'coautor':(esPral?'autor':'firma de apoyo');
      const rc=esPral?'var(--teal)':'var(--ink3)';
      return `<div class="aut"><span class="aut-clk" data-nombre="${esc(a.nombre)}" style="${esPral?'color:var(--teal);font-weight:700':''}">${esPral?'★ ':''}${esc(a.nombre)}</span>
        <span style="font-size:.56rem;letter-spacing:.06em;text-transform:uppercase;color:${rc}">${rol}</span>
        ${a.partido?`<span class="p" style="border-color:${pcolor(a.partido)}55;color:${pcolor(a.partido)}">${esc(a.partido)}</span>`:''}</div>`;
    }).join('')||'<div class="cob-note">Sin autores registrados.</div>';
    const autNota=colectiva?'Acto legislativo · autoría colectiva: los firmantes son coautores reales.'
      :((f.autores||[]).length>1?'★ autor principal (de quien es el proyecto) · el resto firma en apoyo para ayudar a empujarlo.':'');
    // chips de intención de la ficha
    const chips=[];
    if(f.tipologia) chips.push(`<span class="tip-chip" style="color:${TIP_COLOR[f.tipologia]};border-color:${TIP_COLOR[f.tipologia]}66">${TIP_TXT[f.tipologia]||f.tipologia}</span>`);
    if(f.empuje) chips.push(`<span class="emp-badge" style="color:${EMP_COLOR[f.empuje]};background:${EMP_COLOR[f.empuje]}14;border:1px solid ${EMP_COLOR[f.empuje]}44" title="${esc(f.empuje_txt||'')}">${EMP_TXT[f.empuje]||f.empuje}</span>`);
    if(f.veces_presentado>1) chips.push(`<span class="ichip" style="padding:.13rem .5rem;font-size:.62rem">Re-radicado <b>${f.veces_presentado}×</b></span>`);
    if(f.crea_fondo) chips.push(`<span class="emp-badge" style="color:var(--red);background:rgba(224,71,71,.08);border:1px solid rgba(224,71,71,.35)">Crea fondo</span>`);
    if(f.jala_presupuesto_regional) chips.push(`<span class="emp-badge" style="color:var(--amber);background:rgba(224,160,64,.08);border:1px solid rgba(224,160,64,.35)">Jala presupuesto regional</span>`);
    // historial de re-radicación
    const hist=(f.historial_reradicacion||[]).filter(h=>h.anio);
    // órdenes del día: dos colas distintas — comisión (primer debate) y plenaria
    // (segundo debate). Un proyecto puede estar solo en una de las dos.
    const bl=f.bloqueo, plen=bl&&bl.plen;
    const bloqLineas=[];
    if(bl&&bl.n)bloqLineas.push(`<div class="bloq-big"><b>${bl.n}×</b> agendado en Comisión ${(bl.com||[]).map(c=>COM_NAME[c]||c).join(', ')}</div>
      <div class="ga-t">Posición promedio en la agenda del día: <b>${bl.pos_prom}</b> · entre ${mesAno(bl.primera)} y ${mesAno(bl.ultima)}</div>`);
    if(plen)bloqLineas.push(`<div class="bloq-big" style="margin-top:${bl&&bl.n?'.55rem':'0'}"><b>${plen.n}×</b> agendado en <b>plenaria</b> de Cámara</div>
      <div class="ga-t">Posición promedio en la agenda del día: <b>${plen.pos_prom}</b> · entre ${mesAno(plen.primera)} y ${mesAno(plen.ultima)}</div>`);
    if(bloqLineas.length)bloqLineas.unshift('<div class="ga-t" style="opacity:.75;margin-bottom:.3rem">Cámara de Representantes</div>');
    // SENADO: mismo proyecto, su propia cola. Se busca por el número de Senado
    // contra el índice de Senado (nunca contra el de Cámara: el mismo token
    // existe en ambas cámaras para proyectos distintos).
    const bs=f.bloqueo_senado, bsPlen=bs&&bs.plen;
    if(bs&&(bs.n||bsPlen)){
      bloqLineas.push(`<div class="ga-t" style="opacity:.75;margin:.75rem 0 .3rem">Senado de la República</div>`);
      if(bs.n)bloqLineas.push(`<div class="bloq-big"><b>${bs.n}×</b> agendado en Comisión ${(bs.com||[]).map(c=>COM_NAME[c]||c).join(', ')}</div>
        <div class="ga-t">Posición promedio en la agenda del día: <b>${bs.pos_prom}</b> · entre ${mesAno(bs.primera)} y ${mesAno(bs.ultima)}</div>`);
      if(bsPlen)bloqLineas.push(`<div class="bloq-big" style="margin-top:${bs.n?'.55rem':'0'}"><b>${bsPlen.n}×</b> agendado en <b>plenaria</b> de Senado</div>
        <div class="ga-t">Posición promedio en la agenda del día: <b>${bsPlen.pos_prom}</b> · entre ${mesAno(bsPlen.primera)} y ${mesAno(bsPlen.ultima)}</div>`);
    }
    const bloqHTML=bloqLineas.length?`<div class="bloq-card">
      <div class="ga-tag" style="color:var(--amber)">◈ Bloqueo en la cola · órdenes del día</div>
      ${bloqLineas.join('')}
      <div class="cob-note">Veces que se puso en el orden del día sin que avanzara: quedarse en la cola es la forma más común de morir. En Senado solo publican orden del día las comisiones Cuarta, Quinta y Sexta.</div>
    </div>`:'';
    const vt=f.votaciones;
    const VTC={aplazamiento:'var(--amber)',archivo:'var(--red)',aprobado:'var(--green)',negado:'var(--red)',otro:'var(--gray)'};
    const votacHTML=vt?`<div class="bloq-card" style="border-color:rgba(0,168,150,.28);background:linear-gradient(180deg,rgba(0,168,150,.07),transparent)">
      <div class="ga-tag" style="color:var(--teal)">◈ Trámite · debates y votaciones · Congreso Visible</div>
      <div class="bloq-big" style="font-size:.92rem"><b style="color:var(--teal);font-size:1.35rem">${vt.n_votaciones}</b> votaciones · ${vt.aplazamientos} aplazamiento(s) · ${vt.archivos} archivo(s) · ${vt.aprobados} aprobación(es)</div>
      <div class="vt-list">${(vt.votaciones||[]).slice(0,12).map(x=>`<div class="vt-row"><span class="vt-y">${(x.fecha||'').slice(0,7)}</span><span class="emp-badge" style="color:${VTC[x.tipo]||'var(--gray)'};background:${(VTC[x.tipo]||'var(--gray)')}14;border:1px solid ${(VTC[x.tipo]||'var(--gray)')}44">${x.tipo}</span><span class="vt-m">${esc(x.donde||'')} · ${esc((x.motivo||'').slice(0,52))}${x.favor!=null?` · <b style="color:var(--ink)">${x.favor}–${x.contra}</b>`:''}</span></div>`).join('')}</div>
      <div class="cob-note">Congreso Visible · 2006–2022. Tally por proyecto. El voto nominal por congresista (abajo) sale de las actas de plenaria de Cámara.</div>
    </div>`:'';
    // voto NOMINAL de plenaria de Cámara (por congresista) — de las actas
    const vn=f.voto_nominal, vsen=f.voto_nominal_senado;
    const RCOL={Si:'var(--green)',No:'var(--red)',Abstencion:'var(--amber)'};
    const RTXT={Si:'Sí',No:'No',Abstencion:'Abst'};
    // _vnData es UNA sola lista (Cámara y luego Senado) porque el handler del
    // detalle indexa por posición; cada bloque se pinta con su offset.
    const camL=(vn&&vn.votaciones)?vn.votaciones.slice().reverse():[];
    const senL=(vsen&&vsen.votaciones)?vsen.votaciones.slice().reverse():[];
    _vnData=camL.concat(senL);
    const hasOcrVn=camL.some(x=>x.fuente==='ocr');
    const bancStrip=pb=>Object.entries(pb||{})
      .sort((a,b)=>Object.values(b[1]).reduce((x,y)=>x+y,0)-Object.values(a[1]).reduce((x,y)=>x+y,0))
      .filter(([b])=>b!=='Sin bancada'&&b!=='Otro')
      .map(([banc,c])=>`<span class="vn-banc"><b>${esc(banc)}</b> ${Object.entries(c).map(([r,n])=>`<span style="color:${RCOL[r]||'var(--gray)'}">${n}${RTXT[r]||r}</span>`).join(' ')}</span>`).join('');
    const vnRows=(list,off)=>list.map((x,j)=>{
      const i=off+j;
      const su=x.resumen||{}; const tally=`<b style="color:var(--green)">${su.Si||0} Sí</b> · <b style="color:var(--red)">${su.No||0} No</b>${su.Abstencion?` · <b style="color:var(--amber)">${su.Abstencion} abst</b>`:''}`;
      return `<div class="vn-item"><div class="vn-head" data-vni="${i}">
        <span class="vt-y">${(x.fecha||'').slice(0,7)}</span>
        <span class="vn-name">${esc((x.nombre||'').replace(/^PL\.?\s*\d+\/\d+[A-Z]?\s*[-–]?\s*/i,'').slice(0,60))}</span>
        <span class="vn-tally">${tally}</span>${x.fuente==='ocr'?'<span class="vn-ocr" title="Voto recuperado por OCR de acta escaneada DCN-SW (2014–2017). Confianza '+(x.confianza||'media')+'.">OCR</span>':''}<span class="vn-caret">▸</span></div>
        <div class="vn-banks">${bancStrip(x.por_bancada)}</div>
        <div class="vn-detail" id="vnd-${i}"></div></div>`;
    }).join('');
    const nominalHTML=vn?`<div class="bloq-card" style="border-color:rgba(74,222,128,.3);background:linear-gradient(180deg,rgba(74,222,128,.06),transparent)">
      <div class="ga-tag" style="color:var(--green)">◈ Voto nominal · plenaria de Cámara · por congresista</div>
      <div class="bloq-big" style="font-size:.92rem"><b style="color:var(--green);font-size:1.35rem">${vn.n_votaciones}</b> votaciones nominales · click en una para ver quién votó qué</div>
      <div class="vn-list">${vnRows(camL,0)}</div>
      <div class="cob-note">Actas de plenaria de Cámara · voto nominal electrónico. ~90% cruzado con partido. Solo votos de fondo ligados a este proyecto.${hasOcrVn?' Las votaciones marcadas <b style="color:var(--amber)">OCR</b> se recuperaron por reconocimiento óptico de actas escaneadas (2014–2017) y pueden traer ruido menor en nombres o en el conteo.':''}</div>
    </div>`:'';
    const nominalSenHTML=vsen?`<div class="bloq-card" style="border-color:rgba(0,128,116,.32);background:linear-gradient(180deg,rgba(0,128,116,.07),transparent)">
      <div class="ga-tag" style="color:var(--blue)">◈ Voto nominal · plenaria de Senado · por senador</div>
      <div class="bloq-big" style="font-size:.92rem"><b style="color:var(--blue);font-size:1.35rem">${vsen.n_votaciones}</b> votaciones nominales · click en una para ver quién votó qué</div>
      <div class="vn-list">${vnRows(senL,camL.length)}</div>
      <div class="cob-note">API pública del Senado (2017–2026). La fuente solo registra <b>Sí/No</b> (no hay abstención ni «no votó») y agrupa en una misma entrada las votaciones del mismo día sobre este proyecto.</div>
    </div>`:'';
    const reradic=hist.length>1?`
      <h3 style="font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink3);margin-bottom:.5rem">Re-radicaciones · misma iniciativa en ${f.veces_presentado} términos</h3>
      <div class="reradic">${hist.map(h=>`<div class="rr"><span class="y">${h.anio}</span><span style="color:${RES_COLOR[h.res]||'var(--gray)'}">${RES_TXT[h.res]||'—'}</span><span style="color:var(--ink3)">${esc(h.leg||'')}</span></div>`).join('')}</div>`:'';
    // los documentos de ponencia/plenaria son analizables (DeepSeek lee la gaceta)
    const analizable=t=>/ponencia|plenaria|conciliacion|objeciones/.test(t||'');
    const gacs=(f.gacetas||[]).filter(g=>g.gaceta).map(g=>{
      const key=String(g.gaceta).replace('/','-'); const ok=analizable(g.tipo);
      return `<div class="gac ${ok?'gac-click':''}" ${ok?`data-key="${esc(key)}" data-tipo="${esc(g.tipo)}"`:''}>
        <b>${esc(g.tipo.replace(/_/g,' '))}</b>${esc(g.gaceta)}${ok?'<div class="gac-hint">▸ analizar</div>':''}</div>`;
    }).join('')||'<div class="cob-note">Sin gacetas referenciadas.</div>';
    _gacContexto=`Proyecto de ley ${f.numero_senado||f.numero_camara||''} · ${f.titulo}`;
    // POR QUÉ IMPORTA · tres coordenadas (avance · impacto · político). Solo
    // viene para la legislatura viva. No se combinan en un número: el eje 1 se
    // validó contra desenlace (AUC 0,745 fuera de muestra), el 3 es heurística
    // declarada, y decirlo es parte del producto.
    const impHTML=(c=>{
      if(!c) return '';
      const av=c.avance||{}, ba=av.banda||{}, im=c.impacto||{}, po=c.politico||{}, coh=po.cohesion||{};
      const BC={alto:'var(--green)',medio:'var(--amber)',bajo:'var(--red)'};
      const bcol=BC[ba.banda]||'var(--gray)';
      const fac=(av.factores||[]).filter(x=>x.presente).slice(0,4);
      const facHTML=fac.length?`<div class="ga-t" style="margin-top:.45rem">${fac.map(x=>`<span style="color:${x.sentido==='a favor'?'var(--green)':'var(--red)'}">${x.sentido==='a favor'?'▲':'▼'}</span> ${esc(x.dice)}`).join('<br>')}</div>`:'';
      const impTxt=(im.score!=null)?`<b style="font-size:1.35rem;color:var(--teal)">${Math.round(im.score)}</b><span style="color:var(--ink3)">/100</span>`:`<b style="font-size:1rem;color:var(--ink3)">sin texto leído</b>`;
      const impDet=(im.score!=null)?[im.n_obligaciones?`${im.n_obligaciones} obligación(es)`:'',im.n_sanciones?`${im.n_sanciones} sanción(es)`:'',(im.sectores||[]).length?`toca ${esc(im.sectores.join(', '))}`:''].filter(Boolean).join(' · ')||'articulado sin cargas nuevas':'todavía no se ha extraído el articulado; el impacto sería un piso, no una medida';
      const etiq={iniciativa_sectorial:'iniciativa sectorial',bandera:'bandera política',agenda_gobierno:'agenda del Gobierno',reforma_estructural:'reforma estructural'}[po.etiqueta]||(po.etiqueta||'').replace(/_/g,' ');
      const polDet=[coh.lectura?esc(coh.lectura):'', po.radicaciones_previas?`re-radicado ${po.radicaciones_previas}×`:'', po.n_firmantes?`${po.n_firmantes} firma(s)`:''].filter(Boolean).join(' · ');
      return `<div class="bloq-card" style="border-color:rgba(0,168,150,.3);background:linear-gradient(180deg,rgba(0,168,150,.06),transparent)">
        <div class="ga-tag" style="color:var(--teal)">◈ Por qué importa · tres coordenadas</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.9rem;margin-top:.5rem">
          <div><div class="ga-t" style="opacity:.75">Avance · ¿va a pasar?</div>
            <div><b style="font-size:1.35rem;color:${bcol};text-transform:uppercase">${esc(ba.banda||'—')}</b></div>
            <div class="ga-t">${ba.observado_historico!=null?`de los proyectos que el modelo puso en «${esc(ba.banda)}» entre 2015 y 2024, llegó a ley el <b>${ba.observado_historico}%</b>`:'sin banda'}</div>${facHTML}</div>
          <div><div class="ga-t" style="opacity:.75">Impacto · ¿qué te hace si pasa?</div>
            <div>${impTxt}</div>
            <div class="ga-t">${impDet}${im.base?` · leído de ${esc(im.base)}`:''}${im.confianza?` · confianza ${esc(im.confianza)}`:''}</div></div>
          <div><div class="ga-t" style="opacity:.75">Político · ¿qué significa?</div>
            <div><b style="font-size:1.35rem;color:var(--blue)">${po.score!=null?Math.round(po.score):'—'}</b><span style="color:var(--ink3)">/100</span>${etiq?` <span class="ichip" style="padding:.1rem .45rem;font-size:.6rem">${esc(etiq)}</span>`:''}</div>
            <div class="ga-t">${polDet||'sin firma legible'}</div></div>
        </div>
        <div class="cob-note">Tres lentes, no un promedio: el avance se validó contra 36 años de desenlaces (AUC 0,745 fuera de muestra; use la banda, no el porcentaje); el impacto sale del articulado extraído; el peso político es una heurística declarada, no validada contra desenlace.</div>
      </div>`;
    })(f.importancia);
    modalCard.innerHTML=`
      <button class="modal-close">✕</button>
      <h2>${esc(f.titulo)}</h2>
      ${(f.titulos_alt||[]).length?`<div class="cob-note" style="margin-top:.35rem">Cambió de nombre en el trámite — también se conoce como: ${f.titulos_alt.map(a=>`«${esc(a.titulo)}»${a.motivo?` (${esc(a.motivo)})`:''}`).join('; ')}</div>`:''}
      ${chips.length?`<div class="intencion" style="margin:.3rem 0 1rem">${chips.join('')}</div>`:''}
      <div class="meta-grid">
        ${meta('N.º Senado',f.numero_senado)}${meta('N.º Cámara',f.numero_camara)}
        ${meta('Legislatura',f.legislatura)}${meta('Comisión',f.comision)}
        ${meta('Resultado',f.resultado_txt)}${meta('Llegó hasta',f.etapa_max)}
        ${meta('Presentado',f.fecha_presentacion)}${f.dias_a_primer_debate!=null?meta('Días a 1er debate',f.dias_a_primer_debate):''}
        ${f.reloj?meta('Reloj de trámite',f.reloj.tipo==='acto_legislativo'?'Acto legislativo · 1 año, 8 debates (2 vueltas)':'Ley ordinaria · 2 legislaturas, 4 debates'):''}
      </div>
      ${impHTML}
      ${fuerzasSlot(f)}
      ${artHTML(f.articulado,f.articulado_cobertura)}
      <button id="btn-medios" class="btn-medios">◈ Rastreo en medios · ¿tuvo controversia o impopularidad?</button>
      <div id="medios-analisis"></div>
      <h3 style="font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink3);margin-bottom:.7rem">Autores</h3>
      <div class="aut-list">${auts}</div>
      ${autNota?`<div class="cob-note" style="margin-top:.5rem">${autNota}</div>`:''}
      ${bloqHTML}
      ${votacHTML}
      ${nominalHTML}
      ${nominalSenHTML}
      ${reradic}
      <h3 style="font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink3);margin:1.1rem 0 .7rem">Documentos · gacetas del Congreso · click para analizar la ponencia</h3>
      <div class="gac-list">${gacs}</div>
      <div id="gac-analisis"></div>`;
    modalCard.querySelector('.modal-close').onclick=cerrar;
    const bm=modalCard.querySelector('#btn-medios'); if(bm) bm.onclick=()=>rastrearMedios(f,bm);
    modalCard.querySelectorAll('.gac-click').forEach(el=>el.onclick=()=>analizarGaceta(el.dataset.key,el.dataset.tipo));
    modalCard.querySelectorAll('.vn-head').forEach(el=>el.onclick=()=>toggleNominal(+el.dataset.vni,el));
    modalCard.querySelectorAll('.aut-clk').forEach(el=>el.onclick=()=>abrirCongresista(el.dataset.nombre));
    if(window.CaudalFondo) CaudalFondo.montar(modalCard,f);   // ficha nueva, solo los leídos a fondo
  }

  // expande una votación → lista nominal por congresista, agrupada por voto
  let _vnData=[];
  function toggleNominal(i,head){
    const box=document.getElementById('vnd-'+i); if(!box) return;
    const caret=head.querySelector('.vn-caret');
    if(box.innerHTML){ box.innerHTML=''; box.classList.remove('open'); if(caret)caret.textContent='▸'; return; }
    if(caret)caret.textContent='▾'; box.classList.add('open');
    const v=_vnData[i]||{}; const RC={Si:'var(--green)',No:'var(--red)',Abstencion:'var(--amber)'}, RT={Si:'Sí',No:'No',Abstencion:'Abstención'};
    const g={}; (v.votos||[]).forEach(x=>{(g[x.r]=g[x.r]||[]).push(x);});
    box.innerHTML=['Si','No','Abstencion'].filter(r=>g[r]).map(r=>`
      <div class="vn-grp"><div class="vn-grp-h" style="color:${RC[r]}">${RT[r]} · ${g[r].length}</div>
      <div class="vn-names">${g[r].sort((a,b)=>a.c.localeCompare(b.c)).map(x=>`<span class="vn-n${x.k?' vn-clk':''}"${x.k?` data-k="${esc(x.k)}"`:''}><span class="vn-dot" style="background:${RC[r]}"></span><span class="vn-cn">${esc((x.c||'').toLowerCase())}</span> <i>${esc(x.b||'')}</i></span>`).join('')}</div></div>`).join('');
    box.querySelectorAll('.vn-clk').forEach(el=>el.onclick=()=>abrirCongresista(el.dataset.k));
  }

  // ficha del congresista: cómo votó (récord + alineación con gobierno + por proyecto)
  const CFG={Si:'var(--green)',No:'var(--red)',Abstencion:'var(--amber)'};
  async function abrirCongresista(q){
    modalCard.innerHTML='<button class="modal-close">✕</button><div class="llm-load" style="padding:1.5rem">Cargando récord de voto <span class="dots"><span></span><span></span><span></span></span></div>';
    modal.classList.add('on'); modalCard.querySelector('.modal-close').onclick=cerrar;
    const d=await call({action:'congresista', q});
    if(d && d.candidatos){
      modalCard.innerHTML=`<button class="modal-close">✕</button><h2>Varios congresistas coinciden</h2>
        <div class="cf-pick">${d.candidatos.map(c=>`<div class="cf-pk" data-k="${esc(c.key)}"><b>${esc(c.nombre)}</b><span>${esc(c.bancada||'')} · ${c.n_votos} votos</span></div>`).join('')}</div>`;
      modalCard.querySelector('.modal-close').onclick=cerrar;
      modalCard.querySelectorAll('.cf-pk').forEach(el=>el.onclick=()=>abrirCongresista(el.dataset.k));
      return;
    }
    if(!d || !d.encontrado){
      modalCard.innerHTML='<button class="modal-close">✕</button><div class="cob-note" style="padding:1rem">Sin récord de voto nominal ni citaciones de control político para esta persona. Cubrimos la plenaria de Cámara (2014–2026), la de Senado (2017–2026) y las órdenes del día de comisiones; quien no aparece ahí no figura.</div>';
      modalCard.querySelector('.modal-close').onclick=cerrar; return;
    }
    const su=d.resumen||{}; const tot=d.n_votos||0;
    const hayVoto=tot>0;
    // Por proyecto NO se pinta un contador ciego Sí/No: una plenaria vota sobre
    // el mismo proyecto ponencia, articulado, aplazamientos, impedimentos y
    // proposiciones no avaladas, y un Sí no significa lo mismo en cada una (un
    // Sí al aplazamiento es frenarlo). El build clasifica cada votación (`v[]`,
    // con tipo + sentido) y deriva la posición de FONDO (`pos`) solo de
    // ponencia · articulado · título · conciliación · aplazamiento · archivo.
    // Senado (API) no trae el nombre de la votación → cae a la barra vieja.
    // ⚠️ va ANTES del map de proyectos: el render de cada fila lo consulta y
    // declararlo abajo revienta en zona muerta temporal (que `new Function` no ve).
    const esSen=(d.camara==='Senado');
    const POS_TXT={a_favor:'A favor',en_contra:'En contra',dividido:'Dividido',sin_fondo:'Sin voto de fondo'};
    const TIPO_TXT={ponencia:'Ponencia',articulado:'Articulado',titulo:'Título y pregunta',conciliacion:'Conciliación',aplazamiento:'Aplazamiento',archivo:'Archivo / pon. negativa',eliminacion:'Prop. eliminación',no_avalada:'Prop. NO avalada',sustitutiva:'Prop. sustitutiva',avalada:'Prop. avalada',impedimento:'Impedimento',orden:'Trámite',objeciones:'Objeciones',informe:'Informe (truncado)',proposicion:'Proposición',otro:'Otra'};
    const FONDO=new Set(['ponencia','articulado','titulo','conciliacion','aplazamiento','archivo']);
    const efecto=(r,s)=>{ if(!s) return ['no fija posición','var(--ink3)']; if(r==='Abstencion') return ['se abstuvo','var(--ink3)']; const apoya=(r==='Si')===(s>0); return apoya?['empuja el proyecto','var(--green)']:['lo frena','var(--red)']; };
    _cfProys=d.por_proyecto||[];
    const proys=_cfProys.map((p,i)=>{
      const si=p.r.Si||0, no=p.r.No||0, ab=p.r.Abstencion||0, n=si+no+ab||1;
      const head=`<div class="cf-p-t"><span class="cf-p-num">${esc(p.numero_camara||p.numero_senado||p.tk)}</span> ${esc(p.titulo||'')}</div>`;
      const ficha=p.id&&!esSen?`<span class="cf-p-x" data-id="${p.id}">ficha ▸</span>`:'';
      if(!p.pos){   // Senado: sin nombre de votación no hay cómo leer el sentido
        const bar=`<span class="cf-bar"><span style="width:${100*si/n}%;background:var(--green)"></span><span style="width:${100*no/n}%;background:var(--red)"></span><span style="width:${100*ab/n}%;background:var(--amber)"></span></span>`;
        const cnt=`${si?`<b style="color:var(--green)">${si}</b>`:''}${no?` <b style="color:var(--red)">${no}</b>`:''}${ab?` <b style="color:var(--amber)">${ab}</b>`:''}`;
        return `<div class="cf-p">${head}<div class="cf-p-r">${bar}<span class="cf-p-c">${cnt}</span>${ficha}</div></div>`;
      }
      const q=p.pos; const nf=q.fondo_pro+q.fondo_contra;
      const det=nf?`${q.fondo_pro} de fondo a favor · ${q.fondo_contra} en contra${q.proc?` · ${q.proc} de trámite`:''}`:`${q.proc} de trámite · ${q.pro+q.contra} sobre artículos`;
      return `<div class="cf-p cf-p-clk" data-i="${i}">${head}
        <div class="cf-p-r"><span class="cf-pos ${q.pos}">${POS_TXT[q.pos]}</span><span class="cf-p-det">${det} · ${p.n} votos ▸</span>${ficha}</div>
        <div class="cf-vlist" id="cfv-${i}"></div></div>`;
    }).join('');
    const posc=d.posiciones||null;
    const alin=d.alineacion_gob;
    // CONTROL POLÍTICO — a quién citó. Es la citación AGENDADA en el orden del
    // día, no el debate realizado: por eso se muestra «agendada N veces», que es
    // justamente la señal (una citación re-agendada y nunca realizada dice algo).
    const cp=d.citaciones;
    const cpHTML=!cp?'':`
      <h3 class="cf-h3" style="color:var(--amber)">Control político · a quién citó</h3>
      <div class="cp-head">
        <div class="cp-n">${cp.n_citaciones}</div>
        <div class="cp-t">citaciones de control político que firmó<br>
          <span>${cp.n_agendamientos} veces agendadas en total${cp.citados_top&&cp.citados_top.length?` · más citado: <b>${esc(cp.citados_top[0].nombre)}</b> (${cp.citados_top[0].n})`:''}</span></div>
      </div>
      <div class="cp-list">${(cp.citaciones||[]).map(c=>{
        const q=(c.citados||[]).filter(x=>x.nombre||x.cargo);
        const a=q.length?q.map(x=>x.nombre?`<span class="cp-a">${esc(x.nombre)}</span>${x.cargo?` <span class="cp-c">${esc(x.cargo)}</span>`:''}`:`<span class="cp-a">${esc(x.cargo)}</span>`).join(' · '):'<span class="cp-c">citado no identificado en la agenda</span>';
        return `<div class="cp-i"><div class="cp-i-h">${a}</div>
          ${c.tema?`<div class="cp-tema">${esc(c.tema)}</div>`:''}
          <div class="cp-meta">${esc(c.primera||'')}${c.n>1?` · <span class="cp-veces">agendada ${c.n} veces</span> hasta ${esc(c.ultima||'')}`:''} · ${esc(c.camara)}/${esc(c.ambito)}${c.proposicion?` · proposición ${esc(String(c.proposicion))}`:''}</div></div>`;
      }).join('')}</div>
      <div class="cob-note">Órdenes del día de comisiones y plenarias. Es la citación <b>agendada</b>, no el debate realizado.</div>`;
    // la persona puede venir de Cámara o de Senado (o de ambas: otra_camara)
    const orig=esSen?'plenaria de Senado 2017–2026':'plenaria de Cámara 2020–2026';
    const oc=d.otra_camara;
    modalCard.innerHTML=`<button class="modal-close">✕</button>
      <h2>${esc(d.nombre)}</h2>
      <div class="cf-sub">${d.bancada?`<span class="p" style="border-color:${pcolor(d.bancada)}55;color:${pcolor(d.bancada)}">${esc(d.bancada)}</span>`:''}<span class="cf-meta">${hayVoto?`${tot} votos nominales · ${d.n_proyectos} proyectos · ${orig}`:''}${hayVoto&&cp?' · ':''}${cp?`${cp.n_citaciones} citaciones de control político`:''}</span></div>
      ${oc?`<div class="cob-note" style="margin-bottom:.8rem">También tiene récord en <b>${esc(oc.camara||'la otra cámara')}</b>: ${oc.n_votos} votos en ${oc.n_proyectos} proyectos${oc.alineacion_gob!=null?` · alineación ${oc.alineacion_gob}%`:''}.</div>`:''}
      <div class="cf-elec" id="cf-elec"><div class="cf-elec-n na">…</div><div class="cf-elec-t">Buscando su candidatura en el registro electoral…</div></div>
      ${hayVoto?`
      ${alin!=null?`<div class="cf-align"><div class="cf-align-n">${alin}%</div><div class="cf-align-t">votó con la bancada de gobierno (Pacto)<br><span>en ${d.n_contestadas} votaciones contestadas · las unánimes se excluyen</span></div></div>`:''}
      <div class="cf-tot"><b style="color:var(--green)">${su.Si||0} Sí</b> · <b style="color:var(--red)">${su.No||0} No</b>${su.Abstencion?` · <b style="color:var(--amber)">${su.Abstencion} abst</b>`:''} <span style="color:var(--ink3)">en total — la cifra cruda: mezcla ponencias, artículos, aplazamientos e impedimentos</span></div>
      ${posc?`<div class="cf-possum"><span><b style="color:var(--green)">${posc.a_favor||0}</b> proyectos a favor</span><span><b style="color:var(--red)">${posc.en_contra||0}</b> en contra</span><span><b style="color:var(--amber)">${posc.dividido||0}</b> dividido</span><span style="color:var(--ink3)"><b>${posc.sin_fondo||0}</b> sin voto de fondo</span></div>`:''}
      <h3 class="cf-h3">Cómo votó por proyecto${esSen?'':' · click para ver cada votación'}</h3>
      <div class="cf-list">${proys}</div>
      <div class="cob-note">${esSen?'API pública del Senado (2017–2026). Solo registra Sí/No — sin abstención ni «no votó» —, agrupa las votaciones del mismo día sobre un proyecto y no dice QUÉ se votó, así que aquí no se puede leer el sentido.':'Actas de plenaria de Cámara · voto nominal electrónico. La <b>posición</b> sale solo de las votaciones de fondo (ponencia · articulado · título · conciliación · aplazamiento · archivo), leyendo si el Sí empujaba o frenaba el proyecto; impedimentos y trámite no cuentan, y las proposiciones sobre artículos sueltos se muestran pero no deciden.'}</div>`
      :'<div class="cob-note" style="margin-bottom:1rem">Sin récord de voto nominal en nuestro rango (plenaria de Cámara 2014–2026 · Senado 2017–2026).</div>'}
      ${cpHTML}`;
    modalCard.querySelector('.modal-close').onclick=cerrar;
    modalCard.querySelectorAll('.cf-p-x').forEach(el=>el.onclick=ev=>{ev.stopPropagation(); abrirProyecto(el.dataset.id,'pdly');});
    modalCard.querySelectorAll('.cf-p-clk[data-i]').forEach(el=>el.onclick=()=>{
      const i=+el.dataset.i, box=document.getElementById('cfv-'+i); if(!box) return;
      if(box.classList.contains('open')){ box.classList.remove('open'); return; }
      if(!box.innerHTML){
        const p=_cfProys[i]||{};
        box.innerHTML=(p.v||[]).map(v=>{ const [ef,col]=efecto(v.r,v.s);
          return `<div class="cf-v"><span class="vt-y">${esc((v.f||'').slice(0,7))}</span><span class="cf-v-t"${FONDO.has(v.t)?' style="color:var(--ink2);font-weight:700"':''}>${TIPO_TXT[v.t]||v.t}</span><span class="cf-v-n" title="${esc(v.nom||'')}">${esc(v.nom||'')}</span><span class="cf-v-r" style="color:${CFG[v.r]||'var(--ink3)'}">${v.r==='Abstencion'?'Abst':v.r==='Si'?'Sí':'No'}<i style="color:${col}">${ef}</i></span></div>`; }).join('');
      }
      box.classList.add('open');
    });
    modalCard.scrollTop=0;
    // score electoral + enlace a la ficha de candidato (aparte y best-effort:
    // no frena el render del récord de voto si los índices tardan)
    const eb=modalCard.querySelector('#cf-elec'); if(eb) pintarElectoral(eb,d.nombre);
  }
  let _cfProys=[];

  // ── Score electoral del congresista (mismo que analisis-candidato.html) ──
  // Busca a la persona en los índices de Congreso 2026 · 2022 · 2018 (los del
  // registro compartido cand-index, pedidos aquí directo para no cargar las 22
  // fuentes por un modal) y calcula el mismo puntaje: 100·log10(v+1)/log10(vmax+1),
  // tope 99, con vmax = votos del presidente electo (index-presidencial.json).
  // ⚠️ Quien entró por LISTA CERRADA (Pacto 2022, p. ej.) no tiene fila nominal
  // en el índice: el voto fue al logo. Ahí no hay score y se dice.
  const CAND_S3='https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output';
  const CAND_SRC=[['endoso/index.json',2026],['congreso-2022/index-congreso-2022.json',2022],['congreso-2018/index-congreso-2018.json',2018]];
  let _candIdx=null, _candLogMax=Math.log10(12950643);
  function cargarCandIdx(){
    if(_candIdx) return _candIdx;
    _candIdx=Promise.all(CAND_SRC.map(async([f,anio])=>{
      try{ const r=await fetch(`${CAND_S3}/${f}`); if(!r.ok) return []; const raw=await r.json();
        return (Array.isArray(raw)?raw:(raw.candidatos||[])).filter(c=>c.tipo!=='partido'&&c.nombre!==c.partido).map(c=>({...c,anio}));
      }catch(e){ return []; }
    })).then(a=>a.flat());
    fetch(`${CAND_S3}/presidencial/index-presidencial.json`).then(r=>r.ok?r.json():null).then(j=>{ if(j&&j.vmax) _candLogMax=Math.log10(j.vmax+1); }).catch(()=>{});
    return _candIdx;
  }
  const _ntoks=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z ]/g,' ').split(/\s+/).filter(t=>t.length>1);
  // Dos tokens son el mismo si uno prefija al otro con ≥4 letras: las actas y el
  // censo escriben distinto el mismo apellido (BLEL SCAF / BLEL SCAFF). Exigir
  // igualdad exacta pierde esos casos; aflojar más (contar 3 de 4 sueltos)
  // fusionaría personas distintas — "Eduardo Enrique Pulgar Daza" y "Yessid
  // Enrique Pulgar Daza" comparten tres tokens y no son la misma persona.
  const _tokEq=(a,b)=>a===b||(a.length>=4&&b.length>=4&&(a.startsWith(b)||b.startsWith(a)));
  async function pintarElectoral(box,nombre){
    const lista=await cargarCandIdx(); const qt=_ntoks(nombre);
    const url=`analisis-candidato.html?q=${encodeURIComponent(nombre||'')}`;
    // subconjunto de tokens en cualquiera de las dos direcciones, mínimo 3 en
    // común — el mismo criterio del join autor→partido de Caudal
    const hits=lista.filter(c=>{
      const ct=_ntoks(c.nombre);
      const n=qt.filter(t=>ct.some(u=>_tokEq(t,u))).length;
      // subconjunto en alguna de las dos direcciones (el censo usa el nombre
      // legal completo y las actas a veces omiten un nombre de pila)
      return n>=3 && (n===qt.length||n===ct.filter(u=>qt.some(t=>_tokEq(t,u))).length&&n===ct.length);
    })
      .sort((a,b)=>(b.anio-a.anio)||((b.votos||0)-(a.votos||0)));
    const c=hits[0];
    if(!c){
      box.innerHTML=`<div class="cf-elec-n na">—</div><div class="cf-elec-t">Sin candidatura nominal en los índices de Congreso 2018 · 2022 · 2026.<br><span>Suele ser lista cerrada (el voto fue al logo del partido) o un nombre que el registro escribe distinto.</span></div><a href="${url}" target="_blank" rel="noopener">Buscar en Análisis de Candidato ↗</a>`;
      return;
    }
    const score=Math.max(1,Math.min(99,Math.round(100*Math.log10((c.votos||0)+1)/_candLogMax)));
    const corp=(c.corp||'').replace(/\s*·\s*\d{4}$/,'');
    box.innerHTML=`<div class="cf-elec-n" title="Puntaje electoral: 100·log10(votos+1)/log10(vmax+1), vmax = votos del presidente electo. Misma escala de analisis-candidato.html">${score}</div>
      <div class="cf-elec-t"><b>${Number(c.votos||0).toLocaleString('es-CO')} votos</b> · ${esc(corp)} ${c.anio}${c.circunscripcion?` · ${esc(c.circunscripcion)}`:''}<br><span>${esc(c.partido||'')} · candidatura con voto preferente más reciente${hits.length>1?` · también ${hits.slice(1,3).map(h=>`${(h.corp||'').replace(/\s*·\s*\d{4}$/,'').toLowerCase()} ${h.anio}`).join(', ')}`:''}</span></div>
      <a href="analisis-candidato.html?cand=${encodeURIComponent(c.slug)}" target="_blank" rel="noopener">Ficha electoral · mapa y puestos ↗</a>`;
  }

  // rastreo de medios: busca prensa del proyecto → controversia/impopularidad
  const CTRL_COLOR={si:'var(--red)',no:'var(--green)',sin_senal:'var(--gray)'};
  const CTRL_TXT={si:'Con controversia en medios',no:'Sin controversia visible',sin_senal:'Sin señal en medios'};
  const IMP_TXT={probable:'Probable que la impopularidad influyera en su caída',poco_probable:'Poco probable que la impopularidad lo tumbara',sin_senal:''};
  // guarda: en proyectos viejos (<2010) la web trae poco → avisa antes de gastar 1 búsqueda
  function rastrearMedios(f,btn){
    const box=document.getElementById('medios-analisis'); if(!box) return;
    const anio=parseInt(String(f.fecha_presentacion||f.legislatura||'').slice(0,4))||0;
    if(anio && anio<2010){
      box.innerHTML=`<div class="ga-card"><div class="ga-t">Este proyecto es de <b>${anio}</b>. La prensa en la web tiene poca cobertura antes de ~2010, así que el rastreo puede volver <b>«sin señal»</b> y de todos modos gasta 1 búsqueda. ¿Rastrear igual?</div><div class="med-confirm"><button class="mc-yes">Rastrear igual</button><button class="mc-no">Cancelar</button></div></div>`;
      box.querySelector('.mc-yes').onclick=()=>doRastrearMedios(f,btn);
      box.querySelector('.mc-no').onclick=()=>{ box.innerHTML=''; };
      return;
    }
    doRastrearMedios(f,btn);
  }
  async function doRastrearMedios(f,btn){
    const box=document.getElementById('medios-analisis'); if(!box) return;
    if(btn) btn.disabled=true;
    box.innerHTML=`<div class="ga-card"><div class="llm-load">Rastreando prensa sobre este proyecto <span class="dots"><span></span><span></span><span></span></span></div></div>`;
    const anio=String(f.fecha_presentacion||f.legislatura||'').slice(0,4);
    let d; try{ d=await call({action:'contexto',id:f.id,tb:f.tabla,titulo:f.titulo,autor:f.autor_principal,anio,numero:f.numero_senado||f.numero_camara,resultado:f.resultado_txt}); }catch(e){ d={error:'fallo de red'}; }
    if(btn) btn.disabled=false;
    if(!d||d.error){ box.innerHTML=`<div class="ga-card"><div class="ga-none">No se pudo rastrear medios. <span style="color:var(--ink3)">${esc((d&&d.error)||'')}</span></div></div>`; return; }
    const cc=CTRL_COLOR[d.tuvo_controversia]||'var(--gray)';
    const op=(d.quien_se_opuso||[]).map(x=>`<span class="op-chip">${esc(x)}</span>`).join('');
    const fu=(d.fuentes||[]).slice(0,6).map(s=>`<a class="med-src" href="${esc(s.url)}" target="_blank" rel="noopener"><span class="ms-t">${esc(s.titulo||s.url)}</span><span class="ms-m">${esc(s.fuente||'')}${s.fecha?' · '+esc(s.fecha):''}</span></a>`).join('')||'<div class="cob-note">Sin fuentes.</div>';
    const imp=IMP_TXT[d.murio_por_impopularidad]||'';
    box.innerHTML=`<div class="ga-card">
      <div class="ga-tag">◈ Rastreo en medios · IA sobre resultados de búsqueda</div>
      <span class="ga-sent" style="color:${cc};border:1px solid ${cc}44;background:${cc}14">${CTRL_TXT[d.tuvo_controversia]||'—'}${d.nivel&&d.nivel!=='sin_senal'?' · '+esc(d.nivel):''}</span>
      ${d.resumen?`<div class="ga-t" style="margin-top:.6rem">${esc(d.resumen)}</div>`:''}
      ${op?`<div class="ga-h">Quién se opuso</div><div class="op-list">${op}</div>`:''}
      ${imp?`<div class="ga-h">Muerte por tiempo · lectura</div><div class="ga-t">${esc(imp)}</div>`:''}
      ${d.veredicto?`<div class="ga-t" style="margin-top:.5rem;color:var(--ink2)">${esc(d.veredicto)}</div>`:''}
      ${(d.fuentes&&d.fuentes.length)?`<div class="ga-h">Titulares</div><div class="med-srcs">${fu}</div>`:''}
      ${d.query?`<div class="cob-note" style="margin-top:.5rem">Búsqueda: ${esc(d.query)}</div>`:''}
    </div>`;
  }

  // fase 3: analiza una gaceta (ponencia) vía la Lambda → ponente/sentido/argumentos
  let _gacContexto='';
  const SENT_COLOR={favorable:'var(--green)',archivo:'var(--red)',mixto:'var(--amber)',desconocido:'var(--gray)'};
  async function analizarGaceta(key,tipo){
    const box=document.getElementById('gac-analisis'); if(!box) return;
    box.innerHTML=`<div class="ga-card"><div class="llm-load">Leyendo la gaceta ${esc(key.replace('-','/'))} y extrayendo su contenido <span class="dots"><span></span><span></span><span></span></span></div></div>`;
    let d; try{ d=await call({action:'gaceta',key,contexto:_gacContexto}); }catch(e){ d={error:'fallo de red'}; }
    if(!d || d.error){
      box.innerHTML=`<div class="ga-card"><div class="ga-none">Esta gaceta (${esc(key.replace('-','/'))}) aún no está procesada. En producción, Caudal la baja de la Imprenta bajo demanda y extrae su contenido. <br><span style="color:var(--ink3)">${esc((d&&d.error)||'')}</span></div></div>`;
      return;
    }
    const sc=SENT_COLOR[d.sentido]||'var(--gray)';
    const args=(d.argumentos||[]).map(a=>`<div class="ga-arg">${esc(a)}</div>`).join('');
    const doc=(d.tipo_documento||tipo||'documento').replace(/_/g,' ');
    const ap=d.aplazamiento||{}, vo=d.votacion||{};
    const votoColor=v=>/^\s*s[íi]|favor|aprob/i.test(v)?'var(--green)':/^\s*no|contra|nieg/i.test(v)?'var(--red)':'var(--gray)';
    const nominalHTML=(vo.nominal&&vo.nominal.length)
      ? `<div class="vt-list" style="margin-top:.5rem">${vo.nominal.map(n=>{const c=votoColor(n.voto||'');return `<div class="vt-row"><span class="emp-badge" style="color:${c};background:${c}14;border:1px solid ${c}44">${esc(n.voto||'—')}</span><span class="vt-m">${esc(n.nombre||'')}</span></div>`;}).join('')}</div>`
      : '';
    box.innerHTML=`<div class="ga-card">
      <div class="ga-tag">◈ ${esc(doc.charAt(0).toUpperCase()+doc.slice(1))} · leída por IA · Gaceta ${esc(key.replace('-','/'))}</div>
      ${(d.sentido&&d.sentido!=='desconocido')?`<div class="ga-h">Sentido</div>
      <span class="ga-sent" style="color:${sc};border:1px solid ${sc}44;background:${sc}14">${esc(d.sentido)}</span>
      ${d.sentido_detalle?`<div class="ga-t" style="margin-top:.5rem">${esc(d.sentido_detalle)}</div>`:''}`:''}
      ${(d.ponentes&&d.ponentes.length)?`<div class="ga-h">Ponentes que firman</div><div class="ga-t">${d.ponentes.map(esc).join(' · ')}</div>`:''}
      ${args?`<div class="ga-h">Argumentos</div>${args}`:''}
      ${d.en_contra?`<div class="ga-h">Oposición / ponencia de archivo</div><div class="ga-t">${esc(d.en_contra)}</div>`:''}
      ${ap.hubo?`<div class="ga-h">Aplazamiento</div><div class="ga-t">${ap.propuesto_por?`Propuesto por <b>${esc(ap.propuesto_por)}</b>. `:''}${esc(ap.detalle||'')}</div>`:''}
      ${vo.hubo?`<div class="ga-h">Votación${vo.motivo?' · '+esc(vo.motivo):''}</div>
        <div class="ga-t"><b style="color:var(--green)">${vo.favor==null?'—':vo.favor}</b> a favor · <b style="color:var(--red)">${vo.contra==null?'—':vo.contra}</b> en contra${vo.abstencion!=null?` · ${vo.abstencion} abstenciones`:''}</div>
        ${nominalHTML||'<div class="cob-note">El acta no trae el listado nominal por congresista.</div>'}`:''}
    </div>`;
  }
  addEventListener('keydown',e=>{ if(e.key==='Escape') cerrar(); });
  window.analizarGaceta=analizarGaceta;   // hook de debug (ver render de gaceta/acta)

  /* Lo que sale de este script. Dos destinatarios:
     · caudal-base.js llama initHome/loadStats/radLoad como hooks
       del router, con guarda de `typeof`.
     · los tres módulos de vistas leen de acá los helpers de formato y muro,
       los mapas de color y la ficha del modal — como identificador suelto,
       que resuelve contra `window`. (`STATS` va aparte, como global, porque
       loadStats lo reasigna.)
     Los hooks de las vistas que se fueron (regLoadStats, cliInit, bancLoad…)
     los publica ahora su propio archivo. */
  Object.assign(window, {
    initHome, loadStats, radLoad, uniSearch,
    esc, fmt, cortar, listaConMuro, muroLista, muroLectura, mailtoHref,
    shortTitle, infoIcon, pcolor, CONTACTO_MAIL,
    RES_COLOR, RES_TXT, EMP_COLOR, EMP_TXT, EMP_INFO, EMBUDO_INFO,
    TIP_COLOR, TIP_TXT, TIPO_DOC,
    funnel, segBar, comisionChart, mortandadChart, yearBars,
    empCards, sankey, bancadasHTML,
    modal, cerrar, abrirProyecto, abrirCongresista,
  });
})();
