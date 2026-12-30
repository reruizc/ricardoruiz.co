/* prueba-territorio-empleo.mjs — el empleo por dentro del territorio (panel 12):
   Bogotá, Medellín, Cartagena y el Quindío.
     node tools/candidato-360/prueba-territorio-empleo.mjs [--publicado] [--fotos dir] */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), PUB = process.argv.includes('--publicado'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = PUB ? 'https://ricardoruiz.co/candidato-360-territorio.html' : `http://localhost:${srv.address().port}/candidato-360-territorio.html?ponallocal=1`;
const TODO = JSON.parse(fs.readFileSync(path.join(RAIZ, 'candidato-360-data/empleo-local.json'))), D = TODO.ciudades, f1 = x => (Math.round(x * 10) / 10).toLocaleString('es-CO');
const camp = (corp, dep, depN, mun = '', loc = '') => ({ tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp, departamento: dep, departamentoNombre: depN, municipio: mun, localidad: loc } });
let mal = 0; const b = await chromium.launch();
async function abrir(v, ancho = 1280) {
  const p = await (await b.newContext({ viewport: { width: ancho, height: 1000 }, locale: 'es-CO' })).newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'warning' && /territorio/.test(m.text()) && err.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('rr-token', 'prueba'));
  await p.route(/workers\.dev/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.request().url().includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: v, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }));
  await p.goto(base); await p.waitForSelector('#teCuerpo:not(.hidden)', { timeout: 40000 }); return { p, err, x: s => p.locator(s), t: s => p.locator(s).innerText() };
}
const mapa = async o => { await o.x('#elMapa').scrollIntoViewIfNeeded(); await o.p.waitForSelector('#elMapa path', { state: 'attached', timeout: 40000 }); await o.p.waitForTimeout(600);
  return o.p.evaluate(() => { const m = document.querySelector('#elMapa').getBoundingClientRect(), s = document.querySelector('#elMapa svg.leaflet-zoom-animated').getBoundingClientRect(), P = [...document.querySelectorAll('#elMapa path')]; return { ok: s.width >= m.width && new Set(P.map(p => p.getAttribute('fill'))).size > 3, n: P.length }; }); };
