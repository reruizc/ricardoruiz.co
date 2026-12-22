/* build_barrios_completos.mjs — TODOS los barrios de una ciudad con sus puestos de votación.
   Un barrio sin puesto (138 de 213 en Cartagena) hereda los del barrio con
   puesto más cercano por centroide: es donde vota su gente. Es la lista de los
   selectores «Sumar un barrio» del panel del votante y del de endoso.
     node tools/candidato-360/barrios/build_barrios_completos.mjs
   → candidato-360-data/barrios-{ciudad}.json = [{n, codes[], de?, km?}] */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const D = path.resolve(import.meta.dirname, '../../../candidato-360-data');
const CIUDADES = {
  cartagena: { dic: 'Candidato360CartagenaPuestoBarrio', reg: 'Candidato360CartagenaBarrios', id: p => p.barrio, nombre: p => p.barrio, puestos: d => Object.entries(d).map(([c, x]) => [c, x.barrio]) },
  cali: { dic: 'Candidato360CaliPuestoBarrio', reg: 'Candidato360CaliBarrios', id: p => p.barrio, nombre: p => p.barrio, puestos: d => Object.entries(d).map(([c, x]) => [c, x.barrio]) },
  bogota: { dic: 'Candidato360BogotaPuestoBarrio', reg: 'Candidato360BogotaBarrios', id: p => String(p.codigo || ''), nombre: p => p.nombre, puestos: d => Object.entries(d).map(([k, b]) => ['16001' + k.replace('-', ''), String(b)]) },
};
const centro = g => { const an = g?.type === 'Polygon' ? [g.coordinates[0]] : g?.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : []; let x = 0, y = 0, n = 0; an.forEach(r => r.forEach(([a, b]) => { x += a; y += b; n++; })); return n ? [x / n, y / n] : null; };
for (const [ciudad, C] of Object.entries(CIUDADES)) {
  const w = {}; w.window = w; const ctx = vm.createContext(w), corre = f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
  corre(`${D}/${ciudad}-puesto-barrio.js`); fs.readdirSync(`${D}/${ciudad}-barrios`).filter(f => f.endsWith('.js')).forEach(f => corre(`${D}/${ciudad}-barrios/${f}`));
  const poli = new Map(); Object.values(w[C.reg]).forEach(g => (g.features || []).forEach(f => { const k = C.id(f.properties), c = centro(f.geometry); if (k && c && !poli.has(k)) poli.set(k, { k, n: C.nombre(f.properties), c }); }));
  const con = new Map(); C.puestos(w[C.dic]).forEach(([code, b]) => { if (!b) return; if (!con.has(b)) con.set(b, []); con.get(b).push(code); });
  const out = [], sin = [];
  /* Un código sin polígono no tiene nombre que mostrar: esos puestos se marcan en el mapa. */
  con.forEach((codes, k) => { const n = poli.get(k)?.n || k; if (!/^\d+$/.test(n)) out.push({ n, codes: codes.sort() }); });
  poli.forEach(b => {
    if (con.has(b.k)) return;
    let m = null, d2 = Infinity; poli.forEach(o => { if (!con.has(o.k)) return; const dx = (o.c[0] - b.c[0]) * Math.cos(b.c[1] * Math.PI / 180), dy = o.c[1] - b.c[1], d = dx * dx + dy * dy; if (d < d2) { d2 = d; m = o; } });
    if (m) sin.push({ n: b.n, codes: con.get(m.k), de: m.n, km: Math.round(Math.sqrt(d2) * 1113.2) / 10 });
  });
  const vistos = new Set(out.map(x => x.n)), todo = [...out, ...sin.filter(x => !vistos.has(x.n))].sort((a, b) => a.n.localeCompare(b.n, 'es'));
  fs.writeFileSync(`${D}/barrios-${ciudad}.json`, JSON.stringify(todo));
  console.log(ciudad, `${out.length} con puesto · ${todo.length - out.length} heredan · ${(fs.statSync(`${D}/barrios-${ciudad}.json`).size / 1024).toFixed(0)} KB · más lejos ${Math.max(...sin.map(x => x.km))} km`);
}
