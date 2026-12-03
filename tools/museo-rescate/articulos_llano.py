"""Los 152 artículos de la ponencia en lenguaje llano y a qué perfil le tocan → museo-rescate/articulos.json
Leído artículo por artículo del texto propuesto en la ponencia para primer debate del 2-dic-2026 (ley-rescate-data/texto-articulos.json),
con tools/ley-rescate/mapa-radicado-ponencia.json para saber qué quedó igual, qué cambió y qué es nuevo.
La versión del texto radicado (106 artículos) quedó guardada tal cual en museo-rescate/articulos-radicado.json.
Cada fila: n · título corto (≤ 27) · explicación · perfiles directos · y, opcional, qué cambió frente al radicado (≤ 120; sale como «a»).
Perfiles: e empleo con contrato · i independiente · p pensión · f trabajo informal · h busca trabajo o cuida el hogar · n negocio propio · s trabaja con el Estado · t lo siente cualquiera al comprar.
Ojo: los arts. 76 y 137 son idénticos (parágrafos 1 y 2 del art. 903 E.T.), igual que los arts. 84 y 126 (numeral 10 del art. 643 E.T.).
Si el texto vuelve a cambiar en el debate, cambiar aquí la fila y volver a correr."""
import json, os
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = '''1|Para qué es la ley|Dice para qué es la ley: gastar menos, recaudar más y poner en orden las cuentas del Estado. No cobra nada por sí solo.|
2|Frenar gastos|Hacienda puede aplazar o recortar en el presupuesto de 2027 gastos que otras leyes ordenaron, si no tienen el visto bueno del Confis. No toca el gasto que manda la Constitución.||Antes: además podía dejarlos por fuera del presupuesto de 2028 a 2030
3|Plata quieta al Tesoro|Lo que les sobre a los fondos especiales del Gobierno al cierre del año pasa a la caja común. No toca salud ni pensiones.|
4|Revisar leyes que gastan|Crea un programa para revisar qué leyes ordenan gastos viejos o repetidos. Antes de terminar 2027, Hacienda debe llevar al Congreso un proyecto para cambiarlas o quitarlas.|
5|Estudio de gastos|Hacienda y Planeación deberán entregarle al Congreso un estudio de las leyes que obligan a gastar.|
6|Repartir lo que entre|Las partidas atadas a un impuesto se pagan según lo que de verdad se recaude, no según lo presupuestado. No toca el giro a las regiones (SGP). Hacienda debe publicar los ajustes antes de hacerlos.|
7|Fusionar entidades|El presidente tendría seis meses para cerrar, unir o dividir ministerios, superintendencias y agencias sin volver al Congreso.|s
8|Menos pauta oficial|Las entidades nacionales y las de departamentos y municipios solo podrán pagar publicidad para informar trámites, salud, emergencias o lo que mande la ley.|s|Antes: solo aplicaba a las entidades nacionales
9|Plan de austeridad|Cada año habrá un plan de ahorro obligatorio: menos horas extras, vacaciones al día y revisar arriendos, entre otros.|s
10|Tope a las compras|De 2027 a 2030, las compras del Gobierno no podrán crecer más que la inflación.|s
11|Vender lo que no se usa|Las entidades deben listar lo que no usan y pasárselo a CISA para venderlo, solo o en paquetes. Las subastas se publican en internet y quien compre debe probar de dónde sale su plata.|
12|Cómo vender acciones|Pone las reglas para preparar la venta de acciones del Estado: quién la diseña y cómo se calcula el precio.|
13|Venta más rápida|Si la empresa está en bolsa, el Estado puede ofrecer sus acciones al tiempo a los trabajadores y al público, con 30 días para los primeros.|
14|Estudios por vía privada|Los estudios para vender acciones se podrán contratar con reglas privadas, más rápidas.|
15|Promover esas ventas|El Estado puede hacer promoción para que compren los trabajadores y el sector solidario, con 30 días de oferta.|
16|20% menos en nómina|En 2028 el Gobierno debe gastar 20% menos en personal que el año anterior. No incluye a la fuerza pública.|s
17|Mitad de contratistas|En 2027 las entidades nacionales deben gastar en contratos de prestación de servicios la mitad de lo presupuestado en 2026. Desde 2028 ese gasto no puede crecer más que la inflación.|si
18|Fondo de turismo|Reorganiza Fontur, el fondo que paga promoción y obras de turismo, y quién lo administra.|
19|Cambio de nombre|El impuesto que se cobra para el turismo pasa a llamarse «Impuesto al Turismo». Solo cambia el nombre.|
20|Fin de descuentos al SOAT|Se acaban los descuentos en el SOAT pagados con plata pública. Quien ya lo tiene lo conserva hasta que venza su póliza; al renovar, paga la tarifa completa.|t|Nuevo en la ponencia
21|Precio de la gasolina|La CREG fijará el precio al productor de la gasolina corriente y el ACPM según el precio internacional. La diferencia actual se cierra en 18 meses, por partes iguales. Solo en una crisis el Gobierno podrá bajarlo, con plata aprobada.|tn|Nuevo en la ponencia
22|Costos de combustibles|Los demás componentes del precio de los combustibles deben reflejar costos eficientes y no pueden usarse para bajar la gasolina o el ACPM. La mezcla con biocombustibles la acuerdan cuatro ministerios.||Nuevo en la ponencia
23|Empresas quitadas al delito|Las empresas que el Estado recibió por extinción de dominio y no operan, o no se vendieron en dos intentos, se liquidarán con un trámite corto.||Nuevo en la ponencia
24|Bienes quitados al delito|Lo que dejen los bienes quitados por extinción de dominio se reparte: 25% a la Rama Judicial, 25% a la Fiscalía, 10% a la Policía Judicial, 5% a la Defensoría y 35% al Gobierno.||Nuevo en la ponencia
25|Plata para la justicia|Bancos y prestamistas pagan 2% de lo que cobren en juicios ejecutivos, y las empresas grandes una tasa al demandar. CDT, cheques y dividendos sin cobrar por más de cinco años pasan al fondo de la justicia.|n|Nuevo en la ponencia
26|Aportes de la empresa|Las empresas no pagan SENA, ICBF ni salud por quien gana hasta tres mínimos. Por quien gana más, pagan solo sobre lo que pase de tres mínimos: 15% salud, 6% ICBF y 4% SENA. No se le descuenta al empleado.|en|Antes: exentas hasta 2 mínimos; 6% de 2 a 3 y 13,5% desde 3, sobre todo el sueldo
27|Descuento para salud|El descuento de salud sigue en 4% hasta dos mínimos y sube por tramos: 4,5% de dos a tres y hasta 9% de 20 a 25 mínimos. Independientes, de 12,5% a 15,5%. Las empresas no pagan salud hasta dos mínimos y 4% de dos a tres.|eisn|Antes: 5,5% de dos a cuatro mínimos y tope de 8%
28|Medio punto de las cajas|De los cuatro puntos que reciben las cajas de compensación, medio punto pasa a pagar salud.|en|Antes: un punto completo
29|Ahorros de las cajas|Por cinco años, las cajas podrán usar lo que les sobre del fondo de desempleo para pagar deudas de salud.|eh
30|Fondo de desempleo|Lo que haya sobrado a fin de 2026 en el fondo que ayuda a quien queda sin trabajo se va a pagar salud.|eh
31|Reserva para pensiones|El Gobierno podrá respaldar con bonos, y no con plata de una vez, parte de las pensiones que pagan las aseguradoras.|p
32|Quien cambió de fondo|Si se pasó a Colpensiones con la oportunidad de la reforma pensional, sus ahorros siguen en el fondo privado hasta que se pensione. Ahí pasan al fondo público que paga su mesada.|ei
33|Subsidio de las cajas|Desde 2027, la cuota monetaria de las cajas solo la reciben quienes ganan hasta dos mínimos, trabajan al menos 96 horas al mes y suman con su pareja hasta tres mínimos.|e|Nuevo en la ponencia
34|Gastos de las cajas|Desde 2027, las cajas de compensación solo pueden gastar en administración hasta 5% de lo que reciben por aportes.||Nuevo en la ponencia
35|Cómo pagan las cajas|El medio punto para salud se cubre con lo que se ahorre en subsidios y en administración. Si falta, sale de otros gastos de las cajas, sin tocar vivienda, niñez ni el fondo de desempleo.||Nuevo en la ponencia
36|IVA a los licores|Licores y vinos pasan a pagar el IVA general. Ese IVA va completo a los departamentos para salud.|tn
37|Impuesto a licores|Sube el impuesto al trago: $560 por cada grado de alcohol de una botella de 750 ml, más 30% de su precio. Desde 2028 sube cada año con la inflación más cuatro puntos.|tn|Antes: $750 por grado + 35%
38|Qué es tabaco|Incluye vapeadores, tabaco calentado y similares, con o sin nicotina, en el impuesto al cigarrillo.|n
39|Quién paga el de tabaco|Responde quien produce, importa o distribuye, y también la tienda que no pueda explicar de dónde salió el producto.|nf
40|Cómo se calcula|El impuesto al tabaco se calcula por cajetilla o por mililitro, más una parte del precio que certifica el DANE.|n
41|Cigarrillos y vapeo|La cajetilla paga $9.500. El líquido de vapeo, $2.000 por mililitro; el tabaco calentado, $1.843 por gramo, y las bolsitas de nicotina, $3.800 por cada 20. Cada año sube con la inflación más cuatro puntos.|tn|Antes: $7.823 en 2027 y $11.200 desde 2028, más 10% del precio
42|Cerveza: sobre qué cobra|El impuesto a la cerveza y los refajos se cobra sobre el precio de venta al tendero, sin contar envases, y se le suma una parte fija. Lo importado nunca paga menos que el promedio nacional.|n
43|Impuesto a la cerveza|La cerveza paga 48% del precio al tendero; refajos y mezclas, 20%. Además, $40 por cada grado de alcohol en 330 ml. Ocho de esos 48 puntos van a salud.|tn|Antes: $330 por grado de alcohol + 10% del precio
44|A dónde va esa plata|Lo que entre de más por trago y cerveza va a salud. Para medirlo se compara con lo recaudado en 2026, que se ajusta cada año con la inflación más cuatro puntos.|
45|IVA Cero de prueba|Piloto de 12 meses en algunos municipios: a una muestra de personas pobres o vulnerables no les cobran el IVA al comprar, hasta 3 UVT al mes (unos $157.000 de IVA). Arranca a más tardar 18 meses después de la ley.|fhp|Nuevo en la ponencia
46|IVA a las apuestas|Las apuestas, incluidas las de internet, pagan IVA; en internet, sobre lo que queda de las apuestas después de pagar premios. Las loterías no.|tn|Antes: en internet, sobre lo que se depositaba
47|Qué sigue sin IVA|Ya no se rehace la lista de bienes sin IVA. Solo cambian tres puntos: bicicletas, patinetas y motos eléctricas de hasta 500 UVT (unos $26 millones), y bienes que llegan a departamentos de frontera, salvo trago y cerveza.|tn|Antes: nueva lista desde 2028; frutas, verduras, celulares y computadores pagaban 19%
48|IVA en la gasolina|Desde 2027 cobran el IVA de los combustibles los productores, importadores y mayoristas. La estación de gasolina no. En las zonas de frontera todo sigue igual.|n|Antes: desde 2028 la estación también cobraba IVA, sobre su margen
49|Base del IVA a gasolina|Dice sobre qué parte del precio se cobra el IVA a los combustibles: al productor, sobre su ingreso; al mayorista, sumando su margen. El transporte no cuenta.|n
50|IVA de 5%|Quedan con IVA de 5%: el ingreso al productor del ACPM, el alcohol para mezclar con gasolina, buses y camiones eléctricos o híbridos, y algunos equipos de energía solar en zonas sin red (en el resto del país, solo en 2027).|tn|Nuevo en la ponencia
51|Servicios sin IVA|Ya no se rehace la lista de servicios sin IVA. Quedan sin IVA la educación, incluidas las escuelas de conducción, y las boletas de cine y eventos de hasta 4 UVT (unos $209.000). Se suman consultas, vacunas y cirugías de perros y gatos.|t|Antes: nueva lista desde 2028; salían el internet de los hogares y las boletas de cine
52|Alimentos en cero|Ya no se rehace la lista de bienes con IVA de 0%: carne, leche, huevos y los demás siguen. Solo cambian el biocombustible para el ACPM y las compras para consumo en Amazonas, con requisitos nuevos.|t|Antes: nueva lista desde 2028, de la que salían varios productos
53|San Andrés no cambia|La ley no toca el régimen sin IVA de San Andrés, Providencia y Santa Catalina. La DIAN hará una guía para venderles sin IVA.||Nuevo en la ponencia
54|Menos renta exenta|La cuarta parte del sueldo que no paga renta tendría un tope anual de 630 UVT, unos $33 millones; hoy es más alto.|eis
55|Nueva tabla de renta|Se empieza a pagar renta con menos ingresos (desde unos $5,5 millones al mes) y los de ingresos altos llegan antes a la tarifa de 39%.|eisp
56|Dividendos|Las personas que reciben dividendos pagan aparte: nada hasta 300 UVT al año (unos $15,7 millones) y 10% sobre lo que pase. Se retiene al pagarlos.|n|Nuevo en la ponencia
57|Dividendos por aparte|Para la renta de las personas se suman trabajo, capital, otros ingresos y pensiones, sin restar pérdidas de una a otra. Los dividendos van aparte, con su tarifa propia.||Nuevo en la ponencia
58|Tope a los descuentos|Todo lo que se puede restar de la renta (exentas y deducciones) queda en 40% de los ingresos y máximo 1.180 UVT al año, unos $62 millones.|eisp
59|Retención del sueldo|Ajusta lo que le retienen cada mes para renta, con la tabla nueva. Las pensiones exentas siguen sin retención.|eisp
60|Quién declara renta|No declaran renta las personas con ingresos de menos de 1.040 UVT al año (unos $54,5 millones), renta gravable de hasta 720 UVT y patrimonio de hasta 4.500 UVT (unos $236 millones).|eisp|Nuevo en la ponencia
61|Intereses y contabilidad|El alivio por inflación en los intereses queda solo para personas que no llevan contabilidad.|n
62|Premios y loterías|Si gana una lotería, rifa o apuesta, el impuesto del premio sería de 30%.|t
63|Carbono neutro|Quien certifique ser «carbono neutro» no paga el impuesto al carbono. Ese certificado no se puede volver a usar para otro beneficio.|n|Antes: solo podía ahorrarse hasta 25% del impuesto
64|Impuesto al carbono|Sube el impuesto al carbono: 0,97 UVT por tonelada de CO₂ en 2027 y aumenta cada año hasta 1,87 desde 2030. Al galón de gasolina le suma unos $576 en 2027.|tn|Antes: 0,87 UVT en 2027 y 1,59 desde 2029
65|A dónde va el carbono|Una quinta parte de ese impuesto va a sustituir cultivos ilícitos. Además crea el Fondo para la Vida y la Biodiversidad.|
66|Eléctricos particulares|Los carros eléctricos o híbridos livianos de uso particular no tendrán los beneficios de impuestos de la ley de energías renovables (Ley 1715 de 2014).|t|Nuevo en la ponencia
67|Bebidas azucaradas|Desde 2027, gaseosas, jugos y demás pagan según el azúcar añadido: nada con menos de 4 g por 100 ml, $43 de 4 a 9 g y $72 desde 9 g. Las que solo tienen edulcorante no pagan.|tn|Antes: desde 2028; $45 y $76, y pagaban también las que tenían edulcorantes
68|Impuesto al consumo de 10%|Desde 2027, los bienes de la lista del artículo 512-3 del Estatuto Tributario pagan impuesto al consumo de 10%. La ley no repite cuáles son.|t|Nuevo en la ponencia
69|Impuesto al consumo de 18%|Desde 2027, los bienes de la lista del artículo 512-4 del Estatuto Tributario pagan impuesto al consumo de 18%. La ley no repite cuáles son.|t|Nuevo en la ponencia
70|De 8% a 10%|Desde 2027, la tarifa de 8% del impuesto al consumo del artículo 512-7 del Estatuto Tributario pasa a 10%.|t|Nuevo en la ponencia
71|De 16% a 18%|Desde 2027, la tarifa de 16% que fija el artículo 512-20 del Estatuto Tributario pasa a 18%.||Nuevo en la ponencia
72|Alojamiento por apps|Desde 2027, quien reserve alojamiento turístico por una plataforma digital paga 16% si el anfitrión es una persona que no cobra IVA. Lo cobra la plataforma. No aplica a arriendos de vivienda.|tn|Nuevo en la ponencia
73|Impuesto a las remesas|Quien reciba en Colombia plata que le manda una persona desde el exterior paga 3% de lo que le giran. Lo descuenta la casa de cambio o el banco al entregarla.|fhp|Nuevo en la ponencia
74|Restar impuestos pagados|Las empresas pueden restar de su renta los impuestos que pagan por su actividad, salvo el de renta. Y pueden descontar del impuesto la mitad del ICA y la mitad del 4 por mil.|n|Nuevo en la ponencia
75|Renta de empresas|No cambia la tarifa general. De 2027 a 2030, bancos y aseguradoras con renta desde 120.000 UVT pagan 40%, y las demás empresas con renta desde 38.000 UVT (unos $1.990 millones) suman cinco puntos.|n|Antes: bajaba a 33% en 2027 y 31% desde 2028; bancos, 38% y luego 36%
76|Simple de oficio|La DIAN podrá inscribir en el régimen simple a quien debía declarar renta, no lo hizo y cumple los requisitos. Solo cabe un recurso, en diez días. El artículo 137 repite este texto.|in|Nuevo en la ponencia
77|Quién entra al simple|Pueden estar en el régimen simple personas y empresas con ingresos de menos de 130.000 UVT al año (unos $6.800 millones), al día con impuestos y aportes o con un acuerdo de pago.|n|Nuevo en la ponencia
78|Quién no entra al simple|Quedan por fuera del simple las sociedades dueñas de otras y quienes saquen 20% o más de sus ingresos de dividendos, intereses, arriendos sin operar el bien, venta de inmuebles o marcas.|n|Nuevo en la ponencia
79|ICA dentro del simple|El ICA que se paga dentro del simple tendrá tope: 12 por mil en comercio y servicios y 8,4 por mil en industria; en Bogotá, 15 y 18 por mil. Los municipios tienen cuatro años para ajustarse.|n|Nuevo en la ponencia
80|Tarifas del simple|Fija las tarifas del simple, que ya incluyen el ICA. Una tienda pequeña con ingresos de menos de 6.000 UVT al año (unos $314 millones) paga 2%; un profesional, desde 5,9%. Suben con los ingresos.|ni|Nuevo en la ponencia
81|Sin retención en el simple|A quien está en el simple no le pueden hacer retención en la fuente, tampoco de ICA. Si se la hacen, puede exigir la devolución con intereses.|n|Nuevo en la ponencia
82|Salir del simple|Quien deje de cumplir un requisito que no se puede arreglar vuelve al régimen normal; si hubo abuso o no avisó, no puede volver en tres años. Si no declara, la DIAN le calcula el impuesto.|n|Nuevo en la ponencia
83|Plazo para corregir|Si falla un requisito del simple que sí se puede arreglar, hay tres meses para hacerlo. Si no, la DIAN lo saca del régimen.|n|Nuevo en la ponencia
84|Multa: no declarar simple|Quien no presente la declaración anual del simple paga una multa de vez y media el impuesto nacional que debía pagar. El artículo 126 repite esta misma norma.|n|Nuevo en la ponencia
85|Cupo de deuda regional|Para saber cuánto puede endeudarse un municipio se cuentan todas sus entidades.|
86|Cuentas del municipio|Cambia qué cuenta como ingreso y qué como gasto al calcular cuánto puede endeudarse una región.|
87|Límites de deuda|Un municipio o departamento no puede pedir más crédito si los intereses pasan de 60% de su ahorro o la deuda de 140% de sus ingresos, salvo excepciones.|
88|Compromisos a futuro|Para comprometer plata de años siguientes hay que tener al menos 15% del primer año.|
89|Descontar compromisos|Lo que una región ya comprometió de años futuros se resta al calcular cuánto puede endeudarse.|
90|Cambio de alcaldes|Permite dejar contratado el comienzo del siguiente gobierno para que no paren la comida escolar, el aseo, la vigilancia o los servicios sociales. Máximo tres meses y 20% del presupuesto.|
91|Adelantar rentas|Departamentos, distritos y municipios de categoría especial, primera y segunda podrán recibir hoy parte de sus ingresos futuros, hasta 10%, para obras.|
92|Ahorro pensional regional|Las regiones que ya tienen ahorradas sus pensiones podrán usar lo que sobra en obras.|
93|Fondo para vías|Reorganiza el fondo que paga obras de transporte (FIP). Desde 2027 recibe directo la sobretasa al ACPM para mantener las vías nacionales, e Invías lo ejecuta.||Nuevo en la ponencia
94|Grandes inversiones|Crea un régimen para proyectos grandes: renta de 20% si arrancan en 2027 o 2028, de 26% desde 2029, y reglas fijas por 16 años. Minas y petróleo pueden entrar desde la exploración.|n
95|Declarar lo escondido|Quien no haya declarado bienes o haya inventado deudas puede arreglarlo en 2027 pagando 15%.|n
96|Declarar criptomonedas|Lo mismo para criptomonedas no declaradas, pagando 5%. Si bajaron de precio, se paga sobre el valor del día en que se declara.|n
97|Regla fiscal|Reescribe la regla que limita la deuda: máximo 71% del PIB y meta de 55%. Cada gobierno fija sus metas al comenzar.|
98|Cuenta de control|Lleva una cuenta de cuánto se ha desviado el Gobierno de sus metas.|
99|Corrección obligada|Si el desvío llega a medio punto del PIB, el Gobierno debe presentar un plan de ajuste antes del 31 de marzo.|
100|Si no va a cumplir|Si el Gobierno ve que no cumplirá la meta del año, debe decir cuánto se desvía y por qué.|
101|Rendir cuentas|Cada 31 de marzo el Gobierno informa al Congreso si cumplió la regla fiscal.|
102|Si incumple|El ministro debe explicar el incumplimiento ante el Congreso y decir cómo lo va a corregir.|
103|Que las cuentas cuadren|El presupuesto y los planes de gasto del Gobierno deben decir los mismos números.|
104|Comité que vigila|Ajusta el comité independiente que vigila la regla fiscal: siete miembros, cinco expertos que escoge el ministro de Hacienda y dos del Congreso.|
105|Deuda con regiones|La Nación pagará en cuotas, desde 2027, lo que le debe al fondo de pensiones de las regiones, y publicará cada año lo pagado.|
106|Aporte departamental|Los departamentos aportan 10% de sus ingresos libres para sus pensiones.|
107|Cuentas con las EPS|Salud revisará el valor que se pagó por cada afiliado (UPC) de 2021 a 2026. Si faltó plata, la Nación se la reconoce a las EPS y la paga por cuotas hasta 2030.||Nuevo en la ponencia
108|Gastar mejor en salud|En un año el Gobierno debe tener un método para controlar el gasto en salud y, con eso, una política Conpes con metas.||Nuevo en la ponencia
109|Plan contra la evasión|El Gobierno debe hacer un plan contra la evasión y el contrabando.|
110|Comité contra evasión|Crea un comité que asesora a la DIAN, con ministros, Fiscalía, Policía y otros.|
111|Compartir datos|La DIAN podrá pedirles a otras entidades acuerdos para cruzar información.|
112|Contrabando|Cárcel de cuatro a ocho años y multa de 200% a 300% del valor por meter o sacar mercancía de más de 25 salarios mínimos por lugares no autorizados.|nf|Antes: de nueve a doce años si pasaba de 100 mínimos
113|Vender contrabando|Tener, llevar o vender contrabando de más de 25 mínimos da cárcel de tres a seis años; si pasa de 100 mínimos, de seis a diez. No aplica al consumidor que compró con factura.|nf|Nuevo en la ponencia
114|Funcionarios y contrabando|El servidor público que ayude al contrabando paga cárcel de cuatro a ocho años; si la mercancía pasa de 25 mínimos, de nueve a trece, y si pasa de 100, de once a quince.|s|Nuevo en la ponencia
115|Sucursales extranjeras|Las empresas extranjeras con sucursal en Colombia pagan renta por lo que se le atribuya a esa sucursal, y deben llevarle contabilidad separada.||Nuevo en la ponencia
116|Impuestos a cripto|Fija cómo pagan impuestos las criptomonedas al comprar, vender o guardar. Pasarlas entre cuentas propias no cuenta como venta.|in
117|Ventas desde el exterior|Precisa cuándo paga impuesto quien vende afuera una empresa que tiene bienes en Colombia.|n
118|Negocios entre vinculadas|Algunas reglas de ingresos y gastos no se aplican a empresas que negocian con sus vinculadas si prueban que lo hicieron a precios de mercado.||Nuevo en la ponencia
119|Vender tras una fusión|Quien venda sus acciones antes de dos años de una fusión o escisión paga 30% más de renta por esa venta, y nunca menos de 10% de su valor.||Nuevo en la ponencia
120|Lo mismo, otra fusión|La misma regla del artículo 119 para otro tipo de fusiones y escisiones (artículo 319-6 del Estatuto Tributario).||Nuevo en la ponencia
121|IVA a servicios digitales|Si una plataforma extranjera de servicios digitales no se inscribe o no paga el IVA, la DIAN la pone en una lista y el banco o la tarjeta retiene todo el IVA al pagarle.||Nuevo en la ponencia
122|Retención a premios|A los premios de loterías, rifas y apuestas de más de 48 UVT (unos $2,5 millones) se les retiene el impuesto, con la tarifa de 30% del artículo 62.|t|Nuevo en la ponencia
123|La DIAN contrata apoyo|La DIAN podrá contratar a terceros para analizar datos, cobrar, fiscalizar o defenderla, y darles acceso a información reservada. Ellos deben guardarla y responder si la filtran.||Nuevo en la ponencia
124|Facturación electrónica|Pone obligaciones y sanciones a las empresas que prestan el servicio de factura electrónica.|n
125|Pida factura y gane|La DIAN podrá hacer sorteos entre quienes pidan factura electrónica a su nombre. Participar es gratis.|t
126|Multa: simple (repetido)|Repite el artículo 84, palabra por palabra: quien no presente la declaración anual del simple paga una multa de vez y media el impuesto nacional.|n|Nuevo en la ponencia
127|Factura mal hecha|Facturar sin los requisitos: multa de 5% de lo facturado así, con tope; más si se repite.|inf
128|No facturar|Multa por no facturar: 5% de los ingresos del mes o de lo que gana en promedio su actividad, lo que sea mayor.|inf
129|Acta de la falta|El funcionario puede comprobar en persona o por internet que no se facturó; después no se aceptan otras explicaciones.|inf
130|Cierre del local|La DIAN puede cerrar el local tres días por doble contabilidad o ventas ocultas, y treinta por mercancía ilegal. A las apuestas por internet les bloquea la página. Si hay animales, se garantiza su cuidado.|inf
131|Vender deudas viejas|La DIAN podrá negociar las deudas de impuestos difíciles de cobrar para recibir la plata antes.|n
132|Devoluciones con riesgo|La DIAN podrá frenar hasta 90 días las devoluciones de impuestos a contribuyentes o sectores con señales de fraude, aunque den garantía.|n|Nuevo en la ponencia
133|Acuerdos con otros países|Regula cómo una empresa pide que Colombia y otro país se pongan de acuerdo cuando ambos le cobran impuesto por lo mismo. Lo acordado no se puede demandar.||Nuevo en la ponencia
134|4 por mil: quién lo cobra|Los bancos y cooperativas cobran el 4 por mil de las cuentas. Quien mueva plata desde una cuenta en el Banco de la República debe pagarlo por su cuenta.||Nuevo en la ponencia
135|4 por mil y el Emisor|Repite la regla: quien use su cuenta en el Banco de la República para otras operaciones paga él mismo el 4 por mil.||Nuevo en la ponencia
136|4 por mil: cuentas propias|Pasar plata entre cuentas propias, aunque estén en bancos distintos, no paga 4 por mil. Los pensionados con mesada de hasta 41 UVT (unos $2,1 millones) tampoco lo pagan al retirarla.|pt|Nuevo en la ponencia
137|Simple de oficio (repetido)|Repite el artículo 76, palabra por palabra: la DIAN podrá inscribir de oficio en el régimen simple a quien no declaró renta y cumple los requisitos.|in|Nuevo en la ponencia
138|Pleitos por gasolina|Permite arreglar pleitos grandes por impuestos a la importación de combustibles.|n
139|Carrera en la DIAN|El presidente tendría seis meses para cambiar las reglas de empleo en la DIAN.|s
140|Concursos en la DIAN|Cada tres años la DIAN debe abrir concurso para llenar sus cargos de planta.|s|Nuevo en la ponencia
141|Qué casos sigue la DIAN|El director de la DIAN define qué casos se persiguen primero y cuáles se cierran.|n
142|IVA a plazos para pymes|Las micro y pequeñas empresas que venden a crédito pueden pagar el IVA cuando les paguen la factura, con máximo un periodo de espera. Igual deben declararlo a tiempo.|n|Nuevo en la ponencia
143|Retenciones nuevas|El Gobierno podrá crear por decreto retenciones para cobrar más rápido los impuestos de esta ley, de hasta el 100% del impuesto, al vender o importar.|n|Nuevo en la ponencia
144|Cuándo hay proceso penal|No pagar lo retenido solo va a lo penal desde 159 UVT, unos $8,3 millones.|in
145|Pagar a plazos|Quien estaba atrasado con impuestos al 30 de septiembre de 2026 puede pedir hasta doce meses para pagar, dando 10% al comienzo, con interés de 5% anual. Hasta junio de 2027. También con la UGPP.|in
146|Rebaja por mora|Quien se ponga al día hasta el 30 de junio de 2027 paga 5% anual de intereses y solo 5% de la sanción. También vale con la UGPP, salvo los intereses de pensiones.|in|Antes: pagaba 40% de la sanción
147|No declaró o corrige|Quien no declaró o se equivocó puede arreglarlo hasta junio de 2027 con la sanción rebajada a 5%.|in|Antes: sanción rebajada a 40%
148|Arreglo con la DIAN|Quien discute con la DIAN puede cerrar el caso hasta junio de 2027 pagando el impuesto y solo 5% de la sanción.|in|Antes: pagaba 40% de la sanción
149|Arreglo en los jueces|Lo mismo para quien ya demandó a la DIAN: paga el impuesto y 5% de la sanción.|in|Antes: pagaba 40% de la sanción
150|No se acumulan|Los alivios no se suman entre ellos ni con los de la emergencia. También sirven para deudas con la UGPP.|in
151|Artículos orgánicos|Dice cuáles artículos son «orgánicos»: necesitan más votos para aprobarse.|
152|Desde cuándo y qué se quita|Rige desde que se publique. Elimina el impuesto al patrimonio desde 2027, el de los plásticos y la compra del exterior sin IVA de menos de US$200. Desde 2028, algunos bienes salen del IVA de 5%.|tn|Antes: el patrimonio seguía hasta 2030 y toda la tarifa de IVA de 5% se acababa en 2028'''
# cómo le toca a cada perfil en los artículos que más pesan
C = {26: dict(e='A usted no se lo descuentan. Si gana más de tres mínimos, su empresa paga aportes solo sobre lo que pase de tres mínimos.', n='Si su negocio es una sociedad, no paga estos aportes por empleados de hasta tres mínimos. Si es persona natural con dos a cinco trabajadores, también queda exonerado.'),
 27: dict(e='Hasta dos mínimos no cambia. Con tres mínimos, por ejemplo, el descuento pasa de 4% a 4,5%.', i='Hasta dos mínimos sigue en 12,5%. De dos a cuatro sube a 13%.', s='Le aplica la misma tabla de los empleados; los regímenes especiales tienen regla propia.', n='Por empleados de dos a tres mínimos, este artículo dice que la empresa paga 4% de salud; el artículo 26 dice que no paga hasta tres mínimos.'),
 17: dict(s='Si tiene contrato de prestación de servicios con una entidad nacional, esa entidad debe gastar la mitad en 2027.', i='Si su contrato es con una entidad nacional, hay menos plata para renovarlo.'),
 16: dict(s='Es una meta de gasto: no dice qué cargos se van.'), 7: dict(s='No dice cuáles entidades: lo decidiría el presidente por decreto.'),
 33: dict(e='Si gana más de dos mínimos, o si con su pareja suman más de tres, dejaría de recibir la cuota monetaria.'),
 55: dict(e='Si gana unos $5,5 millones o más, podría empezar a pagar renta. Por debajo, no.', i='Si le quedan unos $5,5 millones al mes o más, podría empezar a pagar renta.', p='La mayoría de las pensiones está exenta. Mira sobre todo a pensiones muy altas o con otros ingresos.', s='Si gana unos $5,5 millones o más, podría empezar a pagar renta.'),
 60: dict(e='Si en el año gana menos de unos $54,5 millones (unos $4,5 millones al mes) y no pasa los otros topes, no declara.', i='Cuentan sus ingresos brutos del año, no lo que le queda después de costos.', p='La pensión cuenta dentro de sus ingresos del año.'),
 59: dict(p='La pensión exenta sigue sin retención.'), 54: dict(i='Aplica si no resta costos de su actividad.'), 31: dict(p='No cambia su mesada; cambia cómo lo respalda el Gobierno con la aseguradora.'),
 45: dict(f='Solo si queda en la muestra y vive en un municipio del piloto. Se compra con factura electrónica a su nombre.', h='Es por persona, no por hogar, y solo para quienes queden en la muestra.', p='Solo si está clasificado en pobreza o vulnerabilidad y queda en la muestra.'),
 30: dict(h='Ese fondo paga el subsidio de desempleo. Se va lo que sobre después de cumplir lo obligatorio.', e='Es el fondo que lo ayudaría si queda sin trabajo.'), 29: dict(h='El fondo del desempleo podría usarse en deudas de salud por cinco años.'),
 51: dict(t='Si la boleta de cine, partido o concierto cuesta hasta unos $209.000, no paga IVA.'),
 56: dict(n='Si reparte utilidades de su sociedad, no paga sobre los primeros unos $15,7 millones al año y paga 10% sobre lo demás.'),
 73: dict(h='Si su hogar recibe plata de un familiar en el exterior, de cada $1.000.000 le retienen $30.000.', f='Si vive de lo que le giran desde afuera, le descuentan 3% al recibirlo.'),
 75: dict(n='Si su negocio es una sociedad con ganancias gravables de menos de unos $1.990 millones al año, su tarifa no cambia. Si está en el régimen simple, tiene otra.'),
 80: dict(n='Busque su actividad: tiendas pequeñas, de 2% a 14,8%; comercio, de 1,8% a 6,6%; profesionales, de 5,9% a 16%; comidas y transporte, de 3,4% a 8,2%.', i='Si es profesional independiente y está en el simple, paga de 5,9% a 16% de sus ingresos brutos, según cuánto facture.'),
 136: dict(p='Si su mesada es de hasta unos $2,1 millones y la recibe en su cuenta especial de pensionado, no paga 4 por mil al retirarla.'),
 142: dict(n='Si vende a plazo con factura electrónica a clientes que no son vinculados, puede pagar ese IVA cuando le paguen, con un periodo de espera como máximo.'),
 128: dict(f='Solo si por su actividad está obligado a facturar.'), 127: dict(f='Solo si está obligado a facturar.'), 130: dict(f='Aplica al sitio donde ejerce el oficio.'), 39: dict(f='Si vende cigarrillos o vapeadores, guarde la prueba de dónde los compró.'), 112: dict(f='Desde 25 salarios mínimos de mercancía.')}
out = {}
for l in A.split('\n'):
    n, t, x, p, *a = l.split('|'); assert len(t) <= 27, (n, t, len(t)); assert len(a) <= 1 and all(len(v) <= 120 for v in a), (n, a)
    out[n] = dict(t=t, l=x, p=p, **({'a': a[0]} if a else {}), **({'c': C[int(n)]} if int(n) in C else {}))
assert len(out) == 152 and [int(k) for k in out] == list(range(1, 153))
for n, c in C.items(): assert set(c) <= set(out[str(n)]['p']), (n, c.keys(), out[str(n)]['p'])
json.dump(out, open(os.path.join(R, 'museo-rescate', 'articulos.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: sum(k in v['p'] for v in out.values()) for k in 'eipfhnst'}, max(len(v['l']) for v in out.values()), sum('a' in v for v in out.values()), len(C))
