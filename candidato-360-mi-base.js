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
  function guardarZona(EN, clave, zona) {
    const l = EN.cargar(clave), k = l.findIndex(a => a?.tipo === 'base');
    if (!zona.length && k >= 0 && !(l[k].apoyos || []).length && !l[k].declarado) l.splice(k, 1);
    else if (k >= 0) l[k] = { ...l[k], zona };
    else if (zona.length) { if (l.length >= EN.MAX) return false; l.unshift({ tipo: 'base', id: 'base', nombre: 'Tu base propia', zona, apoyos: [], declarado: null, manual: null }); }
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
    let zona = new Map((leerBase(EN, clave)?.zona || []).filter(z => enTerr.has(z.code)).map(z => [z.code, z]));
    const nomP = k => P.lugar(lugares[k]?.nombre || k), barrio = k => { const b = o.barrioDe(k); return b && !/^(no aplica|sin georreferenciar|null)$/i.test(b) ? b : ''; };
    const item = k => ({ code: k, nombre: lugares[k]?.nombre || '', comNom: lugares[k]?.mesa?.comNom || '', munNom: lugares[k]?.mesa?.munNom || '' });
    const grupos = new Map();
    terr.forEach(k => { const b = barrio(k); if (!b) return; const n = norm(b); if (!grupos.has(n)) grupos.set(n, { n: b, codes: [] }); grupos.get(n).codes.push(k); });
    const barrios = [...grupos.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
    const unidades = (o.unidades || []).filter(u => u.codes?.length > 1);
    const suma = codes => codes.forEach(k => { if (lugares[k]) zona.set(k, zona.get(k) || item(k)); });
    const lee = () => zona.size ? medir(C, [...zona.keys()], terr, E) : null;

    function pintar() {
      const r = lee(), b = leerBase(EN, clave), apoyos = b?.apoyos || [];
      const porBarrio = new Map(); zona.forEach((z, k) => { const n = barrio(k) || 'Otros puestos'; if (!porBarrio.has(n)) porBarrio.set(n, []); porBarrio.get(n).push(k); });
      caja.innerHTML = `<section class="panel elec-seccion"><span class="panel-num">Donde has trabajado</span>
        <h3>${r ? 'Quién puede votar donde ya te conocen.' : '¿Dónde has trabajado o apoyado a alguien?'}</h3>
        <p>No hace falta haber sido candidato. Marca los lugares donde has hecho trabajo social, comunitario o político, y el sexo y la edad se calculan con quienes pueden votar en esos puestos: el censo electoral de 2026.</p>
        <div class="mb-pick">
          ${unidades.length ? `<label>${esc(o.unidad)}<select data-suma="u"><option value="">Sumar una ${esc(o.unidad)} completa…</option>${unidades.map((u, i) => `<option value="${i}">${esc(P.lugar(u.name))}</option>`).join('')}</select></label>` : ''}
          ${barrios.length ? `<label>Barrio<select data-suma="b"><option value="">Sumar un barrio…</option>${barrios.map((x, i) => `<option value="${i}">${esc(P.lugar(x.n))} (${x.codes.length} ${x.codes.length === 1 ? 'puesto' : 'puestos'})</option>`).join('')}</select></label>` : ''}
          <label>Puesto de votación<select data-suma="p"><option value="">Sumar un puesto…</option>${terr.filter(k => lugares[k]).sort((a, b2) => nomP(a).localeCompare(nomP(b2), 'es')).map(k => `<option value="${k}">${esc(nomP(k))}${barrio(k) ? ` · ${esc(P.lugar(barrio(k)))}` : ''}</option>`).join('')}</select></label>
        </div>
        ${zona.size ? `<ul class="mb-chips">${[...porBarrio].map(([n, ks]) => `<li>${esc(P.lugar(n))} <small>${ks.length} ${ks.length === 1 ? 'puesto' : 'puestos'}</small><button type="button" data-quita="${esc(ks.join(','))}" aria-label="Quitar ${esc(P.lugar(n))}">×</button></li>`).join('')}</ul><button type="button" class="enlace-boton" data-limpia>Quitar todos</button>` : ''}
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
    const cambia = () => { if (!guardarZona(EN, clave, [...zona.values()])) alert(`Ya tienes ${EN.MAX} aliados en el panel de endoso. Quita uno para guardar tu base.`); pintar(); o.alCambiar?.(lee()); };
    caja.addEventListener('change', ev => {
      const s = ev.target.closest('[data-suma]'); if (!s || s.value === '') return;
      suma(s.dataset.suma === 'u' ? unidades[s.value].codes : s.dataset.suma === 'b' ? barrios[s.value].codes : [s.value]); cambia();
    });
    caja.addEventListener('click', ev => {
      const q = ev.target.closest('[data-quita]'); if (q) { q.dataset.quita.split(',').forEach(k => zona.delete(k)); return cambia(); }
      if (ev.target.closest('[data-limpia]')) { zona.clear(); cambia(); }
    });
    pintar(); return lee();
  }
  global.C360MiBase = { medir, leerBase, guardarZona, lectura, montar };
})(window);
