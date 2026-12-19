#!/usr/bin/env node
/* puntual.mjs — una escucha de X de una sola vez, con tope en dólares.
   Lee un plan JSON ({tope_usd, consultas:[{id, q:[...], items, sort}]}) y deja los tweets en salida/<id>.json.
   El token SOLO del entorno (APIFY_TOKEN): corre en GitHub Actions.
     node tools/escucha-x/puntual.mjs tools/escucha-x/planes/<plan>.json

   ⚠ El actor de kaitoeasyapi que usa el resto del sitio (candidato-360/escucha/perfil.mjs) fue retirado: responde
   «permanently discontinued (410 Gone)», con 0 ítems y sin error. Medido el 19-dic-2026. Aquí se usa apidojo/tweet-scraper
   (US$0,0004 por tweet, mismos campos). Cada corrida lleva maxTotalChargeUsd, así que el tope lo hace cumplir Apify.
   La primera consulta corre sola: si vuelve vacía se frena todo. Las demás van de a seis. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { clienteApify, rutaActor } from '../candidato-360/escucha/apify.mjs';

const ACTOR = 'apidojo/tweet-scraper', PRECIO = 0.0004;
const plan = JSON.parse(await readFile(process.argv[2], 'utf8'));
const tope = Number(process.env.TOPE_USD || plan.tope_usd || 1);
const apify = clienteApify(process.env.APIFY_TOKEN);
await mkdir('salida', { recursive: true });
let reservado = 0, gastado = 0;
const informe = [];
const dormir = ms => new Promise(r => setTimeout(r, ms));

async function una(c) {
  const max = c.items * PRECIO + 0.01;
  if (reservado + max > tope) { informe.push(`${c.id}: OMITIDA, se pasaría del tope`); return 0; }
  reservado += max;
  try {
    let run = await apify.api(`/acts/${rutaActor(ACTOR)}/runs?maxItems=${c.items}&maxTotalChargeUsd=${max.toFixed(3)}`,
      { method: 'POST', body: JSON.stringify({ searchTerms: c.q, maxItems: c.items, sort: c.sort || 'Latest' }) });
    const t0 = Date.now();
    while (['READY', 'RUNNING'].includes(run.status)) {
      if (Date.now() - t0 > 300000) { await apify.api(`/actor-runs/${run.id}/abort`, { method: 'POST' }); break; }
      await dormir(3000);
      run = await apify.api(`/actor-runs/${run.id}`);
    }
    const crudos = await apify.api(`/datasets/${run.defaultDatasetId}/items?clean=true&limit=1000`);
    const usd = Number(run.usageTotalUsd) || 0;
    const items = (Array.isArray(crudos) ? crudos : []).filter(i => i.id && i.text && !i.noResults && !i.demo).map(i => ({
      id: i.id, url: i.url || i.twitterUrl, fecha: i.createdAt, texto: i.text,
      autor: i.author?.userName, nombre: i.author?.name, seguidores: i.author?.followers ?? 0,
      verificado: Boolean(i.author?.isBlueVerified || i.author?.isVerified),
      likes: i.likeCount ?? 0, rts: i.retweetCount ?? 0, resp: i.replyCount ?? 0, vistas: i.viewCount ?? 0, citas: i.quoteCount ?? 0,
    }));
    gastado += Math.max(usd, items.length * PRECIO);
    await writeFile(`salida/${c.id}.json`, JSON.stringify({ consulta: c, n: items.length, usd, items }, null, 1));
    informe.push(`${c.id}: ${items.length} tweets · $${usd.toFixed(3)} · ${run.status}`
      + (items.length ? '' : ` · ${run.statusMessage || ''} · ${JSON.stringify(crudos?.[0] || {}).slice(0, 240)}`));
    return items.length;
  } catch (e) { informe.push(`${c.id}: FALLÓ · ${e.message}`); return 0; }
}

const [primera, ...resto] = plan.consultas;
if (await una(primera)) {
  const cola = [...resto];
  await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) await una(cola.shift()); }));
} else informe.push('La primera consulta volvió vacía: no se corrió el resto.');
informe.push(`TOTAL ≈ $${gastado.toFixed(3)} (tope $${tope})`);
console.log(informe.join('\n'));
await writeFile('salida/informe.txt', informe.join('\n'));
