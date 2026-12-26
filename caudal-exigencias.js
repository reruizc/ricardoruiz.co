/* caudal-exigencias.js · qué le exigiría el Congreso a una empresa.
   window.exigPintar(raiz, D) pinta la vista en `raiz` (un nodo con id="exig").
   La usan la página de Caudal (caudal-exigencias.html) y los archivos sueltos
   que genera tools/caudal/analisis/prototipo_empresa.py: es una sola pieza.
   D = {quien, tarjetas, tabla?, reloj, reloj_sub, movidas?, frentes, proyectos, fuera?, corte} */
window.exigPintar=function(raiz,D){
raiz.innerHTML=`  <h1 id="h1"></h1>
  <p class="lead" id="lead"></p>
  <div class="claves" id="claves"></div>

  <section id="sim">
    <h2 id="tt"></h2>
    <p class="sub" id="ts"></p>
    <div class="tabla"><table id="tabla"></table></div>
    <div class="leyenda"><span><i class="duro"></i>Más exigente</span><span><i class="medio"></i>Intermedio</span><span><i></i>Menos exigente o no lo regula</span></div>
  </section>

  <section id="rel">
    <h2>Los relojes más cortos</h2>
    <p class="sub" id="rs"></p>
    <div class="reloj" id="reloj"></div>
  </section>

  <section id="mov" hidden>
    <h2>Lo que movieron las ponencias</h2>
    <p class="sub">Esto cambió después de radicado el proyecto. Toca uno para ver el texto viejo y el nuevo.</p>
    <div class="gente" id="movidas"></div>
  </section>

  <section id="lista-ancla">
    <h2>Obligación por obligación</h2>
    <p class="sub">Abre un proyecto y toca cualquier obligación para ver el artículo del que sale.</p>
    <div class="filtros" id="filtros"></div>
    <div id="lista"></div>
  </section>

  <section id="empuja">
    <h2>Quién los empuja</h2>
    <p class="sub">Congresistas que firman dos o más de estos proyectos. Toca un nombre para ver solo los suyos.</p>
    <div class="gente" id="gente"></div>
  </section>

  <div class="pie"><ul id="pie"></ul></div>

<div class="velo" id="velo"></div>
<aside class="hoja" id="hoja" role="dialog" aria-modal="true" aria-label="Artículo"></aside>`;
const $=s=>raiz.querySelector(s),P=Object.fromEntries(D.proyectos.map(p=>[p.id,p]));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const est={frente:null,plazo:false,quien:null,ab:new Set()};
const total=D.proyectos.reduce((a,p)=>a+p.obl.length,0),conPlazo=D.proyectos.reduce((a,p)=>a+p.obl.filter(o=>o.plazo).length,0);
const T=D.totales||{p:D.proyectos.length,o:total,z:conPlazo};
$('#lead').innerHTML=`<b>${T.p} proyectos</b> le impondrían <b>${T.o} obligaciones</b>, ${T.z} de ellas con plazo. Ninguno es ley todavía.`;

$('#h1').textContent='Lo que el Congreso le exigiría a '+D.quien;
$('#claves').innerHTML=D.tarjetas.map((c,i)=>`<button class="clave ${i?'':'ppal'}" ${c.pry?`data-pry="${c.pry}"`:'data-ir="#sim"'}><strong>${esc(c.t)}</strong><p>${esc(c.d)}</p><em>${esc(c.b||'Ver el proyecto')}</em></button>`).join('');
if(D.tabla){$('#tt').textContent=D.tabla.titulo;$('#ts').textContent=D.tabla.sub}else $('#sim').remove();
if(D.reloj.length)$('#rs').textContent=D.reloj_sub;else $('#rel').remove();
if(D.movidas&&D.movidas.length){$('#mov').hidden=false;$('#movidas').innerHTML=D.movidas.map(([t,d,i,a])=>`<button data-cam="${i}|${a}"><div><b>${esc(t)}</b><small>${esc(d)}</small></div><span>${esc(P[i].num)}</span></button>`).join('')}

/* tabla comparativa */
if(D.tabla)(()=>{const C=D.tabla.compara,f=C.filas,ids=Object.keys(C).filter(k=>k!=='filas'&&P[k]);
 $('#tabla').innerHTML='<thead><tr><th></th>'+ids.map(i=>`<th><button data-pry="${i}">${esc(P[i].corto)}<small>${esc(P[i].num)}<br>${esc(P[i].principal)}</small></button></th>`).join('')+'</tr></thead><tbody>'+
 f.map((n,k)=>`<tr><th>${esc(n)}</th>`+ids.map(i=>{const [t,a,g]=C[i][k];const c=(g?`<i class="${g}"></i>`:'')+esc(t);return `<td>${a?`<button data-art="${i}|${a}">${c}<small>Artículo ${a}</small></button>`:c}</td>`}).join('')+'</tr>').join('')+'</tbody>'})();

if(D.reloj.length)$('#reloj').innerHTML=D.reloj.map(([b,t,i])=>`<button data-pry="${i}"><b>${esc(b)}</b><span>${esc(t)}</span></button>`).join('');

/* personas */
const gente={};D.proyectos.forEach(p=>p.autores.forEach(a=>{(gente[a.n]=gente[a.n]||{b:a.b,p:[]}).p.push(p)}));
const top=Object.entries(gente).filter(([,g])=>g.p.length>1).sort((a,b)=>b[1].p.length-a[1].p.length||a[0].localeCompare(b[0])).slice(0,16);
if(!top.length)$('#empuja').remove();else $('#gente').innerHTML=top.map(([n,g])=>`<button data-quien="${esc(n)}"><div><b>${esc(n)}</b><small>${esc(g.b||'')}</small></div><span>${g.p.length} proyectos: ${esc([...new Set(g.p.map(p=>D.frentes.find(f=>f.id===p.frente).n.toLowerCase().replace('sim','SIM')))].join(', '))}</span></button>`).join('');

function filtros(){
 const n=id=>D.proyectos.filter(p=>!id||p.frente===id).length;
 $('#filtros').innerHTML=`<button class="chip" data-f="" aria-pressed="${!est.frente}">Todos<span>${n()}</span></button>`+
 D.frentes.filter(f=>n(f.id)).map(f=>`<button class="chip" data-f="${f.id}" aria-pressed="${est.frente===f.id}">${esc(f.n)}<span>${n(f.id)}</span></button>`).join('')+
 `<button class="chip plazo" data-plazo aria-pressed="${est.plazo}">Solo con plazo</button>`+
 `<div class="quien ${est.quien?'on':''}">Firmados por ${esc(est.quien||'')} <button class="chip" data-quita>Quitar</button></div>`}
const fecha=f=>new Date(f+'T12:00').toLocaleDateString('es-CO',{day:'numeric',month:'long'});
function lista(){
 const ps=D.proyectos.filter(p=>(!est.frente||p.frente===est.frente)&&(!est.quien||p.autores.some(a=>a.n===est.quien)));
 $('#lista').innerHTML=ps.map(p=>{const ob=p.obl.map((o,i)=>[o,i]).filter(([o])=>!est.plazo||o.plazo);if(!ob.length)return'';
  const c=p.cambio,av=p.av;
  return `<article class="pry ${est.ab.has(p.id)?'ab':''}" id="${esc(p.id)}"><button class="cab" data-abre="${p.id}" aria-expanded="${est.ab.has(p.id)}"><div><h3>${esc(p.corto)}</h3><div class="meta">${esc(p.num)} · ${esc(p.principal)} · Radicado el ${fecha(p.fecha)} · ${av?`<b>${p.etapa}</b>`:p.etapa}</div></div><div class="tot">${ob.length}<small>${ob.length===1?'obligación':'obligaciones'}</small></div></button>
  <div class="cuerpo"><div><div class="dentro"><p class="res">${esc(p.resumen)}</p>${p.alcance?`<p class="aviso">${esc(p.alcance)}</p>`:''}${c?cambios(p):''}
  <ul class="obl">${ob.map(([o,i])=>`<li class="${o.salio?'fue':''}"><button data-obl="${p.id}|${i}"><span>${esc(o.que)}</span><span class="pl">${esc(o.salio?'Salió en la ponencia':o.plazo||'')}</span><span class="ar">${o.art||o.salio?'Artículo '+(o.art||o.salio):''}</span></button></li>`).join('')}</ul>
  <p class="firma">Firman ${p.firmantes}: ${p.autores.map(a=>`<button data-quien="${esc(a.n)}">${esc(a.n)}</button>`).join(', ')}.</p></div></div></div></article>`}).join('')||'<p class="sub">Ningún proyecto cumple ese filtro.</p>'}
const pl=(n,a,b)=>n===1?a:n+' '+b;
function cambios(p){const c=p.cambio,L=c.lista;if(!L.length)return `<p class="aviso">La ponencia (Gaceta ${c.g}) no cambió el articulado.</p>`;
 const x=[c.m&&'cambió '+pl(c.m,'un artículo','artículos'),c.n&&'agregó '+pl(c.n,'uno','artículos'),c.e&&'quitó '+pl(c.e,'uno','artículos')].filter(Boolean);
 return `<div class="cam"><p><b>La ponencia ${x.join(', ').replace(/, ([^,]*)$/,' y $1')}</b> (Gaceta ${c.g}).${p.de_pon?'':' Las obligaciones de abajo se leyeron del radicado.'}</p><div>${L.map((z,i)=>`<button class="chip" data-cam="${p.id}|i${i}">${z.c==='eliminado'?(z.sust?'Otro texto: el ':'Salió el ')+z.a:z.c==='nuevo'?'Nuevo el '+z.n:'Artículo '+z.n}</button>`).join('')}</div></div>`}
function hojaCambio(p,k){const L=p.cambio.lista,z=k[0]==='i'?L[+k.slice(1)]:L.find(x=>String(k[0]==='a'?x.a:x.n)===k.slice(1));if(!z)return;
 const q=z.c==='eliminado'?(z.sust?'Este artículo se cambió por otra redacción':'Este artículo salió'):z.c==='nuevo'?'Este artículo es nuevo':`Cambió el artículo ${z.n}`+(z.a&&z.a!==z.n?` (era el ${z.a})`:'');
 let t=esc(z.txt);z.entran.forEach(f=>{const e=esc(f);t=t.replace(e,`<mark>${e}</mark>`)});
 abre(`<h3>${q}</h3><p class="de">${esc(p.corto)} · ${esc(p.num)}<br>Ponencia, Gaceta ${p.cambio.g}</p>`+(z.pq?`<div class="pq"><h4>Por qué lo cambiaron</h4><p>${esc(z.pq)}</p><small>Dice el pliego: «${esc(z.cita)}»</small></div>`:'')+(z.salen.length?`<h4>Lo que salió</h4><div class="art va">${z.salen.map(f=>`<p>${esc(f)}</p>`).join('')}</div>`:'')+`<h4>${z.c==='eliminado'?'Lo que decía':'Cómo quedó'}</h4><div class="art ${z.c==='eliminado'?'va':''}">${t}</div>`)}
function abre(h){$('#hoja').innerHTML='<button class="cerrar">Cerrar</button>'+h;$('#hoja').scrollTop=0;$('#hoja').classList.add('on');$('#velo').classList.add('on');document.body.classList.add('ex-abierto');$('#hoja .cerrar').focus({preventScroll:true})}
function hoja(p,titulo,art,frase,viejo){
 let t=esc((viejo?p.viejos:p.arts)[art]||'');
 if(frase){const q=new Set(norm(frase).match(/[a-zñ]{5,}/g)?.map(w=>w.slice(0,6)));
  t=t.split(/(?<=[.;:])\s+/).map(s=>{const w=norm(s).match(/[a-zñ]{5,}/g)||[];return [s,w.filter(x=>q.has(x.slice(0,6))).length]});
  const mx=Math.max(...t.map(x=>x[1]));t=t.map(([s,n])=>n===mx&&mx>1?`<mark>${s}</mark>`:s).join(' ')}
 $('#hoja').innerHTML=`<button class="cerrar">Cerrar</button><h3>${esc(titulo)}</h3><p class="de">${esc(p.corto)} · ${esc(p.num)}<br>Artículo ${art}, texto del ${!viejo&&/^pon/.test(p.fuente)?esc(p.fuente).replace('ponencia','la ponencia').replace('del la','de la'):'radicado'}</p><div class="art">${t}</div>`.replace('texto del la ponencia','texto de la ponencia');
 $('#hoja').scrollTop=0;$('#hoja').classList.add('on');$('#velo').classList.add('on');document.body.classList.add('ex-abierto');$('#hoja .cerrar').focus({preventScroll:true})}
let volver=null;
const cierra=()=>{$('#hoja').classList.remove('on');$('#velo').classList.remove('on');document.body.classList.remove('ex-abierto');volver?.focus?.({preventScroll:true})};
function ve(id){est.frente=null;est.quien=null;est.plazo=false;est.ab=new Set([id]);filtros();lista();raiz.querySelector('#'+CSS.escape(id)).scrollIntoView({block:'start',behavior:'instant'})}
raiz.onclick=(e=>{const b=e.target.closest('button');if(e.target.id==='velo')return cierra();if(!b)return;const d=b.dataset;
 if(b.classList.contains('cerrar'))return cierra();
 if(d.ir)return $(d.ir).scrollIntoView();
 if(d.pry)return ve(d.pry);
 if(d.art){volver=b;const [i,a]=d.art.split('|');return hoja(P[i],b.innerText.split('\n')[0],a)}
 if(d.obl){volver=b;const [i,k]=d.obl.split('|'),o=P[i].obl[k];if(o.salio)hoja(P[i],o.que,o.salio,o.que,true);else if(o.art)hoja(P[i],o.que,o.art,o.que);return}
 if(d.cam){volver=b;const [i,k]=d.cam.split('|');return hojaCambio(P[i],k)}
 if(d.abre){const a=raiz.querySelector('#'+CSS.escape(d.abre));const on=a.classList.toggle('ab');b.setAttribute('aria-expanded',on);on?est.ab.add(d.abre):est.ab.delete(d.abre);return}
 if('f'in d){est.frente=d.f||null;filtros();lista();return}
 if('plazo'in d){est.plazo=!est.plazo;filtros();lista();return}
 if('quita'in d){est.quien=null;filtros();lista();return}
 if(d.quien){est.quien=d.quien;est.frente=null;est.plazo=false;filtros();lista();$('#lista-ancla').scrollIntoView();return}});
document.onkeydown=e=>{if(e.key==='Escape')cierra()};
$('#pie').innerHTML=[`Corte: ${D.corte}. Lectura del articulado con un modelo local; ${D.auto?'las tarjetas del comienzo salen solas de esa lectura y no se han revisado a mano':'la tabla y las tarjetas del comienzo se verificaron a mano contra el texto'}.`,'Las obligaciones de la lista no se han revisado una por una. El artículo que se muestra se ubica por coincidencia de palabras.','Solo cuenta lo que recae sobre la empresa: lo que el proyecto le exige al usuario, al Ministerio o a otra entidad queda por fuera.','La bancada es la lista por la que cada congresista salió elegido.',D.fuera].filter(Boolean).map(x=>`<li>${x}</li>`).join('');
filtros();lista();
};
