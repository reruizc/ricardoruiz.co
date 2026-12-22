/* candidato-360-pago.js — pagar una candidatura y dejarla renovándose sola (dic-2026)
   ═══════════════════════════════════════════════════════════════════════════
   Lo usan candidato-360.html (activar) y dashboard.html (cambiar el medio de
   pago, cancelar, reactivar).

     C360Pago.abrir({ api, n, campana, slugs, nombre, ciclo, alTerminar })
     C360Pago.cancelar({ api, n, nombre, hasta, alTerminar })

   `api(ruta, opciones)` → { ok, status, data } es la de cada página: lleva la
   sesión y la candidatura (?cand=N). El precio NO sale de aquí: lo cotiza el
   worker. Los datos de la tarjeta los recibe Wompi en su propia ventana; a esta
   página solo llega un token de un uso. */
(function (global) {
  'use strict';
  const WIDGET = 'https://checkout.wompi.co/widget.js';
  const TERMINOS = 'https://wompi.com/assets/downloadble/reglamento-Usuarios-Colombia.pdf';
  const DATOS = 'https://wompi.com/assets/downloadble/autorizacion-tratamiento-datos-personales.pdf';
  const CORP = { jal: 'Junta Administradora Local', concejo: 'Concejo', alcaldia: 'Alcaldía', asamblea: 'Asamblea', gobernacion: 'Gobernación' };
  const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const cop = v => '$' + Math.round(Number(v) || 0).toLocaleString('es-CO');
  const fecha = v => new Date(v).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
  const tit = s => String(s || '').toLowerCase().replace(/(^|[\s(\-.])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y) /g, m => m.toLowerCase());

  const est = document.createElement('style');
  est.textContent = `.cp-fondo{position:fixed;inset:0;z-index:99000;display:grid;place-items:center;padding:16px;background:rgba(6,14,28,.66);overflow:auto;cursor:auto}
.cp{width:min(480px,100%);background:#fffdf8;color:#102238;padding:28px;font:400 16px/1.5 "Helvetica Neue",Manrope,Helvetica,Arial,sans-serif;box-shadow:0 24px 70px rgba(0,0,0,.35)}
.cp h2{font-size:25px;line-height:1.15;font-weight:700;letter-spacing:-.02em;margin:0 0 4px;text-transform:none;color:inherit}
.cp p{margin:0 0 14px;font-size:16px;color:inherit}.cp .cp-sub{color:#4a5a70}
.cp dl{margin:18px 0;border-top:1px solid #d5d8dd}.cp dl div{display:flex;justify-content:space-between;gap:18px;padding:11px 0;border-bottom:1px solid #d5d8dd}
.cp dt{color:#4a5a70}.cp dd{margin:0;text-align:right;font-weight:600}
.cp:focus{outline:none}.cp label{display:grid;grid-template-columns:20px 1fr;gap:11px;font:400 15px/1.45 inherit;font-family:inherit;font-weight:400;font-size:15px;line-height:1.45;text-transform:none;letter-spacing:normal;color:inherit;margin:0 0 18px;cursor:pointer}.cp input{width:18px;height:18px;margin:2px 0 0;accent-color:#0047ff}
.cp a{color:#0039cc;text-decoration:underline}.cp-b{display:flex;flex-wrap:wrap;gap:10px}
.cp button{font:600 16px/1 inherit;font-family:inherit;padding:14px 20px;border:1px solid #102238;background:transparent;color:#102238;cursor:pointer;border-radius:0}
.cp button.si{background:#0047ff;border-color:#0047ff;color:#fff}.cp button.no{background:#a3182b;border-color:#a3182b;color:#fff}.cp button:disabled{opacity:.45;cursor:not-allowed}
.cp button:focus-visible,.cp a:focus-visible{outline:2px solid #0047ff;outline-offset:3px}.cp .cp-mal{color:#a3182b;font-weight:500}.cp .cp-mal:empty{display:none}
@media(max-width:480px){.cp{padding:22px 18px}.cp-b button{flex:1 1 100%}}`;
  document.head.append(est);

  let caja = null, volverFoco = null;
  function pintar(html) {
    if (!caja) {
      volverFoco = document.activeElement; caja = document.createElement('div'); caja.className = 'cp-fondo';
      caja.addEventListener('keydown', e => { if (e.key === 'Escape' && !caja.dataset.fijo) cerrar(); });
      document.body.append(caja);
    }
    caja.innerHTML = `<div class="cp" role="dialog" aria-modal="true" aria-labelledby="cpTitulo" tabindex="-1">${html}</div>`;
    caja.querySelector('.cp').focus();
    caja.querySelector('[data-cerrar]')?.addEventListener('click', cerrar);
    return caja;
  }
  function cerrar() { caja?.remove(); caja = null; volverFoco?.focus?.(); }
  const fijar = si => { if (caja) { if (si) caja.dataset.fijo = '1'; else delete caja.dataset.fijo; } };
  const falla = (t, otra) => { fijar(false); pintar(`<h2 id="cpTitulo">No se pudo completar</h2><p>${esc(t)}</p><div class="cp-b">${otra ? '<button type="button" class="si" data-otra>Intentar de nuevo</button>' : ''}<button type="button" data-cerrar>Cerrar</button></div>`); if (otra) caja.querySelector('[data-otra]').onclick = otra; };

  let cargando = null;
  const cargarWompi = () => global.WidgetCheckout ? Promise.resolve() : (cargando ||= new Promise((bien, mal) => {
    const s = document.createElement('script'); s.src = WIDGET; s.onload = () => global.WidgetCheckout ? bien() : mal(); s.onerror = () => { cargando = null; mal(); }; document.head.append(s);
  }));
  /* La ventana de Wompi en modo «guardar medio de pago»: no cobra, devuelve un token. */
  const pedirMedio = publica => new Promise(bien => {
    caja.style.display = 'none';
    new global.WidgetCheckout({ publicKey: publica, widgetOperation: 'tokenize' }).open(r => bien(r?.payment_source || null));
    /* Si la persona cierra la ventana de Wompi, no hay respuesta: se vuelve a mostrar el resumen. */
    let vista = false, vueltas = 0;
    const abierta = () => [...document.querySelectorAll('iframe[src*="checkout.wompi.co"]')].some(f => f.getClientRects().length && getComputedStyle(f).visibility !== 'hidden');
    const mira = setInterval(() => {
      if (abierta()) { vista = true; return; }
      if (!vista && ++vueltas < 30) return;
      clearInterval(mira); setTimeout(() => bien(null), 900);
    }, 700);
  });

  async function abrir(o) {
    pintar('<h2 id="cpTitulo">Un momento…</h2><p class="cp-sub">Estamos calculando el valor.</p>');
    let r; try { r = await o.api('/c360/pago/orden', { method: 'POST', body: JSON.stringify({ campana: o.campana || null, slugs: o.slugs || [], nombre: o.nombre || '', ciclo: o.ciclo || 'mensual' }) }); } catch {}
    if (!r?.ok) return falla(r?.data?.error || 'No pudimos conectarnos. Revisa tu internet.', () => abrir(o));
    const { orden, publica } = r.data, mes = orden.ciclo === 'mensual', cambio = !!orden.proximo;
    const quien = tit(orden.nombre) || 'Tu candidatura', cargo = [CORP[orden.corp], tit(orden.lugar)].filter(Boolean).join(' · ');
    const hoy = cambio ? '$0' : cop(orden.valor);
    pintar(`<h2 id="cpTitulo">${esc(quien)}</h2><p class="cp-sub">${esc(cargo)}</p>
      <dl><div><dt>${mes ? 'Cada mes' : 'Campaña completa'}</dt><dd>${cop(orden.valor)}</dd></div><div><dt>Pagas hoy</dt><dd>${hoy}</dd></div>
      ${cambio ? `<div><dt>Próximo cobro</dt><dd>${fecha(orden.proximo)}</dd></div>` : mes ? `<div><dt>Se renueva</dt><dd>Solo, cada mes</dd></div>` : `<div><dt>Acceso</dt><dd>Hasta la elección</dd></div>`}</dl>
      ${orden.desde && !cambio ? `<p>Este mes empieza a contar el ${fecha(orden.desde)}, cuando termina tu acceso actual.</p>` : ''}
      <label><input type="checkbox" id="cpAcepto"><span>${mes ? `Autorizo el cobro automático de ${cop(orden.valor)} cada mes. Me avisan 3 días antes y puedo cancelar cuando quiera desde mi panel.` : `Autorizo un solo pago de ${cop(orden.valor)}.`} Acepto el <a href="${TERMINOS}" target="_blank" rel="noopener">reglamento</a> y el <a href="${DATOS}" target="_blank" rel="noopener">tratamiento de datos</a> de Wompi, que procesa el pago.</span></label>
      <p class="cp-mal" id="cpMal" role="alert"></p>
      <div class="cp-b"><button type="button" class="si" id="cpSigue" disabled>${cambio ? 'Escoger medio de pago' : 'Pagar con tarjeta o Nequi'}</button><button type="button" data-cerrar>Ahora no</button></div>`);
    const ok = caja.querySelector('#cpAcepto'), sigue = caja.querySelector('#cpSigue'), mal = caja.querySelector('#cpMal');
    ok.onchange = () => { sigue.disabled = !ok.checked; };
    sigue.onclick = async () => {
      sigue.disabled = true; mal.textContent = '';
      try { await cargarWompi(); } catch { mal.textContent = 'No se pudo abrir Wompi. Si usas un bloqueador de anuncios, desactívalo para esta página.'; sigue.disabled = false; return; }
      const medio = await pedirMedio(publica);
      if (!caja) return; caja.style.display = '';
      if (!medio?.token) { mal.textContent = 'No se guardó ningún medio de pago. No se te cobró nada.'; sigue.disabled = false; return; }
      fijar(true);
      pintar(`<h2 id="cpTitulo">Confirmando con tu banco…</h2><p>Puede tardar unos segundos. ${medio.type === 'NEQUI' ? 'Si Nequi te pide aprobar, hazlo desde el celular. ' : ''}No cierres esta ventana.</p>`);
      let p; try { p = await o.api('/c360/pago', { method: 'POST', body: JSON.stringify({ orden: orden.id, token: medio.token, tipo: medio.type, acepta: true }) }); } catch {}
      if (p && !p.ok) return falla(p.data?.error || 'Wompi no procesó el pago.', () => abrir(o));
      if (p?.data?.cambiado) return listo(o, 'Medio de pago guardado', `El próximo cobro es el ${fecha(orden.proximo)}.`);
      let e = p?.data?.item || null;
      for (let i = 0; i < 20 && (!e || e.pendiente); i++) { await new Promise(s => setTimeout(s, i < 5 ? 2000 : 4000)); try { e = (await o.api('/c360/pago')).data?.pago || e; } catch {} }
      if (e && !e.pendiente && e.pagadoHasta && e.estado === 'activa') return listo(o, 'Pago recibido', `${quien} quedó activa hasta el ${fecha(e.pagadoHasta)}.${mes ? ' Ese día se renueva sola.' : ''}`);
      if (e && !e.pendiente) return falla(`${e.rechazo ? `Tu banco respondió: ${e.rechazo}.` : 'El pago no pasó.'} No se te cobró nada.`, () => abrir(o));
      fijar(false);
      pintar(`<h2 id="cpTitulo">Tu banco todavía no responde</h2><p>El pago sigue en proceso. Apenas lo apruebe, tu candidatura se abre sola y te llega un correo. No pagues otra vez.</p><div class="cp-b"><button type="button" data-cerrar>Entendido</button></div>`);
    };
  }
  function listo(o, titulo, texto) {
    fijar(false); pintar(`<h2 id="cpTitulo">${esc(titulo)}</h2><p>${esc(texto)}</p><div class="cp-b"><button type="button" class="si" id="cpFin">Continuar</button></div>`);
    caja.querySelector('#cpFin').onclick = () => { cerrar(); o.alTerminar?.(); };
  }
  function cancelar(o) {
    pintar(`<h2 id="cpTitulo">¿Cancelar la renovación?</h2><p>No te cobramos más por ${esc(tit(o.nombre) || 'esta candidatura')}. La puedes usar hasta el ${fecha(o.hasta)} y lo que configuraste se conserva.</p>
      <p class="cp-mal" id="cpMal" role="alert"></p><div class="cp-b"><button type="button" class="no" id="cpNo">Cancelar la renovación</button><button type="button" data-cerrar>Volver</button></div>`);
    caja.querySelector('#cpNo').onclick = async ev => {
      ev.target.disabled = true; let r; try { r = await o.api('/c360/pago', { method: 'DELETE' }); } catch {}
      if (!r?.ok) { caja.querySelector('#cpMal').textContent = r?.data?.error || 'No pudimos conectarnos. Intenta de nuevo.'; ev.target.disabled = false; return; }
      listo(o, 'Renovación cancelada', `Tienes acceso hasta el ${fecha(o.hasta)}.`);
    };
  }
  global.C360Pago = { abrir, cancelar };
})(window);
