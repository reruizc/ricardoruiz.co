/* caudal-pilares.js — los pilares que se consultan uno a uno
   ------------------------------------------------------------------
   Congreso (la búsqueda por tema, que es el pilar más viejo y por eso
   no lleva prefijo), Regulatorio, Ejecutivo, Medios, SUCOP y Gacetas.
   Cada una trae su estado, su landing, su búsqueda y su cableado; entre
   ellas casi no se hablan. Contratación salió de acá a
   caudal-contratacion.js (sep-2026) cuando ganó página propia, y lo que
   compartía con las demás (`empresaHint`, `fmtCOP`) bajó a
   caudal-comun.js.

   Fuera de este archivo: los helpers de formato y muro (`esc`, `fmt`,
   `cortar`, `listaConMuro`, los mapas de color) y la ficha del modal
   (`abrirProyecto`, `abrirCongresista`) siguen en el <script> inline de
   caudal.html, y la búsqueda universal de allá entra acá a llamar los
   `*Buscar`/`*Card`/`*Init` de cada pilar. Todo eso resuelve contra
   `window`, así que el orden de carga no importa: nada de esto corre
   antes de que los dos scripts estén evaluados.

   ⚠️ Al tocar este archivo hay que bumpear el ?v= del <script> que lo
   carga en caudal.html, o el navegador sirve la copia vieja. */
