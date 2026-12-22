/* prueba-territorio-barrios.mjs — el panel 12 por UCG y por barrio (Cartagena).
   Sirve el repo en local con ?terrlocal=1 y simula /c360/me. Lee S3 para lo demás.
     PLAYWRIGHT_PATH=/opt/homebrew/lib/node_modules/playwright/index.mjs node tools/candidato-360/prueba-territorio-barrios.mjs [--publicado] [--fotos dir] */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), PUB = process.argv.includes('--publicado'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = `http://localhost:${srv.address().port}/candidato-360-territorio.html${PUB ? '' : '?terrlocal=1'}`;
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const camp = (corp, dep, depN, mun, loc = '') => ({ tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp, departamento: dep, departamentoNombre: depN, municipio: mun, localidad: loc } });
const b = await chromium.launch();
async function abrir(v, ancho = 1280) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 1000 } }), p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.addInitScript(() => localStorage.setItem('rr-token', 'prueba'));
  await p.route(/workers\.dev/, r => { const u = r.request().url(); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(u.includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: v, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }); });
  await p.goto(base); await p.waitForSelector('#teCuerpo:not(.hidden)', { timeout: 40000 }); await p.waitForTimeout(700);
  return { p, err, ctx };
}
const [c, j, m, t] = await Promise.all([abrir(camp('concejo', '05', 'Bolívar', 'CARTAGENA')), abrir(camp('jal', '05', 'Bolívar', 'CARTAGENA', '01')), abrir(camp('concejo', '01', 'Antioquia', 'MEDELLIN')), abrir(camp('alcaldia', '05', 'Bolívar', 'CARTAGENA'), 375)]);
{ const { p, err } = c, x = s => p.locator(s);
  ok(await x('#teBarSec').isVisible(), 'Concejo de Cartagena: aparece la sección por UCG y barrio');
  ok(await x('#tbMapa path').count() === 213, 'el mapa pinta los 213 barrios');
  ok(/pobreza/i.test(await x('#tbTit').innerText()), 'abre en pobreza, por barrio');
  const prim = await x('#tbLista li').first().innerText(); ok(/%/.test(prim), `primero de la lista: ${prim.replace(/\s+/g, ' ')}`);
  await x('#tbLista button').first().click(); ok(await x('#tbFicha dl div').count() === 9, 'la ficha del barrio trae nueve datos (sin ICFES)');
  if (FOTOS) await x('#teBarSec').screenshot({ path: `${FOTOS}/ctg-barrio.png` });
  await x('[data-ind=icf]').click(); ok(await x('[data-modo=ucg]').getAttribute('aria-pressed') === 'true' && await x('[data-modo=barrio]').isDisabled(), 'ICFES obliga a UCG'); ok(/UCG 3/.test(await x('#tbLista li').first().innerText()), 'el ICFES más bajo es el de la UCG 3');
  await x('#tbMapa path[data-id="6"]').first().click(); ok(/Ciénaga de la Virgen/.test(await x('#tbFicha').innerText()), 'la ficha de la UCG 6 dice su localidad nueva');
  await x('[data-ind=hp]').click(); ok(/991/.test(await x('#tbAviso').innerText()), 'en hurtos avisa cuántos llegaron sin barrio');
  if (FOTOS) await x('#teBarSec').screenshot({ path: `${FOTOS}/ctg-ucg.png` });
  ok(/noviembre de 2026/.test(await x('#teCiudadRec').innerText()) && /274/.test(await x('#teCiudadRec').innerText()), 'la ciudad entera va hasta noviembre de 2026 (274 homicidios)');
  ok(/Ago - Oct 2026/i.test(await x('#teEmpCopy').innerText()), 'el empleo va hasta octubre: ' + (await x('#teEmpCopy').innerText()).slice(-60));
  ok((await x('#teFrases li').allInnerTexts()).some(s => /ICFES/.test(s)), 'hay frases por barrio y UCG'); console.log((await x('#teFrases li').allInnerTexts()).slice(-3).join('\n'));
  ok((await x('.panel .panel-num').allInnerTexts()).filter(s => /^0[0-4]/.test(s)).map(s => s.slice(0, 2)).join() === '00,01,02,03,04', 'numeración corrida'); ok(!err.length, 'sin errores ' + err); if (FOTOS) await x('#teSegSec').screenshot({ path: `${FOTOS}/ctg-seg.png` }); }
ok(await j.p.locator('#teBarSec').isVisible() && !j.err.length, 'JAL de Cartagena también la ve ' + j.err);
ok(!await m.p.locator('#teBarSec').isVisible() && !await m.p.locator('#teCiudadRec').isVisible() && !m.err.length && /^01/.test(await m.p.locator('#teSegSec .panel-num').innerText()), 'Medellín queda igual que antes');
ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'en 375 px no se desborda'); if (FOTOS) await t.p.locator('#teBarSec').screenshot({ path: `${FOTOS}/ctg-movil.png` });
await b.close(); srv.close(); console.log(mal ? `${mal} fallas` : 'Todo en orden'); process.exit(mal ? 1 : 0);
