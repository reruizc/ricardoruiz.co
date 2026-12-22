/* prueba-arquetipos-excel.mjs — los barrios del panel de arquetipos bajan en .xlsx.
     node tools/candidato-360/prueba-arquetipos-excel.mjs [carpeta] */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), DIR = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'arq-'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const b = await chromium.launch();
await Promise.all([['cartagena', '05', 'Bolívar', 'CARTAGENA DE INDIAS'], ['medellin', '01', 'Antioquia', 'MEDELLÍN'], ['bogota', '16', 'Bogotá', 'BOGOTÁ, D.C.']].map(async ([id, dep, depN, mun]) => {
  const v = { tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp: 'concejo', departamento: dep, departamentoNombre: depN, municipio: mun, espectro: 'c', avales: 'indeciso' } };
  const p = await (await b.newContext({ acceptDownloads: true })).newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.addInitScript(() => localStorage.setItem('rr-token', 'x'));
  await p.route(/workers\.dev/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.request().url().includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: v, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }));
  await p.goto(`http://localhost:${srv.address().port}/candidato-360-arquetipos.html`); await p.waitForSelector('#aqMas:not(.hidden)', { state: 'attached', timeout: 45000 });
  const t = await p.locator('#aqMas').textContent(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.evaluate(() => document.getElementById('aqMas').click())]);
  const f = path.join(DIR, d.suggestedFilename()); await d.saveAs(f);
  const n = Number(t.replace(/\D/g, '')), r = await p.evaluate(b64 => { const w = XLSX.read(b64, { type: 'base64' }), s = w.Sheets.Barrios; return { hojas: w.SheetNames, a: XLSX.utils.sheet_to_json(s, { header: 1 }), tipo: s.D2.t }; }, fs.readFileSync(f).toString('base64'));
  ok(/\.xlsx$/.test(f) && r.a.length - 1 === n && r.tipo === 'n' && r.hojas.length === 2 && !err.length, `${id}: ${path.basename(f)}, ${n} barrios, votos como número ${err}`); console.log('   ', JSON.stringify(r.a[0]), '\n   ', JSON.stringify(r.a[1]));
  if (id === 'cartagena') ok(r.a.slice(1).filter(x => x[8] > 0).length >= n * .95, `Cartagena trae UCG en ${r.a.slice(1).filter(x => x[8] > 0).length} de ${n}`);
}));
await b.close(); srv.close(); console.log(mal ? `${mal} fallas` : 'Todo en orden'); process.exit(mal ? 1 : 0);
