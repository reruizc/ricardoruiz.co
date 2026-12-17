// Recibe el resultado anónimo de cada persona que hace el test y entrega un resumen protegido con clave.
// No lee ni guarda la IP ni ningún encabezado que identifique a quien responde.
const ORIGENES = ['https://leyrescate-marialuciavillalba.github.io', 'https://la-reforma-y-tu.reruizc.workers.dev'];
// Último día en que se reciben y se conservan respuestas. Al día siguiente el cron guarda los totales y borra todas las filas.
const CIERRE = '2026-12-25';
const cierre = env => env.CIERRE_PRUEBA || CIERRE;   // CIERRE_PRUEBA solo existe en las pruebas locales
const REALES = "origen IN ('leyrescate-marialuciavillalba.github.io', 'la-reforma-y-tu.reruizc.workers.dev')";
const CAMPOS = ['origen', 'version', 'dep', 'mun', 'tam_mun', 'comuna', 'zona', 'estrato', 'oficio', 'ingreso', 'costos', 'casa_formal',
  'hogar', 'vivienda', 'patrimonio', 'compra', 'planes', 'mueve', 'situ', 'sube', 'baja'];
const LARGO = { sube: 1500, baja: 1500, compra: 400, situ: 400, mueve: 200, planes: 200, comuna: 80 };

const cors = req => {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGENES.includes(o) ? o : ORIGENES[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
};
const json = (obj, st = 200, h = {}) => new Response(JSON.stringify(obj), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
// texto corto y sin caracteres de control; lo demás se descarta
const txt = (v, max = 60) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max) : '';
const ent = (v, lo, hi) => Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : null;
const diaBogota = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
const autorizado = (req, env, url) => {
  const k = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '') || url.searchParams.get('clave') || '';
  return env.CLAVE && k.length >= 16 && k === env.CLAVE;
};

// Valores que la página puede mandar en cada campo cerrado. Una fila con otra cosa no viene del test: se rechaza.
const PERMITIDOS = {
  origen: ['leyrescate-marialuciavillalba.github.io', 'la-reforma-y-tu.reruizc.workers.dev', 'prueba'],
  estrato: ['', '1', '2', '3', '4', '5', '6', 'nose'],
  oficio: ['empleado', 'indep', 'hogar', 'estudia', 'informal', 'pension', 'negocio', 'campo'],
  costos: ['', 'si', 'no', 'nose'], casa_formal: ['', 'si', 'no'],
  hogar: ['familia', 'pareja_hijos', 'sola', 'pareja', 'comparto', 'hijos'],
  vivienda: ['arriendo', 'propia', 'familiar'], patrimonio: ['peq', 'med', 'gde', 'nose'],
  zona: ['urbana', 'rural'], tam_mun: ['', 'menos de 20.000', '20.000 a 50.000', '50.000 o más'],
  ingreso: ['', 'hasta 1,5 SM', '1,5 a 2 SM', '2 a 3 SM', '3 a 5 SM', '5 a 10 SM', '10 a 20 SM', '20 SM o más'],
};
const partes = v => (v || '').split('|').filter(Boolean);
function valida(f) {
  for (const [c, ok] of Object.entries(PERMITIDOS)) if (!ok.includes(f[c])) return c;
  if (!/^ponencia-[a-z0-9-]{1,40}$/.test(f.version)) return 'version';
  if (!/^\d{2}$/.test(f.dep)) return 'dep';
  if (f.n_sube !== partes(f.sube).length || f.n_baja !== partes(f.baja).length) return 'tarjetas';
  if (f.plata == null || Math.abs(f.plata) > 20e6) return 'plata';
  return '';
}

