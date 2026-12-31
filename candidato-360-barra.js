(()=>{
 const bar=document.querySelector('nav.topbar'), links=bar.querySelector('.nav-left')
 const css=document.createElement('style')
 css.textContent=`
 nav.topbar.c360bar{flex-wrap:nowrap!important;white-space:nowrap;overflow:visible!important;position:sticky!important;top:0;z-index:100!important}
 nav.c360bar .nav-left,nav.c360bar .nav-auth{flex-wrap:nowrap!important}
 nav.c360bar .nav-left{order:3;display:flex!important;align-items:center;gap:12px;margin-left:auto;flex:none}
 nav.c360bar .nav-auth{display:flex!important;flex:none}
 nav.c360bar .nav-planes,nav.c360bar .nav-login,nav.c360bar .nav-salir{display:inline-flex!important}
 nav.c360bar .nav-right{display:contents!important}
 .c360toggle{display:none;background:transparent;border:0;padding:10px;color:var(--ink);cursor:pointer}
 nav.c360bar.compact .c360toggle{display:flex}
 nav.c360bar.compact .nav-left{display:none!important;position:absolute;left:8px;top:100%;max-height:75vh;overflow:auto;width:min(330px,95vw);background:#fffaf7;padding:18px;box-shadow:0 12px 34px #35160925;border-radius:16px}
 nav.c360bar.compact.open .nav-left,nav.c360bar.compact .nav-auth{display:flex!important;flex-direction:column;align-items:stretch;gap:12px!important}
 nav.c360bar.compact .nav-left>*{margin:0!important}
 nav.c360bar.compact .nav-left a,nav.c360bar.compact .nav-left button{justify-content:center;min-height:40px}
 `
 document.head.append(css)
 links.id='acciones360'
 const btn=document.createElement('button')
 btn.className='c360toggle';btn.type='button';btn.setAttribute('aria-label','Menú de Candidato 360');btn.setAttribute('aria-controls',links.id)
 btn.innerHTML='<svg width="23" height="20" viewBox="0 0 23 20" aria-hidden="true"><path d="M1 3H22M1 10H22M1 17H22" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>'
 bar.prepend(btn);bar.classList.add('c360bar')
 function open(on){bar.classList.toggle('open',on);btn.setAttribute('aria-expanded',String(on))}
 btn.onclick=()=>open(!bar.classList.contains('open'))
 document.addEventListener('click',e=>{if(!btn.contains(e.target)&&!e.target.closest('.nav-left select'))open(false)})
 bar.addEventListener('keydown',e=>{if(e.key==='Escape'){open(false);btn.focus()}})
 bar.addEventListener('focusout',e=>{if(e.relatedTarget&&!bar.contains(e.relatedTarget))open(false)})
 function fit(){
 bar.classList.remove('compact')
 const tight=bar.scrollWidth>bar.clientWidth||links.getBoundingClientRect().right>bar.clientWidth-10
 bar.classList.toggle('compact',tight)
 if(!tight)open(false)
 }
 open(false);fit();document.fonts.ready.then(fit);addEventListener('resize',fit)
 new MutationObserver(fit).observe(links,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','style']})
})()
