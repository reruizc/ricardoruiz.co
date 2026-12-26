/* caudal-fondo.js · la ficha de los proyectos leídos a fondo.
   caudal-app.js pinta la ficha de siempre y al final llama CaudalFondo.montar(modalCard, f). Si el proyecto está
   en LEIDOS y quien mira tiene acceso, esto pone encima la ficha nueva y guarda la de siempre, con sus
   botones vivos, en la pestaña Trámite (menos la lectura automática del articulado). En cualquier otro caso (otro proyecto, sin acceso, falla el worker) no
   cambia nada: queda la ficha de siempre.
   Los textos NO viven aquí: llegan de POST /caudal/fondo (worker rr-auth), detrás del acceso.
   Se suben con tools/caudal/analisis/publicar_fondo.py. */
(function(){
'use strict';
const LEIDOS=new Set(['061/25','074/25','102/25','119/25','178/25'].map(n=>n+'|2025-2026'));   // número de Senado | legislatura
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname), Q=new URLSearchParams(location.search);
const API=LOCAL&&Q.get('api')||'https://rr-auth.reruizc.workers.dev';
const e=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), lim=s=>s.replace(/\s+/g,' ').trim();
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fe=s=>`${+s.slice(8,10)} de ${MES[+s.slice(5,7)-1]} de ${s.slice(0,4)}`, gac=g=>`Gaceta ${+g.split('-')[0]} de ${g.split('-')[1]}`;
const TAB=[['art','Artículos'],['mov','Quién se ha movido'],['cam','Qué cambió'],['apoyo','En qué se apoya'],['ante','Vacíos y antecedentes'],['tram','Trámite']];
const VE={no:['No coincide','mal','#b4322a'],sin:['Sin fuente','amb','#c98a2b'],parte:['A medias','amb','#e3bd7f'],pend:['Sin comprobar','','#b3b9c4'],ok:['Confirmado','ok','#008074']};
const GR=[['En contra','mal',/archiv|que no siga|no viable/i],['Con cambios o dudas','amb',/reparos|pide cambios|dudas/i],['Cambiaron el texto','ok',/cambi(ó|aron) el texto/i],['A favor','ok',/a favor/i],['Otros','',/./]];

async function pide(num,leg){
  const tk=localStorage.getItem('rr-token'), acc=(Q.get('acceso')||'').trim();
  if(!tk&&!acc) return null;
  let c=null; try{ c=JSON.parse(sessionStorage.getItem('caudal-ctx')||'null'); }catch(_){}
  const r=await fetch(API+'/caudal/fondo',{method:'POST',signal:AbortSignal.timeout(8000),headers:Object.assign({'Content-Type':'application/json'},tk?{Authorization:'Bearer '+tk}:{}),
    body:JSON.stringify(Object.assign({num,leg},c&&c.nombre?{nombre:c.nombre,nombres:c.nombres}:{},acc?{_guest:acc}:{}))});
  if(!r.ok) return null;
  const d=await r.json(); if(!d.ok||!d.acceso||!d.p) return null;
  d.cliente=c&&c.nombre||''; return d;
}

async function montar(card,f){
  const num=String(f&&f.numero_senado||'').trim(), leg=String(f&&f.legislatura||'');
  if(!LEIDOS.has(num+'|'+leg)) return;
  const raiz=document.createElement('div'); raiz.id='fondo'; raiz.className='espera'; raiz.setAttribute('role','status'); raiz.textContent='Cargando la lectura…';
  const x=card.querySelector('.modal-close'); x.after(raiz);
  let d=null; try{ d=await pide(num,leg); }catch(_){}
  if(!raiz.isConnected) return;                       // mientras cargaba abrieron otra ficha
  if(!d) return raiz.remove();
  pintar(raiz,d,f,[...card.childNodes].filter(n=>n!==x&&n!==raiz));
}