// Freno a los envíos masivos: máximo 20 por minuto desde una misma conexión y 1.200 por minuto en total.
// La IP se convierte en una huella (SHA-256 con sal) solo para llevar ese conteo en memoria durante un minuto.
// El conteo vive en un Durable Object que nunca escribe en disco: la huella no se guarda ni pasa a la base.
export class Freno {
  constructor() { this.min = 0; this.n = new Map(); this.total = 0; }
  async fetch(req) {
    const k = await req.text(), m = Math.floor(Date.now() / 60e3);
    if (m !== this.min) { this.min = m; this.n.clear(); this.total = 0; }
    const n = (this.n.get(k) || 0) + 1; this.n.set(k, n); this.total++;
    return new Response(n > 20 || this.total > 1200 ? 'no' : 'si');
  }
}
async function huella(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lrt|' + (env.CLAVE || '') + '|' + ip));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function registrar(req, env) {
  if (diaBogota() > cierre(env)) return json({ ok: false, error: 'cerrado' }, 410, cors(req));
  const o = req.headers.get('Origin') || '';
  if (!ORIGENES.includes(o)) return json({ ok: false, error: 'origen' }, 403, cors(req));
  try {
    const r = await env.FRENO.get(env.FRENO.idFromName('global')).fetch('https://freno/', { method: 'POST', body: await huella(req, env) });
    if (await r.text() === 'no') return json({ ok: false, error: 'espera' }, 429, cors(req));
  } catch (e) { /* si el freno falla, sigue: la validación de valores queda */ }
  const raw = await req.text();
  if (raw.length > 8000) return json({ ok: false, error: 'muy grande' }, 413, cors(req));
  let b; try { b = JSON.parse(raw); } catch { return json({ ok: false, error: 'json' }, 400, cors(req)); }
  const id = txt(b.id, 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: 'id' }, 400, cors(req));
  const fila = { id, dia: diaBogota() };
  for (const c of CAMPOS) fila[c] = txt(b[c], LARGO[c] || 60);
  fila.comuna = '';   // ya no se guarda (16-dic-2026): junto con estrato, ocupación e ingreso podía señalar a alguien
  fila.n_sube = ent(b.n_sube, 0, 99); fila.n_baja = ent(b.n_baja, 0, 99); fila.plata = ent(b.plata, -100e6, 100e6);
  const malo = valida(fila);
  if (malo) return json({ ok: false, error: 'dato' }, 400, cors(req));
  const cols = Object.keys(fila);
  await env.DB.prepare(`INSERT INTO respuestas (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})
    ON CONFLICT(id) DO UPDATE SET ${cols.filter(c => c !== 'id' && c !== 'dia').map(c => `${c}=excluded.${c}`).join(',')}`)
    .bind(...cols.map(c => fila[c])).run();
  return json({ ok: true }, 200, cors(req));
}

async function resumen(env, url) {
  const desde = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('desde') || '') ? url.searchParams.get('desde') : '2000-01-01';
  const filtro = `WHERE dia >= ?1 AND ${REALES}`;
  const q = (sql) => env.DB.prepare(sql).bind(desde).all().then(r => r.results);
  const grupo = col => q(`SELECT ${col} AS k, COUNT(*) AS n, ROUND(AVG(plata)) AS plata_prom FROM respuestas ${filtro} GROUP BY ${col} ORDER BY n DESC`);
  const [tot] = await q(`SELECT COUNT(*) AS n, ROUND(AVG(plata)) AS plata_prom, ROUND(AVG(n_sube),2) AS sube_prom, ROUND(AVG(n_baja),2) AS baja_prom FROM respuestas ${filtro}`);
  // qué tarjetas salen más en "lo que te sube" y "lo que te favorece"
  const filas = await q(`SELECT sube, baja FROM respuestas ${filtro}`);
  const cuenta = k => { const m = {}; for (const f of filas) for (const t of (f[k] || '').split('|').filter(Boolean)) m[t] = (m[t] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ t, n })); };
  return json({ desde, total: tot, por_dia: await grupo('dia'), por_departamento: await grupo('dep'), por_oficio: await grupo('oficio'),
    por_estrato: await grupo('estrato'), por_ingreso: await grupo('ingreso'), por_origen: await grupo('origen'),
    lo_que_sube: cuenta('sube'), lo_que_favorece: cuenta('baja') });
}

