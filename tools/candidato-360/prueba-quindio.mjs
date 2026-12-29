/* prueba-quindio.mjs — una candidatura municipal en cualquiera de los doce
   municipios del Quindío.
     node tools/candidato-360/prueba-quindio.mjs
   Sin red ni navegador. Los titulares son inventados. */
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const leer = f => readFileSync(path.join(RAIZ, f), 'utf8');
let fallas = 0;
const ok = (cond, texto) => { console.log(`${cond ? '✓' : '✗'} ${texto}`); if (!cond) fallas++; };

const nada = () => {}, el = { style: {}, dataset: {}, classList: { add: nada, remove: nada, toggle: nada }, addEventListener: nada, appendChild: nada, setAttribute: nada };
const w = { console, URL, URLSearchParams, setTimeout, clearTimeout, fetch: () => Promise.reject(new Error('sin red')), addEventListener: nada, location: { search: '', pathname: '/' },
  localStorage: { getItem: () => null, setItem: nada, removeItem: nada }, RRData: { publicUrl: x => x },
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...el }), addEventListener: nada, head: el, body: el } };
w.window = w; w.global = w; vm.createContext(w);
for (const f of ['candidato-360-data/prensa-local.js', 'candidato-360-data/puestos-2019-armenia.js', 'candidato-360-data/cargos-actuales.js', 'candidato-360-electorado.js', 'candidato-360-frases.js', 'candidato-360-panel.js', 'candidato-360-arq-lectura.js', 'candidato-360-ejes.js'])
  vm.runInContext(leer(f), w, { filename: f });
const P = w.C360Panel, F = w.C360Frases, E = w.C360Electorado, A = w.C360ArqLectura;

const MUN = { '001': 'ARMENIA', '005': 'BUENAVISTA', '010': 'CALARCÁ', '020': 'CIRCASIA', '025': 'CÓRDOBA', '030': 'FILANDIA', '040': 'GÉNOVA', '050': 'LA TEBAIDA', '060': 'MONTENEGRO', '070': 'PIJAO', '080': 'QUIMBAYA', '090': 'SALENTO' };
const terr = (municipio, departamentoNombre = 'Quindío') => P.territorioDe({ campana: { corp: 'alcaldia', municipio, departamentoNombre } });
const puntaje = (titulo, t, medio) => P.puntajeLocal(titulo, t, P.terminosLocales(t), medio);

/* 1. Cada municipio tiene lectura, frases y consultas propias. */
const temas = new Set(), BLOQUES = ['izq', 'ci', 'c', 'cd', 'd'];
for (const [cod, nombre] of Object.entries(MUN)) {
  const ciudad = A.ciudadDe('26' + cod, []), t = terr(nombre), q = P.consultasTerritorio(t);
  const tema = F.tema({ dep: '26', municipio: nombre }); temas.add(tema);
  const faltan = BLOQUES.filter(b => !F.linea({ dep: '26', municipio: nombre, bloque: b }));
  ok(ciudad === `quindio-${cod}` && A.codigoDe(ciudad) === '26' + cod && A.esMedida(ciudad) && !!A.nombreDe(ciudad)
    && tema && !faltan.length && q.some(x => x.includes('Quindío')) && q.filter(x => x.includes('site:')).length === 2,
  `${nombre}: arquetipos, frases y prensa local (${q.length} consultas${faltan.length ? `; sin línea: ${faltan}` : ''})`);
}
ok(temas.size === 12, `cada municipio tiene su propio tema (${temas.size} distintos)`);

/* 2. La prensa: entra lo del municipio, no el homónimo. */
const ENTRA = [['ARMENIA', 'Alcaldía de Armenia abre licitación de vías', 'La Crónica del Quindío'], ['CÓRDOBA', 'Concejo de Córdoba aprobó el presupuesto', 'El Quindiano'],
  ['CALARCÁ', 'Calarcá estrena acueducto en el barrio La Huerta', 'Caracol Radio'], ['MONTENEGRO', 'Obras en Montenegro, Quindío, van en la mitad', 'Infobae']];
const FUERA = [['ARMENIA', 'Armenia y Azerbaiyán firman acuerdo de paz', 'El Tiempo'], ['CÓRDOBA', 'Homicidio en Montería: capturan a dos en Córdoba', 'La Razón'],
  ['CALARCÁ', 'Alias Calarcá, jefe de las disidencias, en la negociación', 'Semana'], ['GÉNOVA', 'Protesta en el puerto de Génova por la Flotilla', 'El País'], ['MONTENEGRO', 'Elecciones en Montenegro: el candidato en Podgorica', 'DW']];
