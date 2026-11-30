"""Los 106 artículos en lenguaje llano y a qué perfil le tocan → museo-rescate/articulos.json
Cada fila: n · título corto · explicación · perfiles directos. Leído del texto radicado (ley-rescate-data/texto-articulos.json).
Perfiles: e empleo con contrato · i independiente · p pensión · f trabajo informal · h busca trabajo o cuida el hogar · n negocio propio · s trabaja con el Estado · t lo siente cualquiera al comprar.
Si la ponencia cambia un artículo, cambiar aquí la fila y volver a correr."""
import json, os
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = '''1|Para qué es la ley|Dice para qué es la ley: gastar menos, recaudar más y poner en orden las cuentas del Estado. No cobra nada por sí solo.|
2|Frenar gastos|Hacienda puede aplazar o recortar en 2027 gastos que otras leyes ordenaron, si no tienen visto bueno, y dejar de presupuestarlos hasta 2030.|
3|Plata quieta al Tesoro|Lo que les sobre a los fondos especiales del Gobierno al cierre del año pasa a la caja común. No toca salud ni pensiones.|
4|Revisar leyes que gastan|Crea un programa para revisar qué leyes ordenan gastos viejos o repetidos y proponer cambiarlas o quitarlas.|
5|Estudio de gastos|Hacienda y Planeación podrán entregarle al Congreso un estudio de las leyes que obligan a gastar.|
6|Repartir lo que entre|Las partidas atadas a un impuesto se pagan según lo que de verdad se recaude, no según lo presupuestado. No toca el giro a las regiones (SGP).|
7|Fusionar entidades|El presidente tendría seis meses para cerrar, unir o dividir ministerios, superintendencias y agencias sin volver al Congreso.|s
8|Menos pauta oficial|Las entidades solo podrán pagar publicidad para informar trámites, salud, emergencias o lo que mande la ley.|s
9|Plan de austeridad|Cada año habrá un plan de ahorro obligatorio: menos horas extras, vacaciones al día y revisar arriendos, entre otros.|s
10|Tope a las compras|De 2027 a 2030, las compras del Gobierno no podrán crecer más que la inflación.|s
11|Vender lo que no se usa|Las entidades deben listar lo que no usan (edificios, acciones, derechos) y pasárselo a una central para venderlo.|
12|Cómo vender acciones|Pone las reglas para preparar la venta de acciones del Estado: quién la diseña y cómo se calcula el precio.|
13|Venta más rápida|Si la empresa está en bolsa, el Estado puede ofrecer sus acciones al tiempo a los trabajadores y al público, con 30 días para los primeros.|
14|Estudios por vía privada|Los estudios para vender acciones se podrán contratar con reglas privadas, más rápidas.|
15|Promover esas ventas|El Estado puede hacer promoción para que compren los trabajadores y el sector solidario, con 30 días de oferta.|
16|20% menos en nómina|En 2028 el Gobierno debe gastar 20% menos en personal que el año anterior. No incluye a la fuerza pública.|s
17|Mitad de contratistas|En 2027 las entidades deben gastar la mitad en contratos de prestación de servicios.|si
18|Fondo de turismo|Reorganiza Fontur, el fondo que paga promoción y obras de turismo, y quién lo administra.|
19|Cambio de nombre|El impuesto que se cobra para el turismo pasa a llamarse «Impuesto al Turismo». Solo cambia el nombre.|
20|Aportes de la empresa|Las empresas vuelven a pagar SENA, ICBF y salud por quienes ganan más de dos mínimos: 6% entre dos y tres, y 13,5% desde tres. Lo paga la empresa, no se le descuenta al empleado.|en
21|Más aporte a salud|El descuento para salud sigue en 4% hasta dos mínimos, pasa a 5,5% de dos a cuatro y llega a 8% en los sueldos más altos. Los independientes van de 12,5% a 15,5%.|eis
22|Un punto de las cajas|De los cuatro puntos que reciben las cajas de compensación, uno pasa a pagar salud.|en
23|Ahorros de las cajas|Por cinco años, las cajas podrán usar lo que les sobre del fondo de desempleo para pagar deudas de salud.|eh
24|Fondo de desempleo|Lo que haya sobrado a fin de 2026 en el fondo que ayuda a quien queda sin trabajo se va a pagar salud.|eh
25|Reserva para pensiones|El Gobierno podrá respaldar con bonos, y no con plata de una vez, parte de las pensiones que pagan las aseguradoras.|p
26|Quien cambió de fondo|Si se pasó a Colpensiones con la oportunidad de la reforma pensional, sus ahorros siguen en el fondo privado hasta que se pensione.|ei
27|IVA a los licores|Licores y vinos pasan a pagar el IVA general. Ese IVA va completo a los departamentos para salud.|tn
28|Impuesto a licores|Sube el impuesto al trago: $750 por cada grado de alcohol de una botella de 750 ml, más 35% de su precio.|tn
29|Qué es tabaco|Incluye vapeadores, tabaco calentado y similares, con o sin nicotina, en el impuesto al cigarrillo.|n
30|Quién paga el de tabaco|Responde quien produce, importa o distribuye, y también la tienda que no pueda explicar de dónde salió el producto.|nf
31|Cómo se calcula|El impuesto al tabaco se calcula por cajetilla o por mililitro, más una parte del precio que certifica el DANE.|n
32|Cigarrillos y vapeo|La cajetilla paga $7.823 en 2027 y $11.200 desde 2028, más 10% del precio. El vapeo paga $1.000 y luego $2.000 por mililitro, más 30%.|tn
33|Cerveza: cambia el nombre|El impuesto a la cerveza pasa a llamarse «a la producción». Solo cambia el nombre.|n
34|Quién paga el de cerveza|El impuesto cubre cerveza con y sin alcohol y refajos. Lo pagan productores e importadores; exportar no paga.|n
35|Cómo se calcula|El impuesto a la cerveza tiene dos partes: una por el alcohol que trae y otra por su precio.|n
36|Impuesto a la cerveza|$330 por cada grado de alcohol en una cerveza de 330 ml, más 10% del precio. La cerveza sin alcohol solo paga el 10%.|tn
37|A dónde va esa plata|Lo que entre de más por trago, cigarrillo y cerveza va al fondo que paga la salud.|
38|Devolución del IVA|Desde 2028, a las personas en pobreza o vulnerabilidad les devuelven parte del IVA de sus compras, hasta 5,5 UVT al mes (unos $288.000 de hoy) por persona.|fhp
39|Cómo se devuelve|La devolución la maneja Prosperidad Social, con los datos de facturas electrónicas de la DIAN.|fhp
40|Reglas de esa devolución|Esa plata no paga impuestos ni se puede embargar. Si no se cobra en doce meses, se pierde.|fhp
41|IVA a las apuestas|Las apuestas, incluidas las de internet, pagan IVA; en internet, sobre lo que se deposita. Las loterías no.|tn
42|Qué sigue sin IVA|La nueva lista de productos sin IVA desde 2028. Al quedar por fuera, pagarían 19% frutas, verduras, celulares hasta $1,15 millones y computadores hasta $2,6 millones.|tn
43|IVA a la gasolina|Desde 2028 la estación de gasolina también cobra IVA, sobre su margen. Aplica a la gasolina corriente.|tn
44|Base del IVA a gasolina|Dice sobre qué parte del precio se cobra el IVA a los combustibles. El ACPM queda por fuera en la estación.|tn
45|Servicios sin IVA|La nueva lista de servicios sin IVA desde 2028. Salen el internet de los hogares y las boletas de cine, por ejemplo. Siguen arriendo de vivienda, colegio, agua, luz y gas.|t
46|Alimentos en cero|Carne, leche, huevos, pescado, arroz y medicamentos siguen con IVA de 0%. Otros productos salen de esta lista desde 2028.|t
47|Menos renta exenta|La cuarta parte del sueldo que no paga renta tendría un tope anual de 630 UVT, unos $33 millones; hoy es más alto.|eis
48|Nueva tabla de renta|Se empieza a pagar renta con menos ingresos (desde unos $5,5 millones al mes) y los de ingresos altos llegan antes a la tarifa de 39%.|eisp
49|Tope a los descuentos|Todo lo que se puede restar de la renta (exentas y deducciones) queda en 40% de los ingresos y máximo 1.180 UVT al año, unos $62 millones.|eisp
50|Retención del sueldo|Ajusta lo que le retienen cada mes para renta, con la tabla nueva. Las pensiones exentas siguen sin retención.|eisp
51|Intereses y contabilidad|El alivio por inflación en los intereses queda solo para personas que no llevan contabilidad.|n
52|Premios y loterías|Si gana una lotería, rifa o apuesta, el impuesto del premio sería de 30%.|t
53|Carbono neutro|Quien certifique ser «carbono neutro» solo podrá ahorrarse hasta 25% del impuesto al carbono.|n
54|Impuesto al carbono|Sube el impuesto a gasolina, ACPM, gas y carbón: 0,87 UVT por tonelada de CO₂ en 2027 y 1,59 desde 2029.|tn
55|A dónde va el carbono|Una quinta parte de ese impuesto va a sustituir cultivos ilícitos. Además crea un fondo para el clima.|
56|Bebidas endulzadas|Desde 2028, gaseosas, jugos, té y energizantes pagan según el azúcar que traen y también si usan edulcorantes.|tn
57|Renta de empresas|La tarifa baja de 35% a 33% en 2027 y 31% desde 2028. Los bancos pagan cinco puntos más hasta 2030.|n
58|Cupo de deuda regional|Para saber cuánto puede endeudarse un municipio se cuentan todas sus entidades.|
59|Cuentas del municipio|Cambia qué cuenta como ingreso y qué como gasto al calcular cuánto puede endeudarse una región.|
60|Límites de deuda|Un municipio o departamento no puede pedir más crédito si los intereses pasan de 60% de su ahorro o la deuda de 140% de sus ingresos, salvo excepciones.|
61|Compromisos a futuro|Para comprometer plata de años siguientes hay que tener al menos 15% del primer año.|
62|Descontar compromisos|Lo que una región ya comprometió de años futuros se resta al calcular cuánto puede endeudarse.|
63|Cambio de alcaldes|Permite dejar contratado el comienzo del siguiente gobierno para que no paren la comida escolar, el aseo o la vigilancia.|
64|Adelantar rentas|Las grandes ciudades y departamentos podrán recibir hoy parte de sus ingresos futuros, hasta 10%, para obras.|
65|Ahorro pensional regional|Las regiones que ya tienen ahorradas sus pensiones podrán usar lo que sobra en obras.|
66|Patrimonio hasta 2030|El impuesto al patrimonio solo se cobraría hasta 2030.|n
67|Desde cuánto se paga|Paga impuesto al patrimonio quien tenga más de 95.500 UVT, unos $5.000 millones, después de restar deudas.|n
68|Tarifa de patrimonio|Se paga 0,5% sobre lo que pase de ese monto y 1% desde 145.500 UVT, unos $7.600 millones.|n
69|Grandes inversiones|Crea un régimen para proyectos grandes: renta de 20% si arrancan en 2027 o 2028 y reglas fijas por 16 años.|n
70|Declarar lo escondido|Quien no haya declarado bienes o haya inventado deudas puede arreglarlo en 2027 pagando 15%.|n
71|Declarar criptomonedas|Lo mismo para criptomonedas no declaradas, pagando 5%.|n
72|Regla fiscal|Reescribe la regla que limita la deuda: máximo 71% del PIB y meta de 55%. Cada gobierno fija sus metas al comenzar.|
73|Cuenta de control|Lleva una cuenta de cuánto se ha desviado el Gobierno de sus metas.|
74|Corrección obligada|Si el desvío llega a medio punto del PIB, el Gobierno debe presentar un plan de ajuste antes del 31 de marzo.|
75|Si no va a cumplir|Si el Gobierno ve que no cumplirá la meta del año, debe decir cuánto se desvía y por qué.|
76|Rendir cuentas|Cada 31 de marzo el Gobierno informa al Congreso si cumplió la regla fiscal.|
77|Si incumple|El ministro debe explicar el incumplimiento ante el Congreso y decir cómo lo va a corregir.|
78|Que las cuentas cuadren|El presupuesto y los planes de gasto del Gobierno deben decir los mismos números.|
79|Comité que vigila|Ajusta el comité independiente que vigila la regla fiscal: siete miembros, cinco expertos y dos del Congreso.|
80|Deuda con regiones|La Nación pagará en cuotas, desde 2027, lo que le debe al fondo de pensiones de las regiones.|
81|Aporte departamental|Los departamentos aportan 10% de sus ingresos libres para sus pensiones.|
82|Plan contra la evasión|El Gobierno debe hacer un plan contra la evasión y el contrabando.|
83|Comité contra evasión|Crea un comité que asesora a la DIAN, con ministros, Fiscalía, Policía y otros.|
84|Compartir datos|La DIAN podrá pedirles a otras entidades acuerdos para cruzar información.|
85|Contrabando|Cárcel de cuatro a ocho años por meter o sacar mercancía por más de 25 salarios mínimos; de nueve a doce si pasa de 100.|nf
86|Impuestos a cripto|Fija cómo pagan impuestos las criptomonedas al comprar, vender o guardar.|in
87|Ventas desde el exterior|Precisa cuándo paga impuesto quien vende afuera una empresa que tiene bienes en Colombia.|n
88|Facturación electrónica|Pone obligaciones y sanciones a las empresas que prestan el servicio de factura electrónica.|n
89|Pida factura y gane|La DIAN podrá hacer sorteos entre quienes pidan factura electrónica a su nombre. Participar es gratis.|t
90|Factura mal hecha|Facturar sin los requisitos: multa de 5% de lo facturado así, con tope; más si se repite.|inf
91|No facturar|Multa por no facturar: 5% de los ingresos del mes o de lo que gana en promedio su actividad, lo que sea mayor.|inf
92|Acta de la falta|El funcionario puede comprobar en persona o por internet que no se facturó; después no se aceptan otras explicaciones.|inf
93|Cierre del local|La DIAN puede cerrar el local desde tres días por doble contabilidad o ventas ocultas, y treinta por mercancía ilegal.|inf
94|Vender deudas viejas|La DIAN podrá negociar las deudas de impuestos difíciles de cobrar para recibir la plata antes.|n
95|Pleitos por gasolina|Permite arreglar pleitos grandes por impuestos a la importación de combustibles.|n
96|Carrera en la DIAN|El presidente tendría seis meses para cambiar las reglas de empleo en la DIAN.|s
97|Qué casos sigue la DIAN|El director de la DIAN define qué casos se persiguen primero y cuáles se cierran.|n
98|Cuándo hay proceso penal|No pagar lo retenido solo va a lo penal desde 159 UVT, unos $8,3 millones. Por debajo, solo cobro.|in
99|Pagar a plazos|Quien deba impuestos puede pedir hasta doce meses para pagar, dando 10% al comienzo. Hasta junio de 2027.|in
100|Rebaja por mora|Quien se ponga al día antes de junio de 2027 paga 5% anual de intereses y 40% de la sanción.|in
101|No declaró o corrige|Quien no declaró o se equivocó puede arreglarlo con la sanción rebajada a 40%.|in
102|Arreglo con la DIAN|Quien discute con la DIAN puede cerrar el caso pagando el impuesto y 40% de la sanción.|in
103|Arreglo en los jueces|Lo mismo para quien ya demandó a la DIAN.|in
104|No se acumulan|Los alivios no se suman entre ellos ni con los de la emergencia.|in
105|Artículos orgánicos|Dice cuáles artículos son «orgánicos»: necesitan más votos para aprobarse.|
106|Desde cuándo y qué se quita|Dice desde cuándo rige y qué normas se acaban: el impuesto a los plásticos, la compra del exterior sin IVA de menos de US$200 y, desde 2028, la tarifa de IVA de 5%.|t'''
# cómo le toca a cada perfil en los artículos que más pesan
C = {20: dict(e='A usted no se lo descuentan. Pero le sale más caro a su empresa emplear a quien gana más de dos mínimos.', n='Si tiene empleados con más de dos mínimos, pagaría esos aportes otra vez. Con dos a cinco trabajadores a su nombre, sigue exonerado.'),
 21: dict(e='Con hasta dos mínimos no cambia. Con tres mínimos, por ejemplo, el descuento pasa de 4% a 5,5%.', i='Con hasta dos mínimos sigue en 12,5%. De dos a cuatro sube a 13%.', s='Le aplica la misma tabla de los empleados; los regímenes especiales tienen regla propia.'),
 17: dict(s='Si tiene contrato de prestación de servicios, la entidad debe gastar la mitad en 2027.', i='Si su contrato es con una entidad nacional, hay menos plata para renovarlo.'),
 16: dict(s='Es una meta de gasto: no dice qué cargos se van.'), 7: dict(s='No dice cuáles entidades: lo decidiría el presidente por decreto.'),
 48: dict(e='Si gana unos $5,5 millones o más, podría empezar a pagar renta. Por debajo, no.', i='Si le quedan unos $5,5 millones al mes o más, podría empezar a pagar renta.', p='La mayoría de las pensiones está exenta. Mira sobre todo a pensiones muy altas o con otros ingresos.', s='Si gana unos $5,5 millones o más, podría empezar a pagar renta.'),
 50: dict(p='La pensión exenta sigue sin retención.'), 47: dict(i='Aplica si no resta costos de su actividad.'), 25: dict(p='No cambia su mesada; cambia cómo lo respalda el Gobierno con la aseguradora.'),
 38: dict(f='Cuenta si está en el Sisbén como pobre o vulnerable y pide factura electrónica a su nombre.', h='Se reconoce por persona, no por hogar. Hay que pedir factura electrónica.', p='Solo si está clasificado en pobreza o vulnerabilidad.'),
 24: dict(h='Ese fondo paga el subsidio de desempleo. Se va lo que sobre después de cumplir lo obligatorio.', e='Es el fondo que lo ayudaría si queda sin trabajo.'), 23: dict(h='El fondo del desempleo podría usarse en deudas de salud por cinco años.'),
 91: dict(f='Solo si por su actividad está obligado a facturar.'), 90: dict(f='Solo si está obligado a facturar.'), 93: dict(f='Aplica al sitio donde ejerce el oficio.'), 30: dict(f='Si vende cigarrillos o vapeadores, guarde la prueba de dónde los compró.'), 85: dict(f='Desde 25 salarios mínimos de mercancía.'),
 57: dict(n='Si su negocio es una sociedad, es su tarifa. Si está en el régimen simple, tiene otra.')}
out = {}
for l in A.split('\n'):
    n, t, x, p = l.split('|'); assert len(t) <= 27, (n, t, len(t)); out[n] = dict(t=t, l=x, p=p, **({'c': C[int(n)]} if int(n) in C else {}))
assert len(out) == 106 and [int(k) for k in out] == list(range(1, 107)); 
for n, c in C.items(): assert set(c) <= set(out[str(n)]['p']), (n, c.keys(), out[str(n)]['p'])
json.dump(out, open(os.path.join(R, 'museo-rescate', 'articulos.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: sum(k in v['p'] for v in out.values()) for k in 'eipfhnst'}, max(len(v['l']) for v in out.values()))