(function(){
  'use strict';

  /* ---------- pilar Regulatorio · sanciones ---------- */

  const REG={sector:'', q:'', tipoActo:'sancion'};
  const REG_SECS=[['','Todos'],['salud','Salud'],['contratacion','Contratación'],['financiero','Financiero'],['ambiental','Ambiental'],['transporte','Transporte'],['consumo','Consumo'],['juridico','Jurídico'],['control','Control fiscal']];
  /* tipo de acto (reencuadre jul-2026). El default es 'sancion' a propósito:
     abrir el pilar en "todo" diluiría la vista que hoy usa el cliente. */
  const REG_TIPOS=[['sancion','Sanciones'],['todo','Toda la actividad regulatoria'],
    ['apertura_investigacion','Investigaciones'],['archivo','Archivos'],
    ['contribucion_especial','Contribución especial'],['resolucion','Resoluciones'],['circular','Circulares']];
  /* [singular, plural] — explícito: la pluralización del español no se infiere
     con una regla de sufijo ("apertura de investigación" → "aperturas de…"). */
  const TIPO_ACTO_TXT={
    sancion:['sanción','sanciones'],
    apertura_investigacion:['apertura de investigación','aperturas de investigación'],
    archivo:['archivo','archivos y exoneraciones'],
    contribucion_especial:['acto de contribución especial','actos de contribución especial'],
    resolucion:['resolución','resoluciones'], circular:['circular','circulares'],
    otro:['acto administrativo','actos administrativos'],
    todo:['acto regulatorio','actos regulatorios']};
  /* rótulo del contador: solo dice "sanciones" cuando lo son de verdad. */
  function regNoun(n, tipo){
    const t=TIPO_ACTO_TXT[tipo]||TIPO_ACTO_TXT.otro;
    return n===1?t[0]:t[1];
  }
  let REG_STATS=null, _regInited=false, _regSeq=0;
  function sancCard(r){
    const mot=(r.motivo||'').replace(/\s+/g,' ').replace(/^[IVX]+\.\s*/,'').trim();
    const monto=r.monto?`<span class="sanc-monto">${fmtCOP(r.monto)}</span> · `:'';
    const tipo=r.tipo?`<span class="doc-badge">${esc(r.tipo)}</span>`:'';
    /* cuando el acto NO es sanción hay que decirlo en la card: si no, una
       contribución especial se lee como una multa. */
    const ta=r.tipo_acto||'sancion';
    const taBadge=ta==='sancion'?'':`<span class="doc-badge pal">${esc((TIPO_ACTO_TXT[ta]||TIPO_ACTO_TXT.otro)[0])}</span>`;
    const name=r.url
      ?`<a class="sanc-name" href="${esc(r.url)}" target="_blank" rel="noopener" style="color:inherit">${esc(r.sancionado)}</a>`
      :`<span class="sanc-name">${esc(r.sancionado)}</span>`;
    return `<div class="sanc">
      <div class="sanc-top">${name}<span class="sanc-fecha">${esc(r.fecha||'')}</span></div>
      ${mot?`<div class="sanc-motivo">${esc(mot)}</div>`:''}
      <div class="sanc-tags">${taBadge}<span class="doc-badge pal">${esc(r.fuente_nombre||r.fuente)}</span>${tipo}${monto}${r.resolucion?'Res. '+esc(r.resolucion):''}${r.url?` · <a href="${esc(r.url)}" target="_blank" rel="noopener" style="color:var(--ink3)">comunicado ↗</a>`:''}</div>
    </div>`;
  }
  function regRenderLanding(s){
    const el=document.getElementById('reg-landing'); if(!el||!s) return;
    const monto=(s.monto||{}).total_cop;
    const rango=s.rango_fechas&&s.rango_fechas[0]?`${s.rango_fechas[0].slice(0,4)}–${s.rango_fechas[1].slice(0,4)}`:'—';
    /* los KPI son de SANCIONES (lo que el pilar muestra por defecto). El
       universo de actos va como nota aparte, no mezclado en el total. */
    const otros=(s.total_actos||0)-(s.total||0);
    el.innerHTML=`
      <div class="land-h">Los actos del Estado en números · esquema común</div>
      <div class="kpis">
        <div class="kpi"><div class="n">${fmt(s.total)}</div><div class="l">Sanciones</div></div>
        <div class="kpi"><div class="n">${(s.por_fuente||[]).length}</div><div class="l">Fuentes</div></div>
        <div class="kpi"><div class="n" style="color:var(--amber)">${fmtCOP(monto)||'—'}</div><div class="l">Monto reportado</div></div>
        <div class="kpi"><div class="n">${rango}</div><div class="l">Periodo</div></div>
      </div>
      ${otros>0?`<div class="cob-note" style="margin:.2rem 0 1rem">Además de las sanciones, el pilar registra ${fmt(otros)} ${otros===1?'acto regulatorio':'actos regulatorios'} (investigaciones, archivos, contribuciones, resoluciones). <a href="#" id="reg-landing-todo" style="color:var(--teal)">Ver toda la actividad regulatoria →</a></div>`:''}
      <div class="reg-sectors-grid">
        ${(s.por_sector||[]).map(x=>`<div class="sec-card" data-sec="${esc(x.sector)}"><div class="n">${fmt(x.n)}</div><div class="l">${esc(x.sector_txt||x.sector)}</div></div>`).join('')}
      </div>
      <div class="panel wide"><h3>Sanciones más recientes</h3><div class="sanc-list">${(s.recientes||[]).map(sancCard).join('')}</div></div>`;
    el.querySelectorAll('.sec-card').forEach(c=>c.onclick=()=>{ REG.sector=c.dataset.sec; regSyncSectors(); regBuscar(); });
    const lt=document.getElementById('reg-landing-todo');
    if(lt) lt.onclick=e=>{ e.preventDefault(); REG.tipoActo='todo'; regSyncTipos(); regBuscar(); };
  }
  function regRenderResults(d){
    const el=document.getElementById('reg-results'); if(!el) return;
    el.style.display='block';
    const scope=[d.sector?esc((REG_SECS.find(s=>s[0]===d.sector)||[])[1]||d.sector):'', d.query?`«${esc(d.query)}»`:''].filter(Boolean).join(' · ');
    const ta=d.tipo_acto||'sancion';
    /* si el filtro por defecto dejó actos fuera, se dice cuántos y se ofrece
       el toggle — nunca "resultados que aparecen por magia". */
    const otros=(ta==='sancion'&&d.otros_actos>0)
      ? `<div class="cob-note" style="margin-bottom:1rem">Hay ${fmt(d.otros_actos)} ${d.otros_actos===1?'acto regulatorio más':'actos regulatorios más'} en este alcance (investigaciones, archivos, contribuciones). <a href="#" id="reg-ver-todo" style="color:var(--teal)">Ver toda la actividad regulatoria →</a></div>` : '';
    el.innerHTML=`
      <div class="r-titular" style="font-size:1.4rem">${fmt(d.n)} ${regNoun(d.n, ta)}</div>
      <div class="r-sub" style="margin-bottom:1rem">${scope||'todas las fuentes'}${d.con_monto?` · ${d.con_monto} con monto · <b>${fmtCOP(d.monto_total_cop)}</b> en total`:''}</div>
      ${otros}
      ${d.mostrados<d.n?`<div class="cob-note" style="margin-bottom:1rem">Mostrando ${d.mostrados} de ${fmt(d.n)}, los más recientes. Afina la búsqueda para ver menos.</div>`:''}
      ${listaConMuro(d.resultados, sancCard, 'acto', 'actos', `acceso · ${d.query||d.sector||'regulatorio'}`, 'Sin coincidencias. Prueba otra entidad o sector.')}`;
    const vt=document.getElementById('reg-ver-todo');
    if(vt) vt.onclick=e=>{ e.preventDefault(); REG.tipoActo='todo'; regSyncTipos(); regBuscar(); };
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function regBuscar(){
    const mine=++_regSeq;
    const el=document.getElementById('reg-results'), landing=document.getElementById('reg-landing');
    if(landing) landing.style.display='none';
    if(el){ el.style.display='block'; el.innerHTML=`<div class="llm-load" style="padding:2rem;justify-content:center">Buscando ${regNoun(2, REG.tipoActo)} <span class="dots"><span></span><span></span><span></span></span></div>`; }
    let d; try{ d=await call({action:'sanciones', query:REG.q, sector:REG.sector, tipo_acto:REG.tipoActo}); }
    catch(e){ if(mine===_regSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_regSeq) return;
    regRenderResults(d);
  }
  async function regLoadStats(){
    if(REG_STATS){ regRenderLanding(REG_STATS); return; }
    const el=document.getElementById('reg-landing');
    if(el) el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando el pilar regulatorio <span class="dots"><span></span><span></span><span></span></span></div>';
    try{ REG_STATS=await call({action:'sanciones'}); }catch(e){ REG_STATS=null; }
    if(REG_STATS) regRenderLanding(REG_STATS);
    else if(el) el.innerHTML='<div class="err">No se pudieron cargar las sanciones. Reintenta.</div>';
  }
  function regShowLanding(){ const r=document.getElementById('reg-results'); if(r) r.style.display='none'; const l=document.getElementById('reg-landing'); if(l) l.style.display='block'; }
  function regSyncSectors(){ document.querySelectorAll('#rsectors .chip').forEach(c=>c.classList.toggle('on',(c.dataset.sec||'')===REG.sector)); }
  function regSyncTipos(){ document.querySelectorAll('#rtipos .chip').forEach(c=>c.classList.toggle('on',(c.dataset.ta||'')===REG.tipoActo)); }
  /* el landing solo aplica al default (sanciones): con cualquier otro tipo hay
     que consultar, porque los agregados precalculados son de sanciones. */
  function regRefrescar(){
    if(!REG.q && !REG.sector && REG.tipoActo==='sancion') regShowLanding();
    else regBuscar();
  }
  function regInit(){
    if(_regInited) return; _regInited=true;
    const rq=document.getElementById('rq'), rgo=document.getElementById('rgo');
    const go=()=>{ REG.q=(rq&&rq.value||'').trim(); regRefrescar(); };
    if(rgo) rgo.onclick=go;
    if(rq) rq.addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    const cont=document.getElementById('rsectors');
    if(cont) REG_SECS.forEach(([sec,t])=>{ const c=document.createElement('span'); c.className='chip'+(sec===''?' on':''); c.dataset.sec=sec; c.textContent=t; c.onclick=()=>{ REG.sector=sec; regSyncSectors(); regRefrescar(); }; cont.appendChild(c); });
    const tc=document.getElementById('rtipos');
    if(tc) REG_TIPOS.forEach(([ta,t])=>{ const c=document.createElement('span'); c.className='chip'+(ta===REG.tipoActo?' on':''); c.dataset.ta=ta; c.textContent=t; c.onclick=()=>{ REG.tipoActo=ta; regSyncTipos(); regRefrescar(); }; tc.appendChild(c); });
    const rb=document.getElementById('regBack'); if(rb) rb.onclick=()=>showView('home');
  }
  /* ---------- pilar Ejecutivo Nacional · decretos y normativa ---------- */
  const EJE={tipo:'', q:''};
  const EJE_TIPOS=[['','Todas'],['DECRETOS','Decretos'],['RESOLUCIONES','Resoluciones'],['DIRECTIVAS','Directivas'],['CIRCULARES','Circulares'],['ACTOS LEGISLATIVOS','Actos legislativos'],['AGENDA REGULATORIA','Agenda regulatoria'],['LEYES','Leyes']];
  const EJE_TSING={'DECRETOS':'Decreto','LEYES':'Ley','RESOLUCIONES':'Resolución','DIRECTIVAS':'Directiva','CIRCULARES':'Circular','ACTOS LEGISLATIVOS':'Acto legislativo','AGENDA REGULATORIA':'Agenda regulatoria','RESOLUCIONES DE NOMBRAMIENTOS':'Nombramiento','CONPES':'CONPES','CONSTITUCIÓN POLÍTICA':'Constitución','DECRETO ÚNICO REGLAMENTARIO':'Decreto Único','CONCEPTOS':'Concepto','COMUNICADOS':'Comunicado','BOLETINES':'Boletín jurídico','NOTAS EXTERNAS':'Nota externa','ACUERDO CNSSS':'Acuerdo CNSSS','ACUERDO CRES':'Acuerdo CRES','SENTENCIA':'Sentencia'};
  let EJE_STATS=null, _ejeInited=false, _ejeSeq=0;
  function ejeSing(t){ return EJE_TSING[t]||(t?t.charAt(0)+t.slice(1).toLowerCase():'—'); }
  function ejeTitle(t){ return t?t.charAt(0)+t.slice(1).toLowerCase():'—'; }
  function ejeCard(r){
    const nombre=ejeSing(r.tipo)+(r.numero?(' '+r.numero):'')+(r.anio?(' de '+r.anio):'');
    const desc=(r.descripcion||'').replace(/\s+/g,' ').replace(/^["“]|["”]$/g,'').trim();
    const href=r.url?encodeURI(r.url):'';
    const name=href
      ?`<a class="sanc-name" href="${esc(href)}" target="_blank" rel="noopener" style="color:inherit">${esc(nombre)}</a>`
      :`<span class="sanc-name">${esc(nombre)}</span>`;
    return `<div class="sanc">
      <div class="sanc-top">${name}<span class="sanc-fecha">${esc(r.fecha||'')}</span></div>
      ${desc?`<div class="sanc-motivo">${esc(desc)}</div>`:''}
      <div class="sanc-tags"><span class="doc-badge pal">${esc(ejeSing(r.tipo))}</span>${r.entidad?`<span class="doc-badge">${esc(r.entidad)}</span>`:''}${r.legislativo?' · decreto legislativo':''}${href?` · <a href="${esc(href)}" target="_blank" rel="noopener" style="color:var(--ink3)">texto oficial ↗</a>`:ejePub(r)}</div>
    </div>`;
  }
  // Norma que Presidencia aún no sube a su registro mensual: se cita la edición
  // del Diario Oficial donde salió (su PDF es de sesión, no hay enlace estable).
  function ejePub(r){
    const p=r.publicacion; if(!p||!p.edicion) return '';
    return ` · <span style="color:var(--ink3)">Diario Oficial ${esc(p.edicion)} · ${esc(p.fecha||'')}${p.pagina?' · pág. '+esc(String(p.pagina)):''}</span>`;
  }
  function ejeRenderLanding(s){
    const el=document.getElementById('eje-landing'); if(!el||!s) return;
    const dec=((s.por_tipo||[]).find(x=>x.tipo==='DECRETOS')||{}).n||0;
    const rango=s.rango_fechas&&s.rango_fechas[0]?`${s.rango_fechas[0].slice(0,4)}–${s.rango_fechas[1].slice(0,4)}`:'—';
    const frec=(s.fuente||{}).frecuencia||'—';
    const cob=(s.cobertura||{}).hasta||'';
    el.innerHTML=`
      <div class="land-h">La normativa del Ejecutivo en números · Presidencia de la República</div>
      <div class="kpis">
        <div class="kpi"><div class="n">${fmt(dec)}</div><div class="l">Decretos</div></div>
        <div class="kpi"><div class="n">${fmt(s.total)}</div><div class="l">Normas en total</div></div>
        <div class="kpi"><div class="n">${rango}</div><div class="l">Periodo</div></div>
        <div class="kpi"><div class="n" style="color:var(--teal)">${esc(frec)}</div><div class="l">Actualización${cob?' · al '+esc(cob):''}</div></div>
      </div>
      <div class="reg-sectors-grid">
        ${(s.por_tipo||[]).filter(x=>x.n>=5).map(x=>`<div class="sec-card" data-tipo="${esc(x.tipo)}"><div class="n">${fmt(x.n)}</div><div class="l">${esc(ejeTitle(x.tipo))}</div></div>`).join('')}
      </div>
      <div class="panel wide"><h3>Lo último publicado</h3><div class="sanc-list">${(s.recientes||[]).map(ejeCard).join('')}</div></div>`;
    el.querySelectorAll('.sec-card').forEach(c=>c.onclick=()=>{ EJE.tipo=c.dataset.tipo; ejeSyncTipos(); ejeBuscar(); });
  }
  function ejeRenderResults(d){
    const el=document.getElementById('eje-results'); if(!el) return;
    el.style.display='block';
    const scope=[d.tipo?esc(ejeTitle(d.tipo)):'', d.query?`«${esc(d.query)}»`:''].filter(Boolean).join(' · ');
    el.innerHTML=`
      <div class="r-titular" style="font-size:1.4rem">${fmt(d.n)} ${d.n===1?'norma':'normas'}</div>
      <div class="r-sub" style="margin-bottom:1rem">${scope||'toda la normativa'}</div>
      ${d.mostrados<d.n?`<div class="cob-note" style="margin-bottom:1rem">Mostrando las ${d.mostrados} más recientes de ${fmt(d.n)}. Afina la búsqueda para ver menos.</div>`:''}
      ${listaConMuro(d.resultados, ejeCard, 'norma', 'normas', `acceso · ${d.query||d.tipo||'ejecutivo'}`, 'Sin coincidencias. Prueba otro término o tipo.')}`;
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function ejeBuscar(){
    const mine=++_ejeSeq;
    const el=document.getElementById('eje-results'), landing=document.getElementById('eje-landing');
    if(landing) landing.style.display='none';
    if(el){ el.style.display='block'; el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Buscando normativa <span class="dots"><span></span><span></span><span></span></span></div>'; }
    let d; try{ d=await call({action:'ejecutivo', query:EJE.q, tipo:EJE.tipo}); }
    catch(e){ if(mine===_ejeSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_ejeSeq) return;
    ejeRenderResults(d);
  }
  // Agendas 2027, por entidad. «Sin leer» nunca se pinta como cero normas.
  function ejeRenderAgendas(s){
    const el=document.getElementById('eje-landing'), ags=(s&&s.agendas)||[]; if(!el||!ags.length) return;
    const EST={publicada_sin_normas:'Publicada, sin normas',publicada_sin_leer:'Publicada, sin leer',en_formulacion:'En formulación',no_publicada:'No publicada',no_leida:'Sin leer'};
    const fila=a=>{ const n=a.estado==='publicada'?`${fmt(a.n_normas)} norma${a.n_normas===1?'':'s'}`:(EST[a.estado]||a.estado);
      return `<div class="sanc"><div class="sanc-top">${a.url?`<a class="sanc-name" href="${esc(encodeURI(a.url))}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${esc(a.entidad)}</a>`:`<span class="sanc-name">${esc(a.entidad)}</span>`}<span class="sanc-fecha">${esc(n)}</span></div>
      <div class="sanc-tags"><span class="doc-badge">${a.via==='sitio'?'Sitio de la entidad':'SUCOP'}</span>${a.consulta_fin?`<span class="doc-badge">En consulta hasta ${esc(a.consulta_fin)}</span>`:''}</div></div>`; };
    const ob=ags.filter(a=>a.obligada), otras=ags.filter(a=>!a.obligada), pub=ob.filter(a=>a.publicada).length;
    const c=s.agendas_cambios||{}, cambios=(c.entran||0)+(c.cambian_fecha||0)+(c.salen||0);
    el.insertAdjacentHTML('beforeend',`<div class="cli-sub" style="margin-top:1.6rem">Agendas regulatorias 2027</div>
      <div class="cob-note" style="margin:.4rem 0 .8rem">${pub} de las ${ob.length} entidades obligadas publicaron su agenda. ${cambios?`<b>${fmt(cambios)}</b> cambios desde la línea base del 1 de noviembre.`:'Sin cambios desde la línea base del 1 de noviembre.'}</div>
      ${ob.map(fila).join('')}<details style="margin-top:.6rem"><summary>Otras ${otras.length} entidades</summary>${otras.map(fila).join('')}</details>`);
  }
  async function ejeLoadStats(){
    if(EJE_STATS){ ejeRenderLanding(EJE_STATS); ejeRenderAgendas(EJE_STATS); return; }
    const el=document.getElementById('eje-landing');
    if(el) el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando el pilar ejecutivo <span class="dots"><span></span><span></span><span></span></span></div>';
    try{ EJE_STATS=await call({action:'ejecutivo'}); }catch(e){ EJE_STATS=null; }
    if(EJE_STATS){ ejeRenderLanding(EJE_STATS); ejeRenderAgendas(EJE_STATS); }
    else if(el) el.innerHTML='<div class="err">No se pudo cargar la normativa. Reintenta.</div>';
  }
  function ejeShowLanding(){ const r=document.getElementById('eje-results'); if(r) r.style.display='none'; const l=document.getElementById('eje-landing'); if(l) l.style.display='block'; }
  function ejeSyncTipos(){ document.querySelectorAll('#etipos .chip').forEach(c=>c.classList.toggle('on',(c.dataset.tipo||'')===EJE.tipo)); }
  function ejeInit(){
    if(_ejeInited) return; _ejeInited=true;
    const eq=document.getElementById('eq'), ego=document.getElementById('ego');
    const go=()=>{ EJE.q=(eq&&eq.value||'').trim(); if(!EJE.q&&!EJE.tipo) ejeShowLanding(); else ejeBuscar(); };
    if(ego) ego.onclick=go;
    if(eq) eq.addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    const cont=document.getElementById('etipos');
    if(cont) EJE_TIPOS.forEach(([tp,t])=>{ const c=document.createElement('span'); c.className='chip'+(tp===''?' on':''); c.dataset.tipo=tp; c.textContent=t; c.onclick=()=>{ EJE.tipo=tp; ejeSyncTipos(); if(!EJE.q&&!EJE.tipo) ejeShowLanding(); else ejeBuscar(); }; cont.appendChild(c); });
    const eb=document.getElementById('ejeBack'); if(eb) eb.onclick=()=>showView('home');
  }

  /* ---------- pilar Datos abiertos y contratación · SECOP II ----------
     Se mudó a caudal-contratacion.js (sep-2026), que tiene página propia
     (caudal-contratacion.html) y que caudal.html carga igual: la búsqueda
     universal de acá sigue necesitando `conCard`/`CON` para su pestaña de
     contratación. */

  /* ---------- pilar Medios · prensa nacional y regional ---------- */
  const MED={q:''};
  const MED_EJEMPLOS=['reforma tributaria','presupuesto general 2027','trámites empresariales','energía eléctrica','inteligencia artificial','transporte de carga'];
  let MED_STATS=null, _medInited=false, _medSeq=0;
  function medAlcanceBadge(a){ return a==='regional' ? '<span class="doc-badge pal">Regional</span>' : '<span class="doc-badge">Nacional</span>'; }
  /* ⚠️ La prensa del exterior se MARCA acá, no se filtra: en el pilar el
     usuario buscó lo que buscó, y una nota de Perú sobre su tema puede ser el
     contexto que necesita. Donde sí sale del camino es en el radar del cliente
     (Rosa de los Vientos), que promete el movimiento de SU sector en Colombia.
     Medido: 6,8% de los titulares de un sector son del exterior. */
  function medExteriorBadge(x){ return x ? '<span class="doc-badge pal" title="El titular habla de otro país y no menciona nada colombiano">Exterior</span>' : ''; }
  function medHeadCard(r){
    return `<div class="sanc">
      <div class="sanc-top"><a class="sanc-name" href="${esc(r.url)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${esc(r.titulo)}</a><span class="sanc-fecha">${esc(r.fecha||'')}</span></div>
      <div class="sanc-tags"><span class="doc-badge">${esc(r.medio)}</span>${medAlcanceBadge(r.alcance)}${medExteriorBadge(r.exterior)}</div>
    </div>`;
  }
  function medRenderLanding(s){
    const el=document.getElementById('med-landing'); if(!el||!s) return;
    const alc=Object.fromEntries((s.por_alcance||[]).map(x=>[x.alcance,x.n]));
    el.innerHTML=`
      <div class="land-h">Pulso de prensa política · últimos días</div>
      <div class="kpis">
        <div class="kpi"><div class="n">${fmt(s.n)}</div><div class="l">Titulares</div></div>
        <div class="kpi"><div class="n">${fmt(s.n_medios)}</div><div class="l">Medios distintos</div></div>
        <div class="kpi"><div class="n">${fmt(alc.nacional||0)}</div><div class="l">Nacional</div></div>
        <div class="kpi"><div class="n">${fmt(alc.regional||0)}</div><div class="l">Regional</div></div>
      </div>
      <div class="panel wide"><h3>Titulares recientes</h3><div class="sanc-list">${(s.resultados||[]).map(medHeadCard).join('')||'<div class="cob-note">Sin titulares en la ventana.</div>'}</div></div>
      <div class="cob-note" style="text-align:center;margin-top:1rem">Fuente: Google News (gl=CO) — cubre el ecosistema de prensa nacional y regional sin conectores por medio.</div>`;
  }
  function medRenderResults(d){
    const el=document.getElementById('med-results'); if(!el) return;
    el.style.display='block';
    const alc=Object.fromEntries((d.por_alcance||[]).map(x=>[x.alcance,x.n]));
    el.innerHTML=`
      <div class="r-titular" style="font-size:1.4rem">${d.n} ${d.n===1?'titular':'titulares'}</div>
      <div class="r-sub" style="margin-bottom:1rem">«${esc(d.query)}» · últimos ${d.dias} días · ${alc.nacional||0} nacional · ${alc.regional||0} regional</div>
      ${listaConMuro(d.resultados, medHeadCard, 'titular', 'titulares', `acceso · ${d.query||'prensa'}`, 'Sin cobertura de prensa reciente para este tema.')}`;
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function medBuscar(){
    const mine=++_medSeq;
    const el=document.getElementById('med-results'), landing=document.getElementById('med-landing');
    if(landing) landing.style.display='none';
    if(el){ el.style.display='block'; el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Rastreando prensa <span class="dots"><span></span><span></span><span></span></span></div>'; }
    let d; try{ d=await call({action:'medios', query:MED.q}); }
    catch(e){ if(mine===_medSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_medSeq) return;
    medRenderResults(d);
  }
  async function medLoadLanding(){
    if(MED_STATS){ medRenderLanding(MED_STATS); return; }
    const el=document.getElementById('med-landing');
    if(el) el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando el pulso de prensa <span class="dots"><span></span><span></span><span></span></span></div>';
    try{ MED_STATS=await call({action:'medios'}); }catch(e){ MED_STATS=null; }
    if(MED_STATS) medRenderLanding(MED_STATS);
    else if(el) el.innerHTML='<div class="err">No se pudo cargar la prensa. Reintenta.</div>';
  }
  function medShowLanding(){ const r=document.getElementById('med-results'); if(r) r.style.display='none'; const l=document.getElementById('med-landing'); if(l) l.style.display='block'; }
  function medInit(){
    if(_medInited) return; _medInited=true;
    const mq=document.getElementById('mq'), mgo=document.getElementById('mgo');
    const go=()=>{ MED.q=(mq&&mq.value||'').trim(); if(!MED.q) medShowLanding(); else medBuscar(); };
    if(mgo) mgo.onclick=go;
    if(mq) mq.addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    const mc=document.getElementById('mchips');
    if(mc) MED_EJEMPLOS.forEach(t=>{ const ch=document.createElement('span'); ch.className='chip'; ch.textContent=t; ch.onclick=()=>{ mq.value=t; MED.q=t; medBuscar(); }; mc.appendChild(ch); });
    const mb=document.getElementById('medBack'); if(mb) mb.onclick=()=>showView('home');
  }


  /* ---------- búsqueda ---------- */
  const EJEMPLOS=['reforma tributaria','presupuesto general 2027','trámites empresariales','energía eléctrica','salud y medicamentos','inteligencia artificial','datos personales','transporte de carga'];
  // Guardas de nodo ausente: al salir de caudal.html este archivo no puede dar
  // por hecho su DOM, y un getElementById en null se llevaría por delante el
  // resto del módulo sin dejar rastro (la lección de legislativo-base.js).
  const chips=document.getElementById('chips');
  if(chips) EJEMPLOS.forEach(t=>{const c=document.createElement('span'); c.className='chip'; c.textContent=t; c.onclick=()=>{q.value=t; buscar();}; chips.appendChild(c);});
  const q=document.getElementById('q'), results=document.getElementById('results');
  const go=document.getElementById('go'); if(go) go.onclick=buscar;
  if(q) q.addEventListener('keydown',e=>{if(e.key==='Enter') buscar();});
  const cq=document.getElementById('cq');
  const cbuscar=()=>{ const v=(cq&&cq.value||'').trim(); if(v) abrirCongresista(v); };
  const cgo=document.getElementById('cgo'); if(cgo) cgo.onclick=cbuscar;
  if(cq) cq.addEventListener('keydown',e=>{if(e.key==='Enter') cbuscar();});

  let _seq=0;
  // ④ estado del tema actual (para el switch de estadísticas sin re-consultar)
  let _statMode='titulo', _temaR=null, _temaQ=''; let _lecturaData=null; const _snipCache={};
  /* ④ El traductor marca → tema (`empresaHint`/`wireEmpresaHint`/`_ampliarEmp`)
     se mudó a caudal-comun.js: lo usan estos pilares Y la página propia de
     Contratación, que carga este archivo. */

  async function buscar(){
    const query=q.value.trim(); if(!query) return;
    const mine=++_seq;
    _statMode='titulo'; _temaR=null; _lecturaData=null; Object.keys(_snipCache).forEach(k=>delete _snipCache[k]);
    const landing=document.getElementById('landing'); if(landing) landing.style.display='none';
    results.style.display='block';
    results.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Consultando el histórico <span class="dots"><span></span><span></span><span></span></span></div>';
    results.scrollIntoView({behavior:'smooth',block:'start'});
    let data;
    try{ data=await call({action:'tema',query,lectura:false,ampliar_empresa:_ampliarEmp}); }
    catch(e){ if(mine===_seq) results.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_seq) return;
    const r=data.resumen;
    if(!r||!(r.intentos||[]).length){ results.innerHTML=`<div class="err">Sin resultados para «${esc(query)}». Prueba otra palabra (tributaria, energía eléctrica, datos personales…).</div>`; return; }
    _temaR=r; _temaQ=query;
    renderResumen(query,r);
    // Sin acceso ni se pide: la Lambda la degradaría igual (devuelve
    // `lectura_bloqueada` sin llamar al modelo), pero en su lugar va el muro y no
    // tiene sentido gastar la petición.
    if(ACCESO){
      // `tema` con lectura ya NO genera: prepara y devuelve la llave. Si la
      // lectura ya estaba hecha viene en la misma respuesta y no se sondea nada.
      call({action:'tema',query,lectura:true}).then(d2=>{
        if(mine!==_seq) return;
        if(d2 && d2.lectura){ _lecturaData=d2.lectura; renderLectura(d2.lectura); return; }
        if(d2 && d2.lectura_key) pedirLecturaTema(d2.lectura_key, mine);
        else lecturaTemaFallback();
      }).catch(()=>lecturaTemaFallback());
    }
  }

  /* ---------- lectura del tema: disparo + sondeo ----------
     Generar tarda 20-51 s (la varianza es del modelo) y el API Gateway corta a
     los 30: pedirla de una devolvía 503 al primero que buscaba un tema nuevo.
     Es el mismo patrón del radar del cliente. */
  const TEMA_LECT_POLL=3500, TEMA_LECT_MAX=120000;   // 120 s: cabe un re-disparo
  let _temaLectTimer=null;
  function lecturaTemaStop(){ if(_temaLectTimer){ clearTimeout(_temaLectTimer); _temaLectTimer=null; } }
  function lecturaTemaFallback(msg){
    const el=document.getElementById('lectura-body'); if(!el) return;
    el.innerHTML='<div class="cob-note">'+esc(msg||'No se pudo generar la lectura. Los datos de arriba están completos.')+'</div>';
  }
  function pedirLecturaTema(key, mine){
    lecturaTemaStop();
    const t0=Date.now(); let disparos=0;
    const listo=d=>{
      if(mine!==_seq || !d || d.estado!=='lista' || !d.lectura || d.lectura.error) return false;
      lecturaTemaStop(); _lecturaData=d.lectura; renderLectura(d.lectura); return true;
    };
    // 1 · disparo: arranca la generación. Puede morir en el gateway a los 30 s
    //     y no pasa nada — la Lambda termina y deja la lectura en el caché.
    //     Si la generación se CAE, el sondeo lo nota (`reintentar`) y vuelve a
    //     disparar: antes ese fallo dejaba girando el sondeo hasta rendirse.
    const disparar=()=>{
      disparos++;
      call({action:'tema-lectura',key}).then(d=>{
        if(mine!==_seq || listo(d)) return;
        if(d && d.estado==='sin_tema'){ lecturaTemaStop(); return lecturaTemaFallback('La lectura caducó. Vuelve a buscar el tema para regenerarla.'); }
      }).catch(()=>{});
    };
    disparar();
    // 2 · sondeo del caché en paralelo
    const tick=()=>{
      if(mine!==_seq) return lecturaTemaStop();
      if(Date.now()-t0>TEMA_LECT_MAX){ lecturaTemaStop(); return lecturaTemaFallback(); }
      if(Date.now()-t0>12000){
        const el=document.getElementById('lectura-body');
        if(el && !el.dataset.slow){ el.dataset.slow='1'; el.innerHTML='<div class="llm-load">La primera lectura de un tema tarda un poco más <span class="dots"><span></span><span></span><span></span></span></div>'; }
      }
      call({action:'tema-lectura',key,solo_cache:true})
        .then(d=>{
          if(listo(d)) return;
          if(lecturaSinServicio(d,t0)){ lecturaTemaStop(); return lecturaTemaFallback(LECTURA_NO_DISPONIBLE); }
          if(d && d.reintentar && disparos<3) disparar();   // nadie está generando: se cayó
          _temaLectTimer=setTimeout(tick,TEMA_LECT_POLL);
        })
        .catch(()=>{ if(mine===_seq) _temaLectTimer=setTimeout(tick,TEMA_LECT_POLL); });
    };
    _temaLectTimer=setTimeout(tick,TEMA_LECT_POLL);
  }

  async function profundizar(query,mine){
    const btn=document.getElementById('btn-profundizar');
    const casosEl=document.getElementById('lectura-casos');
    if(btn){ btn.disabled=true; btn.textContent='Leyendo ponencias y actas… puede tardar 20-40s'; }
    let d;
    try{ d=await call({action:'tema',query,lectura:true,profundo:true}); }
    catch(e){
      if(btn){ btn.disabled=false; btn.textContent='◈ Profundizar con evidencia de gacetas (lee ponencias/actas reales · más lento)'; }
      return;
    }
    if(mine!==_seq) return;
    // `tema` ya no genera en línea: si la lectura profunda no vino hecha, se
    // recoge con el mismo disparo+sondeo. Los casos se pintan cuando llegue.
    if(d.lectura){ _lecturaData=d.lectura; renderLectura(d.lectura); }
    else if(d.lectura_key){
      pedirLecturaTema(d.lectura_key, mine);
      if(btn) btn.remove();
      return;                     // los casos los trae la lectura al llegar
    }
    const casos=(d.lectura&&d.lectura.casos_evidencia)||[];
    if(casosEl){
      casosEl.innerHTML = casos.length
        ? `<div class="tag" style="margin-top:.8rem">◈ Casos con evidencia real de gaceta (${casos.length})</div>` +
          casos.map(c=>`<div class="blk"><div class="h">[${c.anio}] ${esc((c.titulo||'').slice(0,80))} — Gaceta ${esc(c.gaceta)}${c.tipo_doc?' · '+esc(c.tipo_doc.replace(/_/g,' ')):''}</div>
            <div class="t">${c.sentido?`Sentido: <b>${esc(c.sentido)}</b>. `:''}${esc(c.sentido_detalle||'')}${c.en_contra?` — Oposición/archivo: ${esc(c.en_contra)}`:''}</div></div>`).join('')
        : `<div class="cob-note" style="margin-top:.6rem">Ninguno de los proyectos más relevantes de este tema tiene su gaceta digitalizada todavía — la cosecha de texto prioriza lo más reciente y sigue en curso. Reintenta en un rato.</div>`;
    }
    if(btn) btn.remove();
  }

  function fillSnip(key,s){
    const el=results.querySelector(`#texto-list .snip[data-key="${key}"]`); if(!el) return;
    if(s&&s.snippet){
      let h=esc(s.snippet);
      if(s.match){ const m=esc(s.match); if(m) h=h.split(m).join('<b class="snip-hi">'+m+'</b>'); }
      el.innerHTML=h;
    } else { el.innerHTML='<span class="snip-none">fragmento no disponible (gaceta aún no cosechada)</span>'; }
  }
  // ④ trae los fragmentos del cuerpo de gaceta para los match ◈ "en el texto".
  // Cachea en _snipCache → el switch de estadísticas re-renderiza sin re-pedir.
  async function loadSnippets(query, txtInt){
    const rows=(txtInt||[]).slice(0,50);   // cap: 50 fragmentos por búsqueda
    if(!rows.length) return;
    const missing=[];
    rows.forEach(it=>{ const key=(it.tb||'pdly')+':'+it.id; if(_snipCache[key]!==undefined) fillSnip(key,_snipCache[key]); else missing.push(it); });
    if(!missing.length) return;
    const ids=missing.map(it=>({id:it.id, tb:it.tb||'pdly'}));
    let d; try{ d=await call({action:'snippets', query, ids, max:50}); }catch(e){ return; }
    (d.snippets||[]).forEach(s=>{ const key=(s.tb||'pdly')+':'+s.id; _snipCache[key]=s; fillSnip(key,s); });
    missing.forEach(it=>{ const key=(it.tb||'pdly')+':'+it.id; if(_snipCache[key]===undefined){ _snipCache[key]=null; fillSnip(key,null); } });
  }

  function renderResumen(query,r){
    const intentos=r.intentos||[];
    // ④ split: la palabra en el TÍTULO (radicado o alias) vs solo en el CUERPO de
    // la gaceta (◈). Los de texto van en su propia sección, cada uno con el fragmento.
    const titInt=intentos.filter(it=>!it.match_texto);
    const txtInt=intentos.filter(it=>it.match_texto);
    // ④ switch de estadísticas: por DEFECTO solo título (los proyectos reales del
    // tema); 'todos' incluye los que solo lo mencionan en el texto (con su ruido de
    // citas/boletines). Si no hay ninguno con la palabra en el título, cae a 'todos'.
    const mode=(_statMode==='titulo' && titInt.length===0)?'todos':_statMode;
    const S=(mode==='todos')?(r.stats_todos||r):r;
    const chartInt=(mode==='todos')?intentos:titInt;
    const cob=S.cobertura_partido||{con:0,sin:0}; const cobTot=cob.con+cob.sin;
    const emb=S.embudo||{};
    const bmax=(S.bancadas&&S.bancadas[0]&&S.bancadas[0][1])||1;
    const banc=(S.bancadas||[]).map(([p,n])=>{
      const c=pcolor(p);
      return `<div class="banc-row"><span class="banc-dot" style="background:${c}"></span><span class="banc-name" title="${esc(p)}">${esc(p)}</span><span class="banc-bar"><span style="width:${100*n/bmax}%;background:${c}"></span></span><span class="banc-n">${n}</span></div>`;
    }).join('');
    const tlRow=(it,inTexto)=>{
      const rc=RES_COLOR[it.resultado]||'var(--gray)';
      const key=(it.tb||'pdly')+':'+it.id;
      return `<div class="tl-item${it.resultado==='EN_TRAMITE'?' tl-live':''}" data-id="${it.id}" data-tb="${it.tb||'pdly'}" data-emp="${it.empuje||''}" data-tip="${it.tipologia||''}" data-mc="${it.mc!=null?it.mc:''}" data-nw="${it.nw!=null?it.nw:''}">
        <span class="tl-year">${it.anio||'—'}</span>
        <div class="tl-body">
          <div class="tl-titulo" title="${esc(it.titulo)}">${esc(shortTitle(it.titulo).slice(0,110))}</div>
          ${inTexto?`<div class="snip" data-key="${key}"><span class="snip-load">buscando el fragmento…</span></div>`:''}
          <div class="tl-tags">
            <span class="doc-badge ${it.tb==='pal'?'pal':''}">${TIPO_DOC[it.tb||'pdly']}</span>
            <span class="tl-res" style="color:${rc};border:1px solid ${rc}33;background:${rc}14">${RES_TXT[it.resultado]||'—'}</span>
            ${(typeof camarasBadge==='function')?camarasBadge(it):''}
            ${it.empuje?`<span class="emp-badge" style="color:${EMP_COLOR[it.empuje]};background:${EMP_COLOR[it.empuje]}14;border:1px solid ${EMP_COLOR[it.empuje]}44" title="${it.empuje==='vitrina'?'Re-radicado sin superar el 1er debate':''}">${EMP_TXT[it.empuje]||''}${it.veces_presentado>1?' '+it.veces_presentado+'×':''}</span>`:''}
            ${it.tipologia&&it.tipologia!=='ordinaria'?`<span class="emp-badge" style="color:${TIP_COLOR[it.tipologia]};background:${TIP_COLOR[it.tipologia]}14;border:1px solid ${TIP_COLOR[it.tipologia]}44">${TIP_TXT[it.tipologia]||''}</span>`:''}
          </div>
        </div>
      </div>`;
    };
    // La línea de intentos es el corazón del pilar: 10 completos para el
    // visitante y el resto detrás del muro, con el conteo real.
    const cT=cortar(titInt), cX=cortar(txtInt);
    const tl=cT.ver.map(it=>tlRow(it,false)).join('')
      + muroLista(cT.fuera, it=>tlRow(it,false), 'proyecto', 'proyectos', `acceso · ${query}`);
    const txtList=cX.ver.map(it=>tlRow(it,true)).join('')
      + muroLista(cX.fuera, it=>tlRow(it,true), 'proyecto', 'proyectos', `acceso · ${query}`);

    // desglose de empuje para la tira de intención (orden fijo)
    const empD=S.empuje||{};
    const empChips=['exitoso','empujado','vitrina','un_debate','sin_traccion']
      .filter(k=>empD[k]).map(k=>`<span class="ichip ichip-f" data-f="emp:${k}"><span class="emp-badge" style="color:${EMP_COLOR[k]};background:${EMP_COLOR[k]}14;border:1px solid ${EMP_COLOR[k]}44">${EMP_TXT[k]}</span><b>${empD[k]}</b></span>`).join('');
    const mortHTML=mortandadChart(STATS&&STATS.mortandad_por_anio_cuatrienio);
    const nAll=(r.n_titulo||0)+(r.n_texto||0);
    // ④ el switch solo tiene sentido si hay match de texto (si no, título==todos)
    const swSwitch=txtInt.length?`<div class="stat-switch">Estadísticas de: <button class="ss-btn${mode==='titulo'?' on':''}" data-m="titulo">solo el título · ${r.n_titulo}</button><button class="ss-btn${mode==='todos'?' on':''}" data-m="todos">título + contenido · ${nAll}</button></div>`:'';

    results.innerHTML=`
      <div class="r-sub">Tema: <b>${esc(query)}</b> · ${S.n_intentos} ${S.n_intentos===1?'proyecto':'proyectos'}${mode==='titulo'?' con la palabra en el título':' (título + contenido)'} · ${S.periodo?S.periodo[0]+'–'+S.periodo[1]:''}</div>
      <div class="r-titular" id="r-titular">${S.n_intentos} ${S.n_intentos===1?'proyecto':'proyectos'} · ${S.n_leyes} ${S.n_leyes===1?'ley':'leyes'} · ${S.pct_exito}% de éxito</div>
      ${swSwitch}
      ${r.flexible?`<div class="broaden" id="flex-hint"><b>Búsqueda flexible</b> · pocas coincidencias con todas tus palabras (<b>${r.flexible.n_estricto}</b>). Mostrando los <b>${r.flexible.n_total}</b> del término más específico: «<b>${esc((r.flexible.anchor||[]).join(', '))}</b>». <span class="bd-link" id="flex-toggle" data-mode="all">ver solo las exactas →</span></div>`:''}
      ${empresaHint(r.empresas,'emp-hint')}
      ${r.sinonimos?`<div class="broaden" id="syn-hint"><b>Búsqueda por tema</b> · el Congreso titula esto de varias formas, así que se incluyen: ${r.sinonimos.incluye.map(esc).join(' · ')}.</div>`:''}
      ${(r.expansion&&r.expansion.terminos&&r.expansion.terminos.length)?`<div class="broaden" id="exp-hint"><b>Búsqueda ampliada</b> · los títulos del Congreso rara vez usan tus palabras, así que también se buscó por: ${r.expansion.terminos.map(esc).join(' · ')}.</div>`:''}

      <div class="kpis">
        <div class="kpi"><div class="n">${S.n_intentos}</div><div class="l">${mode==='titulo'?'Proyectos':'Proyectos + menciones'}</div></div>
        <div class="kpi ley"><div class="n">${S.n_leyes}</div><div class="l">Convertidos en ley</div></div>
        <div class="kpi"><div class="n">${S.n_caidos}</div><div class="l">Caídos</div></div>
        <div class="kpi time"><div class="n">${S.n_muerte_por_tiempo}</div><div class="l">Muertos por tiempo</div></div>
      </div>

      <h3 class="sec-graf">Qué tan en serio iba cada proyecto <small>toca una categoría para filtrar la línea de intentos de abajo</small></h3>
      ${empCards(empD, S.n_intentos, S.n_honores?`<button type="button" class="ichip-f emp-card honores" data-f="tip:honores" style="--c:var(--amber)"><b class="n">${S.n_honores}</b><span class="t">Honores</span><span class="d">Rinde homenaje o celebra una fecha; no cambia una regla.</span></button>`:'')}

      ${ACCESO?`<div class="lectura">
        <div class="tag">◈ Lectura del analista · IA sobre datos oficiales</div>
        <div id="lectura-body"><div class="llm-load">Generando lectura <span class="dots"><span></span><span></span><span></span></span></div></div>
        <button id="btn-profundizar" class="btn-medios" style="margin-top:.6rem">◈ Profundizar con evidencia de gacetas (lee ponencias/actas reales · más lento)</button>
        <div id="lectura-casos"></div>
      </div>`:muroLectura(`acceso · ${query}`)}

      <div class="panel wide graf" style="margin-bottom:1.2rem"><h3>El recorrido del trámite · dónde se queda cada proyecto</h3>${sankey(emb)}</div>

      <div class="charts">
        <div class="panel"><h3>Intentos presentados por año</h3>${yearBars(chartInt)}</div>
        <div class="panel"><h3>Composición del tema</h3>
          <div class="seg-sub">Tipo de proyecto</div>${segBar(S.tipologia,TIP_COLOR,TIP_TXT)}
          <div class="seg-sub">Empuje</div>${segBar(S.empuje,EMP_COLOR,EMP_TXT)}</div>
        <div class="panel"><h3>Éxito por comisión</h3>${comisionChart(chartInt)}</div>
        <div class="panel"><h3>Mortandad por año de cuatrienio</h3><div id="mort-box">${mortHTML}</div></div>
      </div>

      <div class="panel wide graf" style="margin-bottom:1.2rem"><h3>Bancadas que lo impulsan</h3>${bancadasHTML(S.bancadas)||'<div class="cob-note">Sin datos de partido.</div>'}
        <div class="cob-note">Proyectos por partido del autor. Partido identificado en ${cob.con} de ${cobTot} intentos (congresistas de 2014 a 2026).</div></div>

      ${titInt.length?`<div class="panel"><h3 id="tl-head">${titInt.length} con «${esc(query)}» en el título · click para la ficha</h3><div class="tl tl-scroll" id="tl-timeline">${tl}</div></div>`:''}

      ${txtInt.length?`<div class="panel" style="margin-top:1.2rem"><h3>Además, ${txtInt.length} lo mencionan «${esc(query)}» dentro del texto de su ponencia o acta</h3>
        <div class="cob-note">No lo llevan en el título — el fragmento te deja ver si el proyecto te sirve. Ojo: una gaceta es un boletín con varias ponencias, así que a veces el proyecto trata de otra cosa y solo comparte el documento.</div>
        <div class="tl tl-scroll" id="texto-list" style="max-height:460px">${txtList}</div></div>`:''}
    `;
    requestAnimationFrame(()=>{
      results.querySelectorAll('.f2-bar').forEach(s=>s.style.width=s.dataset.w+'%');
      results.querySelectorAll('.cx-bar>span, .banc2-bar>span').forEach(s=>s.style.width=s.dataset.w+'%');
      results.querySelectorAll('.yb-bar').forEach(s=>s.style.height=s.dataset.h+'%');
      results.querySelectorAll('.mort-bar').forEach(s=>s.style.height=s.dataset.h+'%');
    });
    loadStats();   // por si aún no cargó (llena #mort-box cuando resuelva)
    // ojo: los filtros/toggle operan SOLO sobre el timeline de título (no la sección de texto)
    const tlItems=[...results.querySelectorAll('#tl-timeline .tl-item')];
    tlItems.forEach(el=>el.onclick=()=>abrirProyecto(el.dataset.id,el.dataset.tb));
    results.querySelectorAll('#texto-list .tl-item').forEach(el=>el.onclick=()=>abrirProyecto(el.dataset.id,el.dataset.tb));
    loadSnippets(query, txtInt);   // ④ trae los fragmentos del cuerpo de gaceta (lazy)
    // ④ switch de estadísticas (solo título ↔ título+contenido): re-renderiza con
    // el otro set SIN re-consultar (lectura y snippets salen de caché).
    results.querySelectorAll('.ss-btn').forEach(b=>b.onclick=()=>{ if(b.dataset.m===_statMode) return; _statMode=b.dataset.m; renderResumen(_temaQ, _temaR); });
    // btn profundizar cableado aquí (no en buscar) para que el switch lo re-cablee
    const bp=document.getElementById('btn-profundizar'); if(bp) bp.onclick=()=>profundizar(query,_seq);
    // lectura ya cargada (pre-fetch previo o re-render por el switch) → píntala directo
    if(_lecturaData) renderLectura(_lecturaData);
    // filtro clickeable: clasifica los intentos por empuje/tipología
    const tlHead=document.getElementById('tl-head');
    results.querySelectorAll('.ichip-f').forEach(ch=>ch.onclick=()=>{
      results.querySelectorAll('.ichip-f').forEach(x=>x.classList.remove('on'));
      ch.classList.add('on');
      const f=ch.dataset.f; let shown=0;
      tlItems.forEach(it=>{
        let ok=(f==='all');
        if(!ok){ const p=f.split(':'); ok=(p[0]==='emp'?it.dataset.emp===p[1]:it.dataset.tip===p[1]); }
        it.style.display=ok?'':'none'; if(ok) shown++;
      });
      if(tlHead) tlHead.textContent=`${shown} intento(s)${f==='all'?'':' filtrados'} · click para la ficha`;
    });
    // ④ ampliar/reducir el vocabulario de la empresa re-consulta (el núcleo y el
    // contexto son consultas distintas al motor, no un filtro del cliente).
    wireEmpresaHint('emp-hint', buscar);
    // ③ toggle búsqueda flexible: alterna entre TODAS (relajado) y solo las que
    // coinciden con todas las palabras (mc===nw), filtrando el timeline in situ.
    const flexTgl=document.getElementById('flex-toggle');
    if(flexTgl) flexTgl.onclick=()=>{
      const showAll=flexTgl.dataset.mode==='exact';   // si estaba en 'exact' → volver a todas
      let shown=0;
      tlItems.forEach(el=>{
        const mc=el.dataset.mc, nw=el.dataset.nw;
        const exact=(mc!=='' && nw!=='' && mc===nw);
        const ok=showAll||exact;
        el.style.display=ok?'':'none'; if(ok) shown++;
      });
      flexTgl.dataset.mode=showAll?'all':'exact';
      flexTgl.textContent=showAll?'ver solo las exactas →':'ver todas →';
      if(tlHead) tlHead.textContent=`${shown} intento(s)${showAll?'':' · solo exactas'} · click para la ficha`;
      results.querySelectorAll('.ichip-f').forEach(x=>x.classList.toggle('on', x.dataset.f==='all'));
    };
  }

  function renderLectura(l){
    const body=document.getElementById('lectura-body'); if(!body) return;
    const tit=document.getElementById('r-titular');
    if(l.titular && tit) tit.textContent=l.titular;
    const blk=(h,t)=>t?`<div class="blk"><div class="h">${h}</div><div class="t">${esc(t)}</div></div>`:'';
    body.innerHTML=blk('Hallazgo',l.hallazgo)+blk('Por qué se caen',l.por_que_caen)+blk('Quién lo propone',l.quien_propone)+blk('Veredicto',l.veredicto)
      || '<div class="cob-note">Sin lectura disponible.</div>';
  }

  /* ---------- pilar SUCOP · borradores en consulta pública ----------
     Lo que separa a este pilar de los otros seis: su dato VENCE. Toda la UI de
     acá abajo existe para que el cliente no confunda las dos cosas — lo que
     todavía puede comentar (y cuánto le queda) contra lo que ya es archivo. */
  const SUC={estado:'abiertas', q:''};
  const SUC_ESTADOS=[['abiertas','Se puede comentar'],['cierra_pronto','Cierran en ≤7 días'],
                     ['cerrada','Ya cerradas'],['planeacion','Anunciadas, sin fecha'],['','Todas']];
  const SUC_EJEMPLOS=['minería','salud','datos personales','transporte','educación'];
  let SUC_STATS=null, _sucInited=false, _sucSeq=0;
  /* La cuenta regresiva en palabras. Es el corazón del pilar: "cierra hoy" y
     "cerró hace 3 meses" no pueden verse igual. */
  function sucPlazo(r){
    const d=r.dias_restantes, ec=r.estado_consulta;
    if(ec==='cierra_pronto'||ec==='abierta'){
      if(d===0) return ['urge','Cierra hoy'];
      if(d===1) return ['urge','Cierra mañana'];
      return [ec==='cierra_pronto'?'urge':'viva', `Quedan ${d} días`];
    }
    if(ec==='por_abrir') return ['viva', 'Aún no abre'];
    if(ec==='cerrada'){
      const dd=(d==null)?null:Math.abs(d);
      return ['venc', dd==null?'Cerrada':(dd===0?'Cerró hoy':`Cerró hace ${dd} ${dd===1?'día':'días'}`)];
    }
    if(ec==='planeacion') return ['venc','Anunciada, sin fecha'];
    if(ec==='cancelada')  return ['venc','Cancelada'];
    return ['venc','Sin ventana publicada'];
  }
  function sucCard(r){
    const [cls,txt]=sucPlazo(r);
    const viva=(r.estado_consulta==='cierra_pronto'||r.estado_consulta==='abierta');
    // shortTitle quita el «Por medio de la cual se…» — sin eso, un título legal
    // completo ocupa dos líneas subrayadas y entierra de qué trata el borrador,
    // que es lo único que el cliente está leyendo en esta lista.
    const tit=shortTitle((r.titulo||'—').replace(/^["“]|["”]$/g,''))||'—';
    const obj=(r.objeto||'').replace(/\s+/g,' ').trim();
    const href=r.url?encodeURI(r.url):'';
    const name=href
      ?`<a class="sanc-name" href="${esc(href)}" target="_blank" rel="noopener" style="color:inherit">${esc(tit)}</a>`
      :`<span class="sanc-name">${esc(tit)}</span>`;
    // la ventana en crudo, para que el plazo sea auditable y no una afirmación
    const vent=(r.fecha_inicio||r.fecha_fin)?`${esc(r.fecha_inicio||'—')} → ${esc(r.fecha_fin||'—')}`:'';
    return `<div class="sanc${cls==='urge'?' suc-urg':''}">
      <div class="sanc-top">${name}<span class="doc-badge ${cls}">${esc(txt)}</span></div>
      ${obj?`<div class="sanc-motivo">${esc(obj.length>320?obj.slice(0,317)+'…':obj)}</div>`:''}
      <div class="sanc-tags">
        <span class="doc-badge${viva?' pal':''}">${esc(r.entidad||'—')}</span>
        ${r.tipo_norma&&r.tipo_norma!=='No especificado'?`<span class="doc-badge">${esc(r.tipo_norma)}</span>`:''}
        ${r.tipo==='agenda'?'<span class="doc-badge">Agenda regulatoria</span>':''}
        ${r.fuera_de_sucop?'<span class="doc-badge" title="La entidad lo publica en su propio sitio y no en SUCOP">Sitio de la entidad · fuera de SUCOP</span>':''}
        ${vent?`<span class="sanc-fecha">${vent}</span>`:''}
        ${r.comentarios?` · ${fmt(r.comentarios)} comentario${r.comentarios===1?'':'s'}`:''}
        ${href?` · <a href="${esc(href)}" target="_blank" rel="noopener" style="color:var(--ink3)">ficha oficial ↗</a>`:''}
        ${r.comentarios_a&&viva?` · comentarios a <b>${esc(r.comentarios_a)}</b>`:''}
      </div>
    </div>`;
  }
  function sucRenderLanding(s){
    const el=document.getElementById('suc-landing'); if(!el||!s) return;
    const v=s.ventana||{};
    const rango=s.rango_fechas&&s.rango_fechas[0]?`${s.rango_fechas[0].slice(0,4)}–${s.rango_fechas[1].slice(0,4)}`:'—';
    const ab=(s.abiertos||[]);
    const urg=ab.filter(r=>r.estado_consulta==='cierra_pronto');
    el.innerHTML=`
      <div class="land-h">Lo que todavía se puede comentar · consultado hoy, ${esc(s.hoy||'')}</div>
      <div class="kpis">
        <div class="kpi"><div class="n" style="color:var(--green)">${fmt(v.abiertas||0)}</div><div class="l">Abiertas ahora</div></div>
        <div class="kpi"><div class="n" style="color:var(--red)">${fmt(v.cierran_en_7_dias||0)}</div><div class="l">Cierran en ≤7 días</div></div>
        <div class="kpi"><div class="n">${fmt(s.total||0)}</div><div class="l">Procesos en total</div></div>
        <div class="kpi"><div class="n">${rango}</div><div class="l">Periodo</div></div>
      </div>
      <div class="cob-note" style="margin-bottom:1.4rem">
        El plazo se calcula contra la fecha de <b>hoy</b>, no contra la de la
        cosecha: ${esc(v.cerradas!=null?fmt(v.cerradas):'—')} procesos ya vencieron y
        ${fmt(v.en_planeacion||0)} están anunciados sin fecha. Último barrido de la
        fuente: ${esc(s.cosechado_a||'—')}.
      </div>
      ${ab.length?`<div class="panel wide"><h3>Ventana abierta${urg.length?` · ${urg.length} cierra${urg.length===1?'':'n'} esta semana`:''}</h3>
        <div class="sanc-list">${ab.map(sucCard).join('')}</div></div>`:
        `<div class="panel wide"><h3>Ventana abierta</h3><div class="cob-note">Hoy no hay ninguna consulta pública abierta. Vuelve mañana: la fuente se mueve todos los días hábiles.</div></div>`}
      <div class="reg-sectors-grid">
        ${(s.por_entidad||[]).slice(0,12).map(x=>`<div class="sec-card" data-ent="${esc(x.entidad)}"><div class="n">${fmt(x.n)}</div><div class="l">${esc(x.entidad)}</div></div>`).join('')}
      </div>
      <div class="panel wide"><h3>Lo último publicado</h3><div class="sanc-list">${(s.recientes||[]).map(sucCard).join('')}</div></div>`;
    el.querySelectorAll('.sec-card').forEach(c=>c.onclick=()=>{
      SUC.estado=''; SUC.q=''; const i=document.getElementById('sq'); if(i) i.value='';
      sucSyncEstados(); sucBuscar({entidad:c.dataset.ent});
    });
  }
  function sucRenderResults(d){
    const el=document.getElementById('suc-results'); if(!el) return;
    el.style.display='block';
    const et=(SUC_ESTADOS.find(([k])=>k===(d.estado||''))||['','Todas'])[1];
    const scope=[d.entidad?esc(d.entidad):'', d.query?`«${esc(d.query)}»`:'', esc(et)].filter(Boolean).join(' · ');
    const v=d.ventana||{};
    const emp=(d.empresas||[]).length?`<div class="cob-note" style="margin-bottom:1rem">
        <b>${esc(d.empresas.map(e=>e.nombre).join(', '))}</b> es una empresa del diccionario: el
        Estado no regula marcas sino actividades, así que se buscó por su tema —
        ${esc(d.empresas.flatMap(e=>e.nucleo||[]).join(' · ')||'—')} — además del nombre literal.
      </div>`:'';
    el.innerHTML=`
      <div class="r-titular" style="font-size:1.4rem">${fmt(d.n)} ${d.n===1?'proceso':'procesos'}</div>
      <div class="r-sub" style="margin-bottom:1rem">${scope||'todos los procesos'}${
        v.abiertas?` · <b style="color:var(--green)">${fmt(v.abiertas)} todavía se puede${v.abiertas===1?'':'n'} comentar</b>`:
        ' · ninguno con la ventana abierta'}</div>
      ${emp}
      ${d.mostrados<d.n?`<div class="cob-note" style="margin-bottom:1rem">Mostrando ${d.mostrados} de ${fmt(d.n)} — primero lo que cierra antes. Afina la búsqueda para ver menos.</div>`:''}
      ${listaConMuro(d.resultados, sucCard, 'borrador', 'borradores', `acceso · ${d.query||'consulta pública'}`, 'Sin coincidencias. Prueba otro término o cambia el estado.')}`;
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function sucBuscar(extra){
    const mine=++_sucSeq;
    const el=document.getElementById('suc-results'), landing=document.getElementById('suc-landing');
    if(landing) landing.style.display='none';
    if(el){ el.style.display='block'; el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Buscando borradores <span class="dots"><span></span><span></span><span></span></span></div>'; }
    let d; try{ d=await call(Object.assign({action:'sucop', query:SUC.q, estado:SUC.estado}, extra||{})); }
    catch(e){ if(mine===_sucSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_sucSeq) return;
    sucRenderResults(d);
  }
  async function sucLoadStats(){
    // el landing NO se cachea entre visitas como los otros pilares: su número
    // principal es una cuenta regresiva, y servirla de memoria la envejecería
    // dentro de la misma sesión.
    const el=document.getElementById('suc-landing');
    if(el&&!SUC_STATS) el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando las consultas abiertas <span class="dots"><span></span><span></span><span></span></span></div>';
    try{ SUC_STATS=await call({action:'sucop'}); }catch(e){ /* deja lo anterior */ }
    if(SUC_STATS) sucRenderLanding(SUC_STATS);
    else if(el) el.innerHTML='<div class="err">No se pudieron cargar las consultas. Reintenta.</div>';
  }
  function sucShowLanding(){ const r=document.getElementById('suc-results'); if(r) r.style.display='none'; const l=document.getElementById('suc-landing'); if(l) l.style.display='block'; }
  function sucSyncEstados(){ document.querySelectorAll('#sestados .chip').forEach(c=>c.classList.toggle('on',(c.dataset.est||'')===SUC.estado)); }
  function sucInit(){
    if(_sucInited) return; _sucInited=true;
    const sq=document.getElementById('sq'), sgo=document.getElementById('sgo');
    const go=()=>{ SUC.q=(sq&&sq.value||'').trim(); if(!SUC.q&&SUC.estado==='abiertas') sucShowLanding(); else sucBuscar(); };
    if(sgo) sgo.onclick=go;
    if(sq) sq.addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    const cont=document.getElementById('sestados');
    if(cont) SUC_ESTADOS.forEach(([k,t])=>{ const c=document.createElement('span'); c.className='chip'+(k===SUC.estado?' on':''); c.dataset.est=k; c.textContent=t; c.onclick=()=>{ SUC.estado=k; sucSyncEstados(); if(!SUC.q&&k==='abiertas') sucShowLanding(); else sucBuscar(); }; cont.appendChild(c); });
    const sb=document.getElementById('sucBack'); if(sb) sb.onclick=()=>showView('home');
  }


  /* ---------- pilar Gacetas · Gaceta del Congreso ----------
     Índice de las 32k gacetas (metadata/gacetas.json) cruzado con el dataset:
     qué proyecto cita cada una y como qué documento, y si su texto ya está
     leído en Caudal. Tres modos: ficha por número, lista por año y búsqueda
     por tema (proyectos → sus gacetas). El PDF abre en el visor de la Imprenta
     por deep-link; no se guardan PDFs. */
  const GAC={q:'', anio:''};
  let GAC_STATS=null, _gacInited=false, _gacSeq=0;
  const GAC_DOC={em:'Exposición de motivos',p1:'Ponencia 1er debate',p2:'Ponencia 2º debate',p3:'Ponencia 3er debate',p4:'Ponencia 4º debate',tp:'Texto de plenaria',ta:'Texto aprobado',co:'Conciliación',ob:'Objeciones',td:'Texto definitivo'};
  function gacProyLine(p){
    const tit=shortTitle(p.titulo||'—')||'—';
    const doc=p.documento||GAC_DOC[p.tipo_doc]||p.tipo_doc||'';
    const res=RES_TXT&&RES_TXT[p.res]?RES_TXT[p.res]:(p.res||'');
    return `<div class="gac-proy" data-id="${esc(p.id)}" data-tb="${esc(p.tb||'pdly')}">
      <span class="doc-badge pal">${esc(doc)}</span>
      <a href="#" class="sanc-name" style="color:inherit">${esc(p.numero?p.numero+' · ':'')}${esc(tit)}</a>
      ${p.leg?`<span class="sanc-fecha">${esc(p.leg)}</span>`:''}${res?` · <span style="color:var(--ink3)">${esc(res)}</span>`:''}
    </div>`;
  }
  function gacCard(g,full){
    const fecha=g.fecha||'sin fecha en el portal';
    const badge=g.texto?'<span class="doc-badge viva">Texto leído en Caudal</span>':'<span class="doc-badge">Solo PDF</span>';
    const ent=g.entidad?`<span class="doc-badge">${esc(g.entidad)}</span>`:'';
    const pdf=g.pdf?`<a href="${esc(g.pdf)}" target="_blank" rel="noopener" style="color:var(--ink3)">abrir en la Imprenta ↗</a>`:'<span style="color:var(--ink3)">sin PDF enlazable (no está en el portal)</span>';
    const proys=(g.proyectos||[]);
    const nP=g.n_proyectos||0;
    const lista=proys.length?`<div class="gac-proys">${proys.map(gacProyLine).join('')}${nP>proys.length&&!full?`<div class="cob-note">y ${nP-proys.length} más — abre la gaceta para verlos todos</div>`:''}</div>`
      :'<div class="cob-note">Ningún proyecto del dataset la cita: puede ser un acta, un orden del día o un documento sin proyecto asociado.</div>';
    return `<div class="sanc gac-card" data-key="${esc(g.key)}">
      <div class="sanc-top"><a href="#" class="sanc-name gac-open" style="color:inherit">Gaceta ${esc(g.num)} de ${esc(g.anio)}</a>${badge}</div>
      <div class="sanc-tags">${ent}<span class="sanc-fecha">${esc(fecha)}</span> · ${nP} proyecto${nP===1?'':'s'} · ${pdf}</div>
      ${lista}
    </div>`;
  }
  function gacWire(root){
    root.querySelectorAll('.gac-open').forEach(a=>a.onclick=e=>{ e.preventDefault(); const k=a.closest('.gac-card').dataset.key; const [n,y]=k.split('-'); gacBuscar({num:+n,anio:+y}); });
    root.querySelectorAll('.gac-proy').forEach(d=>{ const a=d.querySelector('a'); if(a) a.onclick=e=>{ e.preventDefault(); if(typeof abrirProyecto==='function') abrirProyecto(+d.dataset.id, d.dataset.tb); }; });
  }
  function gacRenderLanding(s){
    const el=document.getElementById('gac-landing'); if(!el||!s) return;
    const anios=Object.entries(s.por_anio||{}).filter(([a])=>+a>=2010).sort((a,b)=>a[0].localeCompare(b[0]));
    const mx=Math.max(1,...anios.map(([,n])=>n));
    const rango=s.rango&&s.rango[0]?`${s.rango[0].slice(0,4)}–${s.rango[1].slice(0,4)}`:'—';
    const td=s.tipos_doc||{};
    el.innerHTML=`
      <div class="land-h">La Gaceta del Congreso, enumerada y cruzada con el trámite · índice del ${esc(s.cosechado_a||'')}</div>
      <div class="kpis">
        <div class="kpi"><div class="n">${fmt(s.total||0)}</div><div class="l">Gacetas en el índice</div></div>
        <div class="kpi"><div class="n" style="color:var(--green)">${fmt(s.con_texto||0)}</div><div class="l">Con el texto leído en Caudal</div></div>
        <div class="kpi"><div class="n">${fmt(s.con_proyectos||0)}</div><div class="l">Citadas por algún proyecto</div></div>
        <div class="kpi"><div class="n">${rango}</div><div class="l">Periodo</div></div>
      </div>
      <div class="cob-note" style="margin-bottom:1.4rem">
        Qué contienen las citas del dataset: ${fmt(td.em||0)} exposiciones de motivos ·
        ${fmt((td.p1||0)+(td.p2||0)+(td.p3||0)+(td.p4||0))} ponencias · ${fmt(td.tp||0)} textos de plenaria ·
        ${fmt(td.co||0)} conciliaciones. ${fmt(s.solo_citadas||0)} gacetas las cita el dataset pero no
        están en el portal de la Imprenta (anteriores a 2001 o «Anales del Congreso»): salen sin fecha ni PDF.
        Fuente: ${esc((s.fuente||{}).nombre||'Imprenta Nacional')}.
      </div>
      <div class="panel wide"><h3>Gacetas por año</h3>
        <div class="gac-bars">${anios.map(([a,n])=>`<div class="gac-bar" data-anio="${a}" title="${fmt(n)} gacetas en ${a}"><div class="gac-bar-fill" style="height:${Math.round(n/mx*100)}%"></div><div class="gac-bar-l">${a.slice(2)}</div></div>`).join('')}</div>
        <div class="cob-note">Toca un año para ver sus gacetas. 2026 va hasta la última enumerada.</div>
      </div>
      <div class="panel wide"><h3>Lo último publicado</h3><div class="sanc-list">${(s.recientes||[]).map(g=>gacCard(g,false)).join('')}</div></div>`;
    el.querySelectorAll('.gac-bar').forEach(b=>b.onclick=()=>{ GAC.q=''; const i=document.getElementById('gq'); if(i) i.value=''; gacBuscar({anio:+b.dataset.anio}); });
    gacWire(el);
  }
  function gacRenderResults(d){
    const el=document.getElementById('gac-results'); if(!el) return;
    el.style.display='block';
    let html='';
    if(d.mode==='ficha'){
      if(!d.gaceta){
        html=`<div class="r-titular" style="font-size:1.4rem">Gaceta ${esc(d.num)} de ${esc(d.anio)}</div>
          <div class="cob-note">No está en el índice. El portal de la Imprenta arranca en 2001 y la enumeración va hasta la última cosecha; si es más nueva, entra en la siguiente corrida.</div>`;
      } else {
        const g=d.gaceta;
        html=`<div class="r-titular" style="font-size:1.4rem">Gaceta ${esc(g.num)} de ${esc(g.anio)}</div>
          <div class="r-sub" style="margin-bottom:1rem">${esc(g.entidad||'')}${g.fecha?` · publicada el ${esc(g.fecha)}`:''} · ${g.n_proyectos} proyecto${g.n_proyectos===1?'':'s'} la cita${g.n_proyectos===1?'':'n'}</div>
          <div class="sanc-list">${gacCard(g,true)}</div>`;
      }
    } else if(d.mode==='lista'){
      html=`<div class="r-titular" style="font-size:1.4rem">${fmt(d.n)} gacetas en ${esc(d.anio)}</div>
        <div class="r-sub" style="margin-bottom:1rem">${fmt(d.con_texto||0)} con el texto leído en Caudal${d.mostrados<d.n?` · mostrando ${d.mostrados}`:''}</div>
        ${listaConMuro(d.resultados, g=>gacCard(g,false), 'gaceta', 'gacetas', 'acceso · gacetas', 'Ninguna gaceta ese año.')}`;
    } else {
      const res=d.resultados||[];
      html=`<div class="r-titular" style="font-size:1.4rem">${fmt(d.n_gacetas||0)} gacetas en ${fmt(d.n_proyectos||0)} proyecto${d.n_proyectos===1?'':'s'}</div>
        <div class="r-sub" style="margin-bottom:1rem">«${esc(d.query||'')}» · primero lo más reciente</div>
        ${res.length?res.map(r=>{const p=r.proyecto||{}; const tit=shortTitle(p.titulo||'—')||'—';
          return `<div class="panel wide"><h3><a href="#" class="gac-pl" data-id="${esc(p.id)}" data-tb="${esc(p.tb||'pdly')}" style="color:inherit">${esc(p.numero?p.numero+' · ':'')}${esc(tit)}</a> <span class="sanc-fecha">${esc(p.leg||'')}</span></h3>
            <div class="sanc-list">${(r.gacetas||[]).map(g=>`<div class="sanc gac-card" data-key="${esc(g.key)}"><div class="sanc-top"><a href="#" class="sanc-name gac-open" style="color:inherit">Gaceta ${esc(g.num)} de ${esc(g.anio)}</a>${g.texto?'<span class="doc-badge viva">Texto leído en Caudal</span>':'<span class="doc-badge">Solo PDF</span>'}</div>
              <div class="sanc-tags"><span class="doc-badge pal">${esc(g.documento||'')}</span>${g.fecha?`<span class="sanc-fecha">${esc(g.fecha)}</span>`:''}${g.pdf?` · <a href="${esc(g.pdf)}" target="_blank" rel="noopener" style="color:var(--ink3)">abrir en la Imprenta ↗</a>`:''}</div></div>`).join('')}</div></div>`;}).join('')
          :'<div class="cob-note">Ningún proyecto con ese tema tiene gacetas citadas. Prueba un número («857/2013») o un año.</div>'}`;
    }
    el.innerHTML=html;
    el.querySelectorAll('.gac-pl').forEach(a=>a.onclick=e=>{ e.preventDefault(); if(typeof abrirProyecto==='function') abrirProyecto(+a.dataset.id, a.dataset.tb); });
    gacWire(el);
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function gacBuscar(extra){
    const mine=++_gacSeq;
    const el=document.getElementById('gac-results'), landing=document.getElementById('gac-landing');
    if(landing) landing.style.display='none';
    if(el){ el.style.display='block'; el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Buscando en la Gaceta <span class="dots"><span></span><span></span><span></span></span></div>'; }
    const body=Object.assign({action:'gacetas'}, extra||{query:GAC.q});
    let d; try{ d=await call(body); }
    catch(e){ if(mine===_gacSeq&&el) el.innerHTML='<div class="err">No se pudo consultar. Reintenta.</div>'; return; }
    if(mine!==_gacSeq) return;
    gacRenderResults(d);
  }
  async function gacLoadStats(){
    gacInit();
    const el=document.getElementById('gac-landing');
    if(!_doInited) doBuscar();
    if(GAC_STATS){ gacRenderLanding(GAC_STATS); return; }
    if(el) el.innerHTML='<div class="llm-load" style="padding:2rem;justify-content:center">Cargando el índice de la Gaceta <span class="dots"><span></span><span></span><span></span></span></div>';
    try{ GAC_STATS=await call({action:'gacetas'}); }catch(e){}
    if(GAC_STATS) gacRenderLanding(GAC_STATS);
    else if(el) el.innerHTML='<div class="err">No se pudo cargar el índice. Reintenta.</div>';
  }
  function gacShowLanding(){ const r=document.getElementById('gac-results'); if(r) r.style.display='none'; const l=document.getElementById('gac-landing'); if(l) l.style.display='block'; }
  function gacInit(){
    if(_gacInited) return; _gacInited=true;
    const gq=document.getElementById('gq'), ggo=document.getElementById('ggo');
    const go=()=>{ GAC.q=(gq&&gq.value||'').trim(); if(!GAC.q) gacShowLanding(); else gacBuscar({query:GAC.q}); };
    if(ggo) ggo.onclick=go;
    if(gq) gq.addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    const cont=document.getElementById('ganios');
    if(cont){ const y=new Date().getFullYear(); for(let a=y;a>=y-7;a--){ const c=document.createElement('span'); c.className='chip'; c.textContent=a; c.onclick=()=>{ if(gq) gq.value=''; GAC.q=''; gacBuscar({anio:a}); }; cont.appendChild(c); }
      const t=document.createElement('span'); t.className='chip'; t.textContent='Inicio'; t.onclick=gacShowLanding; cont.appendChild(t); }
    const gb=document.getElementById('gacBack'); if(gb) gb.onclick=()=>showView('home');
  }

  /* ---------- Diario Oficial · resoluciones, circulares y acuerdos ----------
     Índice de `harvest_diario_oficial.py actos` (Lambda: action
     'diario-oficial'). Los actos de personal y trámites individuales
     (nombramientos, extradiciones…) se ocultan por defecto: son la mitad del
     Diario y no le cambian nada a nadie fuera de la persona. */
  const DO={q:'', tipo:'', entidad:'', admin:false};
  let _doInited=false, _doSeq=0;
  const DO_TIPOS=[['','Todo'],['RESOLUCIONES','Resoluciones'],['CIRCULARES','Circulares'],['ACUERDOS','Acuerdos'],['DIRECTIVAS','Directivas']];
  function doCard(r){
    const nom=`${r.subtipo||r.tipo||''} ${r.numero} de ${r.anio}`;
    const tags=[r.dependencia?esc(r.dependencia):'', r.fecha?'expedida el '+esc(r.fecha):'',
                r.edicion?`Diario Oficial ${esc(r.edicion)}${r.pagina?', pág. '+esc(String(r.pagina)):''}`:'',
                r.publicado&&r.publicado!==r.fecha?'publicada el '+esc(r.publicado):''].filter(Boolean).join(' · ');
    return `<div class="sanc">
      <div class="sanc-top"><span class="sanc-name">${esc(nom)}</span>${r.entidad?`<span class="doc-badge">${esc(r.entidad)}</span>`:''}${r.administrativo?'<span class="doc-badge">trámite individual</span>':''}${r.seccion==='varios'?'<span class="doc-badge">sección Varios</span>':''}</div>
      <div class="sanc-motivo">${esc(r.descripcion||'')}</div>
      <div class="sanc-tags">${tags}${r.entidad_inferida?' · <span title="La edición no trae el nombre de la entidad en el texto: se tomó de quien firma">entidad inferida del firmante</span>':''}</div>
    </div>`;
  }
  // «resolución 2563 de 2026», «circular externa 034», «2563/2026» → número y año
  function doNorma(q){
    const m=q.match(/^(?:(resoluci[oó]n|circular(?:\s+externa)?|acuerdo|directiva)\s+)?(?:n[uú]mero\s+|no\.?\s*)?0*(\d{1,16})(?:\s*(?:de|\/)\s*(\d{4}))?$/i);
    if(!m) return null;
    const t=(m[1]||'').toLowerCase();
    return {numero:m[2], anio:m[3]||'', tipo:t.startsWith('resol')?'RESOLUCIONES':t.startsWith('circ')?'CIRCULARES':t.startsWith('acu')?'ACUERDOS':t.startsWith('dir')?'DIRECTIVAS':''};
  }
  function doSync(){
    document.querySelectorAll('#do-tipos .chip[data-t]').forEach(c=>c.classList.toggle('on',c.dataset.t===DO.tipo));
    const a=document.querySelector('#do-tipos .chip[data-admin]'); if(a) a.classList.toggle('on',DO.admin);
  }
  async function doBuscar(){
    doInit();
    const mine=++_doSeq, el=document.getElementById('do-results');
    if(el) el.innerHTML='<div class="llm-load" style="padding:1.4rem;justify-content:center">Leyendo el Diario Oficial <span class="dots"><span></span><span></span><span></span></span></div>';
    const n=DO.q?doNorma(DO.q):null;
    const body={action:'diario-oficial', tipo:DO.tipo, entidad:DO.entidad, administrativos:DO.admin};
    if(n){ body.numero=n.numero; if(n.anio) body.anio=n.anio; if(n.tipo&&!DO.tipo) body.tipo=n.tipo; }
    else body.query=DO.q;
    let d; try{ d=await call(body); }catch(e){ if(mine===_doSeq&&el) el.innerHTML='<div class="err">No se pudo consultar el Diario Oficial. Reintenta.</div>'; return; }
    if(mine!==_doSeq||!el) return;
    const cob=d.cobertura||{};
    const qué=DO.q?`«${esc(DO.q)}»`:'lo último publicado';
    const filtro=DO.entidad?` · ${esc(DO.entidad)} <a href="#" id="do-quita" style="color:var(--ink3)">quitar</a>`:'';
    const cab=`<div class="r-sub" style="margin-bottom:.7rem"><b>${fmt(d.n||0)}</b> actos · ${qué}${filtro}</div>`;
    const pie=`<div class="cob-note" style="margin-top:.8rem">${fmt(d.total||0)} actos de ${fmt(d.n_entidades||0)} entidades en el índice${cob.desde?`, ediciones del ${esc(cob.desde)} al ${esc(cob.hasta)}`:''}.${DO.admin?'':' Los nombramientos y trámites individuales están ocultos.'}</div>`;
    const res=d.resultados||[];
    el.innerHTML=cab+(res.length?`<div class="sanc-list">${res.slice(0,40).map(doCard).join('')}</div>${res.length>40?`<div class="cob-note">Y ${fmt(d.n-40)} más: afina la búsqueda.</div>`:''}`
      :`<div class="cob-note">Ningún acto del Diario Oficial coincide${n?' con ese número':''}. Si la norma es de esta semana, puede que la edición todavía no se haya leído.</div>`)+pie;
    const q=document.getElementById('do-quita'); if(q) q.onclick=e=>{ e.preventDefault(); DO.entidad=''; doBuscar(); };
    const ents=document.getElementById('do-ents');
    if(ents) ents.innerHTML=DO.entidad?'':(d.entidades||[]).slice(0,8).map(x=>`<span class="chip" data-e="${esc(x.entidad)}">${esc(x.entidad)} · ${fmt(x.n)}</span>`).join('');
    if(ents) ents.querySelectorAll('[data-e]').forEach(c=>c.onclick=()=>{ DO.entidad=c.dataset.e; doBuscar(); });
  }
  function doInit(){
    if(_doInited) return; _doInited=true;
    const q=document.getElementById('doq'), go=document.getElementById('dogo');
    const ir=()=>{ DO.q=(q&&q.value||'').trim(); doBuscar(); };
    if(go) go.onclick=ir;
    if(q) q.addEventListener('keydown',e=>{ if(e.key==='Enter') ir(); });
    const t=document.getElementById('do-tipos');
    if(t){
      t.innerHTML=DO_TIPOS.map(([k,l])=>`<span class="chip" data-t="${k}">${l}</span>`).join('')
        +'<span class="chip" data-admin="1" title="Nombramientos, extradiciones y otros actos que solo afectan a una persona">Incluir trámites individuales</span>';
      t.querySelectorAll('[data-t]').forEach(c=>c.onclick=()=>{ DO.tipo=c.dataset.t; doSync(); doBuscar(); });
      t.querySelector('[data-admin]').onclick=()=>{ DO.admin=!DO.admin; doSync(); doBuscar(); };
    }
    doSync();
  }


  /* Lo que caudal.html necesita de acá: la búsqueda universal entra a los
     `*Buscar`/`*Card`/`*Init` de cada pilar, y caudal-base.js llama los
     `*LoadStats` al abrir la vista. Los nombres se conservan tal cual: allá
     se usan como identificador suelto y resuelven contra `window`.
     (`_ampliarEmp` va aparte, como global, porque se reasigna.)
     SUCOP viaja entero por acá: la búsqueda universal, que vive en caudal.html,
     lee `SUC` y llama `sucBuscar`/`sucSyncEstados`/`sucCard`. `SUC` es un const
     que solo se MUTA (`SUC.q=…`), nunca se reasigna, así que la referencia
     compartida por `window` siempre es la misma. */
  Object.assign(window, {
    q, buscar, EJEMPLOS,
    REG, regBuscar, regInit, regLoadStats, sancCard,
    EJE, ejeBuscar, ejeInit, ejeLoadStats, ejeCard,
    MED, medBuscar, medInit, medLoadLanding, medHeadCard,
    SUC, sucBuscar, sucInit, sucLoadStats, sucCard, sucSyncEstados,
    GAC, gacBuscar, gacInit, gacLoadStats, gacCard,
  });
})();