const foto = async (o, n) => { if (FOTOS) { await o.p.addStyleTag({ content: '.topbar,#candiDock,[id^=candi],.rr-barra{visibility:hidden!important}' }); await o.x('#teEmpLocal').screenshot({ path: `${FOTOS}/${n}.png` }); } };
const casos = {
  async 'JAL de Teusaquillo'(o) {
    const u = D['11001'].u['13'], m = await mapa(o), r = [[m.ok && m.n === 20, `se ven ${m.n} localidades`], [(await o.t('#elCopy')).includes(`${f1(u.td)}%`) && (await o.t('#elCopy')).includes(`${f1(D['11001'].ciudad.td)}%`), await o.t('#elCopy')]];
    r.push([/Teusaquillo/.test(await o.t('#elFicha')) && /Teusaquillo/.test(await o.t('#elLista')), 'su localidad abre elegida y sale en la lista con su puesto']);
    r.push([/agosto de 2025 y marzo de 2026/.test(await o.t('#teEmpLocal')), 'dice cuándo se recogió']);
    r.push([await o.x('#elLista li').count() === 6 && !/Informalidad/.test(await o.t('#elQue')), 'cinco y la propia; sin botón de informalidad, que Bogotá no la publica']);
    r.push([/En Teusaquillo, 6 de cada 100 personas/.test(await o.t('#teFrases')), 'la frase entra a las del discurso']);
    await o.x('#elMas').click(); r.push([await o.x('#elLista li').count() === 20 && /La Candelaria aprox\./.test(await o.t('#elLista')), 'se despliegan las 20 y las de muestra pequeña dicen «aprox.»']); await o.x('#elMas').click();
    await foto(o, 'teusaquillo'); return r;
  },
  async 'Alcaldía de Bogotá'(o) { const m = await mapa(o); await o.x('#elLista li:first-child button').click(); const r = [[m.ok, `${m.n} localidades`], [/Sumapaz/.test(await o.t('#elFicha')) && /zona rural/.test(await o.t('#elFicha')), 'Sumapaz se marca como zona rural'], [/va del [\d,]+% en (?!La Candelaria)/.test(await o.t('#teFrases')) && !/en Sumapaz/.test(await o.t('#teFrases')), 'la frase deja fuera las de muestra pequeña y la rural']]; await o.x('[data-que=to]').click(); r.push([/^Ocupación/.test(await o.t('#elTit')), 'cambia a ocupación']); return r; },
  async 'JAL de Popular, Medellín'(o) { const m = await mapa(o), r = [[m.ok && m.n === 23, `${m.n} polígonos`], [/11,6%/.test(await o.t('#elCopy')), await o.t('#elCopy')], [await o.x('#elFicha svg').count() === 1, 'trae la serie 2014 a 2025']]; await o.x('[data-que=inf]').click(); r.push([/^Informalidad/.test(await o.t('#elTit')) && await o.x('#elLista li').count() >= 5, 'informalidad por comuna']); await foto(o, 'popular'); return r; },
  async 'Concejo de Medellín en el teléfono'(o) { const m = await mapa(o); await foto(o, 'medellin-movil'); return [[m.ok, 'mapa visible'], [await o.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no se desborda']]; },
  async 'Alcaldía de Cartagena'(o) {
    const m = await mapa(o), c = D['13001'], r = [[m.ok, `${m.n} polígonos por UCG`], [(await o.t('#elCopy')).includes(`${f1(c.ciudad.td)}%, 2018`) && /estaban/.test(await o.t('#elCopy')), await o.t('#elCopy')]];
    r.push([/^1\. UCG 11/.test(await o.t('#elLista')) && /22,2%/.test(await o.t('#elLista')), 'la UCG 11 es la que más desempleo tenía']);
    await foto(o, 'cartagena-ucg'); await o.x('[data-que=tdf]').click(); r.push([/mujeres/.test(await o.t('#elTit')), 'trae el desempleo de las mujeres']);
    await o.x('[data-niv="1"]').click(); await o.p.waitForTimeout(300); r.push([await o.x('#elLista li').count() === 3 && /Ciénaga de la Virgen/.test(await o.t('#elLista')), 'y por localidad nueva, las tres con dato'], [await o.p.evaluate(() => new Set([...document.querySelectorAll('#elMapa path')].map(p => p.getAttribute('fill'))).size <= 2) , 'casi iguales: un solo tono']);
    await o.x('[data-que=td]').click(); await o.x('#elLista li:first-child button').click(); r.push([/Bahía|Ciénaga|Turística/.test(await o.t('#elFicha')), 'la ficha abre la localidad']); await foto(o, 'cartagena-localidad');
    r.push([/desempleo iba del 6,3% en UCG 1/.test(await o.t('#teFrases')), 'la frase va en pasado y con el año']); return r;
  },
  async 'JAL de Cartagena, LOC 1'(o) { return [[await o.p.evaluate(() => C360TerritorioPagina.informe().com === null) && /En toda Cartagena/.test(await o.t('#elCopy')), 'la localidad 1 no se lee como la UCG 1']]; },
  async 'Concejo de Montenegro'(o) {
    const m = await mapa(o), g = TODO.deptos['63'], r = [[m.ok && m.n === 12, `${m.n} municipios`], [(await o.t('#elCopy')).includes(`${f1(g.general.td)}% en 2025`) && /En Montenegro, en 83 de cada 100 hogares/.test(await o.t('#elCopy')), await o.t('#elCopy')]];
    r.push([/Montenegro/.test(await o.t('#elFicha')) && /Montenegro/.test(await o.t('#elLista')), 'su municipio abre elegido y sale en la lista']); r.push([await o.x('#teEmpLocal .te-graf svg:not(.leaflet-zoom-animated)').count() >= 1, 'trae la serie del departamento']);
    r.push([/En todo el Quindío, 10 de cada 100/.test(await o.t('#teFrases')) && /83 de cada 100 hogares de Montenegro/.test(await o.t('#teFrases')), 'las dos frases entran al discurso']);
    r.push([/no el de los demás municipios/.test(await o.t('#teEmpLocal')), 'dice que no hay desempleo por municipio']); await foto(o, 'montenegro'); await o.x('[data-que=dep]').click(); r.push([/^1\. La Tebaida/.test(await o.t('#elLista')), 'dependencia: La Tebaida primero']); return r;
  },
  async 'Gobernación del Quindío en el teléfono'(o) { const m = await mapa(o); await foto(o, 'quindio-movil'); return [[m.ok && m.n === 12, 'mapa visible'], [/Por municipio, el censo/.test(await o.t('#elCopy')), 'sin municipio propio'], [await o.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no se desborda']]; },
  async 'Concejo de Cali'(o) { return [[!(await o.x('#teEmpLocal').isVisible()), 'sin fuente por comuna: la sección no aparece']]; },
  async 'Asamblea de Antioquia'(o) { return [[!(await o.x('#teEmpLocal').isVisible()), 'en departamento no aparece']]; },
};
const V = { 'JAL de Teusaquillo': camp('jal', '16', 'Bogotá D.C.', 'BOGOTÁ D.C.', 'TEUSAQUILLO'), 'Alcaldía de Bogotá': camp('alcaldia', '16', 'Bogotá D.C.', 'BOGOTÁ D.C.'), 'JAL de Popular, Medellín': camp('jal', '01', 'Antioquia', 'MEDELLIN', 'POPULAR'), 'Concejo de Medellín en el teléfono': camp('concejo', '01', 'Antioquia', 'MEDELLIN'), 'Alcaldía de Cartagena': camp('alcaldia', '05', 'Bolívar', 'CARTAGENA'), 'JAL de Cartagena, LOC 1': camp('jal', '05', 'Bolívar', 'CARTAGENA', 'LOC 1'), 'Concejo de Montenegro': camp('concejo', '26', 'Quindío', 'MONTENEGRO'), 'Gobernación del Quindío en el teléfono': camp('gobernacion', '26', 'Quindío'), 'Concejo de Cali': camp('concejo', '31', 'Valle del Cauca', 'CALI'), 'Asamblea de Antioquia': camp('asamblea', '01', 'Antioquia') };
const cola = Object.entries(casos);
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = cola.shift());) { const sal = [`\n${c[0]}`], ok = (x, t) => { if (!x) mal++; sal.push(`${x ? '✓' : '✗'} ${t}`); }; try { const o = await abrir(V[c[0]], /teléfono/.test(c[0]) ? 375 : 1280); (await c[1](o)).forEach(([x, t]) => ok(x, t)); ok(!o.err.length, `sin errores${o.err.length ? ': ' + o.err.join(' | ') : ''}`); } catch (e) { ok(false, e.message.split('\n')[0]); } console.log(sal.join('\n')); } }));
await b.close(); srv.close(); console.log(mal ? `\n${mal} fallas` : '\nTodo bien'); process.exit(mal ? 1 : 0);