function pintar(raiz,d,f,vieja){
const p=d.p, L=d.lentes, $=s=>raiz.querySelector(s);
/* la ficha de siempre se muda entera a Trámite; el esquema de fuerzas, a Quién se ha movido */
const tram=document.createElement('div'); tram.className='vieja'; tram.append(...vieja);
const art=tram.querySelector('.art-card'); art&&art.remove();       // lectura automática, a veces de otra gaceta: aquí manda la revisada
const fz=document.createElement('div'), esq=tram.querySelector('#fz-ficha');
fz.innerHTML='<h2>En la prensa y por bancadas</h2><p class="nota">Este esquema es automático. Fuera del Congreso solo cuenta a quien la prensa cita, no los conceptos de arriba.</p>'; if(esq) fz.append(esq);
/* si el proyecto avanzó o salió otra gaceta, esta lectura es de un texto anterior y hay que decirlo */
const movido=f.etapa_max!==d.etapa||f.resultado!=='EN_TRAMITE'||(f.gacetas||[]).some(g=>g.gaceta&&!p.gacetas.includes(g.gaceta));
let tab='art', fil='', suyo=L[d.suyo]?d.suyo:Object.keys(L).find(k=>L[k].todas)||null, k=suyo||(d.cliente?null:Object.keys(L)[0]);

const pie=x=>x.a?`Artículo ${x.a}`:x.g?gac(x.g):x.ir?'Ver '+TAB.find(t=>t[0]===x.ir)[1].toLowerCase():x.fuente;
const item=x=>x.fuente?`<li><div>${e(x.t)}<small>${e(x.fuente)}</small></div></li>`:`<li><button type="button" ${x.a?`data-art="${x.a}" data-f="${e(x.f)}"`:x.g?`data-gac="${x.g}" data-f="${e(x.f)}" data-t="${e(x.t)}"`:`data-ir="${x.ir}"`}>${e(x.t)}<small>${e(pie(x))}</small></button></li>`;
function lente(){
  const l=L[k], ks=Object.keys(L);
  if(!l) return `<p class="una">Todavía no hemos leído este proyecto para ${e(d.cliente)}.</p><p style="margin-bottom:12px">Puedes leerlo como:</p>${ks.map(q=>`<button type="button" class="otra" data-k="${q}">${e(L[q].nombre)}</button>`).join('')}`;
  const quien=d.cliente&&k===suyo?(l.todas?`${d.cliente}, como empleador`:`${d.cliente}, leída como ${l.un.replace(/^una? /,'')}`):l.un;
  return `<div class="lh"><b>Para ${e(quien)}</b>${ks.length>1?`<label>Leer como <select data-lente>${ks.map(q=>`<option value="${q}"${q===k?' selected':''}>${e(L[q].nombre)}</option>`).join('')}</select></label>`:''}</div>
  <p class="una">${e(l.una)}</p><div class="tres"><div><h3>Lo que te toca</h3><ul>${l.pide.map(item).join('')}</ul></div>
  <div><h3>Quién ha hablado</h3><p>${e(l.voz)}</p><ul>${l.q.map(q=>{const i=p.mov.findIndex(m=>m.q===q);return `<li><button type="button" data-mov="${i}">${e(q)}<small>${e(p.mov[i].pos)}</small></button></li>`}).join('')}</ul></div>
  <div><h3>Lo que se puede discutir</h3><ul>${l.disc.map(item).join('')}</ul></div></div>`;
}
function agenda(){const a=+new Date('2026-07-20'),b=+new Date(d.corte),x=q=>((+new Date(q)-a)/(b-a)*97+1).toFixed(2);
  return `<div class="ag" role="img" aria-label="${p.n} sesiones entre julio y el ${fe(d.corte)}">${p.fechas.map(q=>`<i style="left:${x(q)}%" title="${fe(q)}"></i>`).join('')}${[8,9,10,11,12].map(m=>`<span style="left:${x(`2026-${String(m).padStart(2,'0')}-01`)}%">${MES[m-1].slice(0,3)}</span>`).join('')}</div>`}
const corte=s=>{const a=+s.slice(-2);return `<a href="https://www.corteconstitucional.gov.co/relatoria/${a>90?1900+a:2000+a}/${s}.htm" target="_blank" rel="noopener">Leer la sentencia</a>`};
const PAN={
 art:()=>`<ul class="caja">${p.ojo.map(o=>`<li>${e(o)}</li>`).join('')}</ul><h3 style="margin:24px 0 8px">Toca un artículo para leerlo completo</h3><div class="caja">${p.arts.map(a=>`<div><button type="button" class="f" data-art="${a.n}"><span>Artículo ${a.n}</span><span>${e(a.q)}</span></button></div>`).join('')}</div>`,
 mov:()=>{const ya=new Set();return `<p class="res">${e(p.mov_res)}</p><div class="cols">${GR.map(([t,c,r])=>{const M=p.mov.filter((m,i)=>!ya.has(i)&&r.test(m.pos)&&ya.add(i));return M.length?`<div><h3><span class="${c}">${t}</span><span>${M.length}</span></h3>${M.map(m=>`<button type="button" class="act" data-mov="${p.mov.indexOf(m)}"><b>${e(m.q)}</b><span>${e(m.rol)}</span></button>`).join('')}</div>`:''}).join('')}</div>`},
 cam:()=>{const m=new Map();p.cambios.forEach(c=>m.has(c.paso)?m.get(c.paso).push(c):m.set(c.paso,[c]));return `<p class="res">${e(p.cambios_res)}</p><div class="lin"><h3>Radicado</h3><ul><li class="nada">${fe(p.fr)}</li></ul></div>${[...m].map(([t,C])=>`<div class="lin"><h3>${e(t)}</h3><ul>${C.map(c=>/^Sin cambios/.test(c.p)?`<li class="nada">${e(c.p)}</li>`:`<li>${e(c.p)}${c.cita?`<p class="cita">«${e(lim(c.cita))}»${c.v==='radicado'?' (texto radicado)':''}</p>`:''}</li>`).join('')}</ul></div>`).join('')}`},
 apoyo:()=>{const n=q=>p.apoyo.filter(a=>a.v===q).length,K=Object.keys(VE).filter(n);if(!K.includes(fil))fil='';
  return `<p class="res">${e(p.apoyo_res)}</p><div class="barv" aria-hidden="true">${K.map(q=>`<i style="flex:${n(q)};background:${VE[q][2]};opacity:${fil&&fil!==q?.25:1}"></i>`).join('')}</div><div class="fil"><button type="button" data-fil="" aria-pressed="${!fil}">Todo ${p.apoyo.length}</button>${K.map(q=>`<button type="button" data-fil="${q}" aria-pressed="${fil===q}">${VE[q][0]} ${n(q)}</button>`).join('')}</div>
  <div class="caja">${p.apoyo.filter(a=>!fil||a.v===fil).map(a=>`<details><summary><b>${e(a.p)}</b><i class="${VE[a.v][1]}">${VE[a.v][0]}</i><span>${e(a.f)}</span></summary><div><p>${e(a.dice)}</p>${a.cita?`<p class="cita">La ponencia dice: «${e(lim(a.cita))}»</p>`:''}${a.cita2?`<p class="cita">La sentencia dice: «${e(lim(a.cita2))}» ${corte(a.s)}</p>`:''}</div></details>`).join('')}</div>`},
 ante:()=>{const h=p.hi,R={si:['Sí','ok'],parte:['En parte','amb'],no:['No','mal']},fila=x=>`<li><b>${e(x.num)}</b>${x.c==='mismo'?'':', con una idea parecida'}. ${e(x.fin)}.<p class="cita">${x.f?x.f.slice(0,4):x.leg.slice(0,4)}. ${e(x.a.join(', '))}</p></li>`;
  return `<h3 style="margin-bottom:8px">Lo que responde la ponencia, y lo que no</h3><div class="caja">${h.preg.map(q=>`<details><summary><b>${e(q.q)}</b><i class="${R[q.respuesta][1]}">${R[q.respuesta][0]}</i></summary><div>${q.respuesta!=='no'&&q.dice?`<p>${e(q.dice)}</p>`:''}${q.respuesta!=='si'&&q.falta?`<p>${q.respuesta==='no'?'':'Falta: '}${e(q.falta)}</p>`:''}${q.cita?`<p class="cita">«${e(lim(q.cita))}»</p>`:''}</div></details>`).join('')}</div>
  ${h.hoy.length?`<h2>Parecidos que siguen vivos</h2><ul class="caja">${h.hoy.map(fila).join('')}</ul>`:''}<h2>Cuántas veces lo han intentado</h2>${h.res?`<p class="nota" style="margin-bottom:14px">${e(h.res)}</p>`:''}${h.antes.length?`<ul class="caja">${h.antes.map(fila).join('')}</ul>`:h.res?'':'<p class="nota">Ni la ponencia ni Caudal registran intentos anteriores.</p>'}`},
 tram:()=>`<h3>${p.n} veces en la agenda, sin votarse en plenaria</h3>${agenda()}<p class="peq">Cada punto es una sesión que lo tenía en su orden del día, incluidas las aplazadas. Contamos hasta el ${fe(d.corte)}.</p><h2>Texto que leímos</h2><p class="nota">Ponencia para segundo debate, Gaceta ${p.g.replace('/',' de ')}.</p><h2>Título oficial y registro</h2>`};

raiz.className=''; raiz.removeAttribute('role');
raiz.innerHTML=`<h2 class="tit" tabindex="-1">${e(p.nombre)}</h2><p class="lead">${e(p.resumen)}</p>
<p class="hechos"><b>${e(p.num)} Senado</b><span>${p.arts.length} artículos</span><span>${p.n} veces en la agenda desde julio</span>${movido?'':'<span class="mal">Se archiva si no termina antes del 20 de junio de 2027</span>'}</p>
${movido?`<p class="aviso">Este proyecto se movió después de nuestra lectura, que llega hasta el ${fe(d.corte)}. Lo más reciente está en Trámite.</p>`
 :'<ol class="paso"><li class="h"><b>Comisión del Senado</b>Aprobado</li><li class="s"><b>Plenaria del Senado</b>Es lo que sigue</li><li><b>Comisión de Cámara</b>Pendiente</li><li><b>Plenaria de Cámara</b>Pendiente</li></ol>'}
<section class="lente"></section>
<div class="tabs" role="tablist">${TAB.map(([q,t])=>`<button type="button" role="tab" id="fondo-t-${q}" aria-controls="fondo-pan" data-tab="${q}">${t}</button>`).join('')}</div><div class="pan" id="fondo-pan" role="tabpanel"></div>`;
raiz.append(tram); if(esq) raiz.append(fz);
$('.lente').innerHTML=lente();
const caja=raiz.closest('.modal');
function pan(sube){
  raiz.querySelectorAll('[role=tab]').forEach(b=>{const s=b.dataset.tab===tab;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1});
  const n=document.createElement('div'); n.className='pan'; n.id='fondo-pan'; n.setAttribute('role','tabpanel'); n.setAttribute('aria-labelledby','fondo-t-'+tab); n.innerHTML=PAN[tab]();
  $('#fondo-pan').replaceWith(n);
  tram.hidden=tab!=='tram'; fz.hidden=tab!=='mov';            // se esconden, no se sacan: cargan por su cuenta y se buscan por id
  const T=$('.tabs'), a=$('[aria-selected=true]'); T.scrollLeft=a.offsetLeft-T.offsetLeft-20;
  if(!caja) return; const y=caja.scrollTop+n.getBoundingClientRect().top-caja.getBoundingClientRect().top-T.offsetHeight;
  if(sube||caja.scrollTop>y) caja.scrollTop=y;
}
/* ── hoja lateral: va en <body> porque el modal tiene backdrop-filter y ahí adentro «fixed» no es fijo ── */
let vuelve=null;
function cierra(){const h=document.getElementById('fondo-hoja');if(!h)return false;h.remove();document.getElementById('fondo-velo').remove();removeEventListener('keydown',tecla,true);vuelve&&vuelve.isConnected&&vuelve.focus({preventScroll:true});return true}
function tecla(v){
  if(v.key==='Escape'){v.stopImmediatePropagation();v.preventDefault();cierra()}         // solo la hoja, no la ficha
  if(v.key==='Tab'){const F=[...document.querySelectorAll('#fondo-hoja button,#fondo-hoja a')],a=F[0],z=F[F.length-1],o=document.activeElement;if(v.shiftKey&&o===a){v.preventDefault();z.focus()}else if(!v.shiftKey&&o===z){v.preventDefault();a.focus()}}
}
function abre(h,b){cierra();vuelve=b;const v=document.createElement('div');v.id='fondo-velo';const a=document.createElement('aside');a.id='fondo-hoja';a.setAttribute('role','dialog');a.setAttribute('aria-modal','true');a.setAttribute('aria-label','Detalle');
  a.innerHTML='<button type="button" class="x">Cerrar</button>'+h;v.onclick=cierra;a.querySelector('.x').onclick=cierra;document.body.append(v,a);addEventListener('keydown',tecla,true);a.querySelector('.x').focus({preventScroll:true});
  const m=a.querySelector('mark');m&&setTimeout(()=>m.scrollIntoView({block:'center'}),320)}
const letra=c=>/[a-z0-9áéíóúñ]/i.test(c);
function marca(t,s){if(!s)return e(t);const q=[...s.toLowerCase()].filter(letra).join(''),A=[...t];let j='';const ix=[];A.forEach((c,i)=>{if(letra(c)){j+=c.toLowerCase();ix.push(i)}});const i=j.indexOf(q);if(i<0)return e(t);
  const a=ix[i],b=ix[i+q.length-1]+1;return e(A.slice(0,a).join(''))+'<mark>'+e(A.slice(a,b).join(''))+'</mark>'+e(A.slice(b).join(''))}
function hArt(n,s,b){const a=p.arts.find(q=>+q.n===+n);abre(`<h2>Artículo ${n}</h2><p class="peq" style="margin:0">${e(p.nombre)}, ${e(p.num)} Senado<br>Texto de la ponencia, Gaceta ${p.g.replace('/',' de ')}</p>${marca(a.tx,s).split(/\n\n+/).map(q=>`<p>${q}</p>`).join('')}`,b)}
function hMov(i,b){const m=p.mov[i];abre(`<h2>${e(m.q)}</h2><p class="peq" style="margin:0">${e(m.rol)}</p><p><b class="${m.c==='ur'?'mal':m.c==='ok'?'ok':'amb'}">${e(m.pos)}</b></p><p>${e(m.p)}</p>${m.cita?`<p class="cz">«${e(lim(m.cita))}»</p>`:''}<p class="peq">${gac(m.g)}</p>`,b)}

raiz.addEventListener('click',v=>{
  const b=v.target.closest('button'); if(!b||tram.contains(b)||fz.contains(b)) return; const q=b.dataset;
  if(q.tab){tab=q.tab;pan()} else if(q.ir){tab=q.ir;fil='';pan(true)} else if(q.k){k=q.k;$('.lente').innerHTML=lente()}
  else if(q.art)hArt(q.art,q.f,b); else if(q.mov)hMov(+q.mov,b); else if(q.gac)abre(`<h2>${e(q.t)}</h2><p class="cz">«${e(q.f)}»</p><p class="peq">${gac(q.gac)}</p>`,b);
  else if('fil' in q){fil=q.fil;pan();$(`[data-fil="${fil}"]`).focus({preventScroll:true})}
});
raiz.addEventListener('change',v=>{ if('lente' in v.target.dataset){k=v.target.value;$('.lente').innerHTML=lente();$('[data-lente]').focus()} });
raiz.addEventListener('keydown',v=>{
  if(v.target.getAttribute('role')!=='tab'||!/^Arrow(Left|Right)$/.test(v.key)) return; v.preventDefault();
  const i=TAB.findIndex(t=>t[0]===tab); tab=TAB[(i+(v.key==='ArrowRight'?1:TAB.length-1))%TAB.length][0]; pan(); $('[aria-selected=true]').focus({preventScroll:true});
});
pan();
}
window.CaudalFondo={montar};
})();
