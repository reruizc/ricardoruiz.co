/* prueba-apoyos.mjs — lo que la persona agrega (base, líderes, aliados) mueve el mapa de la meta y los perfiles.
     node tools/candidato-360/prueba-apoyos.mjs [--fotos dir]     (lee S3; el worker va simulado) */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
/* El diccionario puesto → barrio de Cartagena, para armar la base en cuatro barrios. */
globalThis.window = globalThis; await import(path.join(RAIZ, 'candidato-360-data/cartagena-puesto-barrio.js'));
const DIC = globalThis.Candidato360CartagenaPuestoBarrio, EN4 = new Set(['EL COUNTRY', 'ZARAGOCILLA', 'ESCALLON VILLA', 'SAN FRANCISCO']);
const zona = Object.entries(DIC).filter(([, d]) => EN4.has(String(d.barrio).toUpperCase())).map(([code, d]) => ({ code, nombre: d.barrio, comNom: '', munNom: 'CARTAGENA' }));
const todos = Object.keys(DIC).map(code => ({ code, nombre: '', comNom: '', munNom: 'CARTAGENA' }));
const S3 = 'https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output', JAL = 'JAL2023-5-1-2762-83-361074';
const ALIADOS = [{ tipo: 'base', id: 'base', nombre: 'Tu base propia', zona, apoyos: [], declarado: 1000, manual: null },
  { slug: JAL, nombre: 'DELYS ESTHER SIERRA ARDILA', corp: 'JAL · LOC. 1 HISTORICA Y DEL CARIBE · CARTAGENA · 2023', partido: 'FUERA MALANDRINES', votos: 149, dataUrl: `${S3}/jal-2023/${JAL}.json`, manual: null },
  { tipo: 'lider', id: 'l1', nombre: 'Persona Sin Barrio', zona: todos, sinBarrio: true, apoyo: null, declarado: 50, manual: null }];
