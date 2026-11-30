/* Las diez salas del museo de la Ley de Rescate. Cada pieza lleva su fuente.
   Lo que cambia a diario (etapas, votos, voces, cambios anunciados) se lee de ley-rescate-data/estado.json;
   las cifras de la exposición de motivos y del CARF vienen de estado.json o van escritas con su página. */
import { THREE, COL, esc, azar, TACTIL } from './motor.js?v=9';
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const n1 = n => Number(n).toLocaleString('es-CO', { minimumFractionDigits: n % 1 ? 1 : 0, maximumFractionDigits: 1 }), n2 = n => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 });
const pct = n => n1(n) + '%', pct2 = n => n2(n) + '%', sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + n1(Math.abs(n)) + '%';
const PDF = 'https://www.camara.gov.co/wp-content/uploads/2026/10/proyectos-ley/documentos/proyecto-36548/PROYECTO-DE-LEY-Rescate-Economico-2026-VSD-RADICADA-1.pdf';
const CARF = 'https://www.carf.gov.co/documents/d/guest/pronunciamiento-ley-de-rescate-economico?download=true';
const POST = { a: ['Apoya', COL.teal], m: ['Con reparos', '#a87a1f'], r: ['Rechaza', COL.rojo], i: ['Sin definir', '#667085'] };

