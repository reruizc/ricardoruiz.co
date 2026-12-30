/* prueba-territorio-mapa.mjs — el mapa de delitos del panel 12 (fuentes públicas).
   Sirve el repo con ?ponallocal=1 y simula la sesión; la cartografía viene de S3.
     node tools/candidato-360/prueba-territorio-mapa.mjs [--publicado] [--fotos dir] [--solo texto]
   --solo corre los casos cuyo nombre trae el texto (para partir la prueba en dos procesos). */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright/index.mjs'));
const RAIZ = path.resolve(import.meta.dirname, '../..'), PUB = process.argv.includes('--publicado'), k = process.argv.indexOf('--fotos'), FOTOS = k > 0 ? process.argv[k + 1] : null;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = PUB ? 'https://ricardoruiz.co/candidato-360-territorio.html' : `http://localhost:${srv.address().port}/candidato-360-territorio.html?ponallocal=1`;
const dato = f => JSON.parse(fs.readFileSync(path.join(RAIZ, 'Bases de datos/output_ponal', f)));
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const camp = (corp, dep, depN, mun = '', loc = '') => ({ tipo: 'nuevo', nuevo: { nombre: 'Persona De Prueba' }, campana: { corp, departamento: dep, departamentoNombre: depN, municipio: mun, localidad: loc } });
const N = x => x.toLocaleString('es-CO');
const b = await chromium.launch();
async function abrir(v, ancho = 1280, bajar = true) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 1000 }, locale: 'es-CO' }), p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'warning' && /territorio/.test(m.text()) && err.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('rr-token', 'prueba'));
  await p.route(/workers\.dev/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.request().url().includes('/c360/me') ? { ok: true, acceso: true, fuente: 'plan', vinculo: v, email: 'a@b.co', plan: 'c360' } : { ok: true, user: { email: 'a@b.co', plan: 'c360' } }) }));
  await p.goto(base); await p.waitForSelector('#teCuerpo:not(.hidden)', { timeout: 40000 });
  if (bajar) { await p.locator('#teMapaSec').scrollIntoViewIfNeeded(); await listo(p); }
  return { p, err, x: s => p.locator(s) };
}
const listo = async p => { await p.waitForSelector('#tmMapa path', { state: 'attached', timeout: 50000 }); await p.waitForFunction(() => !document.querySelector('#tmMapa').classList.contains('cargando'), null, { timeout: 50000 }); await p.waitForTimeout(400); };
const foto = (o, n) => FOTOS && o.x('#teMapaSec').screenshot({ path: `${FOTOS}/${n}.png` });
const tit = o => o.x('#tmTit').innerText(), txt = (o, s) => o.x(s).innerText();
const paths = o => o.x('#tmMapa path').count();
/* Contar polígonos no basta: con el SVG en 0 × 0 están en la página y no se ven. */
const seVe = o => o.p.evaluate(() => { const m = document.querySelector('#tmMapa').getBoundingClientRect(), s = document.querySelector('#tmMapa svg.leaflet-zoom-animated').getBoundingClientRect(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const col = new Set(); document.querySelectorAll('#tmMapa path').forEach(p => { const r = p.getBoundingClientRect(); if (!r.width || r.right < m.left || r.left > m.right || r.bottom < m.top || r.top > m.bottom) return; x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom); col.add(p.getAttribute('fill')); }); return { ok: s.width >= m.width && s.height >= m.height && Math.max((x1 - x0) / m.width, (y1 - y0) / m.height) > .7 && col.size > 2, ancho: Math.round((x1 - x0) / m.width * 100), alto: Math.round((y1 - y0) / m.height * 100), colores: col.size }; });

