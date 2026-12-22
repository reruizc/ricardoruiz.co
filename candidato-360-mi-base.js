/* candidato-360-mi-base.js — el electorado de donde la persona ha trabajado (panel 07)
   --------------------------------------------------------------------------
   Quien nunca ha sido candidato no tiene votos con qué ponderar su perfil. Lo
   que sí tiene son lugares: donde ha trabajado o apoyado a otros. Aquí marca
   UCG, comunas, barrios o puestos y se describe a quienes PUEDEN votar ahí
   (censo de 2026), contra el territorio entero.

   ⚠️ No dice quién votaría por la persona ni cuántos votos tiene: eso, cuando
   se puede, lo mide el panel de endoso con las candidaturas que apoyó.
   ⚠️ Es la MISMA base del panel de endoso (tipo 'base' en c360-aliados:…): lo
   que se marca en uno aparece en el otro. Vive solo en este navegador. */
(function (global) {
  'use strict';
  const PCT = x => x == null ? '—' : `${(x * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })}%`;
  const num = x => Number(x || 0).toLocaleString('es-CO');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();

  /* La cuenta, sin DOM. `C` = censo 2026 por puesto; códigos de 9 dígitos. */
  function medir(C, codes, terr, E) {
    const una = lista => {
      const o = { censo: 0, m: 0, h: 0, b: Array(10).fill(0), p: Array(6).fill(0), n: 0 };
      lista.forEach(k => { const f = C[k]; if (!f || !f[0]) return; o.n++; o.censo += f[0]; o.m += f[1]; o.h += f[2]; for (let i = 0; i < 10; i++) o.b[i] += f[3 + i]; for (let i = 0; i < 6; i++) o.p[i] += f[13 + i]; });
      const tb = o.b.reduce((s, x) => s + x, 0), tp = o.p.reduce((s, x) => s + x, 0);
      return { censo: o.censo, puestos: o.n, mujeres: o.m + o.h ? o.m / (o.m + o.h) : null, bandas: o.b.map(x => tb ? x / tb : 0), grupos: E.agruparEdad(o.b.map(x => tb ? x / tb : 0)), perfiles: o.p.map(x => tp ? x / tp : 0) };
    };
    const base = una(codes), t = una(terr);
    if (!base.censo || !t.censo) return null;
    const indice = base.perfiles.map((x, i) => t.perfiles[i] ? x / t.perfiles[i] : 1);
    return { base, terr: t, indice, orden: indice.map((x, i) => i).sort((a, b) => indice[b] - indice[a]), sinCenso: codes.length - base.puestos };
  }
  /* La base guardada, sin perder lo que el panel de endoso le puso (a quién apoyó). */
  function leerBase(EN, clave) { return EN.cargar(clave).find(a => a?.tipo === 'base') || null; }
  function guardarZona(EN, clave, zona, extra = {}) {
    const l = EN.cargar(clave), k = l.findIndex(a => a?.tipo === 'base');
    if (!zona.length && k >= 0 && !(l[k].apoyos || []).length && !l[k].declarado) l.splice(k, 1);
    else if (k >= 0) l[k] = { ...l[k], zona, ...extra };
    else if (zona.length) { if (l.length >= EN.MAX) return false; l.unshift({ tipo: 'base', id: 'base', nombre: 'Tu base propia', zona, apoyos: [], declarado: null, manual: null, ...extra }); }
    EN.guardar(clave, l); return true;
  }

  function lectura(r, E, lugar) {
    const G = E.GRUPOS_EDAD, dif = r.base.mujeres - r.terr.mujeres, dg = r.base.grupos.map((x, i) => x - r.terr.grupos[i]);
    const k = dg.map((x, i) => i).sort((a, b) => Math.abs(dg[b]) - Math.abs(dg[a]))[0], pp = x => `${Math.abs(x * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })} puntos`;
    const s = Math.abs(dif) < .005 ? `hay la misma proporción de mujeres que en ${lugar}` : `las mujeres pesan ${pp(dif)} ${dif > 0 ? 'más' : 'menos'} que en ${lugar}`;
    const e = Math.abs(dg[k]) < .01 ? 'y las edades se reparten casi igual' : `y los ${G[k].nombre.toLowerCase()} (${G[k].rango}) pesan ${pp(dg[k])} ${dg[k] > 0 ? 'más' : 'menos'}`;
    const top = E.PERFILES[r.orden[0]], fuerte = r.indice[r.orden[0]];
    return `Donde has trabajado ${s} ${e}. ${fuerte >= 1.05 ? `El perfil que más se despega es el de ${top.corto}: ahí pesa ${fuerte.toLocaleString('es-CO', { maximumFractionDigits: 2 })} veces lo que pesa en ${lugar}.` : `Ningún perfil se despega: esa gente se parece a la de ${lugar} entera, así que la diferencia la hace el mensaje, no la edad ni el sexo.`}`;
  }

  /* o = { P, E, EN, C, lugares, clave, prefijo, lugar, unidades, unidad, barrioDe, filasEdad, barraComparada, alCambiar } */
  function montar(caja, o) {
    const { P, E, EN, C, lugares, clave } = o, esc = P.esc;
    const terr = Object.keys(C).filter(k => k.startsWith(o.prefijo)), enTerr = new Set(terr);
    const b0 = leerBase(EN, clave);
    /* `zona` = lo marcado + lo heredado. Un barrio sin puesto de votación
       (en Cartagena, 138 de 213) trae los puestos del barrio con puesto más
       cercano, que es donde vota su gente. Un puesto cuenta UNA vez aunque
       llegue por dos barrios. */
    let zona = new Map((b0?.zona || []).filter(z => enTerr.has(z.code)).map(z => [z.code, z]));
    let heredados = (b0?.heredados || []).filter(h => h?.n && (h.codes || []).every(k => zona.has(k)));
    const soloHeredado = new Set(heredados.flatMap(h => h.solo || []));
    const marcado = new Set([...zona.keys()].filter(k => !soloHeredado.has(k)));
    let sinPuesto = null, avisoBarrios = '';
    const nomP = k => P.lugar(lugares[k]?.nombre || k), barrio = k => { const b = o.barrioDe(k); return b && !/^(no aplica|sin georreferenciar|null)$/i.test(b) ? b : ''; };
    const item = k => ({ code: k, nombre: lugares[k]?.nombre || '', comNom: lugares[k]?.mesa?.comNom || '', munNom: lugares[k]?.mesa?.munNom || '' });
    const grupos = new Map();
    terr.forEach(k => { const b = barrio(k); if (!b) return; const n = norm(b); if (!grupos.has(n)) grupos.set(n, { n: b, codes: [] }); grupos.get(n).codes.push(k); });
    const barrios = [...grupos.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
    const unidades = (o.unidades || []).filter(u => u.codes?.length > 1);
    const suma = codes => codes.forEach(k => { if (lugares[k]) marcado.add(k); });
    const armar = () => {
      const de = new Set(); heredados.forEach(h => { h.solo = h.codes.filter(k => !marcado.has(k)); h.codes.forEach(k => de.add(k)); });
      const nueva = new Map(); [...marcado, ...de].forEach(k => nueva.set(k, zona.get(k) || item(k))); zona = nueva;
    };
    const lee = () => zona.size ? medir(C, [...zona.keys()], terr, E) : null;

    const opcionesBarrio = () => [...barrios.map((x, i) => ({ n: x.n, h: `<option value="${i}">${esc(P.lugar(x.n))} (${x.codes.length} ${x.codes.length === 1 ? 'puesto' : 'puestos'})</option>` })),
      ...(sinPuesto || []).map((x, i) => ({ n: x.n, h: `<option value="h${i}">${esc(P.lugar(x.n))} (sin puesto: vota en ${esc(P.lugar(x.de))}${x.km > 3 ? `, a ${Math.round(x.km)} km` : ''})</option>` }))]
      .sort((a, b) => a.n.localeCompare(b.n, 'es')).map(x => x.h).join('');

    function pintar() {
      const r = lee(), b = leerBase(EN, clave), apoyos = b?.apoyos || [];
      const porBarrio = new Map(); marcado.forEach(k => { const n = barrio(k) || 'Otros puestos'; if (!porBarrio.has(n)) porBarrio.set(n, []); porBarrio.get(n).push(k); });
      caja.innerHTML = `<section class="panel elec-seccion"><span class="panel-num">Donde has trabajado</span>
        <h3>${r ? 'Quién puede votar donde ya te conocen.' : '¿Dónde has trabajado o apoyado a alguien?'}</h3>
        <p>No hace falta haber sido candidato. Marca los lugares donde has hecho trabajo social, comunitario o político, y el sexo y la edad se calculan con quienes pueden votar en esos puestos: el censo electoral de 2026.</p>
        <div class="mb-pick">
          ${unidades.length ? `<label>${esc(o.unidad)}<select data-suma="u"><option value="">Sumar una ${esc(o.unidad)} completa…</option>${unidades.map((u, i) => `<option value="${i}">${esc(P.lugar(u.name))}</option>`).join('')}</select></label>` : ''}
          ${barrios.length ? `<label>Barrio<select data-suma="b"><option value="">Sumar un barrio…</option>${opcionesBarrio()}</select></label>` : ''}
          <label>Puesto de votación<select data-suma="p"><option value="">Sumar un puesto…</option>${terr.filter(k => lugares[k]).sort((a, b2) => nomP(a).localeCompare(nomP(b2), 'es')).map(k => `<option value="${k}">${esc(nomP(k))}${barrio(k) ? ` · ${esc(P.lugar(barrio(k)))}` : ''}</option>`).join('')}</select></label>
        </div>
        ${avisoBarrios ? `<p class="helper" style="margin:-6px 0 10px">${esc(avisoBarrios)}</p>` : ''}
        ${zona.size ? `<ul class="mb-chips">${[...porBarrio].map(([n, ks]) => `<li>${esc(P.lugar(n))} <small>${ks.length} ${ks.length === 1 ? 'puesto' : 'puestos'}</small><button type="button" data-quita="${esc(ks.join(','))}" aria-label="Quitar ${esc(P.lugar(n))}">×</button></li>`).join('')}${heredados.map(h => `<li>${esc(P.lugar(h.n))} <small>sin puesto: vota en ${esc(P.lugar(h.de))}</small><button type="button" data-hereda="${esc(h.n)}" aria-label="Quitar ${esc(P.lugar(h.n))}">×</button></li>`).join('')}</ul>${heredados.length ? '<p class="helper" style="margin:0 0 8px">Un barrio sin puesto toma los datos del barrio con puesto más cercano. Si dos barrios comparten puesto, cuenta una sola vez.</p>' : ''}<button type="button" class="enlace-boton" data-limpia>Quitar todos</button>
          <label class="mb-votos">¿Cuántos votos crees que mueves ahí? (opcional)<input type="number" min="0" step="1" data-votos value="${b?.declarado > 0 ? b.declarado : ''}" placeholder="Si no lo sabes, déjalo en blanco"></label>
          <p class="helper" style="margin:0">${apoyos.length || b?.declarado > 0 ? 'Esos votos ya cuentan en tu mapa de la meta y en los perfiles, junto con tu familia política.' : 'Con esa cifra, o diciendo a quién apoyaste, estos lugares también mueven tu mapa de la meta y los perfiles.'}</p>` : ''}
        ${r ? `<div class="cifras" style="margin-top:18px"><div class="cifra"><b>${num(r.base.censo)}</b><span>personas pueden votar en esos ${num(r.base.puestos)} puestos</span></div>
            <div class="cifra"><b>${PCT(r.base.censo / r.terr.censo)}</b><span>del censo de ${esc(o.lugar)}</span></div></div>
          <p class="falta"><b>Lo que dice.</b> ${esc(lectura(r, E, o.lugar))}</p>
          <h4>Sexo</h4>${o.barraComparada('Mujeres donde has trabajado', r.base.mujeres, r.terr.mujeres)}
          <h4>Edad</h4>${o.filasEdad(E.GRUPOS_EDAD.map(g => [g.nombre, `${g.rango} años`]), r.base.grupos, r.terr.grupos, E.GRUPOS_EDAD.map(g => g.figura), 'Donde has trabajado')}
          <div class="leyenda"><span><i></i>Donde has trabajado</span><span><i class="municipio"></i>El territorio</span></div>
          <details class="desglose"><summary>Ver los diez rangos de edad</summary>${o.filasEdad(E.BANDAS_EDAD.map(x => [x === '61+' ? 'Más de 60' : `${x} años`, '']), r.base.bandas, r.terr.bandas, null, 'Donde has trabajado')}</details>
          <h4>Los seis perfiles, de más a menos presentes</h4>
          <table class="mb-tabla"><thead><tr><th>Perfil</th><th>Donde has trabajado</th><th>El territorio</th><th>Veces</th></tr></thead><tbody>${r.orden.map(i => `<tr><td>${esc(E.PERFILES[i].nombre)}</td><td>${PCT(r.base.perfiles[i])}</td><td>${PCT(r.terr.perfiles[i])}</td><td><b>×${r.indice[i].toFixed(2).replace('.', ',')}</b></td></tr>`).join('')}</tbody></table>
          <p class="falta"><b>Cómo leerlo.</b> Es quién <b>puede votar</b> donde has trabajado, no quién votaría por ti: tu apoyo no aparece en ningún censo. El sexo y la edad son el dato de la Registraduría; el cruce de los dos en seis perfiles es una estimación.${r.base.puestos < 5 ? ' Con menos de cinco puestos, uno solo puede mover mucho el resultado.' : ''}${r.sinCenso ? ` ${num(r.sinCenso)} de los puestos no tienen censo publicado.` : ''}</p>
          <p class="falta">${apoyos.length ? `Ya dijiste a quién apoyaste (${num(apoyos.length)}): <a href="candidato-360-endoso.html">mira cuántos votos se te pueden atribuir en esos puestos</a>.` : 'Si además le conseguiste votos a alguien ahí, <a href="candidato-360-endoso.html">di a quién en el panel de endoso</a>: con eso medimos cuántos votos de más sacó esa persona en tus puestos.'}</p>` : ''}
        <p class="helper">Esto se queda en este navegador y no se sube a ningún servidor. En otro computador hay que marcarlo otra vez.</p></section>`;
    }
    const cambia = () => { armar(); if (!guardarZona(EN, clave, [...zona.values()], { heredados })) alert(`Ya tienes ${EN.MAX} aliados en el panel de endoso. Quita uno para guardar tu base.`); pintar(); o.alCambiar?.(lee()); };
    caja.addEventListener('change', ev => {
      const s = ev.target.closest('[data-suma]'); if (!s || s.value === '') return;
      if (s.value[0] === 'h') {
        const x = sinPuesto[Number(s.value.slice(1))];
        if (x && !heredados.some(h => h.n === x.n)) heredados.push({ n: x.n, de: x.de, codes: x.codes, solo: [] });
        return cambia();
      }
      suma(s.dataset.suma === 'u' ? unidades[s.value].codes : s.dataset.suma === 'b' ? barrios[s.value].codes : [s.value]); cambia();
    });
    caja.addEventListener('change', ev => {
      if (!ev.target.matches('[data-votos]')) return;
      const n = Math.round(Number(ev.target.value)), l = EN.cargar(clave), k = l.findIndex(a => a?.tipo === 'base'); if (k < 0) return;
      l[k] = { ...l[k], declarado: n > 0 ? n : null }; EN.guardar(clave, l); pintar(); o.alCambiar?.(lee());
    });
    caja.addEventListener('click', ev => {
      const h = ev.target.closest('[data-hereda]'); if (h) { heredados = heredados.filter(x => x.n !== h.dataset.hereda); return cambia(); }
      const q = ev.target.closest('[data-quita]'); if (q) { q.dataset.quita.split(',').forEach(k => marcado.delete(k)); return cambia(); }
      if (ev.target.closest('[data-limpia]')) { marcado.clear(); heredados = []; cambia(); }
    });
    pintar();
    /* Los barrios sin puesto salen de la cartografía, que pesa: se suman a la
       lista la primera vez que se abre la pestaña (`alVer`). */
    if (o.barriosSinPuesto) o.alVer?.(() => {
      avisoBarrios = 'Cargando los barrios sin puesto de votación…'; pintar();
      o.barriosSinPuesto().then(r => {
        const vistos = new Set(grupos.keys());
        sinPuesto = (r || []).map(x => ({ n: x.n, de: x.de, km: x.km, codes: (grupos.get(norm(x.de))?.codes || x.codes || []).filter(k => enTerr.has(k) && lugares[k]) })).filter(x => x.codes.length && !vistos.has(norm(x.n)));
        avisoBarrios = '';
      }).catch(() => { avisoBarrios = 'No cargaron los barrios sin puesto de votación. Recarga la página para verlos.'; }).finally(pintar);
    });
    return lee();
  }
  global.C360MiBase = { medir, leerBase, guardarZona, lectura, montar };
})(window);
