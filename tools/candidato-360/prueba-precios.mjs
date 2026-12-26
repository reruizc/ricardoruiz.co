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
/* `esperado` es el id del nivel (el estable), no el número que ve la persona. */
const nivel = (o, esperado, texto) => ok(P.nivelDe(o) === esperado, `${texto} → id ${esperado} (dio ${P.nivelDe(o)})`);
const mensual = (o, esperado, texto) => { const v = P.precio(P.nivelDe(o), 'mensual'); ok(v === esperado, `${texto} → ${P.cop(esperado)} al mes (dio ${P.cop(v)})`); };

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

/* Concejo (24-dic-2026): solo Bogotá, Medellín, Cali, Barranquilla y Cartagena
   siguen en 880.000; las demás ciudades de 100.000 votantes o más, 330.000. */
mensual({ corp: 'concejo', mun: 'BOGOTÁ, D.C.' }, 880000, 'Concejo de Bogotá');
mensual({ corp: 'concejo', mun: 'Cartagena de Indias' }, 880000, 'Concejo de Cartagena');
mensual({ corp: 'concejo', mun: 'MEDELLIN', dep: 'ANTIOQUIA' }, 880000, 'Concejo de Medellín');
mensual({ corp: 'concejo', dep: '03', munCod: '001' }, 880000, 'Concejo de Barranquilla por código electoral');
mensual({ corp: 'concejo', dep: '31', munCod: '1' }, 880000, 'Concejo de Cali por código electoral sin ceros');
mensual({ corp: 'concejo', mun: 'Ibagué' }, 330000, 'Concejo de Ibagué');
mensual({ corp: 'concejo', mun: 'San José de Cúcuta', dep: 'NORTE DE SAN' }, 330000, 'Concejo de Cúcuta: pasa de 500.000 votantes pero no es de las cinco');
mensual({ corp: 'concejo', mun: 'BUCARAMANGA' }, 330000, 'Concejo de Bucaramanga');
mensual({ corp: 'concejo', dep: '27', munCod: '001' }, 330000, 'Concejo de Bucaramanga por código electoral');
mensual({ corp: 'concejo', slugs: ['CONC2023-25-001-5-12'] }, 330000, 'Concejo de Cúcuta desde el slug');
mensual({ corp: 'concejo', mun: 'Guatavita' }, 220000, 'un concejo pequeño sigue en el nivel local');
mensual({ corp: 'concejo', mun: 'DUITAMA' }, 220000, 'concejo de un municipio de 25.000 a 100.000');
mensual({ corp: 'concejo', mun: 'ARMENIA', dep: 'QUINDIO' }, 330000, 'Concejo de Armenia, Quindío');
mensual({ corp: 'concejo', mun: 'ARMENIA' }, 220000, 'Concejo de Armenia sin departamento: ante la duda, el más bajo');
mensual({ corp: 'concejo', mun: 'CARTAGENA', dep: 'CAQUETA' }, 220000, 'un «Cartagena» de otro departamento no es Cartagena');
mensual({ corp: 'concejo', mun: 'Cartagena del Chairá' }, 220000, 'Cartagena del Chairá no es Cartagena');
nivel({ corp: 'concejo', mun: 'Ibagué' }, 5, 'el nivel nuevo lleva id 5');
mensual({ corp: 'asamblea', dep: 'Tolima' }, 880000, 'la asamblea no cambia');
mensual({ corp: 'alcaldia', mun: 'Ibagué' }, 2200000, 'la alcaldía de Ibagué no cambia');
mensual({ corp: 'alcaldia', mun: 'BUCARAMANGA' }, 4400000, 'la alcaldía de Bucaramanga no cambia');
mensual({ corp: 'alcaldia', mun: 'DUITAMA' }, 880000, 'la alcaldía de un municipio de 25.000 a 100.000 no cambia');
ok(P.esCiudadPrincipal({ mun: 'Santiago de Cali' }) && !P.esCiudadPrincipal({ mun: 'CALIMA' }) && !P.esCiudadPrincipal({ mun: '' }) && !P.esCiudadPrincipal({}), 'las cinco principales, por nombre; un vacío no es ninguna');
ok(P.CIUDADES_PRINCIPALES.length === 5 && P.CIUDADES_PRINCIPALES.every(c => (P.TRAMOS.municipios.find(x => x[0] === c[0] && x[1] === c[1]) || [])[2] === 4), 'las cinco principales están en la tabla y pasan de 500.000 votantes');

