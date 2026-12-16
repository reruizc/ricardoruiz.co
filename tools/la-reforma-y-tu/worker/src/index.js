// Recibe el resultado anónimo de cada persona que hace el test y entrega un resumen protegido con clave.
// No lee ni guarda la IP ni ningún encabezado que identifique a quien responde.
const ORIGENES = ['https://leyrescate-marialuciavillalba.github.io', 'https://la-reforma-y-tu.reruizc.workers.dev'];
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

async function registrar(req, env) {
  const raw = await req.text();
  if (raw.length > 8000) return json({ ok: false, error: 'muy grande' }, 413, cors(req));
  let b; try { b = JSON.parse(raw); } catch { return json({ ok: false, error: 'json' }, 400, cors(req)); }
  const id = txt(b.id, 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: 'id' }, 400, cors(req));
  const fila = { id, dia: diaBogota() };
  for (const c of CAMPOS) fila[c] = txt(b[c], LARGO[c] || 60);
  fila.n_sube = ent(b.n_sube, 0, 99); fila.n_baja = ent(b.n_baja, 0, 99); fila.plata = ent(b.plata, -100e6, 100e6);
  const cols = Object.keys(fila);
  await env.DB.prepare(`INSERT INTO respuestas (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})
    ON CONFLICT(id) DO UPDATE SET ${cols.filter(c => c !== 'id' && c !== 'dia').map(c => `${c}=excluded.${c}`).join(',')}`)
    .bind(...cols.map(c => fila[c])).run();
  return json({ ok: true }, 200, cors(req));
}

async function resumen(env, url) {
  const desde = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('desde') || '') ? url.searchParams.get('desde') : '2000-01-01';
  const filtro = "WHERE dia >= ?1 AND origen <> 'prueba'";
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
  const { results } = await env.DB.prepare("SELECT * FROM respuestas WHERE origen <> 'prueba' ORDER BY dia").all();
  if (!results.length) return new Response('sin datos\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const cols = Object.keys(results[0]);
  const celda = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  const csv = '﻿' + cols.join(',') + '\n' + results.map(r => cols.map(c => celda(r[c])).join(',')).join('\n') + '\n';
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="reforma-respuestas-${diaBogota()}.csv"`, 'Cache-Control': 'no-store' } });
}

export default {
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
        const { results } = await env.DB.prepare("SELECT * FROM respuestas WHERE origen <> 'prueba' ORDER BY dia").all();
        return json({ filas: results });
      }
      return url.pathname === '/api/resumen' ? resumen(env, url) : descarga(env);
    }
    if (url.pathname.startsWith('/api/')) return json({ ok: false }, 404);
    return env.ASSETS.fetch(req);
  }
};
