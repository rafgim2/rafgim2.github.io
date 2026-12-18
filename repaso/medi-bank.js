(() => {
const topics={
'sistema-solar':'Sistema solar',
'terra-lluna':'Moviments de la Terra i la Lluna',
'geosfera':'Geosfera i relleu',
'hidrosfera':'Hidrosfera i cicle de l’aigua',
'atmosfera':'Atmosfera',
'volcans':'Volcans i terratrémols',
'roques':'Roques i minerals',
'meteorologia':'Temps atmosfèric i climes',
'canvi-climatic':'Canvi climàtic',
'forces':'Forces i moviment',
'mobilitat':'Moviment i transport sostenible',
'energia':'Formes i fonts d’energia',
'electricitat':'Electricitat, magnetisme i circuits'
};
const rows=[];
const add=(topic, source)=>source.trim().split('\n').forEach(line=>{
const [q,a,b,c,d,e]=line.split('|');
rows.push([topic,q,a,[b,c,d],e]);
});
add('sistema-solar',`
Quin astre és la font principal de llum i calor per a la Terra?|El Sol|La Lluna|Mart|Júpiter|El Sol és una estrela: emet llum i energia pròpies.
Per què veiem Venus brillant si no té llum pròpia?|Perquè reflectix llum del Sol|Perquè emet llum com el Sol|Perquè sempre està encés per un volcà|Perquè rep tota la llum de la Terra|Els planetes es veuen sobretot gràcies a la llum solar que reflectixen.
Si eixim del Sol cap enfora, quin és el primer planeta que trobem?|Mercuri|Venus|La Terra|Mart|Mercuri és el planeta més pròxim al Sol.
Quin planeta se situa entre Venus i Mart?|La Terra|Mercuri|Júpiter|Saturn|L’ordre és Mercuri, Venus, la Terra i Mart.
Quin és el planeta més gran del sistema solar?|Júpiter|Neptú|Saturn|La Terra|Júpiter té el diàmetre més gran de tots els planetes.
A quin planeta ens referim quan parlem del «planeta roig»?|Mart|Venus|Urà|Mercuri|La pols amb òxids de ferro dona a Mart un color rogenc.
Quin planeta destaca pels seus anells més vistosos?|Saturn|Mart|Mercuri|Venus|Altres planetes gegants també tenen anells, però els de Saturn són els més fàcils de veure.
Quin grup està format només per planetes rocosos?|Mercuri, Venus, la Terra i Mart|Júpiter, Saturn, Urà i Neptú|Mercuri, la Terra, Saturn i Urà|Mart, Júpiter, la Lluna i Venus|Els quatre planetes interiors són rocosos i tenen una superfície sòlida.
Quin és el planeta més allunyat del Sol dels huit reconeguts?|Neptú|Urà|Júpiter|Mercuri|Neptú és el huité planeta si els ordenem des del Sol.
On es troba el cinturó principal d’asteroides?|Entre les òrbites de Mart i Júpiter|Entre el Sol i Mercuri|Entre les òrbites de Venus i la Terra|Entre les òrbites d’Urà i Neptú|La majoria dels asteroides que formen el cinturó principal orbiten entre Mart i Júpiter.
En acostar-se al Sol, quin cos pot formar una cua de gas i pols?|Un cometa|Una estrela|Un satèl·lit artificial|Un planeta rocós|Amb la calor del Sol, part del gel del cometa es transforma en gas i allibera pols.
Com classifiquem actualment Plutó?|Com a planeta nan|Com a satèl·lit de Neptú|Com a estrela|Com a cometa|Plutó orbita el Sol però no ha netejat la canvia del seu voltant d’altres cossos; per això és un planeta nan.
Quina relació hi ha entre el sistema solar i la Via Làctia?|El sistema solar forma part de la Via Làctia|La Via Làctia és un planeta del sistema solar|El Sol conté la Via Làctia|Són dos noms del mateix conjunt|La Via Làctia és la galàxia on hi ha el Sol i moltíssimes altres estreles.
Què és una òrbita?|La trajectòria d’un cos al voltant d’un altre|El color amb què veiem un planeta|La llum que emet una estrela|La distància des del Sol fins a la Terra|Una òrbita és un camí, no una llum, una velocitat ni una distància fixa.
`);
add('terra-lluna',`
Quin moviment de la Terra fa que s’alternen el dia i la nit?|La rotació|La translació|L’erosió|L’evaporació|En girar sobre el seu eix, diferents parts de la Terra reben la llum solar.
Quant tarda aproximadament la Terra a completar una rotació respecte al Sol?|24 hores|12 hores|7 dies|365 dies|Una volta respecte al Sol correspon aproximadament a un dia.
On és de nit en una maqueta il·luminada per un focus que representa el Sol?|A la part del globus orientada en sentit contrari al focus|A tota la meitat nord del globus|A la part del globus que mira cap al focus|Exclusivament als pols del globus|La meitat que no rep la llum del focus representa la part nocturna.
Quin moviment fa la Terra quan recorre la seua òrbita al voltant del Sol?|La translació|La rotació|La condensació|La sedimentació|La translació és el moviment de la Terra al voltant del Sol.
Quant dura aproximadament una volta de la Terra al voltant del Sol?|365 dies i unes 6 hores|Un dia|Un mes|Mig any|La translació dura un poc més de 365 dies.
Quines dues coses expliquen juntes les estacions de l’any?|La inclinació de l’eix terrestre i la translació|La rotació i les fases de la Lluna|La distància a la Lluna i les marees|Els núvols i el vent|En l’òrbita, la inclinació terrestre canvia com incidix la llum en cada hemisferi.
Quan és estiu a València, quina estació és en general a l’Argentina?|Hivern|Estiu|Primavera|Tardor|València i l’Argentina estan en hemisferis oposats i tenen estacions contràries.
Quan arriba l’estiu a l’hemisferi nord, què sol passar amb les hores de llum respecte a l’hivern?|N’hi ha més|N’hi ha menys|No n’hi ha gens|Són exactament les mateixes|A l’estiu el Sol recorre un arc més llarg sobre l’horitzó i els dies solen ser més llargs.
Quina és la millor explicació de les fases de la Lluna?|Des de la Terra veiem diferents parts de la meitat il·luminada|L’ombra de la Terra tapa cada nit més superfície lunar|La Lluna encén i apaga la seua llum|La Lluna canvia de forma realment|Les fases depenen de la posició relativa del Sol, la Terra i la Lluna, no de l’ombra terrestre habitual.
Què veiem en lluna plena?|La cara visible de la Lluna il·luminada quasi del tot|La Lluna tapant completament el Sol|Només una franja molt fina de Lluna|La cara visible completament fosca|En esta fase veiem quasi tota la meitat lunar que il·lumina el Sol.
Quin cos queda entre la Terra i el Sol en un eclipsi solar?|La Lluna|Mart|Júpiter|Venus|Quan la Lluna s’alinea entre el Sol i la Terra, pot ocultar-nos el Sol.
Quin cos projecta la seua ombra sobre la Lluna en un eclipsi lunar?|La Terra|Mercuri|El Sol|Saturn|En un eclipsi lunar, la Lluna passa per l’ombra de la Terra.
Quin és el satèl·lit natural de la Terra?|La Lluna|El Sol|Mart|La Via Làctia|Un satèl·lit natural és un astre que orbita un planeta; la Lluna orbita la Terra.
Per què cada quatre anys solem afegir un dia al febrer?|Per compensar la fracció de dia que sobra de cada any|Perquè la rotació s’atura un dia|Perquè la Lluna té sempre 29 fases|Per igualar els mesos d’estiu i els d’hivern|Quatre anys acumulen aproximadament un dia més que 4 × 365 dies.
`.replace('la canvia del seu voltant','la zona de la seua òrbita'));
add('geosfera',`
Quina és la capa sòlida més externa de la Terra?|L’escorça|El mantell|El nucli extern|El nucli intern|L’escorça és la part més superficial i prima de la geosfera.
Quina capa es troba entre l’escorça i el nucli?|El mantell|L’atmosfera|La hidrosfera|La troposfera|El mantell ocupa una gran part de l’interior terrestre entre el nucli i l’escorça.
Quina part de la Terra comprén l’escorça, el mantell i el nucli?|La geosfera|La hidrosfera|L’atmosfera|La biosfera|La geosfera inclou les capes rocoses i metàl·liques de la Terra.
Quina capa està al centre de la Terra?|El nucli|El mantell|L’escorça|L’atmosfera|El nucli és la part més profunda de la geosfera.
En una maqueta amb ou dur, quina part pot representar l’escorça terrestre?|La closca|El rovell|La clara|L’aire al voltant|Com l’escorça, la closca forma la pell exterior i és prima respecte a tot l’ou.
Què podem trobar al fons d’un gran oceà, davall de l’aigua?|Escorça oceànica|La troposfera|El nucli intern descobert|Només aigua fins al centre|L’escorça també forma el fons dels oceans.
Com s’anomena el conjunt de formes de la superfície terrestre?|Relleu|Meteorologia|Evaporació|Humitat|Muntanyes, planes, valls i altres formes componenen el relleu.
Quina forma del relleu és plana i està a una altura major que les terres del voltant?|Un altiplà|Una platja|Una vall|Una illa|Un altiplà combina una superfície relativament plana amb una altitud elevada.
Després de pluges fortes, un rierol arrossega terra d’un pendent. Quin procés causa la pèrdua de terra?|Erosió|Condensació|Cristal·lització|Rotació|El moviment de l’aigua desgasta el terreny i n’arrossega materials.
Què passa quan un riu perd força i deixa arena al llit?|Sedimentació|Evaporació|Ebullició|Vulcanisme|Quan el corrent fluïx més lentament, deixa part de les partícules que transportava.
Quin exemple mostra meteorització sense transport de materials?|Una roca es fragmenta on està per gel repetit|Un riu arrossega arena fins a la mar|El vent mou pols a quilòmetres de distància|Una riuada porta pedres vall avall|La meteorització altera la roca al mateix lloc; el transport és un procés diferent.
Per què es pot formar una vall estreta per on passa un riu durant molt de temps?|Perquè el riu excava a poc a poc el terreny|Perquè el nucli es refreda en eixe lloc cada nit|Perquè els núvols alts compacten la muntanya|Perquè l’aigua no pot canviar mai el relleu|L’erosió fluvial desgasta el llit i pot aprofundir una vall.
De què estan fetes les plaques tectòniques, a grans trets?|De fragments de la capa rígida externa terrestre|De masses d’aire fred|De gel que flota sobre l’oceà|D’aigua que s’acumula dins dels volcans|La litosfera és la capa rígida externa i està fragmentada en plaques que es mouen lentament.
Què pot passar en xocar dues plaques continentals durant milions d’anys?|Que es forme una serralada|Que desaparega l’atmosfera|Que es formen les fases lunars|Que el dia dure un any|La compressió plega i eleva roques, i pot formar grans cadenes muntanyoses.
`.replace('componenen','componen'));
add('hidrosfera',`
Què comprén la hidrosfera?|Tota l’aigua de la Terra en els seus diferents estats|Només el gel dels pols|Únicament l’aigua de consum|Només l’aigua dels mars|La hidrosfera inclou oceans, rius, gel, aigües subterrànies i aigua atmosfèrica.
On es concentra la major part de l’aigua del planeta?|Als oceans|Als rius|Als llacs|Als núvols|Els oceans concentren la gran majoria de l’aigua terrestre, que és salada.
On s’emmagatzema gran part de l’aigua dolça de la Terra?|A les glaceres i les capes de gel|Als oceans|Només als rius|Únicament als núvols|Una part molt gran de l’aigua dolça es troba congelada.
Un bassal desapareix en un dia assolellat. Quin procés principal ho explica?|Evaporació|Condensació|Congelació|Precipitació|Part de l’aigua líquida passa a vapor i es mescla amb l’aire.
Per què apareixen gotetes per fora d’un got amb aigua molt freda?|El vapor d’aigua de l’aire es condensa sobre el got|L’aigua de dins travessa el vidre sòlid|El vidre fabrica aigua|L’aire es convertix en gel de manera permanent|El vapor d’aigua es refreda en tocar el got i passa a estat líquid.
Com s’anomena la caiguda d’aigua des dels núvols en forma de pluja, neu o pedra?|Precipitació|Infiltració|Fusió|Evaporació|La precipitació retorna l’aigua dels núvols a la superfície.
Què ocorre si part de l’aigua de pluja penetra en el sòl?|Infiltració|Evaporació instantània|Erosió eòlica|Condensació|L’aigua pot baixar pels porus del sòl i alimentar reserves subterrànies.
Què és l’escorrentia superficial després d’una pluja forta?|L’aigua que corre per damunt del terreny|El vapor d’aigua que forma núvols|L’aigua que es congela en una glacera|El gel que s’enfonsa a gran profunditat|Part de la pluja circula sobre el sòl i acaba en barrancs, rierols o rius.
Què és un aqüífer?|Una formació subterrània on es guarda i circula aigua|Un núvol que porta pedra|Un llac sempre salat i superficial|Un corrent d’aire a gran altura|Les roques o sediments permeables poden emmagatzemar i transmetre aigua.
Quin canvi d’estat té lloc quan es fon la neu?|De sòlid a líquid|De líquid a sòlid|De gas a líquid|De líquid a gas|En la fusió, la neu sòlida es convertix en aigua líquida.
Què impulsa principalment l’evaporació dels oceans en el cicle de l’aigua?|L’energia del Sol|El moviment de les plaques|El gel dels rius|Els terratrémols|El Sol escalfa l’aigua i facilita que passe a vapor.
Quin recorregut és coherent amb el cicle de l’aigua?|Evaporació, condensació i precipitació|Precipitació, congelació i rotació terrestre|Condensació, erupció i translació|Fusió, fotosíntesi i ebullició del mar sencer|L’aigua s’evapora, el vapor es refreda i es condensa, i part torna com a precipitació.
Per què, en general, no podem beure directament l’aigua de mar?|Perquè conté moltes sals dissoltes|Perquè és sempre massa freda|Perquè no conté aigua líquida|Perquè la llum del Sol la convertix en gel|La gran quantitat de sal la fa inadequada per al consum sense tractament.
Què es pot fer a casa per estalviar aigua potable?|Tancar l’aixeta mentre ens raspallem les dents|Deixar una aixeta oberta tota la nit|Fer servir aigua potable per a netejar el carrer cada hora|Obrir el màxim d’aixetes encara que no ens calguen|No deixar córrer l’aigua quan no la usem reduïx el consum.
`);
add('atmosfera',`
Què és l’atmosfera terrestre?|L’embolcall de gasos que envolta la Terra|La capa de roca del fons oceànic|El conjunt de tots els rius|La trajectòria de la Terra al voltant del Sol|L’atmosfera és la capa gasosa que envolta el planeta.
Quin gas és més abundant en l’aire sec?|El nitrogen|L’oxigen|El diòxid de carboni|L’heli|El nitrogen forma aproximadament el 78% de l’aire sec.
Quin gas de l’aire utilitzem per a la respiració?|L’oxigen|L’argó|L’heli|El metà|El nostre cos necessita oxigen per a obtindre energia dels nutrients.
En quina capa de l’atmosfera es produïx la major part del temps atmosfèric?|En la troposfera|En el nucli extern|En la geosfera|En la capa més externa de l’atmosfera|La troposfera és la capa atmosfèrica que toca la superfície: allí es formen la majoria dels núvols i les tempestes.
En quina capa se situa la major part de l’ozó atmosfèric?|En l’estratosfera|En el mantell|En el nucli|En la hidrosfera|La capa d’ozó es troba principalment en l’estratosfera.
Per a què és important la capa d’ozó?|Perquè absorbeix gran part de la radiació ultraviolada perjudicial|Perquè produïx el gel dels pols|Perquè provoca la rotació de la Terra|Perquè convertix tota la pluja en neu|L’ozó estratosfèric filtra una part important de la radiació UV solar.
Què passa habitualment amb la pressió atmosfèrica en pujar a una muntanya molt alta?|Disminuïx|Augmenta sempre|Es manté idèntica a la del nivell de la mar|Desapareix just a 100 metres|Com més amunt estem, menys aire hi ha per damunt nostre i menor és la pressió.
Quin component de l’aire varia molt i explica la humitat?|El vapor d’aigua|El nitrogen|L’argó|L’heli|La humitat depén de la quantitat de vapor d’aigua present en l’aire.
Un globus meteorològic puja per l’aire. A través de quina part de la Terra se sol enlairar?|L’atmosfera|El mantell|La hidrosfera subterrània|La capa de magma|El globus es mou per l’embolcall gasós que recobrix el planeta.
Quin efecte té l’atmosfera sobre molts cossos rocosos menuts que arriben de l’espai?|Fa que molts s’escalfen i es desintegren abans d’arribar a terra|Els transforma sempre en planetes|Els atura tots sense excepció|Fa que tots arriben intactes a la superfície|En travessar l’atmosfera, molts cossos menuts s’escalfen i es desintegren.
Per què és útil l’efecte d’hivernacle natural?|Perquè manté el planeta prou càlid per a la vida com la coneixem|Perquè impedix que la llum del Sol arribe al terra|Perquè fa que ploga cada dia|Perquè elimina la necessitat d’oxigen|Alguns gasos retenen part de la calor. El problema és l’excés per l’augment de certs gasos.
Què és el vent?|Aire en moviment|Aigua en estat gasós sense aire|Llum solar reflectida|Partícules de roca sòlida només|El vent és el desplaçament de masses d’aire.
`);
add('volcans',`
Com s’anomena la roca fosa quan encara està a l’interior de la Terra?|Magma|Lava|Granit|Cendra|Es diu magma dins de la Terra i lava quan arriba a la superfície.
Quin nom rep el magma que ix a la superfície durant una erupció?|Lava|Nucli|Humus|Aqüífer|La lava fluïx o s’acumula a l’exterior i pot refredar-se fins a solidificar-se.
Com s’anomena l’obertura de la part alta d’un volcà per on poden eixir materials?|Cràter|Aqüífer|Capa d’ozó|Plaça tectònica|El cràter és una obertura o depressió que sol estar a l’eixida de la xemeneia.
Què és la xemeneia d’un volcà en un dibuix de secció?|El conducte pel qual pugen el magma i els gasos|La muntanya sencera vista des de fora|El vent que aparta la cendra|L’oceà davall del volcà|La xemeneia comunica zones profundes amb una obertura de la superfície.
Què es pot expulsar en una erupció a més de lava?|Gasos i cendres|Només gotes de pluja neta|Només fragments de gel|Únicament aire fred|Els volcans poden expulsar gasos, cendres i fragments de roca.
De què està feta sobretot la cendra volcànica?|De fragments molt menuts de roca, minerals i vidre volcànic|De fusta cremada exclusivament|De gotes de mar salada|De grans de sucre congelats|La cendra volcànica no és com la cendra d’un paper cremat: és material volcànic fragmentat.
Què pot formar-se quan es refreda i solidifica la lava?|Una roca volcànica|Un núvol permanent|Un gas noble|Una capa d’ozó|En perdre calor, la lava passa a roca sòlida; per exemple, pot formar basalt.
Com pot créixer el con d’un volcà després de moltes erupcions?|En acumular-se successives capes de materials volcànics|En acumular-se només núvols|Perquè el cràter gira sobre si mateix|Perquè la roca es transforma tota en vapor|Les colades i els materials expulsats poden acumular-se al voltant de l’obertura.
Amb quin aparell es registren les vibracions d’un terratrémol?|Amb un sismògraf|Amb un higròmetre|Amb un pluviòmetre|Amb un termòmetre|El sismògraf detecta i registra les ones produïdes pel moviment del sòl.
Per què es produïxen molts terratrémols prop dels límits de les plaques?|Perquè allí es pot alliberar de sobte l’energia acumulada a les roques|Perquè el Sol escalfa sempre més eixes zones|Perquè és on canvien les fases de la Lluna|Perquè la pluja dissol el nucli terrestre|El moviment de plaques pot acumular tensió, que s’allibera bruscament quan es mou una falla.
Què representa l’epicentre en un mapa d’un terratrémol?|El punt de la superfície situat damunt del focus|El lloc més profund de tots els oceans|La capa que absorbix llum ultraviolada|El conjunt de núvols damunt d’un volcà|El focus és on comença el terratrémol dins de la Terra; l’epicentre se situa damunt d’ell.
Què pot provocar un moviment brusc del fons marí en un terratrémol submarí fort?|Un tsunami|Una lluna plena|Una sequera mundial instantània|Un equinocci|El desplaçament del fons pot moure una gran massa d’aigua i generar ones d’un tsunami.
Per què es vigilen els moviments del sòl, els gasos i les vibracions al voltant d’un volcà?|Per detectar canvis que poden indicar activitat|Per canviar l’òrbita terrestre|Per mesurar la salinitat del nucli|Per evitar que existisquen roques volcàniques|Vigilar diversos indicis ajuda a valorar l’activitat volcànica, però no dona certesa absoluta.
`.replace('Plaça tectònica','Placa tectònica'));
add('roques',`
Quina afirmació distingeix millor una roca d’un mineral?|Una roca pot contindre un o diversos minerals|Un mineral és sempre una mescla de moltes roques|Totes les roques i els minerals són líquids|Totes les roques formen un sol mineral|El granit, per exemple, és una roca que sol contindre quars, feldespats i mica.
Quina propietat d’un mineral comproves quan intentes ratllar-lo amb un altre material?|La duresa|La temperatura|La precipitació|L’altitud|La duresa és la resistència d’un mineral a ser ratllat.
Quin és el mineral més dur de l’escala de Mohs?|El diamant|El talc|El guix|La calcita|El diamant té una duresa de 10, el valor més alt de l’escala.
Quin mineral de l’escala de Mohs és el més tou?|El talc|El diamant|El quars|La calcita|El talc té una duresa d’1, la més baixa de l’escala.
Què descriu la brillantor d’un mineral?|Com reflectix la llum la seua superfície|La velocitat a què es mou|La quantitat de pluja que rep|El seu punt exacte dins del planeta|La superfície pot mostrar, per exemple, una brillantor metàl·lica o vítria.
Quin tipus de roca es forma quan solidifica el material rocós fos?|Ígnia o magmàtica|Sedimentària per compactació de sediments|Metamòrfica per pressió sense fusió|Sempre calcària|Tant la lava com el magma poden originar roques ígnies quan es refreden.
Quina d’estes roques és d’origen volcànic?|El basalt|El marbre|L’arenisca|La pissarra|El basalt es forma habitualment quan la lava es refreda i solidifica.
Com es pot formar una roca sedimentària com l’arenisca?|Per compactació i cimentació de grans d’arena|Per fusió completa del nucli terrestre|Per evaporació de l’oxigen de l’aire|Per cristal·lització ràpida de lava al cràter|Els sediments s’acumulen i es poden unir fins a convertir-se en roca sòlida.
En quina família de roques és més habitual trobar fòssils ben conservats?|Sedimentàries|Volcàniques|Ígnies plutòniques|Metamòrfiques de grau molt alt|L’acumulació de sediments pot soterrar i conservar restes o empremtes d’éssers vius.
Com es forma una roca metamòrfica?|Quan una roca anterior canvia per calor o pressió sense arribar a fondre’s|Quan l’aigua de la mar es transforma en oxigen|Quan un cometa entra a l’atmosfera|Només quan la lava ix a la superfície|El metamorfisme transforma una roca que continua, en general, en estat sòlid.
Quina roca metamòrfica es pot formar a partir de la calcària?|El marbre|El basalt|L’arenisca|El granit|La calor i la pressió poden transformar la calcària en marbre.
Quina és una diferència habitual entre el granit i el basalt?|El granit sol tindre cristalls visibles més grans|Els dos es formen sempre a la superfície|El basalt sol contindre fòssils de peixos|El granit no conté minerals|El granit es refreda lentament a l’interior, cosa que dona més temps perquè cresquen els cristalls.
Què explica el cicle de les roques?|Que unes roques es poden transformar en altres amb el temps|Que les roques desapareixen totes cada any|Que tots els minerals són exactament iguals|Que les roques només es formen als oceans|La meteorització, l’erosió, la pressió, la calor i el refredament poden transformar els materials rocosos.
Quin grup està format només per minerals?|Quars, calcita i mica|Granit, basalt i marbre|Aigua, vent i sorra|Arenisca, granit i pissarra|Quars, calcita i mica es classifiquen com a minerals; granit, basalt i marbre són roques.
`);
add('meteorologia',`
Quina frase descriu el temps atmosfèric, i no el clima?|Hui plou i fa 14 °C a Aldaia|En esta comarca els estius solen ser calorosos|Al desert les pluges són habitualment escasses|Els hiverns solen ser freds a alta muntanya|El temps descriu què passa en un lloc i un moment concrets.
Quines dades convé estudiar per conéixer el clima d’un lloc?|Observacions meteorològiques de molts anys|Només la temperatura d’ahir de vesprada|Una foto dels núvols de hui|Només la pluja d’una tempestat|El clima resumeix els patrons que s’observen durant períodes llargs.
Quin aparell mesura la quantitat de pluja que ha caigut?|El pluviòmetre|El termòmetre|El baròmetre|L’anemòmetre|El pluviòmetre permet mesurar la precipitació, habitualment en mil·límetres.
Quin aparell faries servir per mesurar la velocitat del vent?|L’anemòmetre|El penell|El termòmetre|El pluviòmetre|L’anemòmetre mesura la velocitat, mentre que el penell indica la direcció.
Què indica un penell?|La direcció d’on ve el vent|La quantitat de pluja|El nivell del riu|La temperatura del sòl|El penell gira amb el vent i permet saber de quina direcció bufa.
Quin instrument indica la pressió atmosfèrica?|El baròmetre|El pluviòmetre|L’higròmetre|La brúixola|El baròmetre mesura la pressió de l’aire.
Quin aparell mesura la humitat de l’aire?|L’higròmetre|L’anemòmetre|El pluviòmetre|El sismògraf|L’higròmetre indica la humitat relativa de l’aire.
Quina variable mesura un termòmetre?|La temperatura|La pressió|La direcció del vent|La humitat relativa|La temperatura de l’aire s’expressa sovint en graus Celsius.
En un climograma escolar, què solen representar les barres?|Les precipitacions de cada mes|Les fases lunars|Les velocitats del vent diàries|El nombre de muntanyes properes|Normalment les barres mostren la pluja mensual i una línia representa la temperatura mitjana.
En un climograma, quin mes sol tindre més precipitació?|El de la barra de precipitació més alta|El que té la línia de temperatura més alta|Necessàriament el mes de juliol|El que té el nom més llarg|Compara l’altura de les barres segons l’escala de precipitació.
Quin tret és característic del clima mediterrani?|Estius generalment secs i calorosos|Nevades totes les setmanes de l’any|Pluges constants i la mateixa temperatura tot l’any|Absència total de pluja durant tot l’any|Al clima mediterrani, els estius solen ser secs i la pluja és irregular.
Per què solen ser més fresques les zones altes d’una muntanya que les baixes pròximes?|Perquè la temperatura de l’aire sol disminuir amb l’altitud|Perquè estan molt més lluny del Sol|Perquè tots els cims reben pluja permanent|Perquè la Lluna els fa ombra cada vesprada|L’altitud influïx en la temperatura i ajuda a explicar el clima de muntanya.
Què sol fer la mar amb les temperatures de moltes zones costaneres?|Moderar els contrastos de temperatura|Eliminar tot el vent|Fer que no ploga mai|Provocar gelades totes les nits|L’aigua de la mar s’escalfa i es refreda més lentament que la terra.
Un pronòstic indica un 80% de probabilitat de pluja per a demà. Què ens permet dir?|Que ploure és bastant probable, però no segur|Que plourà exactament 80 minuts|Que cauran necessàriament 80 mil·límetres|Que ja ha plogut en el 80% de les hores de hui|Una probabilitat expressa fins a quin punt és probable un succés, no la seua duració ni intensitat.
`);
add('canvi-climatic',`
Quina afirmació descriu el canvi climàtic actual, i no un canvi puntual de temps?|Les temperatures mitjanes globals han augmentat durant dècades|Esta vesprada plou al pati|Ahir es va formar un núvol sobre el poble|Hui fa més vent que ahir a l’escola|El canvi climàtic implica variacions persistents que s’observen a llarg termini.
Quin gas augmenta quan es cremen carbó, petroli o gas natural?|El diòxid de carboni|L’heli|El neó|L’argó|La combustió de combustibles fòssils allibera CO₂ a l’atmosfera.
Què passa si augmenta molt la concentració de gasos d’efecte d’hivernacle?|El planeta reté més calor i augmenta la temperatura mitjana|La Terra deixa de girar|Els rius es tornen tots salats a l’instant|El Sol emet menys llum automàticament|L’augment d’eixos gasos intensifica l’efecte d’hivernacle natural.
Quina opció és una font d’energia renovable?|El vent|El carbó|El petroli|El gas natural|El vent es renova de manera natural i permet generar electricitat amb aerogeneradors.
Quin canvi pot reduir les emissions en un trajecte curt a l’escola?|Caminar o anar amb bicicleta si és segur|Anar sempre en cotxe encara que siga un trajecte curt|Deixar un motor de gasolina encés en arribar|Fer diverses voltes innecessàries amb cotxe|Els desplaçaments a peu o amb bicicleta no necessiten cremar carburant durant el recorregut.
Quina actuació ajuda a reduir el consum d’energia a l’aula?|Apagar els llums que no calen|Mantindre els llums encesos quan no hi ha ningú|Posar la calefacció amb les finestres obertes|Deixar tots els aparells encesos el cap de setmana|Evitar el consum innecessari reduïx l’electricitat que cal produir.
Per què conservar boscos ajuda a mitigar el canvi climàtic?|Perquè els arbres absorbeixen CO₂ i emmagatzemen carboni|Perquè els arbres canvien les fases lunars|Perquè les fulles no necessiten aigua|Perquè els boscos impedixen tots els fenòmens extrems|Les plantes capturen CO₂ en la fotosíntesi i n’emmagatzemen part en la seua matèria.
Quin canvi fa pujar directament el nivell de la mar?|La fusió de gel acumulat sobre terra ferma|L’augment de la llum de la Lluna|El vent que mou núvols sense pluja|El moviment diari de les ombres|Quan es fon gel continental, part de l’aigua arriba a la mar i n’augmenta el volum.
Quin altre procés contribuïx a la pujada del nivell de la mar, a banda de la pèrdua de gel continental?|L’aigua oceànica ocupa més volum quan s’escalfa|El Sol ix cada dia per l’est|La sal de la mar desapareix en hivern|Les fases lunars canvien la quantitat total d’aigua del planeta|L’aigua, en el rang de temperatures habitual dels oceans, s’expandix quan s’escalfa.
Quin exemple és una mesura d’adaptació a les onades de calor?|Crear zones d’ombra als patis|Cremar més petroli|Apagar llums quan no calen|Substituir electricitat de carbó per energia solar|L’ombra ajuda a protegir les persones de calor que ja podem patir; altres opcions poden reduir la causa, no protegir directament.
Quin exemple és principalment una mesura de mitigació climàtica?|Reduir l’ús de combustibles fòssils|Preparar refugis climàtics per a l’estiu|Augmentar les zones d’ombra per a jugar|Preparar avisos per onades de calor|Mitigar és reduir les causes del canvi climàtic; adaptar-se és protegir-se davant dels seus efectes.
Si en un poble fa un dia molt fred, què podem concloure sobre l’escalfament global?|Un sol dia no permet confirmar ni refutar una tendència global|Que l’escalfament global ha acabat|Que tot el planeta està refredant-se|Que el clima no es pot estudiar|El temps local varia dia a dia; per estudiar l’escalfament calen sèries llargues de molts llocs.
Quin exemple mostra un possible efecte del canvi climàtic?|Onades de calor més freqüents o intenses en algunes regions|El canvi de dia a nit cada 24 hores|La formació de cràters en la Lluna|L’existència de les estacions de l’any per primera vegada|L’escalfament augmenta el risc o la intensitat d’alguns extrems de calor, encara que cada lloc és diferent.
`);

add('forces',`
Què pot fer una força sobre un objecte?|Canviar-ne el moviment o deformar-lo|Fer que deixe d’ocupar espai|Canviar el temps que dura el dia|Convertir-lo obligatòriament en líquid|Empényer o estirar pot accelerar, frenar, desviar o deformar l’objecte.
Quina força fa que una pilota caiga quan la deixem anar?|La gravetat|La força magnètica|La resistència elèctrica|La força muscular|La Terra atrau la pilota cap avall per la gravetat.
Quina força ajuda a frenar un patinet quan actuen les pastilles sobre la roda?|El fregament|El magnetisme de la Lluna|L’empenta de l’aigua|La força d’un imant distant|El fregament entre la pastilla i la roda s’oposa al gir.
Què mostren dues forces iguals que estiren una caixa en sentits contraris?|Que la força resultant d’eixes dues forces és zero|Que la força resultant es duplica cap a la dreta|Que la caixa ha de pujar|Que la força resultant gira cap a dalt|Dues forces iguals en la mateixa direcció i en sentits contraris es compensen.
Què passa en estirar una goma i deixar-la anar si recupera la forma inicial?|Ha patit una deformació elàstica|Ha patit una deformació permanent|No ha rebut cap força|S’ha produït un canvi d’estat|Una deformació elàstica es desfà quan deixa d’actuar la força que l’ha causat.
Quina acció mostra una deformació permanent?|Aixafar plastilina i que es quede plana|Estirar una goma que recupera la forma|Fer rodar una pilota pel pati|Encendre un llum|La plastilina no recupera per si sola la forma original després de retirar la força.
Què passa amb la direcció d’una pilota si la colpeges lateralment mentre roda?|Pot canviar encara que no es pare|No pot canviar mai|Només pot canviar si augmenta molt la massa|Es torna sempre perpendicular al terra|Una força lateral pot desviar la trajectòria d’un cos en moviment.
Quina és una força que pot actuar sense contacte directe?|L’atracció d’un imant sobre un clip de ferro|El fregament d’una sabata amb el terra|L’empenta d’una mà sobre una porta|La força d’un martell quan colpeja un clau|El magnetisme actua a distància, encara que disminuïx quan augmenta la separació.
Quin aparell permet mesurar una força?|El dinamòmetre|El cronòmetre|L’higròmetre|El velocímetre|El dinamòmetre indica forces, habitualment en newtons.
Si una ciclista recorre 30 metres en 10 segons, quina és la seua velocitat mitjana?|3 m/s|0,3 m/s|20 m/s|300 m/s|La velocitat mitjana és la distància dividida pel temps: 30 ÷ 10 = 3 m/s.
`);
add('mobilitat',`
Per què una bicicleta roda millor sobre asfalt llis que sobre arena solta?|Perquè l’arena oferix més resistència al rodament|Perquè sobre l’asfalt no existix la gravetat|Perquè el cautxú deixa de pesar en l’asfalt|Perquè l’aire desapareix damunt de l’asfalt|Les rodes s’enfonsen i mouen grans en l’arena, cosa que dificulta avançar.
Per a què servixen els dibuixos dels pneumàtics de la bicicleta quan el carrer està banyat?|Per ajudar a mantindre l’adherència i evacuar aigua|Per comprovar la direcció del vent|Per fer desaparèixer tot el fregament|Per augmentar la massa de la bicicleta cada volta|L’adherència entre la roda i el terra facilita frenar o girar sense relliscar.
Quina decisió reduïx el nombre de cotxes en un trajecte que fan moltes persones?|Utilitzar un autobús amb bona ocupació|Agafar un cotxe per cada persona|Anar tots en cotxes separats fent el mateix camí|Deixar tots els motors encesos durant l’espera|Un autobús pot transportar en un vehicle moltes persones que ocuparien diferents cotxes.
En una barca que flota quieta, en quin sentit actua l’empenta de l’aigua?|Cap amunt|Cap avall|Sempre cap a la proa|Només cap al costat esquerre|L’aigua exercix una empenta cap amunt que compensa el pes quan la barca flota quieta.
Per què un vaixell d’acer pot flotar i un tros compacte d’acer pot afonar-se?|Perquè el buc buit desplaça molta aigua per al pes que té|Perquè l’acer del vaixell pesa zero|Perquè la mar espenta només els objectes grans|Perquè els objectes d’acer sempre suren|La forma i el volum del buc fan possible que l’empenta de l’aigua equilibre el pes.
Quina acció permet avançar una barca quan remem?|Empényer l’aigua cap arrere amb els rems|Alçar els rems sense tocar l’aigua|Empényer l’aigua cap avant per darrere de la barca|Frenar el moviment de l’aigua amb una vela plegada|Quan els rems espenten l’aigua cap arrere, l’aigua exercix una força cap avant sobre la barca.
Què aprofita una vela per moure una embarcació?|La força del vent|L’energia de les piles de la vela|La sal de l’aigua|La radiació de la Lluna|El vent fa força sobre la vela i, si està orientada adequadament, ajuda a avançar.
Quin efecte té obrir un paracaigudes durant una caiguda?|Augmenta la resistència de l’aire i frena la caiguda|Elimina la gravetat|Fa que el paracaigudista pese el doble|Fa desaparèixer la capa d’aire de baix|El paracaigudes oferix més superfície a l’aire, que s’oposa a la caiguda.
Quina força cap amunt ajuda un avió a mantindre’s en vol?|La sustentació|La gravetat|El pes|La resistència de l’aire cap arrere|Les ales generen sustentació quan l’avió es mou respecte de l’aire.
Per què un vehicle té sovint una forma aerodinàmica?|Per reduir la resistència de l’aire|Perquè tinga sempre més fregament amb l’aire|Perquè no reba la gravetat|Perquè no puga canviar de direcció|Una forma aerodinàmica permet avançar amb menys oposició de l’aire.
`);
add('energia',`
Quina forma d’energia té una pilota quan es mou?|Energia cinètica|Energia lluminosa|Energia sonora únicament|Energia química únicament|L’energia cinètica és la que té un cos pel seu moviment.
Quina energia augmenta quan alces un llibre de terra a una prestatgeria?|L’energia potencial gravitatòria|L’energia sonora del llibre|L’energia lluminosa del llibre|L’energia cinètica una vegada està quiet|Respecte al terra, el llibre més alt té més energia potencial gravitatòria.
En quina forma emmagatzemen energia els aliments?|En forma d’energia química|En forma de vent|En forma de corrent elèctric de casa|En forma de llum visible contínua|L’energia dels nutrients està associada als enllaços químics de les seues molècules.
Quina transformació és principal en fer funcionar un ventilador elèctric?|D’energia elèctrica a energia de moviment|D’energia lluminosa a energia nuclear|D’energia de moviment a energia química de combustible|D’energia sonora a energia solar|El motor elèctric fa girar les pales; també es produïxen un poc de calor i soroll.
De quina font trau energia una placa solar fotovoltaica?|De la llum del Sol|Del carbó|Del moviment de les marees|De l’energia del nucli terrestre|Una placa fotovoltaica transforma energia lluminosa en electricitat.
Quina font aprofita una central hidroelèctrica?|El moviment de l’aigua|La combustió de gasoil|La llum d’una bombeta|El calor d’un radiador|L’aigua en moviment fa girar una turbina i un generador produïx electricitat.
Quina d’estes fonts és no renovable?|El gas natural|La llum solar|El vent|L’energia de les marees|El gas natural és un combustible fòssil que tardà molt de temps a formar-se.
Per què és renovable l’energia eòlica?|Perquè utilitza el vent, un recurs que es renova de manera natural|Perquè l’aerogenerador crema carbó|Perquè gasta un mineral que desapareix en un dia|Perquè el vent no varia mai|Els aerogeneradors aprofiten un recurs que es torna a generar, encara que no bufa sempre.
Quina acció aprofita millor l’energia al calfar aigua per a una tassa?|Calfar només l’aigua que necessitem|Omplir sempre un recipient molt gran|Mantindre l’aigua bullint després de servir-la|Deixar una finestra oberta i calfar tota la casa|Calfar menys volum d’aigua sol requerir menys energia.
Quina diferència hi ha entre la font natural i el dispositiu que aprofita l’energia eòlica?|El vent és la font i l’aerogenerador és el dispositiu|L’aerogenerador és un vent i el vent és una màquina|Els dos són combustibles fòssils|El vent és la màquina que connectem a un endoll|L’aerogenerador transforma l’energia del moviment de l’aire; no crea el vent.
`);
add('electricitat',`
Què ha de passar en un circuit senzill perquè una bombeta s’encenga?|Hi ha d’haver un camí tancat entre la pila i la bombeta|La pila ha d’estar desconnectada|Tots els cables han de quedar tallats|Ha d’haver-hi un buit entre cada unió|El corrent només pot circular de manera continuada si el circuit està tancat.
Quina peça obri o tanca el camí del corrent en un circuit?|L’interruptor|El casquet de la bombeta|La carcassa de la pila|El suport de la taula|L’interruptor posa en contacte les parts del circuit o les separa.
Quin material triaries per conduir el corrent en el nucli d’un cable?|El coure|El cautxú|El vidre|La fusta seca|El coure facilita el pas del corrent i és un bon conductor.
Per què els cables solen estar recoberts de plàstic?|Perquè el plàstic aïlla la part conductora i ajuda a evitar contactes|Perquè el plàstic és el metall que conduïx el corrent|Perquè el plàstic fa de pila|Perquè el plàstic augmenta la velocitat del vent|El recobriment aïllant ajuda a protegir-nos del contacte amb el conductor.
Quina és la funció de la pila en un circuit senzill?|Aportar l’energia necessària perquè circule el corrent|Obrir el circuit quan es gasta la llum|Convertir el cable en un aïllant|Fer de suport mecànic de la bombeta|La pila transforma energia química i manté una diferència elèctrica entre els seus terminals.
Què passa amb dues bombetes en sèrie si una es trenca i interromp el camí?|S’apaguen les dues|L’altra s’encén més forta|La pila es recarrega automàticament|L’altra bombeta es transforma en interruptor|En sèrie hi ha un sol camí; si es trenca en un punt, no pot continuar el corrent.
Què passa si traiem una de dues bombetes connectades en paral·lel en un circuit ben muntat?|L’altra pot continuar encesa|S’apaguen necessàriament les dues|L’altra es fon en tots els casos|Les dues pastilles de la pila es desconnecten|Cada branca té el seu camí i una branca oberta no interromp l’altra.
Què passa quan acostem el pol nord d’un imant al pol sud d’un altre?|S’atrauen|Es repel·lixen sempre|Es tornen conductors de cautxú|S’apaguen com una bombeta|Els pols magnètics diferents s’atrauen.
Què passa quan acostem dos pols nord de dos imants?|Es repel·lixen|S’atrauen|No reaccionen mai|Passen a ser dos pols sud|Els pols magnètics iguals es repel·lixen.
Quin objecte atraurà normalment un imant d’entre estos quatre?|Un clip d’acer|Una goma d’esborrar|Un tap de suro|Un regle de fusta|L’acer dels clips habituals conté ferro i és atret pels imants; no tots els materials ho són.
Quin és el principi d’un electroimant senzill?|El corrent que passa per una bobina genera un camp magnètic|Un aïllant es transforma en pila només amb vent|Una peça de fusta condueix i gira sempre cap al nord|Una resistència sempre atrau el plàstic|El corrent en una bobina genera magnetisme, que es pot reforçar amb un nucli de ferro.
`.replace('Les dues pastilles de la pila es desconnecten','La pila es recarrega tota sola'));
globalThis.REPASO_MEDI={topics,rows};
})();
