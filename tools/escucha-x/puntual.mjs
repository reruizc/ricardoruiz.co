#!/usr/bin/env node
/* puntual.mjs — una escucha de X de una sola vez, con tope en dólares.
   Lee un plan JSON ({tope_usd, consultas:[{id, q:[...], items, sort}]}), corre el
   actor de X de la escucha de Candidato 360 y deja los tweets en salida/<id>.json.
   El token SOLO del entorno (APIFY_TOKEN): corre en GitHub Actions.
     node tools/escucha-x/puntual.mjs tools/escucha-x/planes/<plan>.json */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { REDES } from '../candidato-360/escucha/perfil.mjs';
import { clienteApify } from '../candidato-360/escucha/apify.mjs';

const plan = JSON.parse(await readFile(process.argv[2], 'utf8'));
const tope = Number(process.env.TOPE_USD || plan.tope_usd || 1);
const apify = clienteApify(process.env.APIFY_TOKEN, { esperaMax: 600000 });
await mkdir('salida', { recursive: true });
const PRECIO = 0.25 / 1000;   // por tweet, cota alta del actor
let gastado = 0;
const informe = [];
for (const c of plan.consultas) {
  const prev = c.items * PRECIO;
  if (gastado + prev > tope) { informe.push(`${c.id}: OMITIDA, se pasaría del tope`); continue; }
  try {
    const r = await apify.correr(REDES.x.actor, { searchTerms: c.q, maxItems: c.items, sort: c.sort || 'Latest' });
    const items = r.items.filter(i => !/KaitoEasyAPI/i.test(String(i.text || '')))
      .map(i => ({
        id: i.id, url: i.url || i.twitterUrl, fecha: i.createdAt, texto: i.text,
        autor: i.author?.userName, nombre: i.author?.name, seguidores: i.author?.followers ?? 0,
        verificado: Boolean(i.author?.isBlueVerified || i.author?.isVerified),
        likes: i.likeCount ?? 0, rts: i.retweetCount ?? 0, resp: i.replyCount ?? 0, vistas: i.viewCount ?? 0, citas: i.quoteCount ?? 0,
      }));
    gastado += Number(r.cobrado) || prev;
    await writeFile(`salida/${c.id}.json`, JSON.stringify({ consulta: c, n: items.length, usd: r.cobrado, items }, null, 1));
    informe.push(`${c.id}: ${items.length} tweets · $${(Number(r.cobrado) || 0).toFixed(3)}`);
    /* Un actor que muere al arrancar devuelve 0 ítems igual que una búsqueda sin resultados: sin el estado no se distinguen. */
    if (!items.length) informe.push(`   estado ${r.estado.status} · ${r.estado.statusMessage || 'sin mensaje'} · crudos ${r.items.length} · ${JSON.stringify(r.items[0] || {}).slice(0, 300)}`);
  } catch (e) { informe.push(`${c.id}: FALLÓ · ${e.message}`); }
}
informe.push(`TOTAL ≈ $${gastado.toFixed(3)} (tope $${tope})`);
console.log(informe.join('\n'));
await writeFile('salida/informe.txt', informe.join('\n'));
