/* candidato-360-cand.js — varias candidaturas en una misma cuenta (dic-2026)
   ═══════════════════════════════════════════════════════════════════════════
   Un consultor lleva varias campañas con su cuenta personal. El cupo lo da el
   worker (/c360/me → cupo, candidaturas); con cupo 1 —todas las cuentas de
   siempre— este archivo no pinta nada ni cambia ninguna petición.

   Cada petición a /c360/* lleva ?cand=N y el worker guarda aparte la campaña,
   las visitas, la escucha y el briefing de cada una. Va antes que
   candidato-360-panel.js y candidato-360.js.

   Cuál está abierta: la de la URL (?cand=N) → la de esta pestaña → la última
   que se abrió. La pestaña manda sobre la última para poder tener dos
   candidaturas abiertas a la vez sin que una guarde sobre la otra. */
(function (global) {
  'use strict';
  const LLAVE = 'c360-cand';
  const leer = s => { try { return s().getItem(LLAVE); } catch { return null; } };
  const valido = v => /^\d{1,2}$/.test(v || '') && Number(v) >= 1 ? Number(v) : 0;
  let n = valido(new URLSearchParams(location.search).get('cand')) || valido(leer(() => sessionStorage)) || valido(leer(() => localStorage)) || 1;
  let cupo = 1, lista = [], siguiente = 0, conPago = false;
  const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));

  function recordar() {
    try { sessionStorage.setItem(LLAVE, n); } catch {}
    try { localStorage.setItem(LLAVE, n); } catch {}
  }
  /* Lo que respondió /c360/me. Un worker sin cupos deja todo en 1. */
  function recibir(d) {
    cupo = Number(d?.cupo) || 1; lista = Array.isArray(d?.candidaturas) ? d.candidaturas : [];
    n = Number(d?.cand) || 1;
    /* La que sigue puede pasar del cupo: es otra candidatura que se paga aparte. */
    siguiente = Number(d?.siguiente) || 0; conPago = !!d?.sigueConPago;
    if (varias()) {
      const u = new URL(location.href);
      u.searchParams.set('cand', n);
      history.replaceState(history.state, '', u);
    }
    recordar();
  }
  const url = path => n > 1 && path.startsWith('/c360/') ? `${path}${path.includes('?') ? '&' : '?'}cand=${n}` : path;
  /* Para las llaves del navegador que van por cuenta y no por candidatura. */
  const sufijo = () => n > 1 ? `#${n}` : '';
  const varias = () => cupo > 1 || n > 1 || (siguiente > 0 && lista.length > 0);
  function libre() { if (siguiente) return siguiente; for (let i = 1; i <= cupo; i++) if (!lista.some(c => c.n === i)) return i; return 0; }
  const CORP = { jal: 'JAL', concejo: 'Concejo', alcaldia: 'Alcaldía', asamblea: 'Asamblea', gobernacion: 'Gobernación' };
  const tit = s => String(s || '').toLowerCase().replace(/(^|[\s(\-.])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y) /g, m => m.toLowerCase());
  const detalle = c => [CORP[c.corp], tit(c.lugar)].filter(Boolean).join(' · ');
  const etiqueta = c => tit(c.nombre) + (detalle(c) ? ` · ${detalle(c)}` : '');

  function selector() {
    if (!varias()) return '';
    const aca = lista.some(c => c.n === n), nueva = libre();
    return `<select class="nav-cand" aria-label="Candidatura abierta" onchange="C360Cand.ir(this.value)">` +
      (aca ? '' : `<option value="${n}" selected>${lista.length ? 'Agregando otra' : 'Candidatura nueva'}</option>`) +
      lista.map(c => `<option value="${c.n}"${c.n === n ? ' selected' : ''}>${esc(etiqueta(c))}</option>`).join('') +
      (nueva && aca ? `<option value="${nueva}">+ Agregar candidatura${conPago ? ' (se paga aparte)' : ''}</option>` : '') + '</select>';
  }
  /* Cambiar recarga la página: así no queda en memoria nada de la anterior. */
  function ir(valor) {
    const v = valido(String(valor)); if (!v) return;
    const existe = lista.some(c => c.n === v), enCrm = /(^|\/)candidato-360(\.html)?$/.test(location.pathname);
    location.href = existe && !enCrm ? `${location.pathname}?cand=${v}` : `candidato-360.html?cand=${v}${existe ? '&abrir=1' : ''}`;
  }
  window.addEventListener('pageshow', ev => {
    if (!ev.persisted) return;
    recordar();
    document.querySelectorAll('.nav-cand').forEach(select => { select.value = String(n); });
  });
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[href]');
    if (!a || !varias()) return;
    const u = new URL(a.href);
    if (u.origin !== location.origin || !/\/candidato-360(?:-[a-z-]+)?\.html$/.test(u.pathname) || u.searchParams.has('cand')) return;
    u.searchParams.set('cand', n);
    a.href = u.href;
  }, true);
  const est = document.createElement('style');
  est.textContent = '.nav-cand{font:500 15px elza,"Helvetica Neue",Helvetica,Arial,sans-serif;max-width:270px;padding:8px 11px;border:1.5px solid #ecccc0;background:#fffaf7;color:#0d1017;border-radius:12px;cursor:pointer;text-overflow:ellipsis}@media(max-width:700px){.nav-cand{max-width:46vw}}';
  document.head.append(est);

  global.C360Cand = { url, recibir, selector, ir, sufijo, varias, libre, etiqueta, get n() { return n; }, get conPago() { return conPago; }, get cupo() { return cupo; }, get lista() { return lista; } };
})(window);