ok(P.NIVELES.length === 5 && P.NIVELES.every(n => n.campana === n.mensual * 8), 'cinco niveles y la campaña completa vale ocho mensualidades');
ok(P.NIVELES.every(n => n.mensual >= 200000), 'ningún nivel baja de 200.000');
ok(P.NIVELES.every((n, i, a) => !i || n.mensual > a[i - 1].mensual), 'los niveles van ordenados por precio');
ok(P.NIVELES.every((n, i) => n.num === i + 1), 'el número visible sigue el orden por precio, de 1 a 5');
ok(new Set(P.NIVELES.map(n => n.id)).size === 5, 'ningún id se repite');
/* Lo que ya está guardado depende de esto: si falla, alguien renumeró. */
ok([[1, 220000], [2, 880000], [3, 2200000], [4, 4400000], [5, 330000]].every(([id, v]) => P.nivel(id).id === id && P.precio(id) === v), 'cada id conserva su precio: 1, 2, 3 y 4 valen lo de antes y el nuevo es el 5');
ok(P.nivel(5).campana === 2640000, 'la campaña completa del nivel nuevo vale 2.640.000');
ok(P.NIVEL_MAYOR === 4 && P.nivel(0).id === 1 && P.nivel('basura').id === 1, 'el nivel mayor es el id 4 y un id desconocido cae al más bajo');
ok(P.cubre(2, 5) && !P.cubre(5, 2) && !P.cubre(1, 5) && P.cubre(5, 1) && P.cubre(5, 5) && P.cubre(4, 2) && !P.cubre(2, 3), 'lo pagado cubre por orden de precio, no por id');
const E = P.ESCUCHA_PLANES;
ok(E.length === 2 && E[0].id === 'basica' && E[0].mensual === 500000 && E[1].id === 'ampliada' && E[1].mensual === 1000000, 'la escucha tiene dos planes fijos: 500.000 y 1.000.000');
ok(P.precioEscucha('basica') === 500000 && P.precioEscucha('ampliada') === 1000000 && P.precioEscucha(3) === 500000 && P.precioEscucha() === 500000, 'el precio de la escucha sale del plan, no del nivel');
ok(E.every(p => p.incluye.length >= 3 && p.limites.lecturasDia >= 1 && p.resumen), 'cada plan de escucha dice qué trae');
ok(P.cop(P.precio(2, 'campana')) === '$7.040.000', 'formato en pesos');
ok(P.llavePlan(3, 'campana') === 'n3_campana' && P.llavePlan(5, 'mensual') === 'n5_mensual' && P.llaveEscucha('basica') === 'escucha_basica' && P.llaveEscucha('ampliada') === 'escucha_ampliada', 'llaves de los links de pago');
ok(P.descuentoVolumen(9) === 0 && P.descuentoVolumen(10) === 0.25 && P.descuentoVolumen(40) === 0.40, 'descuento por volumen');
ok(P.TRAMOS.municipios.length === 238 && P.TRAMOS.municipios.filter(x => x[2] === 4).length === 7, 'la tabla trae 238 municipios y 7 ciudades grandes');
ok(P.TRAMOS.municipios.filter(x => x[2] >= 3).length === 55, '55 ciudades con 100.000 votantes o más: 5 principales y 50 intermedias');
ok(P.TRAMOS.departamentosGrandes.length === 13, '13 departamentos con un millón de votantes o más');
const wa = decodeURIComponent(P.whatsapp({ tema: 'acompanamiento', corp: 'concejo', lugar: 'Bogotá', nivel: 2 }));
ok(wa.includes(P.WHATSAPP) && wa.includes('Concejo de Bogotá') && wa.includes('nivel 3 · Ciudad)'), 'el WhatsApp lleva la candidatura y el nivel con su número visible');
ok(decodeURIComponent(P.whatsapp({ tema: 'pago', corp: 'concejo', lugar: 'Ibagué', nivel: 5 })).includes('nivel 2 · Ciudad intermedia)'), 'el nivel nuevo se nombra por su número visible, no por su id');

/* La copia del worker tiene que ser este mismo archivo. */
const copia = '/Users/ricardoruiz/rr-auth/src/c360-precios.cjs';
if (existsSync(copia)) ok(readFileSync(copia, 'utf8') === readFileSync(path.join(RAIZ, 'candidato-360-precios.js'), 'utf8'), 'la copia del worker es idéntica');
else console.log('· sin copia del worker en esta máquina: no se compara');

console.log(fallas ? `\n${fallas} fallas` : '\nTodo en orden');
process.exit(fallas ? 1 : 0);
