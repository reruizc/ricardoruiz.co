/* prueba-precios.mjs — el nivel de precio de una candidatura y la tabla única.
     node tools/candidato-360/prueba-precios.mjs
   Sin red ni navegador: carga candidato-360-precios.js como módulo. */
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '../..');
const P = createRequire(import.meta.url)(path.join(RAIZ, 'candidato-360-precios.js'));
let fallas = 0;
const ok = (cond, texto) => { console.log(`${cond ? '✓' : '✗'} ${texto}`); if (!cond) fallas++; };
const nivel = (o, esperado, texto) => ok(P.nivelDe(o) === esperado, `${texto} → nivel ${esperado} (dio ${P.nivelDe(o)})`);

nivel({ corp: 'jal', mun: 'BOGOTÁ D.C.' }, 1, 'una JAL es nivel 1 en cualquier ciudad');
nivel({ corp: 'concejo', mun: 'BOGOTÁ, D.C.' }, 2, 'Concejo de Bogotá');
nivel({ corp: 'concejo', mun: 'Santiago de Cali', dep: '31' }, 2, 'Concejo de Cali con el nombre del DANE');
nivel({ corp: 'concejo', mun: 'CALI', dep: 'VALLE' }, 2, 'Concejo de Cali con el nombre de la Registraduría');
nivel({ corp: 'concejo', mun: 'CALIMA', dep: 'VALLE' }, 1, 'Calima no es Cali');
nivel({ corp: 'concejo', mun: 'Guatavita' }, 1, 'concejo de un municipio pequeño');
nivel({ corp: 'alcaldia', mun: 'Cartagena de Indias' }, 4, 'Alcaldía de Cartagena');
nivel({ corp: 'alcaldia', mun: 'San José de Cúcuta', dep: 'NORTE DE SAN' }, 4, 'Alcaldía de Cúcuta con el departamento recortado');
nivel({ corp: 'alcaldia', mun: 'Tunja' }, 3, 'Alcaldía de Tunja');
nivel({ corp: 'alcaldia', mun: 'ARMENIA', dep: 'QUINDIO' }, 3, 'Armenia, Quindío');
nivel({ corp: 'alcaldia', mun: 'ARMENIA', dep: 'ANTIOQUIA' }, 1, 'Armenia, Antioquia, es un municipio pequeño');
nivel({ corp: 'alcaldia', mun: 'ARMENIA' }, 1, 'Armenia sin departamento: ante la duda, el nivel más bajo');
nivel({ corp: 'alcaldia', mun: 'Un Lugar Que No Existe' }, 1, 'un nombre que no casa nunca sube el precio');
nivel({ corp: 'asamblea', dep: 'Antioquia' }, 2, 'una asamblea es nivel 2');
nivel({ corp: 'gobernacion', dep: '01' }, 4, 'Gobernación de Antioquia por código');
nivel({ corp: 'gobernacion', dep: 'NORTE DE SANTANDER' }, 4, 'Gobernación de Norte de Santander por nombre');
nivel({ corp: 'gobernacion', dep: 'Huila' }, 3, 'Gobernación del Huila');
nivel({ corp: 'concejo', slugs: ['CONC2023-16-001-5-12'] }, 2, 'repite corporación: el territorio sale del slug');
nivel({ corp: 'alcaldia', slugs: ['ALC2019-01-001-5-12', 'JAL2015-16-001-3-4-abc123'] }, 4, 'el slug de la misma corporación, no el de otra');
nivel({ corp: 'gobernacion', slugs: ['GOB2023-19-5-1'] }, 3, 'gobernación desde el slug');

ok(P.NIVELES.length === 4 && P.NIVELES.every(n => n.campana === n.mensual * 8), 'cuatro niveles y la campaña completa vale ocho mensualidades');
ok(P.NIVELES.every(n => n.mensual >= 200000), 'ningún nivel baja de 200.000');
ok(P.NIVELES.every((n, i, a) => !i || n.mensual > a[i - 1].mensual), 'los niveles suben');
ok(P.precioEscucha(1) === P.precioEscucha(2) && P.precioEscucha(3) === P.precioEscucha(4) && P.precioEscucha(3) > P.precioEscucha(1), 'la escucha tiene dos precios');
ok(P.cop(P.precio(2, 'campana')) === '$7.040.000', 'formato en pesos');
ok(P.llavePlan(3, 'campana') === 'n3_campana' && P.llaveEscucha(2) === 'escucha_a' && P.llaveEscucha(4) === 'escucha_b', 'llaves de los links de pago');
ok(P.descuentoVolumen(9) === 0 && P.descuentoVolumen(10) === 0.25 && P.descuentoVolumen(40) === 0.40, 'descuento por volumen');
ok(P.TRAMOS.municipios.length === 238 && P.TRAMOS.municipios.filter(x => x[2] === 4).length === 7, 'la tabla trae 238 municipios y 7 ciudades grandes');
ok(P.TRAMOS.departamentosGrandes.length === 13, '13 departamentos con un millón de votantes o más');
const wa = decodeURIComponent(P.whatsapp({ tema: 'acompanamiento', corp: 'concejo', lugar: 'Bogotá', nivel: 2 }));
ok(wa.includes(P.WHATSAPP) && wa.includes('Concejo de Bogotá') && wa.includes('nivel 2'), 'el WhatsApp lleva la candidatura y el nivel');

/* La copia del worker tiene que ser este mismo archivo. */
const copia = '/Users/ricardoruiz/rr-auth/src/c360-precios.cjs';
if (existsSync(copia)) ok(readFileSync(copia, 'utf8') === readFileSync(path.join(RAIZ, 'candidato-360-precios.js'), 'utf8'), 'la copia del worker es idéntica');
else console.log('· sin copia del worker en esta máquina: no se compara');

console.log(fallas ? `\n${fallas} fallas` : '\nTodo en orden');
process.exit(fallas ? 1 : 0);
