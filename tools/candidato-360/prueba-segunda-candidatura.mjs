/* prueba-segunda-candidatura.mjs — una cuenta con una candidatura agrega la segunda.
     node tools/candidato-360/prueba-segunda-candidatura.mjs [--fotos dir]
   El worker va simulado (cuenta de prueba con Premium y precio acordado): nada se
   guarda ni se cobra. De paso revisa que Candi no abra cuadros sola. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const V1 = { tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp: 'concejo', departamento: '05', departamentoNombre: 'Bolívar', municipio: 'CARTAGENA DE INDIAS', espectro: 'c', avales: 'indeciso' } };
const USUARIO = { email: 'a@b.co', name: 'Persona De Prueba', plan: 'premium', planExpiresAt: Date.now() + 20 * 864e5, billingCycle: 'monthly', accesos: [] };
const BASE = `http://localhost:${srv.address().port}/`, CACHE = {};
/* Lo mismo que responde rr-auth: la 1 va incluida con el Premium; la 2 se paga aparte y, ya paga, se vincula. */
function worker(e, u, metodo, cuerpo) {
  const n = Number(u.searchParams.get('cand')) || 1, p = u.pathname, paga = e.pagada;
  if (metodo === 'POST' || metodo === 'DELETE') e.enviado.push({ p, n, metodo, cuerpo });
  const pago = { estado: 'activa', valor: 219000, ciclo: 'mensual', nivel: 4, acordado: true, pagadoHasta: new Date(Date.now() + 31 * 864e5).toISOString(), renueva: true, medio: { tipo: 'CARD', detalle: 'terminada en 4242' }, pendiente: false, rechazo: '' };
  if (p === '/c360/me') return { ok: true, email: USUARIO.email, plan: 'premium', acceso: n === 1 || (n === 2 && paga), fuente: n === 1 ? 'otorgado' : paga ? 'suscripcion' : 'cupo', modulos: [], cand: n, cupo: paga ? 2 : 1, siguiente: paga ? (e.v2 ? 3 : 2) : 2, sigueConPago: !paga || !!e.v2, precioAcordado: 219000,
    pago: n === 2 && paga ? pago : null, vinculo: n === 1 ? V1 : n === 2 ? e.v2 : null,
    candidaturas: [{ n: 1, tipo: 'nuevo', nombre: 'Persona De Prueba', corp: 'concejo', lugar: 'CARTAGENA DE INDIAS', abierta: true, pago: null }, ...(e.v2 ? [{ n: 2, tipo: 'nuevo', nombre: e.v2.nuevo.nombre, corp: e.v2.campana.corp, lugar: e.v2.campana.municipio, abierta: true, pago }] : [])] };
  if (p === '/c360/pago/orden') return { ok: true, publica: 'pub_test_x', orden: { id: 'o1', valor: 219000, nivel: 4, ciclo: cuerpo?.ciclo || 'mensual', corp: cuerpo?.campana?.corp, lugar: cuerpo?.campana?.municipio, nombre: cuerpo?.nombre, proximo: null, desde: null } };
  if (p === '/c360/pago' && metodo === 'POST') { e.pagada = true; return { ok: true, item: pago }; }
  if (p === '/c360/pago') return { ok: true, pago };
  if (p === '/c360/vinculo' && metodo === 'POST') { e.v2 = cuerpo; return { ok: true, vinculo: cuerpo }; }
  if (p === '/c360/planes') return { ok: true, cobro: { publica: 'pub_test_x' } };
  if (p === '/dl/status') return { ok: true, used: 3 };
  if (p === '/caudal/perfiles') return { ok: false };
  return { ok: true, user: USUARIO };
}
const b = await chromium.launch();
/* S3 a veces corta la conexión: dos reintentos antes de darlo por caído. */
const baja = async (u, n = 2) => { try { const x = await fetch(u); const b = await x.arrayBuffer(); return { status: x.status, headers: x.headers, arrayBuffer: async () => b }; } catch (e) { if (!n) return { status: 503, headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(0) }; return baja(u, n - 1); } };
async function pagina({ ancho = 1366, alto = 900, estado = { enviado: [] } } = {}) {
  const p = await (await b.newContext({ viewport: { width: ancho, height: alto } })).newPage(), err = []; p.setDefaultTimeout(20000); p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => { console.log('   aviso:', d.message()); d.accept(); });
  await p.addInitScript(u => { localStorage.setItem('rr-token', 'x'); localStorage.setItem('rr-user', JSON.stringify(u));
    window.__globo = 0; new MutationObserver(() => { const g = document.getElementById('candiGlobo'); if (g && !g.hidden) window.__globo++; }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] }); }, USUARIO);
  await p.route(/workers\.dev/, r => { const q = r.request(); let c = null; try { c = q.postDataJSON(); } catch {} return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(worker(estado, new URL(q.url()), q.method(), c)) }); });
  /* La ventana de Wompi, de mentiras: devuelve un medio de pago sin pedir nada. */
  await p.route(/checkout\.wompi\.co/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.WidgetCheckout=function(){this.open=f=>setTimeout(()=>f({payment_source:{token:"tok_prueba_1",type:"CARD"}}),300)}' }));
  await p.route(/amazonaws\.com/, async r => { const u = r.request().url(); CACHE[u] ||= baja(u).then(async x => ({ status: x.status, contentType: x.headers.get('content-type') || 'application/json', body: Buffer.from(await x.arrayBuffer()) })); return r.fulfill({ ...(await CACHE[u]), headers: { 'access-control-allow-origin': '*' } }); });
  return { p, err, estado };
}
const foto = async (p, n, o = {}) => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}.png`, ...o }); };
const conMeta = p => p.waitForFunction(() => Number(document.getElementById('crmVoteNumber')?.textContent.replace(/\D/g, '')) > 0, null, { timeout: 45000 });

/* 1 · el panel personal la ofrece con su precio */
async function panel(ancho, nombre) {
  const { p, err } = await pagina({ ancho }); await p.goto(BASE + 'dashboard.html'); await p.waitForSelector('#lead .fila.otra'); await p.waitForTimeout(1200);
  const t = await p.locator('#lead').innerText(); ok(/segunda candidatura/.test(t) && /219\.000 al mes/.test(t), `${nombre}: ofrece la segunda candidatura con su precio`);
  ok(await p.locator('#lead .fila.otra').getAttribute('href') === 'candidato-360.html?cand=2', `${nombre}: lleva a la candidatura 2`);
  const w = await p.evaluate(() => document.documentElement.scrollWidth); ok(w <= ancho, `${nombre}: sin desborde (${w} de ${ancho})`);
  await foto(p, nombre, { fullPage: true }); ok(!err.length, `${nombre} sin errores ` + err);
}
/* 2 · el tablero de la primera: Candi callada */
async function tablero() {
  const { p, err } = await pagina(); await p.goto(BASE + 'candidato-360.html?cand=1&abrir=1'); await conMeta(p); await p.waitForTimeout(7000);
  ok(await p.evaluate(() => window.__globo) === 0, 'tablero: Candi no abre ningún cuadro sola');
  ok(await p.locator('.nav-cand').count() === 1, 'tablero: la barra trae el selector de candidatura');
  await p.locator('.candi-escena .candi-toque').click(); ok(await p.locator('#candiPanel').isVisible(), 'tablero: tocar a Candi abre el panel'); await foto(p, '2-candi');
  ok(!err.length, 'tablero sin errores ' + err);
}
/* 3 · la segunda, de punta a punta: se arma, se paga y queda vinculada */
async function segunda() {
  const { p, err, estado } = await pagina(); await p.goto(BASE + 'candidato-360.html?cand=2');
  await p.waitForFunction(() => /Candidatura nueva/.test(document.getElementById('introVinculo')?.innerText || ''));
  const nota = await p.locator('#introVinculo').innerText(); ok(/219\.000 al mes/.test(nota) && !/depende del cargo/.test(nota), 'segunda: la entrada dice el mismo precio del panel');
  await foto(p, '3-a-entrada');
  await p.click('#introNext'); await p.click('[data-pais=co]'); await p.click('#partidaSkip'); await p.waitForTimeout(700); await foto(p, '3-b-rol'); await p.click('#rolEquipo'); await p.waitForTimeout(700); await foto(p, '3-b-partida');
  await p.click('#rutaNueva'); await p.waitForFunction(() => document.getElementById('department').options.length > 5);
  await foto(p, '3-c-formulario');
  await p.evaluate(() => { document.getElementById('newName').value = 'Segunda De Prueba'; document.getElementById('election').value = 'alcaldia'; updateTerritory(); showNewWizardStep(3); });
  await p.selectOption('#department', { label: 'Bolívar' }); await p.waitForFunction(() => document.getElementById('municipality').options.length > 5);
  await p.evaluate(async () => { const m = document.getElementById('municipality'); m.value = [...m.options].find(o => /CARTAGENA/i.test(o.text)).value; showNewWizardStep(4); document.getElementById('partyMode').value = 'indeciso'; toggleParty(); document.querySelector('#espectroNuevo [data-bloque="izq"]').click(); });
  await p.evaluate(() => { createNew({ preventDefault() {} }); }); await conMeta(p); await p.waitForTimeout(800);
  ok(await p.locator('#crmVitrinaBanda').count() === 1, 'segunda: abre en vista previa antes de pagar'); await foto(p, '3-d-vista-previa');
  console.log('   banda:', (await p.locator('#crmVitrinaBanda').textContent()).trim());
  await p.evaluate(() => abrirPaywall()); await p.waitForTimeout(400); const muro = (await p.locator('#c360Paywall').innerText()).replace(/\s*\n\s*/g, ' · '); console.log('   muro:', muro.slice(0, 900)); await foto(p, '3-e-muro');
  ok(/219\.000/.test(muro) && /acordado/.test(muro), 'segunda: el muro cobra el precio acordado'); ok(!/días gratis|es el de los datos electorales/.test(muro), 'segunda: el muro no ofrece la prueba gratis ni confunde con el Premium');
  await p.click('#c360Paywall .wall-btn.primary'); await p.waitForSelector('#cpAcepto'); const pago = (await p.locator('.cp').innerText()).replace(/\s*\n\s*/g, ' · '); console.log('   pago:', pago); await p.waitForTimeout(500); await foto(p, '3-f-pago');
  const orden = estado.enviado.find(x => x.p === '/c360/pago/orden'); ok(orden?.n === 2 && orden.cuerpo.campana.corp === 'alcaldia' && /Segunda/i.test(orden.cuerpo.nombre), 'segunda: la orden va a la candidatura 2 con sus datos');
  await p.check('#cpAcepto'); await p.click('#cpSigue'); await p.waitForSelector('#cpFin'); await p.waitForTimeout(400); await foto(p, '3-g-recibido'); console.log('   recibido:', (await p.locator('.cp').innerText()).replace(/\s*\n\s*/g, ' · '));
  await p.click('#cpFin'); await p.waitForFunction(() => document.getElementById('c360Confirm')?.classList.contains('open')); await foto(p, '3-h-confirmar'); console.log('   confirmar:', (await p.locator('#c360Confirm').innerText()).replace(/\s*\n\s*/g, ' · '));
  await p.evaluate(() => resolverConfirmacion(true)); await conMeta(p); ok(estado.enviado.some(x => x.p === '/c360/vinculo' && x.n === 2) && !estado.enviado.some(x => x.p === '/c360/vinculo' && x.n === 1), 'segunda: queda en el lugar 2 y no toca la primera');
  ok(await p.locator('#crmVitrinaBanda').count() === 0, 'segunda: el tablero queda abierto'); await foto(p, '3-i-abierta');
  const ops = await p.locator('.nav-cand option').allInnerTexts(); console.log('   selector:', ops.join(' | ')); ok(ops.length === 3, 'segunda: el selector trae las dos y la opción de otra');
  ok(await p.evaluate(() => window.__globo) === 0, 'segunda: Candi callada en todo el recorrido');
  await p.goto(BASE + 'dashboard.html'); await p.waitForSelector('#cuenta .pago'); await p.waitForTimeout(1200); await foto(p, '3-j-panel', { fullPage: true });
  ok(!err.length, 'segunda sin errores ' + err);
}
/* 4 · «¿eres el candidato o haces parte de su equipo?»: cambia textos, no datos */
const TU = /\b(tu|tus|te|ti|tienes|estás|lanzas|aspiras|inscribiste|apareces|aparecerás|fui|mi)\b/i;
/* En cualquier ancho la foto termina antes del texto y nada se sale de su tarjeta. */
async function espacios(p, caja) {
  const antes = p.viewportSize();
  for (const w of [340, 390, 520, 581, 600, 601, 700, 860, 1100, 1500]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300);
    const r = await p.evaluate(caja => { const m = [...document.querySelectorAll(caja + ' .choice')].map(c => { const q = c.getBoundingClientRect(), f = c.querySelector('.choice-visual').getBoundingClientRect(), t = c.querySelector('b').getBoundingClientRect(), s = c.querySelector('small').getBoundingClientRect(); return { aire: t.left - f.right, sale: Math.max(t.right, s.right) - q.right, alto: s.bottom - q.bottom }; }); return { aire: Math.min(...m.map(x => x.aire)), sale: Math.max(...m.map(x => Math.max(x.sale, x.alto))), ancho: document.documentElement.scrollWidth - innerWidth, menu: (s => s.scrollWidth - s.clientWidth)(document.querySelector('.topbar .rr-secc')) }; }, caja);
    if (r.aire < 8 || r.sale > 0 || r.ancho > 0 || (w >= 390 && r.menu > 1)) ok(false, `${caja} a ${w} px: aire ${Math.round(r.aire)}, se sale ${Math.round(r.sale)}, desborde ${r.ancho}, menú cortado ${r.menu}`); }
  await p.setViewportSize(antes); await p.waitForTimeout(300);
}
async function roles(ancho) {
  const { p, err } = await pagina({ ancho, alto: 900 }); await p.goto(BASE + 'candidato-360.html?cand=2');
  await p.click('#introNext'); await p.click('[data-pais=co]'); await p.click('#partidaSkip'); await p.waitForTimeout(900); await foto(p, `4-rol-${ancho}`);
  ok(await p.evaluate(() => document.getElementById('partidaOpciones').classList.contains('hidden') && document.documentElement.scrollWidth <= innerWidth), `rol ${ancho}: se pregunta antes del punto de partida y sin desborde`);
  const original = await p.evaluate(() => Object.keys(TEXTO_EQUIPO).map(s => document.querySelector(s)?.innerHTML ?? null));
  ok(original.every(x => x !== null), `rol ${ancho}: todos los textos existen en la página`);
  await espacios(p, '#rolOpciones');
  await p.click('#rolEquipo'); await p.waitForTimeout(900); await foto(p, `4-equipo-${ancho}`); await espacios(p, '#partidaOpciones');
  const quedan = await p.evaluate(() => { const v = Object.keys(TEXTO_EQUIPO).map(s => document.querySelector(s).textContent); Object.values(PASO_COPY_EQUIPO).forEach(x => v.push(...x)); document.querySelectorAll('.new-wizard-step > h3, .new-wizard-step > p, #new label, #new .helper, #candidateRoute label, #candidateRoute strong, #candidateRoute small').forEach(x => v.push(x.textContent)); return v; });
  const malos = quedan.filter(x => TU.test(x.replace(/te (lo pedimos|sugerimos)/g, '')))   ; /* «te lo pedimos» le habla a quien llena */ ok(!malos.length, `rol ${ancho}: al equipo no se le habla como candidato ${malos.join(' / ')}`);
  /* Volver, cambiar la respuesta y recuperar los textos de siempre. */
  await p.click('.nav-back'); ok(await p.locator('#rolOpciones').isVisible(), `rol ${ancho}: «Volver» regresa a la pregunta`);
  await p.click('#rolCandidato'); ok(JSON.stringify(await p.evaluate(() => Object.keys(TEXTO_EQUIPO).map(s => document.querySelector(s).innerHTML))) === JSON.stringify(original), `rol ${ancho}: al candidato le vuelven sus textos`);
  await p.waitForTimeout(700); await foto(p, `4-candidato-${ancho}`);
  await p.click('.nav-back'); await p.click('#rolEquipo'); await p.click('#rutaHistorial'); await p.waitForTimeout(500); await foto(p, `4-busqueda-${ancho}`);
  ok(/Busca a la persona/.test(await p.locator('#historicalTitle').innerText()), `rol ${ancho}: la búsqueda habla de la otra persona`);
  await p.evaluate(() => { abrirRutaCandidato({ nombre: 'PERSONA DE PRUEBA', slug: 'CONC2023-16-1-1-1', corp: 'CONCEJO · BOGOTÁ D.C. · 2023', circunscripcion: 'BOGOTÁ D.C.', partido: 'PARTIDO X', votos: 900 }); irAPaso('partido'); });
  ok(/se lanza/.test(await p.locator('#rutaTitulo').innerText()), `rol ${ancho}: el paso del partido también`); await foto(p, `4-ruta-${ancho}`);
  ok(!err.length, `rol ${ancho}: sin errores ${err}`);
}
const r = await Promise.allSettled([panel(1366, '1-panel'), panel(390, '1-panel-celular'), tablero(), segunda(), roles(1366), roles(840), roles(390)]);
r.forEach(x => { if (x.status === 'rejected') ok(false, String(x.reason).slice(0, 600)); });
await b.close(); srv.close(); console.log(mal ? `${mal} fallas` : 'todo bien'); process.exit(mal ? 1 : 0);
