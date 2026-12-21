const subjects=[
 {name:'Castellano', icon:'✎', hue:'#66c9ff', lang:'es', topic:'Palabras, ortografía y poesía'},
 {name:'Valencià', icon:'☏', hue:'#ffc774', lang:'ca', topic:'Grup nominal, síl·labes i teatre'},
 {name:'Matemáticas', icon:'∑', hue:'#bdacff', lang:'es', topic:'Cálculo, divisibilidad y problemas'},
 {name:'Coneixement del Medi', icon:'◉', hue:'#72e5be', lang:'ca', topic:'Terra, aigua, forces i energia'}
];
const pick=(label,choices,correct)=>({label,choices,correct});
const num=(label,correct,unit)=>({label,correct,unit,kind:'number'});
const questions=[
 ['Marca la intrusa del grupo y explica por qué.',null,[
  pick('La palabra intrusa',['Brújula','Mapa','Plano','Zanahoria'],3),
  pick('¿Por qué?',['Las demás sirven para orientarse.','Las demás son alimentos.','Las demás son animales.'],0)
 ],'Brújula, mapa y plano sirven para orientarse. La zanahoria es un alimento.'],
 ['Separa el grupo nominal.', '«aquellas montañas nevadas»',[
  pick('Determinante',['aquellas','montañas','nevadas'],0),pick('Sustantivo',['nevadas','aquellas','montañas'],2),pick('Adjetivo',['montañas','nevadas','aquellas'],1)
 ],'«Aquellas» determina, «montañas» nombra y «nevadas» describe.'],
 ['Completa con b o v.','El in__ierno trajo una __risa fuerte y apagó la __ela.',[
  pick('in__ierno',['b','v'],1),pick('__risa',['b','v'],0),pick('__ela',['b','v'],1)
 ],'El invierno trajo una brisa fuerte y apagó la vela.'],
 ['Pon tilde donde corresponda.','camion · lapiz · brujula',[
  pick('1.ª palabra',['cámion','camión','camion'],1),pick('2.ª palabra',['lapíz','lapiz','lápiz'],2),pick('3.ª palabra',['brújula','brujúla','brujula'],0)
 ],'Camión es aguda acabada en -n, lápiz es llana acabada en -z y brújula es esdrújula.'],
 ['Lee los versos. ¿Qué dos palabras riman?','«Sube la cometa al cielo / y yo la sigo desde el suelo».',[
  pick('Elige la pareja',['sube y la','cometa y sigo','cielo y suelo'],2)
 ],'Cielo y suelo: coinciden todos los sonidos desde la vocal tónica.'],
 ['Separa «papallona» en síl·labes i tria la síl·laba tònica.',null,[
  pick('Separació',['pa-pal-lo-na','pa-pa-llo-na','pap-a-llo-na'],1),pick('Síl·laba tònica',['pa','llo','na'],1)
 ],'Pa-pa-llo-na: la síl·laba tònica és «llo».'],
 ['Classifica «València» i «ciutat» com a substantius propis o comuns.',null,[
  pick('València',['Propi','Comú'],0),pick('ciutat',['Propi','Comú'],1)
 ],'València és el nom propi d’una ciutat; «ciutat» és un substantiu comú.'],
 ['En «aquells llibres nous», tria l’adjectiu i canvia’l al femení plural.',null,[
  pick('Adjectiu',['llibres','nous','aquells'],1),pick('Femení plural',['noves','nova','nous'],0)
 ],'L’adjectiu és «nous» i el seu femení plural és «noves».'],
 ['Completa amb «perquè» i «però», una vegada cadascun.',null,[
  pick('Volia eixir, ___ plovia.',['perquè','però'],1),pick('Em vaig quedar a casa ___ plovia.',['perquè','però'],0)
 ],'«Però» introduïx un contrast i «perquè» explica la causa.'],
 ['Quin fragment és una acotació?',null,[
  pick('Marca el fragment',['LAIA: Obri la porta!','(Pau obri la porta a poc a poc.)'],1)
 ],'L’acotació indica una acció que no es diu en veu alta.'],
 ['Resuelve respetando el orden de las operaciones.','36 ÷ (3 + 3) + 2³',[
  num('Resultado',14,'')
 ],'Primero el paréntesis y la potencia: 36 ÷ 6 + 8 = 14.'],
 ['En la cima hay −4 °C. La temperatura sube 7 °C.','¿Qué temperatura marca ahora el termómetro?',[
  num('Temperatura',3,'°C')
 ],'−4 + 7 = 3. La temperatura final es 3 °C.'],
 ['Marca todos los números divisibles por 3 y explica cómo lo sabes.',null,[
  {label:'Puedes marcar varios',choices:['124','231','415','507'],correct:[1,3],kind:'multi'},
  pick('¿Qué regla has usado?',['La última cifra es 3.','La suma de las cifras es múltiplo de 3.','Todas las cifras son impares.'],1)
 ],'231 y 507: 2 + 3 + 1 = 6 y 5 + 0 + 7 = 12. Ambas sumas son múltiplos de 3.'],
 ['Dos luces parpadean cada 120 y 180 segundos. Si acaban de coincidir, ¿cuántos segundos tardarán en volver a coincidir por primera vez?',null,[
  num('Tiempo',360,'segundos')
 ],'El primer múltiplo común positivo de 120 y 180 es 360 segundos, es decir, 6 minutos.'],
 ['Tienes 48 lápices y 60 gomas. Quieres hacer el mayor número de lotes iguales sin que sobre nada.', '¿Cuántos lotes y qué va en cada uno?',[
  num('Número de lotes',12,''),num('Lápices por lote',4,''),num('Gomas por lote',5,'')
 ],'El m.c.d. de 48 y 60 es 12: salen 12 lotes de 4 lápices y 5 gomas.'],
 ['Quin moviment de la Terra fa que s’alternen el dia i la nit?',null,[
  pick('Tria el moviment',['Rotació','Translació','Erosió'],0)
 ],'La rotació és el gir de la Terra sobre el seu eix.'],
 ['Un bassal s’asseca al sol. Quin canvi d’estat hi ha?',null,[
  pick('De…',['sòlid','líquid','gas'],1),pick('… a…',['líquid','gas','sòlid'],1),pick('Com s’anomena?',['Condensació','Fusió','Evaporació'],2)
 ],'Passa de líquid a gas: és l’evaporació.'],
 ['Quina força frena un patinet quan deixes d’impulsar-lo en terra pla?',null,[
  pick('Tria la força',['Gravetat','Fregament','Magnetisme'],1)
 ],'El fregament s’oposa al moviment.'],
 ['Marca les fonts renovables i tria’n una altra.',null,[
  {label:'Pots marcar-ne més d’una',choices:['Vent','Carbó','Sol','Petroli'],correct:[0,2],kind:'multi'},
  pick('Una altra font renovable',['Gas natural','Gasolina','Aigua en moviment'],2)
 ],'Vent, sol i aigua en moviment són renovables. També ho és la biomassa.'],
 ['Mira el dibuix del circuit. La bombeta s’encendrà? Explica per què.', 'circuit',[
  pick('S’encendrà?',['Sí','No'],1),
  pick('Per què?',['L’interruptor està obert.','La pila està connectada al revés.','Hi ha massa cable.'],0)
 ],'No. Com que l’interruptor està obert, el circuit no està tancat i no pot circular corrent.']
];
if(typeof module!=='undefined')module.exports={questions,subjects};