const casos = {
  async 'JAL de Teusaquillo'() {
    const o = await abrir(camp('jal', '16', 'Bogotá D.C.', 'BOGOTÁ D.C.', 'TEUSAQUILLO')), cm = dato('ciudades-mes/11001.json');
    const i = cm.meses.indexOf('2026-01'), f = cm.meses.indexOf(cm.compara) + 1, tr = s => (s || []).slice(i, f).reduce((a, c) => a + (c || 0), 0);
    const r = [[/Teusaquillo/i.test(await tit(o)), await tit(o)], [await o.x('[data-nivel=barrio]').getAttribute('aria-pressed') === 'true', 'abre por barrio'], [await paths(o) > 900, `${await paths(o)} polígonos`]];
    r.push([!/ small/.test(await txt(o, '#tmLista')) && await o.x('#tmLista li').count() >= 5, `lista: ${(await txt(o, '#tmLista li:first-child')).replace(/\s+/g, ' ')}`]);
    /* El aviso dice cuánto ubica el mapa: tiene que ser la suma de lo dibujado. */
    const dib = cm.barrios.filter(x => x[1] != null && x[1] >= 0).reduce((s, x) => s + tr(x[3].hurto_personas), 0), tot = tr(cm.ciudad.hurto_personas);
    r.push([(await txt(o, '#tmFalta')).includes(`De ${N(tot)} denuncias`) && (await txt(o, '#tmFalta')).includes(`el mapa ubica ${N(dib)} `), `por barrio el mapa ubica ${N(dib)} de ${N(tot)} hurtos, y lo dice`]);
    /* Lo que pidió Ricardo el 29-dic: tabla corta y ordenable, tres barrios y el puesto entre las localidades. */
    const filasT = () => o.x('#teTabla tr').count(), col = k => o.p.evaluate(k => [...document.querySelectorAll('#teTabla tr')].map(tr => tr.children[k].innerText), k);
    r.push([await filasT() <= 6 && /Ver los \d+ delitos/.test(await txt(o, '#teVerMas')), `la tabla abre con ${await filasT()} filas y un botón para el resto`]);
    await o.x('#teTablaCab [data-ord=v]').click(); const v25 = (await col(2)).slice(0, 5).map(x => Number(x.replace(/\./g, '')));
    r.push([v25.every((x, i) => !i || v25[i - 1] >= x) && await o.x('#teTablaCab th[aria-sort=descending] [data-ord=v]').count() === 1, `ordena por 2025: ${v25.join(' > ')}`]);
    await o.x('#teVerMas').click(); r.push([await filasT() > 15, `«ver el resto» despliega ${await filasT()} delitos`]); await o.x('#teVerMas').click();
    r.push([await o.x('#teBarrios li').count() === 3, 'tres barrios, no doce']);
    const pu = await txt(o, '#tePuestos'), fr = await txt(o, '#teFrases');
    r.push([/N\.º \d+/.test(pu) && /de 20 localidades de Bogotá/.test(pu), `puesto: ${pu.replace(/\s+/g, ' ').slice(0, 90)}`]);
    r.push([/Teusaquillo (es la localidad número \d+ de 20 de Bogotá con más|ocupa el puesto \d+ de 20 entre las localidades de Bogotá)/.test(fr), 'la frase del puesto entra a las del discurso']);
    r.push([await o.x('#tmLista li').count() === 5, 'la lista del mapa abre con cinco']);
    await foto(o, 'teusaquillo-barrio');
    await o.x('[data-nivel=comuna]').click(); await listo(o.p);
    const enLoc = Object.values(cm.comunas).reduce((s, x) => s + tr(x.hurto_personas), 0);
    r.push([(await txt(o, '#tmFalta')).includes(`el mapa ubica ${N(enLoc)} `), `por localidad ubica ${N(enLoc)}, y lo dice`]);
    await o.x('[data-pinta=cambio]').click(); await listo(o.p);
    const loc = Object.keys(cm.com_nom).find(c => /teusaquillo/i.test(cm.com_nom[c])), real = tr(cm.comunas[loc].hurto_personas);
    await o.x(`#tmMas`).click(); r.push([/Usaquén|Engativá|Fontibón/.test(await txt(o, '#tmLista')) && !/Usaquen|Engativa\b|Fontibon/.test(await txt(o, '#tmLista')), 'las localidades llevan tilde']);
    await o.x(`#tmLista [data-id="${loc}"]`).click(); await listo(o.p);
    r.push([(await txt(o, '#tmFicha')).includes(N(real)), `la ficha dice ${N(real)} hurtos de enero a octubre, igual que el dato`]); await foto(o, 'teusaquillo-cambio'); return [r, o];
  },
  async 'Concejo de Medellín'() {
    const o = await abrir(camp('concejo', '01', 'Antioquia', 'MEDELLIN')), r = [[/Medellín/.test(await tit(o)), await tit(o)], [await paths(o) === 23, `${await paths(o)} comunas y corregimientos`]];
    await foto(o, 'medellin-comuna'); await o.x('[data-nivel=barrio]').click(); await listo(o.p); r.push([await paths(o) > 250, `${await paths(o)} barrios`]); await foto(o, 'medellin-barrio');
    /* Elegir un barrio no vuelve a armar el dibujo: solo cambia de color. */
    await o.p.evaluate(() => { window.__p = document.querySelector('#tmMapa path'); }); await o.x('#tmLista li:first-child button').click(); await listo(o.p);
    r.push([await o.p.evaluate(() => window.__p.isConnected) && /La Candelaria/.test(await txt(o, '#tmFicha')), 'elegir un barrio no redibuja el mapa']);
    await o.x('#teVerMas').click(); await o.p.locator('#teTabla tr[data-id=homicidios]').click(); await listo(o.p); r.push([/^Homicidios/.test(await txt(o, '#tmMapaTit')), 'tocar la tabla cambia el mapa']);
    await o.x('#tmDel').selectOption('extorsiones'); await listo(o.p);
    r.push([await o.p.evaluate(() => document.querySelector('#teTabla tr[data-id=extorsiones]').classList.contains('sel')) && /^Extorsi/.test(await txt(o, '#teAnualTit')), 'cambiar el delito en el mapa mueve la tabla y la serie']); return [r, o];
  },
  async 'La tabla antes que el mapa'() {
    const o = await abrir(camp('alcaldia', '31', 'Valle del Cauca', 'CALI'), 1280, false);
    const sinArmar = !(await txt(o, '#tmMapaTit')); await o.p.evaluate(() => { document.querySelector('#teVerMas').click(); document.querySelector('#teTabla tr[data-id=lesiones]').click(); });
    await o.p.locator('#teMapaSec').scrollIntoViewIfNeeded(); await listo(o.p);
    return [[[sinArmar, 'el mapa aún no se había armado al tocar la tabla'], [/^Lesiones/.test(await txt(o, '#tmMapaTit')), `el mapa abre en el delito elegido: ${await txt(o, '#tmMapaTit')}`]], o];
  },
  async 'Alcaldía de Cartagena'() {
    const o = await abrir(camp('alcaldia', '05', 'Bolívar', 'CARTAGENA')), r = [[/UCG/.test(await txt(o, '#tmNiv')), 'ofrece UCG y barrio'], [/^03/.test(await txt(o, '#teMapaSec .panel-num')) && /^05/.test(await txt(o, '#teEduSec .panel-num')), 'la numeración sigue: 03 y 05']]; await foto(o, 'cartagena'); return [r, o];
  },
  async 'Concejo de Tunja'() {
    const o = await abrir(camp('concejo', '07', 'Boyacá', 'TUNJA')), r = [[/Boyacá/.test(await tit(o)) && /Tunja/.test(await txt(o, '#tmCopy')), await txt(o, '#tmCopy')], [await paths(o) === 123, `${await paths(o)} municipios`], [/Tunja es el municipio número \d+ de 123 de Boyacá con más/.test(await txt(o, '#teFrases')), 'frase del puesto del municipio']]; await foto(o, 'tunja'); return [r, o];
  },
  async 'Asamblea de Antioquia'() {
    const o = await abrir(camp('asamblea', '01', 'Antioquia')), t = dato('municipios-tramo.json').muns, r = [[await paths(o) === 125, `${await paths(o)} municipios`], [/100\.000/.test(await txt(o, '#tmMapaTit')), 'abre en tasa']];
    r.push([/Antioquia (es el departamento número \d+ de 3\d del país con la tasa más alta|ocupa el puesto \d+ de 3\d entre los departamentos del país)/.test(await txt(o, '#teFrases')), 'frase del puesto del departamento']);
    await foto(o, 'antioquia-tasa'); await o.x('[data-pinta=b]').click(); await listo(o.p); const li = await txt(o, '#tmLista li:first-child');
    r.push([li.includes(N(t['05001'].hurto_personas[1])), `Medellín: ${li.replace(/\s+/g, ' ')}`]); await o.x('[data-pinta=cambio]').click(); await listo(o.p); await foto(o, 'antioquia-cambio');
    await o.x('[data-pinta=tasa]').click(); await listo(o.p); await o.x('#tmLista li:first-child button').click(); await listo(o.p); await o.x('[data-dentro]').click(); await o.p.waitForSelector('[data-nivel]', { state: 'attached' }); await listo(o.p);
    r.push([/Medellín/.test(await tit(o)) && await paths(o) === 23, 'Medellín se abre por dentro']); await o.x('[data-volver]').click(); await listo(o.p);
    r.push([await paths(o) === 125 && await o.x('[data-pinta=tasa]').getAttribute('aria-pressed') === 'true' && /Medellín/.test(await txt(o, '#tmFicha')), 'y vuelve a Antioquia como estaba: en tasa y con Medellín elegido']); return [r, o];
  },
  async 'Gobernación de Cundinamarca'() { const o = await abrir(camp('gobernacion', '15', 'Cundinamarca')); await o.x('#tmDel').selectOption('secuestros'); await listo(o.p); const r = [[await paths(o) >= 116, `${await paths(o)} municipios`], [/Secuestro/i.test(await txt(o, '#tmMapaTit')), 'el selector cambia el delito']]; await foto(o, 'cundinamarca'); return [r, o]; },
  async 'Concejo de Cali en el teléfono'() { const o = await abrir(camp('concejo', '31', 'Valle del Cauca', 'CALI'), 375); const r = [[await o.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no se desborda'], [await paths(o) === 22, `${await paths(o)} comunas`]]; await foto(o, 'cali-movil'); return [r, o]; },
};
/* Las otras ciudades: que el dibujo llene el recuadro por comuna y por barrio. */
[['Barranquilla', '03', 'Atlántico', 'BARRANQUILLA'], ['Bucaramanga', '27', 'Santander', 'BUCARAMANGA'], ['Cúcuta', '25', 'Norte de Santander', 'CUCUTA'], ['Pereira', '24', 'Risaralda', 'PEREIRA'], ['Manizales', '09', 'Caldas', 'MANIZALES'], ['Bogotá', '16', 'Bogotá D.C.', 'BOGOTÁ D.C.']].forEach(([n, dep, depN, mun]) => {
  casos[`Ciudad por dentro: ${n}`] = async () => {
    const o = await abrir(camp('alcaldia', dep, depN, mun)), r = [[new RegExp(n).test(await tit(o)), await tit(o)]];
    const a = await seVe(o); r.push([a.ok, `por ${(await txt(o, '[data-nivel=comuna]')).replace('Por ', '')}: ${await paths(o)} polígonos, llena ${a.ancho}% × ${a.alto}%`]); await foto(o, `${n.toLowerCase()}-comuna`);
    await o.x('[data-nivel=barrio]').click(); await listo(o.p); r.push([await paths(o) > 50, `${await paths(o)} barrios`]); await foto(o, `${n.toLowerCase()}-barrio`); return [r, o];
  };
});
const ks = process.argv.indexOf('--solo'), SOLO = ks > 0 ? process.argv[ks + 1].split(',') : null;
/* De a tres: con todas las páginas a la vez, las de Bogotá (6,5 MB de barrios) se quedan sin turno. */
const cola = Object.entries(casos).filter(([n]) => !SOLO || SOLO.some(x => n.includes(x)));
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = cola.shift());) await (async ([n, f]) => {
  let sal = [`\n${n}`]; const ok2 = (c, t) => { if (!c) mal++; sal.push(`${c ? '✓' : '✗'} ${t}`); };
  try { const [r, o] = await f(); r.forEach(([c, t]) => ok2(c, t)); const q = await seVe(o); ok2(q.ok, `el mapa se ve: llena ${q.ancho}% × ${q.alto}%, ${q.colores} colores`); ok2(/en revisión/.test(await txt(o, '#teMapaSec')), 'dice que 2025 está en revisión'); ok2(!o.err.length, `sin errores${o.err.length ? ': ' + o.err.join(' | ') : ''}`); }
  catch (e) { ok2(false, e.message.split('\n')[0]); }
  console.log(sal.join('\n'));
})(c); }));
await b.close(); srv.close(); console.log(mal ? `\n${mal} fallas` : '\nTodo bien'); process.exit(mal ? 1 : 0);