const v = { tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp: 'concejo', departamento: '05', departamentoNombre: 'Bolívar', municipio: 'CARTAGENA DE INDIAS', espectro: 'c', avales: 'indeciso' } };
const b = await chromium.launch(), CACHE = {};
async function abrir(url, aliados, vin = v) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 1000 } })).newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(a => { localStorage.setItem('rr-token', 'x'); if (!sessionStorage.visto) { sessionStorage.visto = 1; localStorage.setItem('c360-aliados:a@b.co:nuevo-PERSONADEPRUEBA', JSON.stringify(a)); localStorage.setItem('c360-meta-escalones:a@b.co:nuevo-PERSONADEPRUEBA', JSON.stringify({ elegido: 'probable', probable: 8590 })); } }, aliados);
  await p.route(/workers\.dev/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.request().url().includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: vin, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }));
  await p.route(/amazonaws\.com/, async r => { const u = r.request().url(); CACHE[u] ||= fetch(u).then(async x => ({ status: x.status, contentType: x.headers.get('content-type') || 'application/json', body: Buffer.from(await x.arrayBuffer()) })); return r.fulfill({ ...(await CACHE[u]), headers: { 'access-control-allow-origin': '*' } }); });
  await p.goto(`http://localhost:${srv.address().port}/${url}`); return { p, err };
}
const suma = o => Object.values(o).reduce((t, x) => t + x, 0);
async function crm() {
  const { p, err } = await abrir('candidato-360.html?abrir=1', ALIADOS);
  await p.waitForFunction(() => typeof ENDOSO !== 'undefined' && ENDOSO.mapa && crmMapState && crmMapLayer && Number(document.getElementById('crmVoteNumber').textContent.replace(/\D/g, '')) > 0, null, { timeout: 50000 });
  await p.evaluate(() => { crmMapMode = 'proyectado'; refreshCRMMapMode(); });
  const r = await p.evaluate(() => { const g = Number(document.getElementById('crmVoteNumber').textContent.replace(/\D/g, '')); return { meta: g, con: projectedVotesByArea(), sin: metaSinApoyos(g), ap: crmMapState.apoyosArea, tot: ENDOSO.mapa, nota: document.getElementById('crmMapNote').textContent, lista: document.getElementById('crmBreakdown').innerText }; });
  ok(r.meta > 0 && suma(r.con) === r.meta, `mapa: la meta sigue sumando igual (${r.meta})`);
  ok(Math.abs(r.con['08'] - (r.sin['08'] * (r.meta - suma(r.ap)) / r.meta + r.ap['08'])) < 2 && r.con['08'] > r.sin['08'], `mapa: la UCG 8 sube de ${r.sin['08']} a ${r.con['08']} con ${Math.round(r.ap['08'])} votos agregados`);
  ok(Math.abs(r.tot.total - 1098) < 3 && Math.abs(r.tot.sinBarrio - 50) < 2, `mapa: ${Math.round(r.tot.total)} votos con lugar y ${Math.round(r.tot.sinBarrio)} sin barrio`);
  ok(/Ya cuenta lo que agregaste/.test(r.nota) && /no tienen barrio/.test(r.nota) && /incluye/.test(r.lista), 'mapa: la nota y la lista lo dicen');
  await p.evaluate(() => { renderBarriosForArea('08'); setMapLevel('barrio'); }); await p.waitForFunction(() => /por barrio/i.test(document.getElementById('crmBreakdown').innerText) && !/Cargando/.test(document.getElementById('crmBreakdown').innerText), null, { timeout: 20000 });
  const bl = await p.evaluate(() => document.getElementById('crmBreakdown').innerText); console.log('   ' + bl.replace(/\s*\n\s*/g, ' · ')); ok(/incluye/.test(bl), 'barrios: cada uno dice cuánto es de lo que agregó');
  if (FOTOS) await p.locator('#crmMap').locator('xpath=ancestor::*[contains(@class,"panel")][1]').screenshot({ path: `${FOTOS}/ap-mapa.png`, timeout: 8000 }).catch(e => console.log('   (sin foto del mapa)'));
  ok(!err.length, 'CRM sin errores ' + err);
}
async function electorado() {
  const { p, err } = await abrir('candidato-360-electorado.html', ALIADOS), ST = f => p.evaluate(f);
  await p.waitForFunction(() => window.C360ElectoradoPagina?.ST?.mezcla, null, { timeout: 50000 });
  const r = await ST(() => { const S = C360ElectoradoPagina.ST; return { w: S.mezcla.w, v: S.mezcla.votos, fam: S.refFam.famTerr, mix: S.ref.famTerr, i0: S.refFam.indice, i1: S.ref.indice }; });
  ok(Math.abs(r.w - r.v / 8590) < 1e-9 && Math.abs(r.fam - r.mix) < 1e-3, `perfiles: lo agregado pesa ${(r.w * 100).toFixed(1)}% de la meta y la familia el resto`);
  ok(r.i0.some((x, i) => Math.abs(x - r.i1[i]) > .005), `perfiles: cambian (${r.i0.map(x => x.toFixed(2))} → ${r.i1.map(x => x.toFixed(2))})`);
  ok(/Ya cuenta lo que agregaste/.test(await p.locator('#tpPerfilesCopy').innerText()) && /solo con tu familia/i.test(await p.locator('#perfilLista').innerText()), 'perfiles: dice con qué se cruzó y cuánto daba solo la familia');
  if (FOTOS) await p.locator('#tpPerfiles').screenshot({ path: `${FOTOS}/ap-perfiles.png` });
  await p.locator('[data-metrica=apoyos]').click(); ok(/Dónde están los votos que agregaste/.test(await p.locator('#tpMapaTitulo').innerText()), 'el mapa puede pintar «Tus apoyos»');
  await p.locator('[data-ir=base]').click(); await p.waitForFunction(() => [...document.querySelectorAll('[data-suma=b] option')].some(o => o.value[0] === 'h'), null, { timeout: 30000 });
  const n = await p.locator('[data-suma=b] option').count() - 1, geo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'candidato-360-data/barrios-cartagena.json'))).length;
  ok(n >= geo, `salen todos los barrios: ${n} en la lista, ${geo} en la cartografía`);
  const c0 = await ST(() => C360ElectoradoPagina.ST.base.base.censo); await p.locator('[data-suma=b]').selectOption({ label: (await p.locator('[data-suma=b] option').allInnerTexts()).find(t => /^Calamares/.test(t)) });
  const c1 = await ST(() => C360ElectoradoPagina.ST.base.base.censo); ok(c0 === c1 && /Calamares sin puesto: vota en El Country/i.test((await p.locator('.mb-chips').innerText()).replace(/\s+/g, ' ')), `Calamares hereda de El Country y no se suma dos veces (${c0})`);
  await p.locator('[data-quita]').filter({ has: p.locator('xpath=self::*[contains(@aria-label,"Country")]') }).first().click().catch(() => {}); await p.locator('button[aria-label*="Quitar El Country"]').click({ timeout: 1500 }).catch(() => {});
  ok(await ST(() => C360ElectoradoPagina.ST.base.base.censo) === c0, 'si quita El Country, Calamares lo sigue trayendo');
  await p.locator('button[aria-label="Quitar Calamares"]').click(); ok(await ST(() => C360ElectoradoPagina.ST.base.base.censo) < c0, 'y al quitar Calamares, se va');
  await p.locator('[data-votos]').fill('2000'); await p.locator('[data-votos]').blur(); await p.waitForFunction(() => C360ElectoradoPagina.ST.mezcla?.votos > 1900, null, { timeout: 15000 }); ok(true, 'cambiar los votos vuelve a cruzar los perfiles');
  if (FOTOS) await p.locator('#elecBase').screenshot({ path: `${FOTOS}/ap-base.png` });
  ok(!err.length, 'electorado sin errores ' + err);
}
async function endoso() {
  const WONG = { slug: 'YOLANDA_WONG_BALDIRIS_2026-CAMARA', nombre: 'YOLANDA WONG BALDIRIS', corp: 'CAMARA', partido: 'PARTIDO LIBERAL COLOMBIANO', votos: 63735, source: 'endoso', dataUrl: `${S3}/endoso/YOLANDA_WONG_BALDIRIS_2026-CAMARA.json` };
  const { p, err } = await abrir('candidato-360-endoso.html', [{ ...ALIADOS[0], apoyos: [WONG] }]);
  await p.waitForFunction(() => /habría sacado|No se pudo medir/.test(document.getElementById('enBaseFila').innerText), null, { timeout: 45000 });
  const base = (await p.locator('#enBaseFila').innerText()).replace(/\s+/g, ' '); console.log('   ' + base.slice(0, 420)); ok(/CAMARA · 2026/.test(base) && /habría sacado/.test(base) && !/No se pudo medir/.test(base), 'endoso: la Cámara de 2026 se mide y dice su año');
  ok(await p.locator('#enBaseFila .en-botones button').allInnerTexts().then(t => t.join() === 'Editar,Eliminar'), 'endoso: la base se puede editar y eliminar');
  await p.locator('#enBaseFila button', { hasText: 'quitar' }).click(); await p.waitForFunction(() => !/WONG/i.test(document.getElementById('enBaseFila').innerText), null, { timeout: 20000 }); ok(true, 'endoso: se puede quitar una candidatura apoyada sin tocar lo demás');
  await p.locator('#enBaseFila .en-botones button', { hasText: 'Eliminar' }).click();
  await p.locator('#enNuevoLider').click({ timeout: 40000 }); await p.waitForFunction(() => /puesto/i.test(document.getElementById('enLiderCuenta').textContent) && !/Cargando/.test(document.getElementById('enLiderCuenta').textContent), null, { timeout: 40000 });
  await p.waitForFunction(() => document.querySelectorAll('#enLiderBarrio option').length > 200, null, { timeout: 20000 }); await p.locator('#enLiderBarrio').selectOption({ label: (await p.locator('#enLiderBarrio option').allInnerTexts()).find(t => /^Calamares/.test(t)) }); await p.waitForTimeout(600);
  ok(/^3 puestos marcados/.test(await p.locator('#enLiderCuenta').innerText()) && /sumamos los de El Country/.test(await p.locator('#enLiderBarrioNota').innerText()), 'endoso: se puede sumar un barrio completo, y el que no tiene puesto hereda');
  if (FOTOS) await p.locator('#enLiderForm').screenshot({ path: `${FOTOS}/ap-form.png`, timeout: 8000 }).catch(() => {});
  await p.locator('#enLiderNombre').fill('Persona Sin Barrio'); await p.locator('#enLiderSin').check(); ok(!await p.locator('#enLiderMapa').isVisible(), 'endoso: «No sé en qué barrios» quita el mapa');
  await p.locator('#enLiderDeclarado').fill('50'); await p.locator('#enLiderGuardar').click(); await p.waitForFunction(() => /sin barrio/i.test(document.getElementById('enLista').innerText), null, { timeout: 40000 });
  const t = await p.locator('#enTotal').innerText(); ok(t === '50' && !/0 % de/.test(await p.locator('#enLista').innerText()), `endoso: el líder sin barrio cuenta en el total (${t})`);
  await p.locator('#enLista .en-botones button', { hasText: 'Editar' }).click(); await p.waitForFunction(() => document.getElementById('enLiderNombre').value, null, { timeout: 8000 }); ok(await p.locator('#enLiderSin').isChecked(), 'endoso: al editarlo recuerda que no tiene barrio'); await p.locator('#enLiderCancelar').click();
  if (FOTOS) await p.locator('#enLista').screenshot({ path: `${FOTOS}/ap-lider.png` }); ok(!err.length, 'endoso sin errores ' + err);
}
async function contendientes() {
  const { p, err } = await abrir('candidato-360-contendientes.html', ALIADOS);
  await p.waitForFunction(() => window.C360ContendientesMapa?.estado().capa && document.getElementById('kMapaNota').textContent.length > 30, null, { timeout: 80000 });
  if (await p.evaluate(() => C360ContendientesMapa.estado().vista !== 'base')) { await p.locator('[data-vista=base]').click(); await p.waitForTimeout(1500); }
  const r = await p.evaluate(() => ({ nivel: C360ContendientesMapa.estado().nivel, copy: document.getElementById('kMapaCopy').innerText, sec: document.getElementById('kMapaSec').innerText }));
  ok(r.nivel === 'barrios', 'contendientes: el mapa abre por barrio');
  ok(/votos que agregaste, donde están/.test(r.copy) && !/votos tuyos/.test(r.sec), 'contendientes: su lado es la familia más lo que agregó, y ya no dice «votos tuyos»');
  const t = await p.locator('#kTop li').allInnerTexts(); console.log('   ' + t.slice(0, 5).join(' | ')); ok(/Los barrios con más conflicto/.test(r.sec) && t.length > 2, 'contendientes: lista los barrios con más conflicto');
  const col = await p.evaluate(() => [...document.querySelectorAll('#kMapa path.leaflet-interactive')].map(x => x.getAttribute('fill'))); ok(['#b82a14', '#f8cfc4'].every(c => col.includes(c)), 'contendientes: el color se enciende con el conflicto');
  if (FOTOS) await p.locator('#kMapaSec').screenshot({ path: `${FOTOS}/ap-cont.png`, timeout: 9000 }).catch(() => {});
  ok(!err.length, 'contendientes sin errores ' + err);
}
/* La prensa se pesa con la votación de la candidatura (su familia, sus votos o su partido) más lo que agregó. */
const TITULARES = ['Homicidio en el barrio de Cartagena alerta a la Policía', 'Denuncian robo en Bocagrande, Cartagena', 'Acueducto de Cartagena suspende el agua en tres barrios', 'Alcaldía de Cartagena anuncia obras de vivienda', 'Desempleo en Cartagena sube este trimestre', 'Contraloría investiga corrupción en Cartagena', 'Hospital de Cartagena declara emergencia en salud', 'Policía captura banda de hurto en Cartagena', 'Lluvias en Cartagena dejan inundaciones', 'Transcaribe cambia rutas en Cartagena', 'Concejo de Cartagena debate la seguridad', 'Comerciantes de Cartagena piden seguridad'];
async function escucha() {
  const esc = { escucha: { preferencias: { redes: [], medios: ['territorio', 'nacional'] } } }, hoy = new Date().toISOString();
  const ver = async (aliados, vin) => {
    const { p, err } = await abrir('candidato-360-escucha.html', aliados, { ...vin, ...esc });
    await p.route(/caudal/, r => /\/caudal\//.test(new URL(r.request().url()).pathname) ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ n: 12, resultados: TITULARES.map((titulo, i) => ({ titulo, medio: 'El Universal', url: 'https://e.co/' + i, fecha: hoy })) }) }) : r.fallback());
    await p.reload(); await p.waitForFunction(() => document.getElementById('salHuella'), null, { timeout: 80000 });
    const r = await p.evaluate(() => ({ aviso: document.getElementById('salHuella').innerText, filas: [...document.querySelectorAll('.sal-arq-fila')].map(f => [f.querySelector('.nom').innerText, f.querySelector('.sal-arq-cifra').innerText.replace(/\s+/g, ' ')]), jug: document.querySelector('.sal-jugada')?.innerText || '', sin: document.getElementById('salSintesis').innerText }));
    r.pct = r.filas.map(f => Number(f[1].match(/(\d+)%\s*DE/i)?.[1] || 0)); ok(!err.length, 'escucha sin errores ' + err); return { p, r };
  };
  const { p, r } = await ver(ALIADOS, v), { r: s } = await ver([], v);
  console.log('   ' + r.aviso + '\n   ' + r.filas.map(f => f.join(' ')).join('\n   ') + '\n   sin agregar: ' + s.filas.map(f => f.join(' ')).join(' | ') + '\n   ' + r.jug + '\n   ' + r.sin);
  ok(/Ya cuenta lo que agregaste: 1\.\d{3} votos/.test(r.aviso) && /familia política/.test(r.aviso) && !/agregaste:/.test(s.aviso), 'escucha: dice con qué votos pesa la prensa, con y sin lo agregado');
  ok(Math.abs(r.pct.reduce((t, x) => t + x, 0) - 100) <= 4 && JSON.stringify(r.filas) !== JSON.stringify(s.filas), 'escucha: los ocho arquetipos suman 100% y lo agregado los mueve');
  ok(/Espacio abierto/.test(r.jug) && /contra \d+% en Cartagena/.test(r.sin), 'escucha: la lectura y el espacio abierto salen de su votación');
  if (FOTOS) await p.locator('#salArquetipos').screenshot({ path: `${FOTOS}/ap-escucha.png`, timeout: 9000 }).catch(() => {});
}
/* El panel de arquetipos abre con sus votos posibles: la misma cuenta de la prensa. */
async function arquetipos() {
  const ver = async (aliados, vin = v) => {
    const { p, err } = await abrir('candidato-360-arquetipos.html', aliados, vin);
    await p.waitForFunction(() => window.C360ArquetiposPagina?.huella() && document.getElementById('arqCargando').classList.contains('hidden'), null, { timeout: 60000 });
    const r = await p.evaluate(async () => { const G = C360ArquetiposPagina, X = G.lentes(), sh = (L, k) => { const t = Object.values(L.reparto[k]).reduce((s, x) => s + x, 0); return Object.fromEntries(Object.entries(L.reparto[k]).map(([a, x]) => [a, x / t])); };
      return { lentes: Object.keys(X), activa: document.querySelector('#aqLentes .aq-lente[aria-pressed=true]').dataset.lente, total: G.lectura().total, texto: document.getElementById('aqLentes').innerText.replace(/\s+/g, ' '), titulo: document.getElementById('aqMandaTitulo').innerText, copy: document.getElementById('aqMandaCopy').innerText, cuerpo: document.getElementById('arqCuerpo').innerText,
        pos: X.posible && sh(X.posible, '2027'), par: X.partido && sh(X.partido, '2027'), prensa: (await C360ArqLectura.deCandidato(C360Panel.SESION.vinculo, C360Panel.SESION.user.email))?.pesos }; });
    ok(!err.length, 'arquetipos sin errores ' + err); return { p, r };
  };
  const [{ p, r }, { r: s }] = await Promise.all([ver(ALIADOS), ver([])]);
  console.log('   ' + r.texto + '\n   ' + r.titulo + ' ' + r.copy);
  ok(r.activa === 'posible' && Math.abs(r.total - 8590) < 60 && /1\.\d{3} votos de tu base/.test(r.texto) && /tu meta de 8\.590/.test(r.texto), `arquetipos: abre con lo que agregó y suma su meta (${Math.round(r.total)})`);
  ok(Object.keys(r.pos).every(k => Math.abs(r.pos[k] - r.prensa[k]) < 1e-9), 'arquetipos: da lo mismo que la prensa');
  ok(Object.keys(r.pos).some(k => Math.abs(r.pos[k] - r.par[k]) > .02), 'arquetipos: lo agregado mueve el reparto');
  ok(!s.lentes.includes('posible') && s.activa === 'partido', 'arquetipos: sin agregar a nadie queda como antes');
  ok(!/undefined|NaN/.test(r.cuerpo) && !/(de|vota) tu lado/.test(r.cuerpo), 'arquetipos: habla de sus votos en toda la página');
  await p.locator('[data-lente=ciudad]').click(); ok(await p.locator('#aqLentes .aq-lente[aria-pressed=true]').getAttribute('data-lente') === 'ciudad', 'arquetipos: puede volver a la ciudad');
  await p.locator('[data-lente=posible]').click(); if (FOTOS) await p.locator('#aqLentes').screenshot({ path: `${FOTOS}/ap-arq.png`, timeout: 9000 }).catch(() => {});
}
const cual = { crm, electorado, endoso, contendientes, escucha, arquetipos }, solo = process.argv.find(x => cual[x]);
await Promise.all((solo ? [cual[solo]] : Object.values(cual)).map(f => f().catch(e => ok(false, `${f.name}: ${e.message.split('\n')[0]}`))));
await b.close(); srv.close(); console.log(mal ? `${mal} fallas` : 'Todo en orden'); process.exit(mal ? 1 : 0);