async function descarga(env) {
  const { results } = await env.DB.prepare(`SELECT * FROM respuestas WHERE ${REALES} ORDER BY dia`).all();
  if (!results.length) return new Response('sin datos\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const cols = Object.keys(results[0]);
  const celda = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  const csv = '﻿' + cols.join(',') + '\n' + results.map(r => cols.map(c => celda(r[c])).join(',')).join('\n') + '\n';
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="reforma-respuestas-${diaBogota()}.csv"`, 'Cache-Control': 'no-store' } });
}

// ── cierre: totales y borrado ──
// Totales de todas las respuestas, con la misma forma que usa tablero.html (agrega()). Los grupos de menos de 10 se juntan en uno solo.
const CORTES = [0, 50000, 100000, 200000, 500000, 1e6];
function agrega(F) {
  const suma = f => F.reduce((a, r) => a + (f(r) || 0), 0), N = F.length;
  const uno = c => { const o = {}; for (const r of F) if (r[c]) o[r[c]] = (o[r[c]] || 0) + 1; return o; };
  const lista = c => { const o = {}; for (const r of F) for (const k of partes(r[c])) o[k] = (o[k] || 0) + 1; return o; };
  const junta = o => { const q = {}; let x = 0; for (const [k, n] of Object.entries(o)) if (n < 10) x += n; else q[k] = n; if (x) q._pocos = x; return q; };
  const ing = {};
  for (const [k, n] of Object.entries(uno('ingreso'))) if (n >= 10) ing[k] = { n, v: Math.round(suma(r => r.ingreso === k ? r.plata : 0) / n) };
  const bins = Array(CORTES.length + 1).fill(0);
  for (const r of F) { const i = CORTES.findIndex(c => (r.plata || 0) <= c); bins[i < 0 ? CORTES.length : i]++; }
  const T = { N, plata: N ? Math.round(suma(r => r.plata) / N) : 0, n_sube: N ? suma(r => r.n_sube) / N : 0,
    con_baja: F.filter(r => r.n_baja > 0).length, dias: uno('dia'), ing, bins };
  for (const c of ['dep', 'oficio', 'estrato', 'hogar', 'zona', 'vivienda', 'patrimonio', 'tam_mun']) T[c] = junta(uno(c));
  for (const c of ['sube', 'baja', 'compra', 'planes', 'mueve', 'situ']) T[c] = junta(lista(c));
  return T;
}
async function cerrar(env) {
  if (diaBogota() <= cierre(env)) return 'abierto';
  const { results } = await env.DB.prepare(`SELECT * FROM respuestas WHERE ${REALES}`).all();
  const pasos = [];
  if (results.length) pasos.push(env.DB.prepare('INSERT OR IGNORE INTO totales (id, dia, datos) VALUES (1, ?, ?)').bind(diaBogota(), JSON.stringify(agrega(results))));
  pasos.push(env.DB.prepare('DELETE FROM respuestas'));
  await env.DB.batch(pasos);   // una sola transacción: si no se guardan los totales, no se borra nada
  return 'borrado ' + results.length;
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(cerrar(env).then(r => console.log(r))); },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/registro') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
      if (req.method === 'POST') { try { return await registrar(req, env); } catch (e) { return json({ ok: false, error: 'base' }, 500, cors(req)); } }
      return json({ ok: false }, 405);
    }
    if (url.pathname === '/api/resumen' || url.pathname === '/api/descarga.csv' || url.pathname === '/api/datos') {
      if (!autorizado(req, env, url)) return json({ ok: false, error: 'clave' }, 401);
      if (url.pathname === '/api/datos') {   // las filas anónimas, para el tablero interno (agrega en el navegador)
        const { results } = await env.DB.prepare(`SELECT * FROM respuestas WHERE ${REALES} ORDER BY dia`).all();
        const t = await env.DB.prepare('SELECT dia, datos FROM totales WHERE id = 1').first();
        return json({ cierre: cierre(env), filas: results, totales: t ? { dia: t.dia, ...JSON.parse(t.datos) } : null });
      }
      return url.pathname === '/api/resumen' ? resumen(env, url) : descarga(env);
    }
    if (url.pathname.startsWith('/api/')) return json({ ok: false }, 404);
    return env.ASSETS.fetch(req);
  }
};