ENTRA.forEach(([m, tit, medio]) => ok(puntaje(tit, terr(m), medio) > 0, `${m} deja entrar «${tit}»`));
FUERA.forEach(([m, tit, medio]) => ok(!(puntaje(tit, terr(m), medio) > 0), `${m} descarta «${tit}»`));
ok(P.zonaDe(terr('ARMENIA', 'Antioquia')) === null && P.zonaDe(terr('TUNJA', 'Boyacá')) === null, 'fuera del Quindío no se aplica ningún filtro nuevo');
ok(!P.consultasTerritorio(terr('TUNJA', 'Boyacá')).some(x => /site:|Quind/.test(x)), 'las consultas de Tunja siguen como estaban');

/* 3. Armenia renumeró sus puestos entre 2022 y 2023. */
const T = w.C360PuestosArmenia2019, [k, v] = Object.entries(T).find(([a, b]) => b && b[0] !== a);
const mesa = { dep: '26', mun: '001', zon: k.slice(0, 2), pue: k.slice(2), votos: 5 };
const [m19] = await E.mesasHoy([mesa], 'CONC2019-26-1-1-1'), [m23] = await E.mesasHoy([mesa], 'CONC2023-26-1-1-1');
ok(m19.zon + m19.pue === v[0] && m19.votos === 5, `el puesto ${k} de 2019 se lee como el ${v[0]} de hoy, con los mismos votos`);
ok(m23.zon + m23.pue === k, 'una votación de 2023 no se toca');
const [bog] = await E.mesasHoy([{ ...mesa, dep: '16' }], 'CONC2019-16-1-1-1');
ok(bog.zon + bog.pue === k, 'una votación de Bogotá tampoco');
const antes = Object.fromEntries(Object.keys(T).map((c, i) => [`26001${c}`, i + 1])), hoy = await E.codigosHoy(antes, 2019);
const suma = o => Object.values(o).reduce((s, x) => s + x, 0);
ok(suma(antes) === suma(hoy), 'la renumeración no pierde ni un voto');

/* 4. Los nombres con tilde y con «La». */
ok(P.lugar('CALARCA') === 'Calarcá' && P.lugar('GENOVA') === 'Génova' && P.lugar('LA TEBAIDA') === 'La Tebaida', 'Calarcá, Génova y La Tebaida se escriben bien');

/* El eje: un arquetipo que casi no pesa en el municipio no puede ser la razón. */
const eje = u => JSON.stringify(w.C360Ejes.proponer({ nuevo: true, unidad: u, arquetipos: [{ id: 'bandos', nombre: 'Dos Bandos', share: .98, temas: [] }, { id: 'propio', nombre: 'Lo Nuestro Primero', share: .02, temas: [] }] }));
ok(!eje('puestos').includes('Lo Nuestro Primero'), 'el eje no se apoya en un arquetipo con el 2% del municipio');

/* 5. La estrategia conoce los doce arquetipos y el repo no publica los datos. */
const banco = JSON.parse(leer('candidato-360-data/estrategia-banco.json'));
const DATOS = path.resolve(RAIZ, RAIZ.includes('/.claude/') ? '../../..' : '.', 'Bases de datos/arquetipos-quindio/publicar/arquetipos-quindio.json');
if (existsSync(DATOS)) {
  const d = JSON.parse(readFileSync(DATOS, 'utf8')), ids = Object.keys(d.familias);
  const muns = new Set(Object.values(d.barrios).map(b => String(b.mun).slice(-3)));
  ok(Object.keys(MUN).every(c => muns.has(c)), `los datos traen los doce municipios (${Object.keys(d.barrios).length} puestos)`);
  ok(!/undefined|NaN/.test(JSON.stringify(d)), 'los datos no traen valores vacíos');
  const sin = ids.filter(i => !JSON.stringify(banco.arquetipos).includes(`"${i}"`));
  ok(ids.length === 12 && !sin.length, `la estrategia conoce los ${ids.length} arquetipos${sin.length ? ` (faltan ${sin})` : ''}`);
} else console.log('· sin los datos locales: se omite el cotejo de puestos');
console.log(fallas ? `\n${fallas} fallas` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
