/* ═══════════════════════════════════════════════════════════════════════════
   CANDIDATO 360 · el plan de campaña por fases (portada del CRM · oct-20-2026)
   ───────────────────────────────────────────────────────────────────────────
   Antes de los once módulos, el CRM saluda («¡Hola, Emel! Esta es tu hoja de ruta»), muestra el aviso de las cinco etapas y muestra el plan en
   cinco fases: Planeación · Posicionamiento · Campaña · Remate · Día de la
   elección. Cada fase abre solo los módulos que le sirven; en las dos
   primeras, 11 · Estrategia va de primera.

   Hoy están abiertas Planeación y Posicionamiento. Las otras tres se ven con
   su fecha y lo que van a traer (el Día de la elección trae 09), y DESDE EL
   22-OCT TAMBIÉN SE PUEDEN ABRIR: se entra, se ven sus módulos en gris y sin
   responder al clic, con un aviso de cuándo se abre la fase (pedido de
   Ricardo: que se pueda mirar qué hay adentro, no solo el rótulo). Las fechas
   salen del calendario del banco de estrategia (estrategia-banco.json): el
   posicionamiento hasta el 28-feb-2027, la inscripción en junio y julio, la
   propaganda desde el 31-jul y la última semana para el Día D.

   API: window.C360Plan.mostrar() al abrir el CRM; .abrir(id) abre una fase.
   No toca el cálculo de ningún módulo: solo muestra u oculta tarjetas.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const fecha = iso => { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };

  /* Qué módulo es cada pieza del CRM. Las de arriba (mapa y punto de partida)
     no viven en la rejilla de módulos. */
  const PIEZAS = {
    estrategia: () => $('crmEstrategia'), mapa: () => $('crmMap')?.closest('article'), partida: () => $('crmContext')?.closest('.panel'),
    meta: () => document.querySelector('#crm .crm-vote-target'), briefing: () => $('crmBriefing'), escucha: () => $('crmEscucha'),
    arquetipos: () => $('crmArquetipos'), perfil: () => $('crmPerfil'), firmas: () => $('crmFirmas'), endoso: () => $('crmEndoso'),
    diad: () => $('crmDiaD'), contendientes: () => $('crmContendientes'), territorio: () => $('crmTerritorio'),
  };
  const NOMBRE_MODULO = { estrategia: '11 · Estrategia', mapa: '01 · Mapa de historial', meta: '02 · Objetivo de votos', briefing: '03 · Briefing', escucha: '04 · Escucha social',
    arquetipos: '05 · Arquetipos', perfil: '06 · Perfil del votante', firmas: '07 · Firmas', endoso: '08 · Endoso de aliados', diad: '09 · El día de la elección', contendientes: '10 · Contendientes', territorio: '12 · Fuentes públicas' };

  const FASES = [
    { id: 'planeacion', nombre: 'Planeación', activa: true, cuando: 'Ahora',
      que: 'De dónde partes: tu historial, la meta de votos, el territorio, tus rivales y la estrategia.',
      parrafo: 'Antes de salir a la calle hay que saber de dónde partes: dónde estuvieron tus votos, cuántos necesitas, cómo vota cada barrio y contra quién compites. Con eso se escoge una estrategia, y la estrategia ordena todo lo demás. Esta fase no se cierra: se vuelve a ella cada vez que cambie algo grande, como el aval, la lista o un rival.',
      modulos: ['estrategia', 'partida', 'meta', 'arquetipos', 'perfil', 'contendientes', 'endoso', 'firmas', 'territorio', 'mapa'] },
    { id: 'posicionamiento', nombre: 'Posicionamiento', activa: true, cuando: 'Ahora · hasta el 28 de febrero de 2027',
      que: 'El lugar que ocupas antes de la campaña: qué dices, a quién le hablas y dónde te dejas ver. La persuasión se hace temprano.',
      parrafo: 'Hasta el 28 de febrero de 2027 se construye el lugar que ocupas en la cabeza del votante, antes de que empiece el ruido de la campaña. Lo que la gente piense de ti en marzo es, en buena parte, lo que pensará en octubre: en las últimas semanas la persuasión casi no mueve a nadie. Aquí se decide qué dices, a quién le hablas primero y en qué barrios te dejas ver; la escucha y el briefing te dicen si está funcionando.',
      modulos: ['estrategia', 'briefing', 'escucha', 'territorio', 'arquetipos', 'contendientes'] },
    { id: 'campana', nombre: 'Campaña', activa: false, abre: '2027-03-01', cuando: '1 de marzo al 24 de septiembre de 2027',
      que: 'Cerrar el aval y la lista, inscribirte (junio y julio) y movilizar a quien ya te prefiere.',
      modulos: ['estrategia', 'briefing', 'escucha', 'territorio', 'endoso', 'contendientes'] },
    { id: 'remate', nombre: 'Remate', activa: false, abre: '2027-09-25', cuando: '25 de septiembre al 23 de octubre de 2027',
      que: 'Concentrar la pauta y la presencia donde rinden: su efecto dura pocos días.',
      modulos: ['estrategia', 'briefing', 'escucha'] },
    { id: 'dia', nombre: 'Día de la elección', activa: false, abre: '2027-10-24', cuando: '24 al 31 de octubre de 2027',
      que: 'Sacar a votar y cuidar el voto: testigos en los puestos que más pesan.',
      modulos: ['diad'] },
  ];

  let FASE = null;
  function estilos() {
    if ($('c360PlanCss')) return;
    const s = document.createElement('style'); s.id = 'c360PlanCss';
    s.textContent = `
#crm.plan-portada:not(.crm-en-estrategia):not(.general360)>*:not(.flow-top):not(#crmPlan),
#crm.plan-portada.general360:not(.crm-en-estrategia)>*:not(.flow-top):not(#crmPlan):not(article:has(#crmMap)):not(.crm-grid),
#crm.plan-portada.general360>.crm-grid>*:not(.crm-vote-target){display:none!important}
#crm.plan-portada.general360>.crm-grid{grid-template-columns:1fr}
#crm.plan-portada.general360 .crm-vote-target{grid-column:1/-1}
#crm.plan-fase{display:flex;flex-direction:column}
#crm.plan-fase>.flow-top{order:0}#crm.plan-fase>#crmPlan{order:1}#crm.plan-fase>.dash-head{order:2}#crm.plan-fase>.crm-cabecera{order:2}
#crm.plan-fase>.panel{order:3}#crm.plan-fase>.crm-grid{order:4;margin-bottom:14px}#crm.plan-fase>article.panel{order:5}#crm.plan-fase>.estr-vista{order:6}
#crm.plan-fase .plan-fuera{display:none!important}
#crm.plan-fase.plan-cerrada .crm-grid>*:not(.plan-fuera),#crm.plan-fase.plan-cerrada>.panel,#crm.plan-fase.plan-cerrada>article.panel,#crm.plan-fase.plan-cerrada>.estr-vista,#crm.plan-fase.plan-cerrada>.crm-cabecera,#crm.plan-fase.plan-cerrada>.dash-head{opacity:.45;filter:grayscale(1);pointer-events:none;user-select:none}
#crm.plan-fase.plan-cerrada .plan-intro{border-style:dashed}
.plan-aviso{display:flex;gap:12px;align-items:center;margin:-10px 0 22px;padding:12px 16px;background:var(--cream);border:1px dashed var(--line);border-left:3px solid var(--coral);font-size:14px;color:var(--ink)}
.plan-aviso b{color:var(--coral)}.plan-aviso span{color:var(--muted)}
#crm.plan-fase .crm-grid>#crmEstrategia{order:-5}
.plan-hola{margin:8px 0 26px}.plan-hola h2{font-size:clamp(36px,5vw,62px);line-height:.98;margin:6px 0 10px}.plan-hola p{color:var(--muted);max-width:640px;margin:0;font-size:17px}.plan-hola .plan-por-que{max-width:920px;margin-top:16px;font-size:17.5px;line-height:1.6;color:var(--ink);border-left:3px solid var(--green);padding-left:14px}
.plan-hola{margin:8px 0 22px}
.plan-intro{border-style:dashed}
.plan-aviso{display:flex;gap:12px;align-items:center;margin:-10px 0 22px;padding:12px 16px;background:var(--cream);border:1px dashed var(--line);border-left:3px solid var(--coral);font-size:14px;color:var(--ink)}
.plan-aviso b{color:var(--coral)}.plan-aviso span{color:var(--muted)}
#crm.plan-fase .crm-grid>#crmEstrategia{order:-5}
.plan-hola{margin:8px 0 26px}.plan-hola h2{font-size:clamp(36px,5vw,62px);line-height:.98;margin:6px 0 10px}.plan-hola p{color:var(--muted);max-width:640px;margin:0;font-size:17px}.plan-hola .plan-por-que{max-width:920px;margin-top:16px;font-size:17.5px;line-height:1.6;color:var(--ink);border-left:3px solid var(--green);padding-left:14px}
.plan-hola{margin:8px 0 22px}
.plan-etapas-aviso{max-width:980px;margin-top:clamp(24px,5vh,56px);padding:clamp(32px,4vw,46px) clamp(30px,4vw,48px) clamp(30px,3.6vw,42px);background:var(--cream);border:1px solid var(--line);border-left:5px solid var(--coral);box-shadow:14px 14px 0 var(--mint);animation:planAviso .35s ease}
.plan-etapas-aviso p{margin:0 0 24px;font-size:clamp(19px,1.9vw,24px);line-height:1.7;color:var(--ink)}
.plan-etapas-aviso .plan-etapas-cierre{font-weight:800;color:var(--green)}
.plan-etapas-ok{margin-top:14px;min-width:240px;min-height:54px;padding:14px 28px;border:0;background:var(--ink);color:#fff;font:800 15px var(--sans);cursor:pointer;transition:background .2s}
.plan-etapas-ok:hover,.plan-etapas-ok:focus{background:var(--green);outline:none}
.plan-etapas-cuerpo{animation:planAviso .35s ease}
.plan-sub{display:flex;flex-wrap:wrap;gap:12px 22px;align-items:center;justify-content:space-between;margin:0 0 18px}
.plan-sub p{margin:0;color:var(--muted);font-size:17px;max-width:680px}
.plan-etapas-ver{border:1px solid var(--ink);background:transparent;color:var(--ink);padding:10px 14px;font:700 13px var(--sans);cursor:pointer}
.plan-etapas-ver:hover{background:var(--ink);color:#fff}
@keyframes planAviso{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(max-width:700px){.plan-etapas-aviso{padding:22px 18px;box-shadow:8px 8px 0 var(--mint)}.plan-etapas-ok{width:100%}}
@media(prefers-reduced-motion:reduce){.plan-etapas-aviso,.plan-etapas-cuerpo{animation:none}}
.plan-fases{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;counter-reset:fase}
.plan-card{counter-increment:fase;position:relative;display:flex;flex-direction:column;gap:8px;padding:20px 18px;min-height:250px;background:var(--cream);border:1px solid var(--line);text-align:left;font:inherit;color:inherit}
.plan-card .plan-num{font:500 12.5px var(--mono);color:var(--green);letter-spacing:.1em}.plan-card.cerrada .plan-num{color:var(--muted)}
.plan-card h3{font-size:22px;margin:0}.plan-card p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.45}
.plan-card .plan-cuando{font:500 13px/1.45 var(--mono);color:var(--green)}
`;
    document.head.appendChild(s);
  }

  function dibujar(canvas) {
    const ctx=canvas.getContext('2d'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
    const iconos=[
      'M200 380 Q65 238 65 153 A135 135 0 1 1 335 153 Q335 238 200 380Z M254 153 A54 54 0 1 1 146 153 A54 54 0 1 1 254 153',
      'M45 143 H132 L296 54 V296 L132 207 H45 Z M132 146 V205 M94 213 L124 334 H185 L150 228 M347 105 Q396 175 347 245',
      'M22 204 L200 48 L378 204 M69 175 V347 H331 V175 M156 347 V222 H244 V347',
      'M72 363 V36 M80 59 C180 -2 218 139 342 66 V237 C221 311 187 170 80 230',
      'M52 200 H348 V354 H52 Z M52 200 L99 142 H122 M348 200 L302 142 H276 M137 157 L94 73 L238 15 L294 157 M121 162 H283 M162 90 L194 113 L225 62'
    ]
    const points=iconos.map(path=>{
      const off=document.createElement('canvas');off.width=off.height=400
      const k=off.getContext('2d');k.lineWidth=27;k.lineJoin=k.lineCap='round';k.stroke(new Path2D(path))
      const img=k.getImageData(0,0,400,400).data, list=[]
      for(let y=4;y<400;y+=8)for(let x=4;x<400;x+=8)if(img[(400*y+x)*4+3])list.push([x,y])
      return list
    })
    let frame,actual=[],previous=-1
    return index=>{
      cancelAnimationFrame(frame)
      const to=points[index],from=actual,start=performance.now()
      const direction=index<previous?-1:1
      previous=index
      function render(now){
        if(!canvas.isConnected)return
        const t=reduce.matches?1:Math.min(1,Math.max(0,(now-start)/1080))
        ctx.clearRect(0,0,800,800)
        const pulse=Math.sin(t*Math.PI)**2
        ctx.save()
        ctx.translate(400,400)
        ctx.rotate(direction*pulse*.15)
        for(let layer=3;layer>=0;layer--){
          ctx.save()
          const lift=pulse*(3-layer)*26
          ctx.translate(0,layer*16-lift-18)
          ctx.transform(.91,.12+.15*pulse,-.18,.78-.14*pulse,0,0)
          ctx.beginPath();ctx.roundRect(-322,-322,644,644,54)
          ctx.fillStyle=['#fff9e8','#9cb4ff','#3657de','#132975'][layer]
          ctx.shadowColor='#3c290529';ctx.shadowBlur=layer===3?26:10;ctx.shadowOffsetY=10
          ctx.fill();ctx.shadowColor='transparent'
          if(layer){ctx.restore();continue}
          ctx.fillStyle='#1b3fd0';ctx.beginPath()
          actual=[]
          for(let i=0;i<Math.max(from.length,to.length);i++){
            const [x,y]=from[i%from.length]||[200+165*Math.cos(i),200+165*Math.sin(i)]
            const [u,v]=to[i%to.length]
            const progress=Math.min(1,Math.max(0,(t-.23*(direction>0?u:400-u)/400-.09*v/400)/.68))
            const l=progress**3*(10-15*progress+6*progress**2),wave=Math.sin(Math.PI*l)
            const a=x+(u-x)*l+direction*wave*(y-200)*.46,b=y+(v-y)*l-wave*(36+22*Math.sin(i*.17))
            const r=4.9*(i>=to.length?1-l:i>=from.length?l:1)*(1-.23*wave)
            if(r>0){actual.push([a,b]);const X=(a-200)*1.51,Y=(b-200)*1.51;ctx.moveTo(X+r,Y);ctx.arc(X,Y,r,0,Math.PI*2)}
          }
          ctx.fill();ctx.restore()
        }
        ctx.restore()
        if(t<1)frame=requestAnimationFrame(render)
      }
      frame=requestAnimationFrame(render)
    }
  }
  let seleccion=-1
  function cinta(box){
    const rail=box.firstElementChild, originales=[...rail.children]
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const mouse=matchMedia('(hover:hover)')
    let frame, ciclo, pos=0, last=0, manual=false
    const copias=originales.map(b=>{
      const copia=b.cloneNode(true)
      copia.tabIndex=-1
      copia.setAttribute('aria-hidden','true')
      copia.onclick=()=>b.click()
      return copia
    })
    function detener(){
      manual=true
      cancelAnimationFrame(frame)
    }
    rail.onpointerdown=rail.ontouchstart=rail.onfocusin=rail.onclick=detener
    rail.onwheel=e=>{if(e.deltaX||e.shiftKey)detener()}
    function tick(now){
      if(manual||!box.isConnected)return
      if(now>last){
        if(!document.hidden&&!(mouse.matches&&rail.matches(':hover'))){
          pos=(pos+Math.min(now-last,50)*.032)%ciclo
          rail.scrollLeft=pos
        }
        last=now
      }
      frame=requestAnimationFrame(tick)
    }
    function resize(){
      if(!box.isConnected)return
      cancelAnimationFrame(frame)
      const x=rail.scrollLeft
      copias.forEach(b=>b.remove())
      if(reduced.matches||rail.scrollWidth<=rail.clientWidth||!rail.clientWidth)return
      originales.forEach((b,i)=>copias[i].setAttribute('aria-pressed',b.getAttribute('aria-pressed')))
      rail.append(...copias)
      ciclo=copias[0].getBoundingClientRect().left-originales[0].getBoundingClientRect().left
      rail.scrollLeft=manual?x:(pos=x%ciclo)
      last=performance.now()+3000
      if(!manual)frame=requestAnimationFrame(tick)
    }
    const ro=new ResizeObserver(resize)
    ro.observe(box)
    reduced.addEventListener('change',resize)
    document.fonts.ready.then(resize)
    return ()=>{detener();ro.disconnect();reduced.removeEventListener('change',resize)}
  }

  async function montarBase(el,persona,campana,actualizar){
    const fmt=n=>n.toLocaleString('es-CO')
    const misma=c=>E360.corpRetencion(c)===campana.corp
    const historia=(persona.history||[persona]).filter(c=>!c.listaCerrada&&candidateYear(c)&&c.dataUrl)
      .sort((a,b)=>Number(misma(b))-Number(misma(a))||candidateYear(b)-candidateYear(a))
    const origen=historia.find(misma)
    if(!historia.length||campana.ruta==='same'&&!origen){
      el.textContent='Sin historial individual comparable.'
      actualizar(0);return
    }
    const alcance=await E360.alcanceDe({campana,mesasPropias:campana.ruta==='same'?(await fuenteCandidatura360(origen)).mesas:null,codigoMunicipio:C360Electorado.codigoMunicipio})
    if(!alcance||campana.corp==='jal'&&alcance.tipo!=='localidad')throw Error('Territorio incompleto')
    for(const c of historia){
      const data=await fuenteCandidatura360(c)
      if(!el.isConnected)return
      const pesos={}, sitios={}
      let total=0
      for(const m of data.mesas){
        if(!(+m.v>0)||!m.dep||!E360.enAlcance(m,alcance))continue
        const k=E360.codigoPuesto(m)
        pesos[k]=(pesos[k]||0)+Number(m.v)
        sitios[k]=[m.pueNom||'Sin puesto identificado',m.munNom].filter(Boolean).join(' · ')
        total+=Number(m.v)
      }
      if(!total)continue
      const r=E360.retencionDe(c)
      const partido=normalizedText(campana.partido||''), anterior=normalizedText(c.partido||'')
      const continuidad=!partido||!anterior?null:partido===anterior
      const [baja,central]=r.q
      const tasa=(continuidad===null?(baja+central)/2:continuidad?central:baja)*(misma(c)?1:.5)
      const inicial=Math.round(total*tasa)
      const key=JSON.stringify(['base360-v1',endosoKey(),c.slug,alcance,campana.corp,partido,campana.avales])
      let valor=inicial
      try{
        const guardado=JSON.parse(sessionStorage.getItem(key))
        if(Number.isSafeInteger(guardado)&&guardado>=0&&guardado<=total)valor=guardado
      }catch{}
      el.innerHTML=`<details><summary></summary>
        <p>Usamos una elección, dando prioridad al mismo cargo y luego a la más reciente con votos aquí.</p>
        <p><b>${esc(c.corp)} · ${fmt(total)} votos en este territorio</b></p>
        <p>Han pasado ${r.anos} años hasta 2027. Referencia de ${fmt(r.n)} casos ${r.propia?'del mismo cargo':'de varios cargos'} a ${r.medida} años. ${continuidad===null?'Sin partido confirmado, usamos el punto medio entre el primer cuartil y la mediana.':continuidad?'Con el mismo partido usamos la mediana.':'Con otra organización usamos el primer cuartil.'} ${misma(c)?'':'Por cambio de cargo reducimos la tasa a la mitad.'} Son supuestos de simulación. La coincidencia de votos por puesto no garantiza que vuelvan los mismos votantes.</p>
        <p>Estimación inicial del ${(100*tasa).toLocaleString('es-CO',{maximumFractionDigits:2})} % · ${fmt(inicial)} votos</p>
        <label>Modificar base <input type="number" required min="0" max="${total}" step="1"></label>
        <button type="button">Aplicar</button> <button type="button">Restablecer</button>
        <p class="sesion360">El ajuste dura esta sesión en esta pestaña.</p>
        <p>Para evitar contar apoyos dos veces, el avance toma el mayor entre esta base y el total de apoyos registrados.</p>
        <b>Base por puesto</b><p>Repartida según la votación histórica de cada puesto. ${CRM_VITRINA?'Vista previa de los tres principales.':''}</p>
        <div class="zonas360" tabindex="0"></div></details>`
      const input=el.querySelector('input'), [aplicar,reset]=el.querySelectorAll('button')
      function pintar(n){
        input.value=n
        el.querySelector('summary').textContent='Base histórica · '+fmt(n)+' · Ajustar'
        const reparto=n?distributeVotes(pesos,n):{}
        const filas=Object.entries(reparto).filter(([,v])=>v).sort((a,b)=>b[1]-a[1])
        el.querySelector('.zonas360').innerHTML=filas.slice(0,CRM_VITRINA?3:filas.length).map(([k,v])=>`<div><span>${esc(sitios[k])}</span><b>${fmt(v)}</b></div>`).join('')||'Sin votos asignados'
        actualizar(n)
      }
      aplicar.onclick=()=>{
        if(!input.reportValidity())return
        pintar(input.valueAsNumber)
        try{sessionStorage.setItem(key,input.value)}catch{el.querySelector('.sesion360').textContent='El ajuste se perderá al salir.'}
      }
      input.onkeydown=e=>{if(e.key==='Enter')aplicar.click()}
      reset.onclick=()=>{input.value=inicial;aplicar.click()}
      pintar(valor)
      return
    }
    el.textContent='Sin votos históricos en este territorio.'
    actualizar(0)
  }

  function portada(){
    seleccion=-1
    const caja=$('crmPlan'),crm=$('crm');if(!caja||!crm)return
    estilos();FASE=null;guardarFase(null);crm.classList.add('plan-portada');crm.classList.remove('plan-fase','plan-cerrada')
    limpiarFiltro();caja.classList.remove('hidden')
    caja.innerHTML=`<div class="plan-hola">
    <button class="editar360" type="button">Editar nombre</button><h2></h2>
    <form hidden><label>Nombre o apodo <input maxlength="32" autocomplete="off" placeholder="Tu primer nombre"></label>
    <button>Guardar</button> <button type="button">Cancelar</button><small>Se guarda en este navegador. Deja el campo vacío para usar tu primer nombre.</small></form></div>
    <div class="ruta360"><div class="cinta360"><div class="pasos360"><button type="button" aria-controls="general360"><small>◎</small>Panel general<span aria-hidden="true">↗</span></button>${FASES.map((f,i)=>`<button type="button" aria-controls="detalle360"><small>0${i+1}</small>${esc(f.nombre)}<span aria-hidden="true">↗</span></button>`).join('')}</div></div>
    <section id="general360"><div><small>Meta de votos</small><h3 id="meta360"></h3><div id="opciones360" role="group" aria-label="Escenario de votos"></div>
      <progress id="avance360" value="0" max="100" aria-label="Avance estimado"></progress>
      <output id="estimado360" aria-live="polite"></output><div id="historica360"></div></div><div><h3>Mi base y mis aliados</h3><p>Marca los barrios y puestos donde has trabajado o suma a quienes apoyan tu campaña.</p><a href="candidato-360-endoso.html#base" target="_blank" rel="noopener">Añadir mis votos</a> <a href="candidato-360-endoso.html#aliados" target="_blank" rel="noopener">Añadir aliados</a></div></section>
    <section id="detalle360"><canvas width="800" height="800" aria-hidden="true"></canvas><div aria-live="polite"></div></section></div>`
    const form=caja.querySelector('form'),edit=caja.querySelector('.editar360'),input=form.querySelector('input')
    const name=$('crmName'),base=name.dataset.original||name.textContent
    function saludo(){
      const n=nombreCorto(base)
      caja.querySelector('h2').textContent='¡Hola'+(n&&n!=='Candidatura'?', '+n:'')+'! Esta es tu hoja de ruta'
      name.textContent=n
      if($('crmInitials'))$('crmInitials').textContent=initials(n)
    }
    saludo()
    edit.onclick=()=>{form.hidden=false;edit.hidden=true;input.value=nombreCorto(base);input.select()}
    function cerrar(){form.hidden=true;edit.hidden=false;edit.focus()}
    form.querySelector('[type=button]').onclick=cerrar
    form.onkeydown=e=>{if(e.key==='Escape')cerrar()}
    form.onsubmit=e=>{
      e.preventDefault()
      try{const key=claveNombre360(base),v=input.value.trim();if(v)localStorage.setItem(key,v);else localStorage.removeItem(key)}
      catch{form.querySelector('small').textContent='No se pudo guardar el nombre en este navegador.';return}
      saludo();cerrar()
    }
    const pintar=dibujar(caja.querySelector('canvas')),info=caja.querySelector('#detalle360 div'),buttons=caja.querySelectorAll('.pasos360 button')
    const general=$('general360'),detalle=$('detalle360')
    const opciones=$('opciones360')
    opciones.innerHTML=META_ESCENARIOS.map(e=>`<button type="button" data-meta="${e.id}" style="--tono:${e.color}"><i></i>${e.label}</button>`).join('')
    opciones.onclick=e=>{const b=e.target.closest('button');if(b)elegirEscenario(b.dataset.meta)}
    let historica=crmCandidate?null:0, pendiente=true
    function meta(){
      const texto=$('crmVoteNumber').textContent, meta=Number(texto.replace(/\D/g,''))
      $('meta360').textContent=texto
      const escenarios=meta && escenariosDe(META_ACTUAL?.detalle)
      opciones.hidden=!escenarios
      for(const b of opciones.children){
        b.setAttribute('aria-pressed',String(b.dataset.meta===META_ESCENARIO))
        if(escenarios)b.title=escenarios[b.dataset.meta].votos.toLocaleString('es-CO')+' votos'
      }
      const dato=$('crmEndosoDato').textContent
      const apoyos=CRM_VITRINA&&avanceTemporal360!==null?avanceTemporal360:ENDOSO.aliados.length ? (dato==='…'||dato==='—'?null:Math.round(ENDOSO.lectura?.total||0)) : 0
      const votos=historica===null||apoyos===null?null:Math.max(historica,apoyos)
      const pct=meta&&votos!==null?votos*100/meta:0
      $('avance360').value=Math.min(100,pct)
      $('estimado360').textContent=historica===null&&pendiente?'Calculando base histórica…':votos===null?(dato==='…'?'Calculando apoyos…':'Estimación no disponible'):
        votos.toLocaleString('es-CO')+' votos estimados'+(meta?' · '+(pct>0&&pct<0.1?'<0,1':pct.toLocaleString('es-CO',{maximumFractionDigits:1}))+' % de la meta':'')
    }
    const observer=new MutationObserver(meta)
    for(const id of ['crmVoteNumber','crmEndosoDato'])observer.observe($(id),{childList:true,subtree:true,characterData:true})
    caja._stop?.()
    document.addEventListener('c360:avance',meta)
    const parar=cinta(caja.querySelector('.cinta360'))
    const destino=$('historica360')
    if(crmCandidate) montarBase(destino,crmCandidate,CAMPANA_ACTUAL,v=>{historica=v;pendiente=false;meta()}).catch(()=>{
      if(!destino.isConnected)return
      pendiente=false
      destino.textContent='No pudimos verificar la base histórica.'
      meta()
    })
    caja._stop=()=>{parar();observer.disconnect();document.removeEventListener('c360:avance',meta)}
    meta()
    function elegir(i){
      seleccion=i
      caja.querySelectorAll('.pasos360 button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j%buttons.length-1)))
      general.hidden=i!==-1;detalle.hidden=i===-1
      crm.classList.toggle('general360',i===-1)
      if(i===-1){
        proyectarPanelGeneral()
        requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));window.reencuadrarMapas?.()})
        return
      }
      pintar(i)
      const f=FASES[i]
      info.innerHTML=`<strong>${f.activa?'Abierta':'Próximamente'}</strong><h3>${esc(f.nombre)}</h3><small>${esc(f.cuando)}</small><p>${esc(f.que)}</p><button type="button">${f.activa?'Abrir herramientas':'Ver qué incluye'} →</button>`
      info.querySelector('button').onclick=()=>abrir(f.id)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)info.animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1}],{duration:300})
    }
    buttons.forEach((b,i)=>b.onclick=()=>elegir(i-1))
    elegir(seleccion)
  }

  function limpiarFiltro() {
    Object.values(PIEZAS).forEach(p => p()?.classList.remove('plan-fuera'));
  }

  function abrir(id) {
    const f = FASES.find(x => x.id === id); if (!f) return;
    const caja = $('crmPlan'), crm = $('crm'); if (!caja || !crm) return;
    caja._stop?.();crm.classList.remove('general360')
    estilos(); FASE = id; guardarFase(id);
    crm.classList.remove('plan-portada'); crm.classList.add('plan-fase'); crm.classList.toggle('plan-cerrada', !f.activa);
    limpiarFiltro();
    Object.entries(PIEZAS).forEach(([k, p]) => { if (!f.modulos.includes(k)) p()?.classList.add('plan-fuera'); });
    /* Sin barra de navegación: para volver a las fases está «Volver» arriba. */
    const n = String(FASES.indexOf(f) + 1).padStart(2, '0');
    const trae = f.modulos.filter(m => NOMBRE_MODULO[m]).map(m => NOMBRE_MODULO[m]);
    caja.innerHTML = `<div class="plan-intro"><canvas width="800" height="800" aria-hidden="true"></canvas><div><span class="kicker">Fase ${n} · ${esc(f.cuando)}</span><h2>${esc(f.nombre)}</h2><p>${esc(f.parrafo || f.que)}</p></div></div>`
      + (f.activa ? '' : `<div class="plan-aviso" role="status"><b>Todavía no se abre.</b><span>Esta fase se abre el ${esc(fecha(f.abre))}. Lo que ves abajo es lo que va a traer${trae.length ? ` (${esc(trae.join(' · '))})` : ''}: por ahora no responde al clic.</span></div>`);
    seleccion=FASES.indexOf(f)
    dibujar(caja.querySelector('canvas'))(seleccion)
    window.scrollTo({ top: 0, behavior: 'instant' });
    /* El mapa de Leaflet mide su caja al crearse: si estuvo oculto, se le avisa. */
    setTimeout(() => { window.dispatchEvent(new Event('resize')); window.reencuadrarMapas?.(); }, 0);
  }

  /* La etapa abierta se recuerda en la pestaña: al volver de un panel (botón
     atrás del navegador o «Tablero», los dos llegan con ?abrir=1) se reabre
     esa etapa y no la portada de las cinco, que obligaba a buscarla otra vez. */
  const claveFase = () => 'c360-fase-abierta' + (window.C360Cand?.sufijo() || '');
  function guardarFase(id) {
    document.dispatchEvent(new Event('c360:fase'));
    try { id ? sessionStorage.setItem(claveFase(), id) : sessionStorage.removeItem(claveFase()); } catch {} }
  function mostrar() { portada() }

  global.C360Plan = { mostrar, abrir, portada, FASES, get fase() { return FASE; } };
})(window);