export function salas(E, LR) {
  const P = E.proyecto, A = E.analisis, F = A.fiscal, PR = A.propia;
  const inst = (S, geo, mat, n, f, col) => { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (col) m.setColorAt(i, c.set(col(i))); } m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); S.add(m, true); return m; };
  const titulo = (S, lado, u, k, h, p, w = 3.6, alto = 2.3) => S.panel({ ...S.muro(lado, u, 1.95), w, h: alto, fondo: null, sinObra: true, bloques: [{ t: 'k', s: k }, { t: 'h', s: h, s2: .26 }, { t: 'raya' }, { t: 'p', s: p, s2: .105 }] });

  return [
  /* ───────────────── 1 · EL PROYECTO ───────────────── */
  { n: 'El proyecto', w: 14, d: 13, h: 5.4, pared: '#efeeea', puerta: 0, mira: [0, -5], rio: [[-1.2, -3], [-4.4, -6.8], [-1.6, -10.4]],
    arma(S) {
      const m = S.m.mat;
      S.caja(6.4, 4, .45, 0, 2, -7.2, m.liso('#2b2d31', .8), { choque: true });
      S.panel({ x: 0, y: 2.45, z: -6.96, w: 6, h: 2.9, fondo: null, osc: true, sinObra: true, margen: .12, bloques: [{ t: 'k', s: 'Caudal × Cauce · recorrido en 3D' }, { t: 'h', s: 'Museo de la', s2: .52 }, { t: 'h', s: 'Ley de Rescate', s2: .84, c: COL.cauce }, { t: 'p', s: 'Qué dice el proyecto de ley que discute el Congreso, cuánta plata mueve, a quién le cuesta y quién lo vota.', s2: .2 }] });
      S.panel({ x: 0, y: 2.1, z: -7.45, ry: PI, w: 6, h: 3.2, fondo: null, osc: true, margen: .12, titulo: 'Cómo leer este museo', k: 'Antes de seguir', parada: false,
        texto: 'Cada pieza trae su fuente: tóquela para verla. Las cifras del Gobierno salen de la exposición de motivos; las del CARF, de su Pronunciamiento 20; las de los hogares son cálculo propio y lo dicen. El proyecto radicado sigue igual: lo anunciado después se marca aparte.', fuente: 'Método del seguimiento', url: 'ley-de-rescate-bitacora.html#metodo',
        bloques: [{ t: 'k', s: 'Cómo leer este museo' }, { t: 'h', s: 'Siga el agua', s2: .42 }, { t: 'p', s: 'El cauce del piso recorre las diez salas. Toque cualquier pieza para acercarse y ver de dónde sale.', s2: .14 }, { t: 'p', s: 'Lo anunciado después de radicar el proyecto va marcado en turquesa: todavía no hay un texto que lo recoja.', s2: .14 }] });
      const PX = 3.5; // las 334 hojas
      const ped = S.caja(1.5, .8, 1.5, PX, .4, -4.3, m.liso('#e3e1dc'), { choque: true }), N = P.paginas || 334;
      const pila = inst(S, new THREE.BoxGeometry(.72, .0026, .96), m.liso('#faf9f5', .9), N, (o, i) => { o.position.set(PX + (azar() - .5) * .02, .802 + i * .0029, -4.3 + (azar() - .5) * .02); o.rotation.y = .28 + (azar() - .5) * .05; });
      const tapa = S.panel({ x: PX, y: .806 + N * .0029, z: -4.3, rx: -PI / 2, ry: .28, w: .7, h: .94, plano: true, osc: false, sinObra: true, margen: .07, bloques: [{ t: 'f', s: 'REPÚBLICA DE COLOMBIA', s2: .03 }, { t: 'esp', v: .12 }, { t: 'h', s: 'PROYECTO DE LEY 477 DE 2026 CÁMARA', s2: .07 }, { t: 'raya' }, { t: 'p', s: 'Ley de Rescate Económico', s2: .055 }] });
      const ob = { titulo: `${N} páginas, ${P.articulos} artículos`, k: 'La pieza de entrada', texto: `Una hoja por cada página del proyecto radicado (el grosor está exagerado para que se vean). Lo firmó el ${P.autor} y entró por la Cámara el 29 de octubre de 2026, como el ${P.numero}; en el Senado es el 328 de 2026.`, fuente: 'Texto radicado, Cámara de Representantes', url: PDF, dist: 1.9, centro: S.mundo(PX, 1.2, -4.3), parada: true };
      S.obra(pila, ob); ped.userData.obra = pila.userData.obra;
      S.panel({ x: PX, y: .42, z: -3.54, w: 1.4, h: .5, plano: true, fondo: null, osc: false, sinObra: true, centro: true, medio: true, margen: .02, bloques: [{ t: 'h2', s: `${N} páginas`, s2: .15 }, { t: 'f', s: 'Una hoja por página', s2: .07 }] });
      S.panel({ ...S.muro('der', -4.6, 1.75), w: 3.2, h: 2.5, titulo: 'De qué trata', k: 'Ficha', texto: P.objeto, fuente: 'Texto radicado, artículo 1', url: PDF, parada: true,
        bloques: [{ t: 'k', s: 'Los siete títulos' }, ...P.titulos.map(t => ({ t: 'p', s: `${t[0]}. ${t[1]} · ${t[2]}`, s2: .115 }))] });
      const et = LR.etapas(E), ya = et.filter(e => e.hecho).length, ahora = et.find(e => e.ahora);
      S.panel({ ...S.muro('izq', -4.6, 1.75), w: 3.2, h: 2.5, titulo: 'Dónde va hoy', k: 'Se actualiza a diario', texto: (ahora ? `Falta: ${ahora.nom}. ${ahora.txt} ` : '') + (P.primer_debate?.texto || ''), fuente: 'Seguimiento diario', url: 'ley-de-rescate-avance.html', enlace: 'Ver el seguimiento completo', parada: true,
        bloques: [{ t: 'k', s: 'Dónde va hoy · ' + LR.larga(E.hoy) }, { t: 'h', s: ahora ? `Falta: ${ahora.nom.toLowerCase()}` : 'Trámite completo', s2: .24 }, { t: 'p', s: `${ya} de ${et.length} etapas cumplidas.`, s2: .115 }, ...(P.ponencias || []).map(x => ({ t: 'p', s: `${x.t}: ${x.estado === 'radicada' ? 'radicada' : 'sin radicar'}`, c: x.estado === 'radicada' ? COL.teal : COL.rojo, s2: .115 }))] });
    } },

  /* ───────────────── 2 · LA DEUDA ───────────────── */
  { n: 'La deuda', w: 18, d: 21, h: 8, pared: '#4b4e55', oscuro: true, puerta: -4, mira: [0, -9], rio: [[1.2, -3], [0, -8], [0, -15], [-2.6, -19]],
    arma(S) {
      const m = S.m.mat, K = .062, x0 = 3.3, zs = i => -4.2 - i * 2.15, mr = m.liso(COL.rojo, .7), mt = m.liso('#0c9c8f', .6);
      const fila = (serie, x, mat, nom, ry) => serie.forEach((v, i) => {
        const b = S.caja(1.2, v * K, 1.2, x, v * K / 2, zs(i), mat, { choque: true }), y = F.deuda_anios[i], n = V3(x > 0 ? -1 : 1, 0, 0);
        S.obra(b, { titulo: `${y}: ${pct(v)} del PIB`, k: nom, texto: i < 3 ? `La deuda del Gobierno central en ${y}. Hasta 2026 las dos filas son iguales: la diferencia empieza cuando la ley rige.` : `Proyección del Ministerio de Hacienda ${nom.toLowerCase()}. En ${y}, la otra fila llega a ${pct((serie === F.deuda_sin ? F.deuda_con : F.deuda_sin)[i])}.`, fuente: 'Exposición de motivos, Gráfico 13, p. 23', url: PDF, normal: n, dist: 2.4, centro: S.mundo(x, Math.min(2.4, v * K * .6), zs(i)), parada: false });
        S.panel({ x: x + (x > 0 ? -.605 : .605), y: 1.75, z: zs(i), ry, w: 1.15, h: 1.1, fondo: null, plano: true, osc: true, sinObra: true, centro: true, medio: true, margen: .03, bloques: [{ t: 'f', s: String(y), s2: .17, c: '#fff' }, { t: 'n', s: pct(v), s2: .33, c: '#fff' }] });
      });
      fila(F.deuda_sin, x0, mr, 'Sin la ley', -PI / 2); fila(F.deuda_con, -x0, mt, 'Con la ley', PI / 2);
      // límite y ancla: dos planos de luz
      for (const [v, t, c] of [[F.limite, `Límite de la regla fiscal: ${F.limite}%`, '#ffffff'], [F.ancla, `Ancla: ${F.ancla}%`, COL.cauce]]) {
        for (const x of [-x0, x0]) { const fr = S.caja(1.9, .02, 14.8, x, v * K, zs(3), m.vidrio(c, .22), { sombra: false, golpe: false }); fr.renderOrder = 2; for (const dx of [-.95, .95]) S.caja(.025, .025, 14.8, x + dx, v * K, zs(3), m.luz(c), { sombra: false, golpe: false }); }
        S.panel({ x: -x0, y: v * K + .2, z: zs(0) + 1.1, w: 2.6, h: .3, fondo: null, sinObra: true, osc: true, centro: true, margen: .01, bloques: [{ t: 'b', s: t, s2: .15, c }] });
      }
      // el CARF no da lo mismo
      for (const [v, x, t] of [[91.2, x0, 'sin ajuste'], [78.1, -x0, 'con la ley radicada']]) {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.36, v * K, 1.36)), new THREE.LineBasicMaterial({ color: COL.ambar, toneMapped: false })); e.position.set(x, v * K / 2, zs(6)); S.add(e);
        S.panel({ x, y: v * K + .28, z: zs(6) + .7, w: 2.2, h: .42, fondo: null, sinObra: true, osc: true, centro: true, margen: .01, bloques: [{ t: 'b', s: `CARF: ${pct(v)} ${t}`, s2: .14, c: COL.ambar }] });
      }
      titulo(S, 'der', -1.9, 'Sala 2', 'Dos caminos', 'A la derecha, la deuda sin la ley. A la izquierda, con ella. Camine por el medio.', 3, 2.4);
      S.panel({ ...S.muro('fondo', 3.6, 1.9), w: 4.6, h: 2.7, titulo: 'Hacienda y el CARF no calculan lo mismo', k: 'Dos cuentas', parada: true, dist: 3,
        texto: 'Hacienda proyecta 64,1% del PIB en 2030 con la ley; el CARF, 78,1%, porque no cuenta medidas que no están en el proyecto ni el crecimiento extra que espera Hacienda. Sin ajuste, el CARF calcula 91,2%. Las dos cuentas son sobre el texto radicado, antes de que saliera el IVA a la comida.', fuente: 'CARF, Pronunciamiento 20 (23-nov-2026)', url: CARF,
        bloques: [{ t: 'k', s: 'Deuda en 2030, % del PIB' }, { t: 'h', s: 'Dos cuentas para la misma ley', s2: .24 }, { t: 'raya' }, { t: 'p', s: `Hacienda, con la ley: ${pct(F.deuda_con[6])}. Sin la ley: ${pct(F.deuda_sin[6])}.`, s2: .14 }, { t: 'p', s: 'CARF, con la ley como se radicó: 78,1%. Sin ajuste: 91,2%.', s2: .14, c: COL.ambar }, { t: 'f', s: 'En amarillo, dentro de la sala, las columnas del CARF.', s2: .085 }] });
      // cien monedas de impuestos
      const anios = F.intereses.filter(x => ['2014', '2024', '2026', '2030'].includes(x[0])), geo = new THREE.CylinderGeometry(.1, .1, .05, 20); geo.rotateZ(PI / 2);
      anios.forEach(([y, v, t], k) => {
        const zc = -3.6 - k * 4.2, mat = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .35, envMapIntensity: .8 }), r = Math.round(v);
        const mo = inst(S, geo, mat, 100, (o, i) => { o.position.set(-S.w / 2 + .12, 1.1 + Math.floor(i / 10) * .24, zc + 1.08 - (i % 10) * .24); }, i => i < r ? COL.rojo : '#d8c48a');
        S.obra(mo, { titulo: `${y}: ${pct(v)} de los impuestos`, k: 'De cada 100 pesos de impuestos', texto: `En rojo, lo que se va en intereses de la deuda: ${n1(v)} de cada 100 pesos que recauda el Gobierno central.${t === 'sin' ? ' Es la proyección de Hacienda si no hay ley.' : t === 'proy' ? ' Es proyección.' : ''}`, fuente: 'Exposición de motivos, Gráficos 6 y 8, pp. 11 y 14', url: PDF, normal: V3(1, 0, 0), dist: 2.8, centro: S.mundo(-S.w / 2 + .1, 2.1, zc), parada: k === 3 });
        S.panel({ ...S.muro('izq', zc, 3.95), w: 2.8, h: .7, fondo: null, sinObra: true, margen: .02, centro: true, bloques: [{ t: 'b', s: y + (t === 'sin' ? ' · sin ley' : ''), s2: .16 }, { t: 'n', s: pct(v), s2: .34, c: '#ff8f78' }] });
      });
      S.panel({ ...S.muro('izq', -10, 5.1), w: 9, h: .55, fondo: null, sinObra: true, centro: true, margen: .02, bloques: [{ t: 'h2', s: 'De cada 100 pesos de impuestos, cuántos se van en intereses', s2: .3 }] });
    } },

  /* ───────────────── 3 · DE DÓNDE SALE LA PLATA ───────────────── */
  { n: 'De dónde sale', w: 19, d: 15, h: 6.6, pared: '#e7e9e8', puerta: 5, mira: [1, -8], rio: [[-4, -3], [-6.6, -7.6], [-2, -12.4], [4.4, -12.8]],
    arma(S) {
      const m = S.m.mat, G = P.ajuste.grupos, K = 1.35, cols = ['#1c8046', '#3d6eb8', COL.rojo, '#6b6f78', '#d9a441'], an = P.ajuste.anios;
      titulo(S, 'der', -2.9, 'Sala 3', 'De dónde sale la plata', `Cada bloque es un pedazo del ajuste: ${pct2(P.ajuste.total[0])} del PIB en 2027 y ${pct2(P.ajuste.total[3])} en 2030. Un punto del PIB son unos $24 billones al año.`, 4, 2.7);
      G.forEach((g, i) => {
        const x = -4.6 + i * 2.75, z = -8.2, neg = g.v[3] < 0, mat = m.liso(cols[i], .65), hp = .5, by = neg ? 3.3 : hp;
        const pd = S.caja(2.35, hp, 1.25, x, hp / 2, z, m.liso('#d9d8d3', .85), { choque: true }); let pri;
        if (neg) { S.caja(2.35, .1, 1.1, x, by + .05, z, m.liso('#2b2d31', .6)); for (const dx of [-1.1, 1.1]) S.caja(.04, S.h - by, .04, x + dx, by + (S.h - by) / 2, z, m.liso('#2b2d31', .6), { golpe: false }); }
        g.v.forEach((v, k) => { const al = Math.max(.02, Math.abs(v) * K), b = S.caja(.5, al, .7, x - .84 + k * .56, neg ? by - al / 2 : by + al / 2, z, mat); b.userData.k = k; pri = pri || b;
          S.panel({ x: x - .84 + k * .56, y: neg ? by - al - .13 : by + al + .13, z: z + .1, w: .56, h: .22, fondo: null, plano: true, sinObra: true, centro: true, margen: 0, bloques: [{ t: 'b', s: n2(v).replace('-', '−'), s2: .15, c: cols[i] }] });
          S.panel({ x: x - .84 + k * .56, y: neg ? by + .05 : hp - .09, z: z + (neg ? .56 : .635), w: .5, h: .16, fondo: null, plano: true, sinObra: true, centro: true, margen: 0, bloques: [{ t: 'f', s: String(an[k]), s2: .1, c: neg ? '#fff' : '#4d5462' }] }); });
        const ob = { titulo: g.n, k: 'Grupo ' + (i + 1) + ' de 5', texto: `${g.d}. En 2030 ${neg ? 'le resta' : 'aporta'} ${n2(Math.abs(g.v[3]))}% del PIB al balance, cerca de $${n1(Math.abs(g.v[3]) * 24.2)} billones.${neg ? ' Cuelga del techo porque es plata que se va, no que entra.' : ''}`, fuente: 'Exposición de motivos, Tabla 14, p. 204. Grupos armados por nosotros sumando sus filas; en pesos, con 1% del PIB = $24,2 billones', url: PDF, dist: 3, centro: S.mundo(x, 1.7, z), parada: i < 4 };
        const o1 = S.obra(pri, ob); S.golpe.forEach(b => { if (b.userData.k != null && !b.userData.obra) b.userData.obra = o1; }); pd.userData.obra = o1;
        S.panel({ x, y: neg ? .25 : .2, z: z + .635, w: 2.3, h: .3, fondo: null, plano: true, sinObra: true, centro: true, medio: true, margen: .02, bloques: [{ t: 'b', s: g.n, s2: .125 }] });
      });
      const R = [...A.recaudo].filter(r => Math.abs(r[2]) >= .14).sort((a, b) => b[2] - a[2]);
      S.panel({ ...S.muro('izq', -7.4, 1.95), w: 5.6, h: 3.1, titulo: 'Las cuentas, una por una', k: 'Tabla 14', parada: true, dist: 3.2, texto: 'Las medidas que más mueven el balance en 2030, en porcentaje del PIB. La del IVA ya descuenta la devolución a los hogares y todavía cuenta el IVA a la comida, que el Gobierno anunció que sale. Bajar la renta de las empresas restaba 0,42; Hacienda anunció que se queda en 35%.', fuente: 'Exposición de motivos, Tabla 14, p. 204', url: PDF,
        bloques: [{ t: 'k', s: 'Efecto en 2030, % del PIB' }], dibuja(g, W, H, s, y0) { const mx = 1.1, x = W * .6, al = (H - y0 - .12 * s) / R.length; g.textBaseline = 'middle'; R.forEach((r, i) => { const y = y0 + al * (i + .5), w = Math.abs(r[2]) / mx * W * .32; g.font = `400 ${Math.min(al * .52, .105 * s)}px HN,Helvetica,Arial`; g.fillStyle = COL.tinta; g.textAlign = 'right'; let t = r[0]; while (g.measureText(t).width > x - .25 * s) t = t.slice(0, -2); g.fillText(t === r[0] ? t : t.trim() + '…', x - .1 * s, y); g.fillStyle = r[2] < 0 ? '#6b6f78' : { gasto: '#1c8046', nomina: '#3d6eb8', macro: '#d9a441' }[r[1]] || COL.rojo; g.fillRect(x, y - al * .33, w, al * .66); g.textAlign = 'left'; g.font = `700 ${Math.min(al * .52, .105 * s)}px HN,Helvetica,Arial`; g.fillText(n2(r[2]).replace('-', '−'), x + w + .05 * s, y); }); } });
    } },

  /* ───────────────── 4 · EL MERCADO ───────────────── */
  { n: 'El mercado', w: 20, d: 17, h: 5.6, pared: '#f3efe6', puerta: -5, mira: [0, -8], rio: [[4, -3], [4.6, -8], [0, -12.6], [-4.6, -14.4]],
    arma(S) {
      const m = S.m.mat, mad = m.liso('#c9ae87', .8), esf = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m.liso(c, .55)), cil = (r, h, c, r2) => new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, 18), m.liso(c, .5)), caj = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.liso(c, .7));
      const pon = (o, x, y, z) => { o.position.set(x, y, z); o.castShadow = true; return o; }, grupo = f => { const g = new THREE.Group(); f(g); return g; };
      const bolsa = c => grupo(g => { for (const x of [-.17, .17]) { g.add(pon(caj(.27, .36, .17, c), x, .18, 0)); g.add(pon(caj(.2, .06, .05, c), x, .38, 0)); g.add(pon(caj(.2, .14, .175, '#fff'), x, .2, .003)); } });
      const pila = (c, r = .085, n = 9) => grupo(g => { for (let i = 0; i < n; i++) g.add(pon(esf(r, Array.isArray(c) ? c[i % c.length] : c), -.2 + (i % 3) * .19 + (i > 5 ? .09 : 0), r + (i > 5 ? r * 1.5 : 0), -.08 + (Math.floor(i / 3) % 2) * .18)); });
      const botella = (c, t) => grupo(g => { for (const x of [-.17, 0, .17]) { g.add(pon(cil(.065, .3, c), x, .15, 0)); g.add(pon(cil(.024, .12, c), x, .36, 0)); g.add(pon(cil(.03, .04, t || '#333'), x, .43, 0)); } });
      const estante = (lado, z0, t, col, items) => {
        const s = lado === 'izq' ? -1 : 1, x = s * (S.w / 2 - .42), cols = Math.ceil(items.length / 2), an = 1.12, largo = cols * an;
        for (const y of [.62, 1.5]) S.caja(.72, .06, largo + .1, x, y, z0 - largo / 2, mad); S.caja(.05, 2.2, largo + .1, x + s * .36, 1.1, z0 - largo / 2, mad); for (const e of [.02, -largo - .02]) S.caja(.72, 2.2, .05, x, 1.1, z0 + e, mad); S.choque(x - .4, x + .4, z0 - largo, z0);
        S.panel({ ...S.muro(lado, z0 - largo / 2, 2.72), w: largo, h: .85, fondo: col, osc: true, sinObra: true, medio: true, margen: .14, bloques: [{ t: 'h', s: t[0], s2: .25, c: '#fff' }, { t: 'p', s: t[1], s2: .12, c: '#fff' }] });
        items.forEach((it, i) => { const c = i % cols, y = i < cols ? 1.53 : .65, z = z0 - an * (c + .5), g = it.o(); g.position.set(x - s * .06, y, z); g.rotation.y = -s * PI / 2; S.add(g);
          const q = S.panel({ x: x - s * .375, y: y - .13, z, ry: -s * PI / 2, w: 1.06, h: .2, plano: true, osc: false, fondo: '#fff', centro: true, medio: true, margen: .02, titulo: it.n, k: t[0], texto: it.x, fuente: it.f, url: it.u, dist: 1.8, parada: it.parada, bloques: [{ t: 'b', s: it.n, s2: .105, c: COL.tinta }] });
          g.traverse(b => { if (b.isMesh) { b.userData.obra = q.userData.obra; S.golpe.push(b); } }); });
      };
      const fu = 'Texto radicado, arts. 42 y 46 · anuncio del 15-nov-2026', sale = (n, o, extra) => ({ n, o, f: fu, u: 'https://www.noticiasrcn.com/economia/presidente-dice-que-productos-de-la-canasta-familiar-no-tendran-iva-y-estudian-bajar-el-impuesto-del-19-al-17-1082498', x: `El proyecto radicado lo pasaba al 19% de IVA desde 2028. El 15 de noviembre el presidente anunció que la canasta no paga IVA nuevo.${extra || ''} El texto radicado todavía no ha cambiado.` });
      titulo(S, 'frente', -5.4, 'Sala 4', 'El mercado', 'Qué pagaba IVA en el proyecto, qué salió por anuncio y qué sigue en el texto.', 4.2, 2.2);
      estante('izq', -1.4, ['Salió por anuncio', 'El texto radicado lo gravaba al 19%'], COL.teal, [
        { ...sale('Frutas', () => pila(['#d8452f', '#f0a22e', '#8dbb3c'])), parada: true }, sale('Verduras', () => pila(['#4f9a3a', '#d8452f', '#3e7d3a'], .09)), sale('Fríjol', () => bolsa('#7a2e22')), sale('Lenteja', () => bolsa('#8a7a3e')), sale('Sal', () => bolsa('#cfd6dc')),
        sale('Café', () => bolsa('#4a2c1c'), ' Los cafeteros habían advertido el salto de 5% a 19%.'), sale('Azúcar', () => bolsa('#e9c9d2')), sale('Aceite', () => botella('#e0b23a', '#b03a2a')), sale('Pasta', () => bolsa('#e3b95a')), sale('Harina', () => bolsa('#d9cfb8'))]);
      const igual = (n, o) => ({ n, o, f: 'Texto radicado, arts. 42 y 46, pp. 248-258', u: PDF, x: 'No cambia: el proyecto radicado la deja como está hoy.' });
      estante('izq', -8.4, ['No cambia', 'Ni antes ni ahora estuvo en la lista'], '#6b6f78', [igual('Arroz', () => bolsa('#f0ece0')), igual('Papa', () => pila('#b9945a', .1)), igual('Pan', () => grupo(g => { for (let i = 0; i < 4; i++) { const b = pon(new THREE.Mesh(new THREE.CapsuleGeometry(.075, .18, 4, 10), m.liso('#c98f4e', .8)), -.2 + (i % 2) * .34, .08 + (i > 1 ? .12 : 0), i % 2 * .06); b.rotation.z = PI / 2; g.add(b); } })),
        igual('Carne', () => grupo(g => { g.add(pon(caj(.5, .04, .34, '#f5f5f5'), 0, .02, 0)); g.add(pon(caj(.4, .09, .25, '#b5362f'), 0, .08, 0)); g.add(pon(caj(.4, .02, .04, '#f3d9cf'), 0, .13, .04)); })), igual('Leche', () => grupo(g => { for (const x of [-.14, .14]) { g.add(pon(caj(.2, .36, .15, '#fff'), x, .18, 0)); g.add(pon(caj(.2, .13, .152, '#3d6eb8'), x, .14, 0)); } })), igual('Huevos', () => grupo(g => { g.add(pon(caj(.54, .07, .36, '#8d8f86'), 0, .035, 0)); for (let i = 0; i < 12; i++) { const e = esf(.052, '#e9cfae'); e.scale.y = 1.25; g.add(pon(e, -.2 + (i % 4) * .133, .1, -.11 + Math.floor(i / 4) * .11)); } }))]);
      const sigue = (n, o, x, f, parada) => ({ n, o, x, f, u: PDF, parada });
      estante('der', -1.4, ['Sigue en el texto', 'Al radicar y hoy. El internet está en estudio'], COL.rojo, [
        sigue('Celulares', () => grupo(g => { for (const x of [-.18, 0, .18]) { const c = caj(.14, .28, .025, '#16181c'); c.rotation.x = -.25; g.add(pon(c, x, .16, 0)); const p = caj(.12, .24, .004, '#5aa9e6'); p.rotation.x = -.25; g.add(pon(p, x, .164, .014)); } }), 'Desde 2028, los celulares de hasta $1,15 millones dejan de estar excluidos del IVA y pagan 19%.', 'Texto radicado, art. 42, pp. 248-254', true),
        sigue('Computadores', () => grupo(g => { const b = caj(.48, .02, .32, '#9ba0a8'); g.add(pon(b, 0, .02, .03)); const t = caj(.48, .32, .02, '#2b2d31'); t.rotation.x = -.2; g.add(pon(t, 0, .18, -.15)); const p = caj(.44, .27, .005, '#7fb6e8'); p.rotation.x = -.2; g.add(pon(p, 0, .182, -.135)); }), 'Desde 2028, los computadores de hasta $2,6 millones dejan de estar excluidos del IVA.', 'Texto radicado, art. 42, pp. 248-254'),
        sigue('Internet', () => grupo(g => { g.add(pon(caj(.42, .09, .26, '#22252a'), 0, .045, 0)); for (const x of [-.17, 0, .17]) g.add(pon(cil(.012, .34, '#22252a'), x, .22, -.11)); g.add(pon(caj(.04, .012, .006, '#1ffce3'), -.1, .05, .132)); }), 'El texto integraba al 19% el internet de los hogares. La senadora Sara Castellanos dijo el 28 de noviembre que Hacienda habría acogido dejarlo sin IVA en los estratos 1, 2 y 3; el ministerio no lo ha confirmado.', 'Texto radicado, art. 45 · El Heraldo, 28-nov-2026'),
        sigue('Licores y vinos', () => botella('#5a1f2b', '#c9a24a'), 'Pasan a la tarifa general del IVA desde que rija la ley.', 'Texto radicado, arts. 27-37, pp. 234-241'),
        sigue('Cerveza', () => grupo(g => { for (let i = 0; i < 6; i++) { g.add(pon(cil(.06, .24, '#d6a52c'), -.17 + (i % 3) * .17, .12, -.08 + Math.floor(i / 3) * .15)); } }), 'Pagaría $330 por grado de alcohol más 10%. Fue de lo que más se habló en la audiencia de Cali.', 'Texto radicado, arts. 27-37, pp. 234-241'),
        sigue('Cigarrillos y vapeadores', () => grupo(g => { for (const x of [-.18, 0, .18]) { g.add(pon(caj(.14, .24, .08, '#f2f2f2'), x, .12, 0)); g.add(pon(caj(.141, .08, .081, '#b5362f'), x, .2, 0)); } }), 'Sube el impuesto desde que rija la ley.', 'Texto radicado, arts. 27-37, pp. 234-241'),
        sigue('Gaseosas', () => botella('#3a1712', '#b5362f'), 'Cambia el impuesto a las bebidas ultraprocesadas: cuenta el azúcar añadido y los edulcorantes. Desde 2028.', 'Texto radicado, art. 56, pp. 262-266'),
        sigue('Compras en plataformas', () => grupo(g => { g.add(pon(caj(.36, .26, .3, '#b98b54'), -.06, .13, 0)); g.add(pon(caj(.06, .262, .302, '#d8b27d'), -.06, .13, 0)); g.add(pon(caj(.2, .16, .2, '#a87a45'), .2, .08, .05)); }), 'Las compras pequeñas en plataformas del exterior dejan de estar excluidas desde que rija la ley.', 'Texto radicado, arts. 42, 45 y 106')]);
      // la balanza: lo que deja de entrar contra lo que ya se compensó
      const bx = .4, bz = -7.4, cubo = new THREE.BoxGeometry(.2, .2, .2), hueco = 19.2, comp = 10.4;
      S.caja(6.2, .7, 1.5, bx, .35, bz, m.liso('#e4e1d9'), { choque: true }); const acero = m.liso('#c9ccd1', .25, 1); const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, 2.6, 20), acero); mast.position.set(bx, 1.95, bz); mast.castShadow = true; S.add(mast, true);
      const viga = new THREE.Group(); viga.position.set(bx, 3.25, bz); S.add(viga); const v = new THREE.Mesh(new THREE.BoxGeometry(4.4, .09, .12), acero); v.castShadow = true; viga.add(v); const bola = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), acero); viga.add(bola);
      const platos = [[-2.1, hueco, COL.rojo], [2.1, comp, '#0c9c8f']].map(([x, q, c]) => { const p = new THREE.Group(); p.position.x = x; viga.add(p); const d = new THREE.Mesh(new THREE.CylinderGeometry(.62, .56, .06, 36), acero); d.position.y = -1.5; d.castShadow = true; p.add(d); for (const a of [0, 2.1, 4.2]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.58, 6), acero); h.position.set(Math.cos(a) * .29, -.74, Math.sin(a) * .29); h.rotation.set(Math.sin(a) * -.38, 0, Math.cos(a) * .38); p.add(h); }
        const mat = m.liso(c, .6), n = Math.ceil(q); for (let i = 0; i < n; i++) { const b = new THREE.Mesh(cubo, mat), y = Math.floor(i / 6); b.position.set(-.22 + (i % 3) * .22, -1.36 + y * .212, -.11 + (Math.floor(i / 3) % 2) * .22); const fr = i === n - 1 ? q - (n - 1) : 1; b.scale.y = Math.max(.15, fr); b.position.y -= (1 - b.scale.y) * .1; b.castShadow = true; p.add(b); } return p; });
      const obB = S.obra(v, { titulo: 'Faltan $8,8 billones al año', k: 'La balanza', parada: true, dist: 4.8, centro: S.mundo(bx, 2.2, bz), texto: 'A la izquierda, lo que deja de entrar al sacar el IVA a la comida y a los insumos del campo: $19,2 billones al año (punto medio del CARF, entre $18,4 y $20). A la derecha, lo que pone dejar la renta de las empresas en 35%: $10,4 billones. Cada cubo es un billón. No están la prepagada ni la comida de mascotas, que también salieron y no tienen cifra pública.', fuente: 'CARF, Pronunciamiento 20, pp. 12-13', url: CARF, enlace: 'Cuadre usted la cuenta', url2: 'ley-de-rescate-cuadra.html' });
      viga.traverse(b => { if (b.isMesh) { b.userData.obra = obB; S.golpe.push(b); } });
      S.panel({ x: bx - 2, y: .36, z: bz + .757, w: 2, h: .66, fondo: null, plano: true, sinObra: true, centro: true, margen: .01, bloques: [{ t: 'n', s: '$19,2', s2: .36, c: COL.rojo }, { t: 'f', s: 'billones al año dejan de entrar', s2: .105 }] });
      S.panel({ x: bx + 2, y: .36, z: bz + .757, w: 2, h: .66, fondo: null, plano: true, sinObra: true, centro: true, margen: .01, bloques: [{ t: 'n', s: '$10,4', s2: .36 }, { t: 'f', s: 'billones pone la renta en 35%', s2: .105 }] });
      let osc = 0; S.m.lazos.push(dt => { osc += dt; const a = .2 + Math.sin(osc * .8) * .012; viga.rotation.z = a; for (const p of platos) p.rotation.z = -a; });
      S.panel({ ...S.muro('fondo', 6, 1.9), w: 5.4, h: 2.8, titulo: 'La comida no eran 40 billones', k: 'Ojo con la cifra que circula', parada: true, dist: 3.2, texto: 'Los $40 billones que circularon son toda la ampliación del IVA, no solo la comida. El CARF calculó $19,5 billones por alimentos y $4,7 billones por insumos del campo, antes de devoluciones. La devolución del IVA a los hogares se lleva $20 billones en la cuenta del proyecto.', fuente: 'Tabla 10, p. 100 (Hacienda) · CARF, Pronunciamiento 20, p. 12', url: CARF,
        bloques: [{ t: 'k', s: 'Billones de pesos al año, 2028-2030' }, { t: 'h', s: 'La comida no eran 40 billones', s2: .22 }], dibuja(g, W, H, s, y0) { const D = [['Toda la ampliación del IVA', 40.4, '#8a919c'], ['Comida (CARF)', 19.5, COL.rojo], ['Insumos del campo (CARF)', 4.7, COL.rojo], ['Devolución a hogares', 20, COL.teal]], al = (H - y0 - .1 * s) / D.length; g.textBaseline = 'middle'; D.forEach(([t, v, c], i) => { const y = y0 + al * (i + .5); g.font = `400 ${.125 * s}px HN,Helvetica,Arial`; g.textAlign = 'right'; g.fillStyle = COL.tinta; g.fillText(t, W * .43, y); const w = v / 44 * W * .42; g.fillStyle = c; g.fillRect(W * .45, y - al * .3, w, al * .6); g.textAlign = 'left'; g.font = `700 ${.135 * s}px HN,Helvetica,Arial`; g.fillText('$' + n1(v), W * .45 + w + .06 * s, y); }); } });
    } },

  /* ───────────────── 5 · LOS HOGARES ───────────────── */
  { n: 'Los hogares', w: 20, d: 17, h: 6.4, pared: '#dfe8e6', puerta: 4, mira: [0, -8], rio: [[-5, -2.6], [-7.6, -8.4], [-4, -13.2], [3.4, -14.2]],
    arma(S) {
      const m = S.m.mat, K = .27, BASE = 1.15, z = -8.6, X = i => -6.3 + i * 1.5;
      const MODOS = [
        { id: 'factura', n: 'Solo con factura', s: PR.neto, u: '% del gasto del hogar', d: 'La devolución del IVA llega solo por lo que se compra con factura electrónica, como dice el artículo 38.', f: PR.fuente },
        { id: 'plena', n: 'Devolución completa', s: PR.neto_plena, u: '% del gasto del hogar', d: 'Si la devolución llegara por todo lo que compra el hogar, con o sin factura.', f: PR.fuente },
        { id: 'gob', n: 'Cuenta del Gobierno', s: A.gobierno.ingreso, u: '% del ingreso del hogar', d: A.gobierno.nota_ingreso, f: A.gobierno.fuente }];
      let modo = 0; const piel = ['#8d5a3c', '#c98f6a', '#6f4530', '#e0b08c', '#a76f4c'], rop = ['#c8553d', '#3d6eb8', '#d9a441', '#1c8046', '#6b2d8b', '#0c9c8f', '#b3552f', '#4d5462', '#2f6fd0', '#14161c'];
      titulo(S, 'der', -3.2, 'Sala 5', 'Quién sube y quién baja', 'Diez grupos de hogares, del más pobre al más rico. La línea de luz es donde están hoy. Toque un botón y mire cómo cambian.', 4, 2.9);
      S.caja(15.4, .1, 2.6, X(4.5), .05, z, m.liso('#c8cfcd')); S.choque(X(0) - .75, X(9) + .75, z - .8, z + .8);
      for (const dz of [.62, -.62]) S.caja(15.2, .022, .022, X(4.5), BASE, z + dz, m.luz(COL.cauce), { sombra: false, golpe: false });
      const plano = S.caja(15.2, .006, 1.24, X(4.5), BASE, z, m.vidrio(COL.cauce, .1), { sombra: false, golpe: false }); plano.renderOrder = 2;
      const torres = [];
      for (let i = 0; i < 10; i++) {
        const t = new THREE.Group(); t.position.set(X(i), 0, z); S.add(t); const mat = m.liso('#9aa1ac', .7), col = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1, 1.05), mat); col.castShadow = col.receiveShadow = true; t.add(col); S.golpe.push(col);
        const p = new THREE.Group(), ro = m.liso(rop[i], .8), pi = m.liso(piel[i % 5], .7); const cu = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .42, 6, 14), ro); cu.position.y = .52; const ca = new THREE.Mesh(new THREE.SphereGeometry(.135, 20, 16), pi); ca.position.y = 1.06; for (const dx of [-.23, .23]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .36, 4, 8), ro); b.position.set(dx, .56, 0); b.rotation.z = dx > 0 ? .16 : -.16; p.add(b); } p.add(cu, ca); p.traverse(q => { if (q.isMesh) { q.castShadow = true; S.golpe.push(q); } }); t.add(p);
        const et = S.panel({ x: X(i), y: .42, z: z + .54, w: 1.02, h: .62, fondo: null, plano: true, osc: true, sinObra: true, centro: true, medio: true, margen: .02, bloques: () => { const v = MODOS[modo].s[i]; return [{ t: 'b', s: 'Grupo ' + (i + 1), s2: .115, c: '#fff' }, { t: 'n', s: v == null ? 'sin dato' : sg(v), s2: v == null ? .15 : .24, c: '#fff' }]; } });
        const dg = PR.deciles_gasto.d[i], ob = S.obra(col, { titulo: '', k: '', texto: '', centro: S.mundo(X(i), 1.5, z), dist: 2.6, parada: false, oculta: true });
        const vista = o => { const M = MODOS[modo], v = M.s[i]; o.titulo = `Grupo ${i + 1} de 10: ${v == null ? 'sin dato publicado' : sg(v)}`; o.k = M.n; o.texto = `${M.d} Cifra en ${M.u}. En este grupo se gastan unos $${Math.round(dg[3] / 1000).toLocaleString('es-CO')} mil por persona al mes.`; o.fuente = M.f; o.url = 'ley-de-rescate-analisis.html'; };
        ob.antes = vista; vista(ob); p.traverse(q => { if (q.isMesh) q.userData.obra = ob; });
        torres.push({ col, p, mat, et, alto: BASE, meta: BASE });
      }
      const pon = t => { t.col.scale.y = t.alto; t.col.position.y = t.alto / 2; t.p.position.y = t.alto; t.et.position.y = Math.min(t.alto - .34, .62); };
      const aplica = k => { modo = k; torres.forEach((t, i) => { const v = MODOS[k].s[i]; t.meta = v == null ? BASE : BASE + v * K; t.mat.color.set(v == null ? '#9aa1ac' : v < -.05 ? COL.rojo : v > .05 ? '#0c9c8f' : '#6b6f78'); t.et.pintar(); t.p.visible = true; }); bot.forEach((b, i) => { b.material.color.set(i === k ? COL.cauce : '#ffffff'); }); cart.pintar(); };
      const bot = [];
      S.m.lazos.push(dt => { for (const t of torres) if (Math.abs(t.alto - t.meta) > .001) { t.alto += (t.meta - t.alto) * Math.min(1, dt * 2.6); pon(t); } });
      const cart = S.panel({ ...S.muro('fondo', -4.6, 4.5), w: 8.6, h: 2.5, titulo: 'Tres maneras de hacer la cuenta', k: 'Método', dist: 4.6, texto: 'Las dos primeras son cálculo propio con la encuesta de gasto de los hogares del DANE (ENPH 2016-17) y el proyecto radicado, con IVA a la comida: se rehace cuando haya ponencia. La tercera es la del Ministerio de Hacienda, que ordena los hogares por ingreso y no publicó los grupos 5, 7, 8 y 9. ' + PR.supuesto, fuente: 'Análisis propio y exposición de motivos, pp. 194-197', url: 'ley-de-rescate-analisis.html', enlace: 'Ver el análisis completo', parada: true,
        bloques: () => [{ t: 'k', s: 'Ahora se muestra' }, { t: 'h', s: MODOS[modo].n, s2: .5 }, { t: 'p', s: MODOS[modo].d, s2: .22 }, { t: 'f', s: `${MODOS[modo].u[0].toUpperCase() + MODOS[modo].u.slice(1)}. Calculado con el texto radicado, que todavía tenía IVA a la comida.`, s2: .15 }] });
      MODOS.forEach((M, k) => {
        const x = -2.7 + k * 2.7, zb = -4.4; S.caja(.5, .7, .5, x, .35, zb, m.liso('#2b2d31', .6), { choque: true }); const b = new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .07, 28), new THREE.MeshBasicMaterial({ toneMapped: false })); b.position.set(x, .735, zb); S.add(b, true); bot.push(b);
        const ob = S.obra(b, { titulo: M.n, k: 'Botón ' + (k + 1) + ' de 3', texto: M.d, fuente: M.f, url: 'ley-de-rescate-analisis.html', quieto: true, accion: () => aplica(k), centro: S.mundo(x, .95, zb), dist: 1.9, parada: k < 2, alParar: () => aplica(k) });
        const q = S.panel({ x, y: .44, z: zb + .256, w: .98, h: .34, osc: true, fondo: '#2b2d31', plano: true, sinObra: true, centro: true, medio: true, margen: .02, bloques: [{ t: 'b', s: M.n, s2: .1, c: '#fff' }] }); q.userData.obra = ob; S.golpe.push(q);
      });
      torres.forEach(pon); aplica(0);
      S.panel({ ...S.muro('izq', -9.5, 1.9), w: 4.4, h: 2.5, titulo: 'La pobreza, según el Gobierno', k: 'Exposición de motivos', parada: true, texto: 'El Gobierno calcula que la ley, con la devolución del IVA, saca de la pobreza a 651.000 personas y de la pobreza extrema a 910.000.', fuente: 'Exposición de motivos, pp. 195-196', url: PDF,
        bloques: [{ t: 'k', s: 'Cálculo del Gobierno' }, { t: 'n', s: '651.000', s2: .62 }, { t: 'p', s: 'personas saldrían de la pobreza', s2: .15 }, { t: 'n', s: '910.000', s2: .42 }, { t: 'p', s: 'de la pobreza extrema, contando la devolución del IVA', s2: .13 }] });
    } },

  /* ───────────────── 6 · LOS 106 ARTÍCULOS ───────────────── */
  { n: 'Los 106 artículos', w: 17, d: 15, h: 6, pared: '#f1f1ef', puerta: -3.6, mira: [4, -7], rio: [[3.4, -3], [1, -8], [-3, -12]],
    arma(S) {
      const corto = t => String(t || '').split(/,? (?:el|la|los|las) cual(?:es)? |,? así:|\. /)[0].replace(/[,:;…]+$/, ''), m = S.m.mat, N = E.articulos.length, cols = 18, filas = Math.ceil(N / cols), W = 12.6, H = 4.3, cT = ['#1c8046', COL.rojo, '#3d6eb8', '#b07d12', '#6b2d8b', '#4d5462', '#8a919c'];
      const rango = P.titulos.map(t => { const a = t[2].match(/\d+/g).map(Number); return [a[0], a[1] || a[0]]; }), deT = n => Math.max(0, rango.findIndex(r => n >= r[0] && n <= r[1]));
      const an = new Set((P.cambios || []).filter(c => c.tipo !== 'estudio').flatMap(c => c.an || []));
      const placa = S.panel({ ...S.muro('der', -7.5, 2.75), w: W, h: H, fondo: '#e6e7e9', titulo: 'Los 106 artículos', k: 'Muro completo', texto: 'Cada placa es un artículo; el color es su título. Toque una para leer qué cambia.', fuente: 'Texto radicado', url: 'ley-de-rescate-articulos.html', enlace: 'Leer los artículos', dist: 5, parada: true,
        dibuja(g, w, h, s) { const cw = w / cols, ch = h / filas; E.articulos.forEach((a, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, p = .05 * s, c = cT[deT(a.n)]; g.fillStyle = c; g.fillRect(x + p / 2, y + p / 2, cw - p, ch - p); if (an.has(a.n)) { g.lineWidth = .05 * s; g.strokeStyle = COL.cauce; g.strokeRect(x + p, y + p, cw - 2 * p, ch - 2 * p); } g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 ${.17 * s}px HN,Helvetica,Arial`; g.fillText(a.n, x + .09 * s, y + .22 * s); g.font = `400 ${.068 * s}px HN,Helvetica,Arial`; let l = '', yy = y + .34 * s, k = 0; for (const pw of corto(a.r).split(' ')) { const t = l ? l + ' ' + pw : pw; if (g.measureText(t).width > cw - .18 * s) { g.fillText(l, x + .09 * s, yy); yy += .085 * s; l = pw; if (++k > 3) { l = ''; break; } } else l = t; } if (l) g.fillText(l, x + .09 * s, yy); }); } });
      const temas = Object.fromEntries(E.temas.map(t => [t.id, t]));
      placa.userData.porUv = uv => { const i = Math.floor((1 - uv.y) * filas) * cols + Math.floor(uv.x * cols), a = E.articulos[i]; if (!a) return null; const t = (a.temas || []).map(x => temas[x]).filter(Boolean)[0], cam = (P.cambios || []).find(c => c.tipo !== 'estudio' && (c.an || []).includes(a.n)), c = placa.userData.obra; const q = S.mundo(S.w / 2 - .06, 2.75 + (.5 - (Math.floor(i / cols) + .5) / filas) * H, -7.5 + W / 2 * ((i % cols + .5) / cols * 2 - 1)); return { titulo: `Artículo ${a.n}. ${corto(a.r)}`, k: 'Título ' + P.titulos[deT(a.n)][0] + ' · ' + P.titulos[deT(a.n)][1], texto: (t ? t.corto : 'Artículo sin tema principal en nuestro libro de códigos.') + (cam ? ` Anunciado: ${cam.que.toLowerCase()}.` : ''), fuente: 'Texto radicado, p. ' + a.pag, url: PDF + '#page=' + a.pag, enlace: 'Leer el artículo', url2: 'ley-de-rescate-articulos.html#art=' + a.n, centro: q, normal: c.normal, dist: 2.2, sala: S.i }; };
      S.panel({ ...S.muro('der', -7.5, 5.35), w: W, h: .5, fondo: null, sinObra: true, margen: .02, bloques: [{ t: 'h2', s: 'Con borde turquesa, los artículos que el Gobierno anunció que cambian', s2: .23 }] });
      titulo(S, 'izq', -3.2, 'Sala 6', 'Los 106 artículos', 'No es solo una tributaria: recorta entidades, cambia la regla fiscal y abre una vía para vender activos.', 4, 2.4);
      S.panel({ ...S.muro('izq', -7.7, 1.9), w: 3.9, h: 2.6, sinObra: true, bloques: [{ t: 'k', s: 'Los colores' }, ...P.titulos.map((t, i) => ({ t: 'b', s: `${t[0]}. ${t[1]}`, s2: .13, c: cT[i] }))] });
      [['facultades', 7], ['efectiva', 38], ['ruge', 69]].forEach(([id, art], i) => {
        const t = temas[id], x = -1.9 - i * .2, z = -4.6 - i * 2.9; S.caja(.7, 1, .5, x - 1.3, .5, z, m.liso('#2b2d31', .6), { choque: true });
        S.panel({ x: x - 1.3, y: 1.3, z: z + .02, ry: PI / 2 * 0, rx: -.55, w: 1.15, h: .85, titulo: `Artículo ${art}. ${t.nombre}`, k: 'Los más discutidos', texto: t.corto, fuente: 'Texto radicado, pp. ' + t.pag, url: PDF, enlace: 'Leer el artículo', url2: 'ley-de-rescate-articulos.html#art=' + art, dist: 1.5, parada: true, margen: .07, bloques: [{ t: 'k', s: 'Artículo ' + art, s2: .06 }, { t: 'h2', s: t.nombre, s2: .105 }, { t: 'p', s: t.corto, s2: .062 }] });
      });
    } },

  /* ───────────────── 7 · EL CONGRESO ───────────────── */
  { n: 'El Congreso', w: 20, d: 20, h: 7, pared: '#54575e', oscuro: true, puerta: 4.6, mira: [0, -8], rio: [[-2, -3], [0, -9], [0, -15], [3.6, -18.2]],
    arma(S) {
      const m = S.m.mat, VC = E.votos, C = VC.camaras, cen = { senado: [-5.2, -7.2], camara: [5.2, -7.2], senado4: [-5.2, -16], camara4: [5.2, -16] };
      const CL = { si: '#12b5a4', no: COL.rojo, sin: '#aeb4be', tsi: '#b4cfcc', tno: '#e3a697' }, ROT = { si: 'Su bancada apoya', no: 'Su bancada rechaza', sin: 'Su bancada no ha definido el voto' };
      const geoA = new THREE.BoxGeometry(.4, .1, .4), geoR = new THREE.BoxGeometry(.4, .46, .08); geoR.translate(0, .24, .18); const geo = fusion([geoA, geoR, new THREE.BoxGeometry(.08, .34, .08).translate(0, -.2, 0)]);
      for (const [id, [cx, cz]] of Object.entries(cen)) {
        const ms = VC.bloques.flatMap(b => (b.plantilla?.[id] || []).map(s => { const iv = VC.individuales?.[s], est = iv?.post || b.post; return { s, b, est, por: iv?.por, v: est === 'sin' && b.tiende ? (b.tiende === 'no' ? 'tno' : 'tsi') : est }; })), ord = ['si', 'tsi', 'sin', 'tno', 'no']; ms.sort((a, b) => ord.indexOf(a.v) - ord.indexOf(b.v));
        const radios = ms.length > 20 ? [1.5, 2.15, 2.8] : [1.5, 2.15], sum = radios.reduce((a, b) => a + b), pos = []; radios.forEach((r, k) => { const n = k === radios.length - 1 ? ms.length - pos.length : Math.round(ms.length * r / sum); for (let i = 0; i < n; i++) { const a = n === 1 ? PI / 2 : PI * .04 + PI * .92 * i / (n - 1); pos.push([a, r, k]); } }); pos.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
        for (let k = radios.length - 1; k >= 0; k--) { const r = radios[k], al = .16 * k + .06, an = new THREE.Mesh(new THREE.RingGeometry(r - .32, r + .33, 48, 1, 0, PI), m.liso('#2f3237', .85)); an.rotation.x = -PI / 2; an.position.set(cx, al, cz); an.receiveShadow = true; S.add(an, true); if (k) { const pa = new THREE.Mesh(new THREE.CylinderGeometry(r - .32, r - .32, .16, 48, 1, true, PI / 2, PI), m.liso('#26282c', .85)); pa.material.side = THREE.DoubleSide; pa.position.set(cx, al - .08, cz); S.add(pa); } }
        const sil = inst(S, geo, new THREE.MeshStandardMaterial({ roughness: .6, envMapIntensity: .5 }), ms.length, (o, i) => { const [a, r, k] = pos[i]; o.position.set(cx + Math.cos(a) * r, .16 * k + .46, cz - Math.sin(a) * r); o.rotation.y = a + PI / 2; }, i => CL[ms[i].v]);
        const cuenta = { si: 0, no: 0, sin: 0 }; ms.forEach(x => cuenta[x.est]++); S.choque(cx - 2.5, cx + 2.5, cz - 2.9, cz - .9);
        const nombre = C[id].nombre, ob = S.obra(sil, { titulo: nombre, k: 'Una de las cuatro que votan', texto: `${C[id].total} integrantes; hacen falta ${C[id].mayoria} votos si asisten todos. Por lo que ha dicho cada bancada: ${cuenta.si} apoyan, ${cuenta.no} rechazan y ${cuenta.sin} no han definido. Nadie ha votado todavía.`, fuente: 'Seguimiento de votos, posturas con su fuente', url: 'ley-de-rescate-votos.html', enlace: 'Armar su escenario', centro: S.mundo(cx, .9, cz - 1.4), dist: 4.2, parada: id === 'camara' || id === 'senado' });
        sil.userData.porInstancia = i => { const x = ms[i]; if (!x) return null; const pe = E.personas[x.s], q = pos[i], nom = pe?.n || x.s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '); return { titulo: nom, k: `${x.b.nombre} · ${nombre}`, foto: pe?.foto, texto: `${x.por || ROT[x.est] + '.'}${x.est === 'sin' && x.b.tiende ? ` Inclinación: ${x.b.tiende === 'no' ? 'al no' : x.b.tiende === 'aj' ? 'al sí con ajustes' : 'al sí'}. ${x.b.por || ''}` : ''}`, fuente: 'Postura de bancada, no voto personal', url: 'ley-de-rescate-votos.html', centro: S.mundo(cx + Math.cos(q[0]) * q[1], .9, cz - Math.sin(q[0]) * q[1]), normal: V3(0, 0, 1), dist: 3.2, sala: S.i }; };
        S.panel({ x: cx, y: 2.9, z: cz - 3.1, w: 4.6, h: 1.15, fondo: null, plano: true, sinObra: true, centro: true, margen: .02, doble: true, bloques: [{ t: 'h2', s: nombre, s2: .24 }, { t: 'p', s: `${cuenta.si} apoyan · ${cuenta.no} rechazan · ${cuenta.sin} sin definir · mayoría: ${C[id].mayoria}`, s2: .15 }] });
      }
      titulo(S, 'izq', -2.6, 'Sala 7', 'Las noventa sillas', 'Cuatro comisiones votan el primer debate, juntas pero cada una por su cuenta. Con que una lo niegue, se hunde.', 3.6, 2.6);
      S.panel({ ...S.muro('der', -2.9, 1.9), w: 3.4, h: 2.5, titulo: 'Qué dice cada color', k: 'Leyenda', texto: VC.aviso, fuente: 'Resolución 160 del 12-nov-2026 · ficha de la Cámara', url: 'ley-de-rescate-votos.html', parada: true, bloques: [{ t: 'k', s: 'Cada silla, un congresista' }, { t: 'b', s: 'Su bancada apoya', c: CL.si, s2: .14 }, { t: 'b', s: 'Sin definir, se inclina al sí', c: CL.tsi, s2: .14 }, { t: 'b', s: 'Sin definir, sin señal', c: CL.sin, s2: .14 }, { t: 'b', s: 'Su bancada rechaza', c: '#ff8f78', s2: .14 }, { t: 'f', s: 'Son posturas de bancada. Nadie ha votado. Toque una silla.', s2: .095 }] });
    } },

  /* ───────────────── 8 · LAS VOCES ───────────────── */
  { n: 'Las voces', w: 15, d: 19, h: 5.4, pared: '#ece9e3', puerta: -4, mira: [0, -8], rio: [[3.6, -3], [2.4, -9], [-1, -15]],
    arma(S) {
      const m = S.m.mat, quien = ['Miguel Gómez Martínez', 'Álvaro Uribe', 'David Racero', 'José Manuel Restrepo', 'ANDI', 'Fabio Arias', 'Sara Castellanos', 'Carlos Alberto Cuenca', 'Deisy Osorio', 'Fondo Monetario Internacional', 'Juan Carlos Ramírez', 'Iván Cepeda'];
      const por = { a: 0, m: 0, r: 0, i: 0 }; E.voces.forEach(v => por[v.p]++);
      titulo(S, 'frente', -4.6, 'Sala 8', 'Las voces', 'Doce retratos: cuatro que apoyan, cuatro con reparos, cuatro que rechazan. En el registro hay muchas más y no van en partes iguales.', 4.6, 2.3);
      quien.map(q => E.voces.find(v => v.q === q)).filter(Boolean).forEach((v, i) => {
        const lado = i % 2 ? 'der' : 'izq', z = -2.2 - Math.floor(i / 2) * 2.75, pe = v.s && E.personas[v.s], [pn, pc] = POST[v.p], foto = pe?.foto ? new Image() : null; let q;
        q = S.panel({ ...S.muro(lado, z, 1.95), w: 2.15, h: 3, titulo: v.q, k: `${v.c} · ${pn.toLowerCase()}`, texto: v.x, foto: pe?.foto, fuente: v.f + (pe?.credito ? ` · foto: ${pe.credito}, Wikimedia Commons` : pe?.fuente ? ` · foto: ${pe.fuente}` : ''), url: v.u, dist: 2.7, parada: i < 3 || i === 9,
          dibuja(g, W, H, s) { const f = H * .56; g.fillStyle = '#d4d7dc'; g.fillRect(0, 0, W, f); if (foto && foto.complete && foto.naturalWidth) { const k = Math.max(W / foto.naturalWidth, f / foto.naturalHeight), iw = foto.naturalWidth * k, ih = foto.naturalHeight * k; if (pe.logo) { const kk = Math.min(W * .7 / foto.naturalWidth, f * .7 / foto.naturalHeight); g.fillStyle = '#fff'; g.fillRect(0, 0, W, f); g.drawImage(foto, (W - foto.naturalWidth * kk) / 2, (f - foto.naturalHeight * kk) / 2, foto.naturalWidth * kk, foto.naturalHeight * kk); } else { g.save(); g.beginPath(); g.rect(0, 0, W, f); g.clip(); g.drawImage(foto, (W - iw) / 2, (f - ih) * .12, iw, ih); g.restore(); } } else { g.fillStyle = '#8a919c'; g.font = `700 ${f * .42}px HN,Helvetica,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v.q.split(' ').filter(w => w.length > 2).slice(0, 2).map(w => w[0]).join(''), W / 2, f / 2); }
            g.fillStyle = pc; g.fillRect(0, f, W, .05 * s); g.save(); g.translate(0, f + .05 * s); maq(g, W, H - f - .05 * s, [{ t: 'k', s: pn, c: pc, s2: .085 }, { t: 'h2', s: v.q, s2: .16 }, { t: 'f', s: v.c, s2: .08 }, { t: 'p', s: v.x, s2: .095 }], { S: s, margen: .1 }); g.restore(); } });
        if (foto) { foto.onload = () => { if (q.material.map) q.pintar(); }; foto.src = pe.foto; }
      });
      const orden = ['a', 'm', 'r', 'i'], geo = new THREE.CylinderGeometry(.3, .3, .035, 32);
      orden.forEach((k, j) => { const x = -1.5 + j * 1.0 + .0, z = -8.6; S.caja(.9, .3, .9, x * 1.15, .15, z, m.liso('#d6d3cc'), { choque: true }); const n = por[k], mo = inst(S, geo, m.liso(POST[k][1], .5), n, (o, i) => o.position.set(x * 1.15 + (azar() - .5) * .03, .32 + i * .036, z + (azar() - .5) * .03));
        S.obra(mo, { titulo: `${n} voces: ${POST[k][0].toLowerCase()}`, k: 'Cada ficha es una voz', texto: `Actores con declaración verificada una por una: congresistas, gremios, sindicatos, expertos. No es una encuesta ni mide lo que piensa el país.`, fuente: 'Registro de voces del seguimiento', url: 'ley-de-rescate-voces.html', enlace: 'Ver todas las voces', dist: 2.6, centro: S.mundo(x * 1.15, 1.4, z), parada: k === 'm' });
        S.panel({ x: x * 1.15, y: .16, z: z + .46, w: .88, h: .27, fondo: null, plano: true, sinObra: true, centro: true, medio: true, margen: .01, bloques: [{ t: 'b', s: `${n}`, s2: .13, c: POST[k][1] }, { t: 'f', s: POST[k][0], s2: .075 }] }); });
      S.panel({ ...S.muro('fondo', 3, 1.9), w: 5, h: 2.4, sinObra: true, fondo: null, bloques: [{ t: 'k', s: `${E.voces.length} voces verificadas` }, { t: 'h', s: por.m > por.r && por.m > por.a ? 'El grupo más grande pide cambios' : por.r > por.a ? 'El grupo más grande la rechaza' : 'El grupo más grande la apoya', s2: .3 }, { t: 'p', s: `${por.a} apoyan, ${por.m} tienen reparos, ${por.r} rechazan y ${por.i} no han definido. Las pilas del centro llevan una ficha por cada una.`, s2: .13 }] });
    } },

  /* ───────────────── 9 · LAS ANTERIORES ───────────────── */
  { n: 'Las anteriores', w: 20, d: 20, h: 6.6, pared: '#e4e2dd', puerta: 0, mira: [.6, -10], rio: [[-2.6, -3], [-2, -9.5], [-.4, -15.5]],
    arma(S) {
      const m = S.m.mat, L = Array.isArray(E.tributarias) ? E.tributarias : E.tributarias?.lista || [], K = .155, RES = { aprobada: ['Aprobada', '#0c9c8f'], caida: ['Aprobada; la tumbó la Corte', COL.ambar], retirada: ['Retirada', COL.rojo], hundida: ['Hundida en el Congreso', COL.rojo] };
      titulo(S, 'der', -3, 'Sala 9', 'Las que vinieron antes', 'Ocho tributarias desde 2016. Las que siguen de pie se aprobaron. La altura es lo que buscaba cada una, en billones de su año.', 4, 2.9);
      L.forEach((t, i) => {
        const izq = i % 2 === 0, x = izq ? -6.4 : 6.4, z = -3.8 - Math.floor(i / 2) * 4.2, al = t.busca ? t.busca * K : .5, [rn, rc] = RES[t.res], cae = t.res !== 'aprobada', geo = new THREE.CylinderGeometry(.48, .54, al, 28), mat = m.liso(cae ? '#b7b1a6' : '#f7f5ef', .8), c = new THREE.Mesh(geo, mat); c.castShadow = c.receiveShadow = true;
        S.caja(1.6, .35, 1.6, x, .175, z, m.liso('#cfcbc2', .9), { choque: true });
        if (cae) { c.rotation.z = PI / 2; c.rotation.y = izq ? .25 : -.2; c.position.set(x + (izq ? .95 + al / 2 : -.95 - al / 2) * .9, .5, z + .1); const q = new THREE.Mesh(new THREE.CylinderGeometry(.5, .54, .34, 28), mat); q.position.set(x, .52, z); q.rotation.z = .06; q.castShadow = true; S.add(q, true); const lx = c.position.x; S.choque(lx - al / 2, lx + al / 2, z - .45, z + .6); } else c.position.set(x, .35 + al / 2, z);
        const an = new THREE.Mesh(new THREE.TorusGeometry(.56, .035, 10, 40), m.luz(rc)); an.rotation.x = PI / 2; an.position.set(x, .38, z); S.add(an); S.add(c, true);
        const d = LR.dias(t.rad, t.fin), ob = S.obra(c, { titulo: `${t.nombre}, ${t.rad.slice(0, 4)}`, k: `${t.ley} · Gobierno ${t.gobierno}`, texto: `${rn}. ${d} días entre la radicación y el final. ${t.busca ? `Buscaba $${n1(t.busca)} billones${t.bn ? ` (${t.bn.toLowerCase()})` : ''}.` : t.bn || ''} ${t.nota || ''}`, fuente: t.f + (t.bf ? ' · ' + t.bf : ''), url: t.u, normal: V3(izq ? 1 : -1, 0, .6).normalize(), dist: 4, centro: S.mundo(x, cae ? 1 : Math.min(2, al * .5 + .5), z), parada: i === 3 || i === 5 || i === 7 });
        const pl = S.panel({ x, y: .2, z: z + .81, w: 1.55, h: .32, fondo: null, plano: true, sinObra: true, centro: true, medio: true, margen: .02, bloques: [{ t: 'b', s: `${t.gobierno} · ${t.rad.slice(0, 4)}`, s2: .12 }] }); pl.userData.obra = ob; S.golpe.push(pl);
        S.panel({ x, y: cae ? 1.12 : al + .78, z, w: 2.5, h: .62, fondo: null, plano: true, sinObra: true, doble: true, centro: true, margen: .01, bloques: [{ t: 'n', s: t.busca ? `$${n1(t.busca)}` : 'sin meta', s2: .24, c: COL.tinta }, { t: 'b', s: rn, s2: .12, c: rc === COL.ambar ? '#9a6f14' : rc }] });
      });
      const x = 1, z = -10.6, e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(.6, .66, 3.6, 18)), new THREE.LineBasicMaterial({ color: COL.teal })); e.position.set(x, 2.15, z); S.add(e); const ped = S.caja(1.8, .35, 1.8, x, .175, z, m.liso('#2b2d31', .7), { choque: true }); const nuc = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, 3.5, 24), m.vidrio(COL.cauce, .25)); nuc.position.set(x, 2.15, z); S.add(nuc, true);
      const o9 = S.obra(nuc, { titulo: 'Ley de Rescate: en trámite', k: 'La novena', texto: `${P.ajuste.prensa} No la dibujamos con altura propia porque el proyecto no da una meta en pesos.`, fuente: 'Seguimiento diario', url: 'ley-de-rescate-historico.html', enlace: 'Ver qué entró y qué salió en cada una', dist: 3, centro: S.mundo(x, 1.7, z), parada: true }); ped.userData.obra = o9;
      S.panel({ x, y: 4.5, z, w: 3.4, h: .7, fondo: null, plano: true, doble: true, sinObra: true, centro: true, margen: .01, bloques: [{ t: 'h2', s: 'Ley de Rescate', s2: .26 }, { t: 'b', s: 'En trámite', s2: .15, c: COL.teal }] });
      S.panel({ ...S.muro('fondo', -6, 1.7), w: 3.2, h: 1.3, fondo: null, sinObra: true, bloques: [{ t: 'f', s: 'Pesos de cada año, sin ajustar por inflación: sirven para ver la ambición de cada proyecto, no para compararlos al centavo.', s2: .115 }] });
    } },

  /* ───────────────── 10 · EL RELOJ ───────────────── */
  { n: 'El reloj', w: 15, d: 26, h: 6.4, pared: '#42454b', oscuro: true, puerta: 0, mira: [0, -12], rio: [[2, -2.6], [0, -5], [0, -12], [0, -21.5]], luces: [-6, 6],
    arma(S) {
      const m = S.m.mat, et = LR.etapas(E), falta = LR.dias(E.hoy, LR.CIERRE);
      et.forEach((e, i) => {
        const z = -3.2 - i * 1.95, c = e.hecho ? COL.cauce : e.ahora ? COL.ambar : '#5b6069', mat = e.hecho || e.ahora ? m.luz(c) : m.liso('#33363c', .7), esq = m.liso('#26282c', .7);
        for (const x of [-2.2, 2.2]) { S.caja(.3, 3.3, .3, x, 1.65, z, esq, { choque: true }); S.caja(.05, 3.3, .05, x + (x > 0 ? -.17 : .17), 1.65, z + .14, mat, { sombra: false, golpe: false }); } S.caja(4.7, .3, .3, 0, 3.4, z, esq); S.caja(4.1, .05, .05, 0, 3.24, z + .14, mat, { sombra: false, golpe: false });
        S.panel({ x: 0, y: 3.41, z: z + .165, w: 4.1, h: .28, fondo: null, plano: true, centro: true, medio: true, margen: .01, titulo: `${i + 1}. ${e.nom}`, k: e.hecho ? 'Cumplida' + (e.f ? ' · ' + e.f : '') : e.ahora ? 'Es lo que sigue' : 'Pendiente', texto: e.txt, fuente: e.norma, url: 'ley-de-rescate-reloj.html', enlace: 'Ver el reloj', dist: 2.6, parada: !!e.ahora, bloques: [{ t: 'b', s: `${i + 1} · ${e.nom}${e.f ? ' · ' + e.f : ''}`, s2: .17, c: e.hecho ? COL.cauce : e.ahora ? COL.ambar : '#c3c8d0' }] });
      });
      titulo(S, 'frente', -3.6, 'Sala 10', 'El reloj', 'Diez puertas hasta la sanción. Las encendidas ya se cruzaron.', 3.8, 1.9);
      S.panel({ ...S.muro('der', -4.4, 2), w: 4, h: 3, titulo: falta >= 0 ? `${falta} días para el 16 de diciembre` : 'El primer periodo ya cerró', k: 'El calendario', parada: true, texto: 'El 16 de diciembre cierra el primer periodo de sesiones. Eso no archiva el proyecto: el segundo periodo arranca el 16 de febrero y, si ya tuvo primer debate, el trámite sigue. Con mensaje de urgencia, el primer debate tendría que salir a más tardar el 7 de diciembre para alcanzar las plenarias este año.', fuente: 'Arts. 138, 160, 162 y 163 C.P.', url: 'ley-de-rescate-reloj.html', bloques: falta >= 0 ? [{ t: 'k', s: 'Contado a hoy, ' + LR.larga(E.hoy) }, { t: 'n', s: String(falta), s2: 1.15 }, { t: 'h2', s: falta === 1 ? 'día para el cierre del periodo' : 'días para el cierre del periodo', s2: .19 }, { t: 'p', s: 'El 16 de diciembre no archiva la ley: se retoma el 16 de febrero.', s2: .125 }] : [{ t: 'k', s: 'Calendario' }, { t: 'h', s: 'El periodo cerró el 16 de diciembre', s2: .3 }, { t: 'p', s: 'Las sesiones se retoman el 16 de febrero.', s2: .13 }] });
      S.panel({ ...S.muro('izq', -4.4, 2), w: 4, h: 3, titulo: 'Las tres ponencias', k: 'Lo que se vota', parada: true, texto: (P.ponencias || []).map(x => `${x.t}: ${x.x}`).join(' '), fuente: (P.ponencias || []).map(x => x.fuente).join(' · '), url: 'ley-de-rescate-avance.html', bloques: [{ t: 'k', s: 'Ponencias' }, ...(P.ponencias || []).flatMap(x => [{ t: 'h2', s: `${x.t}: ${x.estado === 'radicada' ? 'radicada' + (x.fecha ? ' el ' + LR.corta(x.fecha) : '') : 'sin radicar'}`, s2: .17, c: x.estado === 'radicada' ? '#fff' : COL.ambar }, { t: 'p', s: x.quien, s2: .11 }])] });
      const fin = (x, t, d, u) => S.panel({ ...S.muro('fondo', x, 1.75), w: 3.9, h: 2.1, titulo: t, k: 'Salida', texto: d, fuente: '', url: u, enlace: 'Abrir', dist: 2.4, parada: x === 0, bloques: [{ t: 'h', s: t, s2: .27 }, { t: 'raya' }, { t: 'p', s: d, s2: .125 }] });
      fin(-4.4, 'Cómo le afecta', 'Una calculadora con su ingreso y su mercado.', 'ley-de-rescate.html'); fin(0, 'Dónde va la ley', 'El seguimiento completo, al día.', 'ley-de-rescate-avance.html'); fin(4.4, 'Cuadre la cuenta', 'Escoja de dónde sale lo que falta.', 'ley-de-rescate-cuadra.html');
    } },
  ];
}
import { maqueta as maq } from './motor.js?v=9';
function fusion(gs) {                  // une geometrías con índice en una sola
  const pos = [], nor = [], uv = [], ind = []; let b = 0;
  for (const g of gs) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) ind.push(i + b); b += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); r.setIndex(ind); return r;
}
