/* prueba-mi-base.mjs — «Donde has trabajado» en el panel del votante (lee S3; el worker va simulado).
     node tools/candidato-360/prueba-mi-base.mjs [--fotos dir] */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const CENSO = fetch('https://elecciones-2026.s3.us-east-1.amazonaws.com/ricardoruiz.co/congreso-2026/output/mapas-2026/CENSO_PUESTO_2026.json').then(r => r.json());
const b = await chromium.launch(), CACHE = {};   /* S3 se baja una sola vez para las tres páginas y sus recargas */
async function abrir(camp, ancho = 1280) {
  const v = { tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: camp };
  const p = await (await b.newContext({ viewport: { width: ancho, height: 1000 } })).newPage(), err = [], subidas = []; p.on('pageerror', e => err.push(e.message));
  await p.addInitScript(() => localStorage.setItem('rr-token', 'x'));
  await p.route(/workers\.dev/, r => { const u = r.request().url(); if (r.request().method() === 'POST') subidas.push(u + (r.request().postData() || '')); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(u.includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: v, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }); });
  await p.route(/amazonaws\.com/, async r => { const u = r.request().url(); CACHE[u] ||= fetch(u).then(async x => ({ status: x.status, contentType: x.headers.get('content-type') || 'application/json', body: Buffer.from(await x.arrayBuffer()) })); return r.fulfill({ ...(await CACHE[u]), headers: { 'access-control-allow-origin': '*' } }); });
  await p.goto(`http://localhost:${srv.address().port}/candidato-360-electorado.html`); await p.waitForSelector('#elecBase select', { state: 'attached', timeout: 45000 });
  return { p, err, subidas };
}
const CTG = { corp: 'concejo', departamento: '05', departamentoNombre: 'Bolívar', municipio: 'CARTAGENA DE INDIAS', espectro: 'c', avales: 'indeciso' }, BOG = { corp: 'concejo', departamento: '16', departamentoNombre: 'Bogotá', municipio: 'BOGOTÁ, D.C.', espectro: 'c', avales: 'indeciso' };
const [a, g, m] = await Promise.all([abrir(CTG), abrir(BOG), abrir({ ...CTG, municipio: 'CARTAGENA' }, 375)]);
{ const { p, err, subidas } = a, x = s => p.locator(s);
  await x('[data-ir=base]').click(); ok(await x('#elecBase').isVisible() && /Dónde has trabajado/.test(await x('#elecBase h3').innerText()), 'candidatura nueva en Cartagena: la pestaña pregunta dónde ha trabajado');
  ok(await x('[data-suma=u] option').count() === 17, 'ofrece las 16 UCG');
  const antes = await p.evaluate(() => window.C360ElectoradoPagina.ST.base); ok(!antes, 'sin marcar nada no inventa un perfil');
  await x('[data-suma=u]').selectOption({ index: 6 }); await p.waitForSelector('.mb-chips');
  const r = await p.evaluate(() => { const S = window.C360ElectoradoPagina.ST; return { b: S.base, codes: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('c360-aliados:')))).find(x => x.tipo === 'base').zona.map(z => z.code) }; });
  const C = (await CENSO).puestos, F = r.codes.map(c => C[c]).filter(Boolean), muj = F.reduce((s, f) => s + f[1], 0), hom = F.reduce((s, f) => s + f[2], 0), jov = F.reduce((s, f) => s + f[3] + f[4] + f[5], 0), tot = F.reduce((s, f) => s + f.slice(3, 13).reduce((q, y) => q + y, 0), 0);
  ok(Math.abs(r.b.base.mujeres - muj / (muj + hom)) < 1e-9 && Math.abs(r.b.base.grupos[0] - jov / tot) < 1e-9 && r.b.base.censo === F.reduce((s, f) => s + f[0], 0), `cuadra con el censo puesto por puesto: ${r.codes.length} puestos, ${r.b.base.censo} personas, ${(r.b.base.mujeres * 100).toFixed(1)}% mujeres`);
  console.log('   ' + await x('#elecBase .falta').first().innerText());
  await x('[data-suma=b]').selectOption({ index: 5 }); const n1 = await x('.mb-chips li').count(); await x('.mb-chips button').first().click(); ok(await x('.mb-chips li').count() === n1 - 1, 'se suma un barrio y se puede quitar');
  if (FOTOS) await x('#elecBase').screenshot({ path: `${FOTOS}/base.png` });
  await x('[data-ir=mapa]').click(); ok(/donde has trabajado/i.test(await x('#perfilLista').innerText()), 'las tarjetas de perfil muestran cuánto pesa cada uno donde ha trabajado');
  await p.reload(); await p.waitForSelector('.mb-chips', { state: 'attached', timeout: 45000 }); ok(await x('.mb-chips li').count() === n1 - 1, 'al volver a entrar sigue marcado');
  ok(!subidas.some(s => /zona|puesto|aliados/.test(s)), 'nada de lo marcado sale del navegador');
  await p.evaluate(() => { const k = Object.keys(localStorage).find(q => q.startsWith('c360-aliados:')), l = JSON.parse(localStorage[k]); l[0].apoyos = [{ nombre: 'X', slug: 'S' }]; localStorage[k] = JSON.stringify(l); });
  await p.reload(); await p.waitForSelector('[data-limpia]', { state: 'attached', timeout: 45000 }); await x('[data-ir=base]').click(); await x('[data-limpia]').click();
  ok(await p.evaluate(() => JSON.parse(localStorage[Object.keys(localStorage).find(q => q.startsWith('c360-aliados:'))])[0].apoyos.length === 1), 'quitar los lugares no borra a quién apoyó'); ok(!err.length, 'sin errores ' + err); }
{ const { p, err } = g; await p.locator('[data-ir=base]').click(); await p.locator('[data-suma=u]').selectOption({ index: 3 }); ok(await p.locator('.mb-tabla tbody tr').count() === 6 && !err.length, 'Bogotá: funciona por localidad ' + err); }
{ const { p } = m; await p.locator('[data-ir=base]').click(); await p.locator('[data-suma=u]').selectOption({ index: 2 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'en 375 px no se desborda'); ok(!/Bol[ií]var/.test(await p.locator('#elecBase .falta').first().innerText()), 'guardada como «CARTAGENA» también se compara con la ciudad, no con Bolívar'); }
await b.close(); srv.close(); console.log(mal ? `${mal} fallas` : 'Todo en orden'); process.exit(mal ? 1 : 0);
