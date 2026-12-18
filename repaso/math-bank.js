(() => {
  const topics = {
    numeracion:'Numeración y descomposición', operaciones:'Las cuatro operaciones',
    potencias:'Potencias', combinadas:'Operaciones combinadas',
    enteros:'Números enteros', divisibilidad:'Múltiplos, divisores y criterios',
    primos:'Primos y factorización', mcm:'Mínimo común múltiplo', mcd:'Máximo común divisor',
    problemas:'Problemas y estrategias'
  };
  const rows = [];
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f').replace(/^-/, '−');
  const str = x => typeof x === 'number' ? fmt(x) : x;
  const list = a => a.map(str).join(', ');
  const vals = (a,b,len) => Array.from({length:len},(_,i)=>a+b*i);
  const sum = a => a.reduce((x,y)=>x+y,0);
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const lcm = (a,b) => a/gcd(a,b)*b;
  const factor = n => {
    const out=[];
    for(let i=2;i*i<=n;i+=1) while(n%i===0){out.push(i);n/=i;}
    if(n>1)out.push(n);
    return out;
  };
  const supers = s => String(s).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]);
  const pow = (b,e)=>fmt(b)+supers(e);
  const prime = n=> n>1&&factor(n).length===1;
  const factorText = a => {
    const p=new Map();
    a.forEach(x=>p.set(x,(p.get(x)||0)+1));
    return [...p].sort((a,b)=>a[0]-b[0]).map(([x,e])=>e===1?String(x):pow(x,e)).join(' × ');
  };
  const used = new Set();
  const add = (topic,q,a,w,e) => {
    const key=q.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
    if(used.has(key))throw new Error('Enunciado duplicado: '+q);
    used.add(key);
    a=str(a);
    const wrong=[...new Set(w.filter(x=>typeof x!=='number'||Number.isInteger(x)).map(str))].filter(x=>x!==a).slice(0,3);
    if(wrong.length!==3)throw new Error('Distractores insuficientes: '+q);
    rows.push([topic,q,a,wrong,e]);
  };
  const num = (t,q,a,w,e) => {
    const d=Math.max(1,10**Math.max(0,String(Math.abs(a)).length-2));
    const candidates=[...w,a+d,a-d,a+2*d,a-2*d,a+3*d,a-3*d];
    add(t,q,a,t==='enteros'?candidates:candidates.filter(x=>typeof x!=='number'||x>=0),e);
  };

  const naturales=[507324,864971,4062851,7854216,9328504,23056891,37028415,59502418];
  naturales.forEach((n,i)=>{
    const dig=[...String(n)].map(Number), idx=i%2===0?2:1, u=10**(dig.length-idx-1), a=dig[idx]*u;
    num('numeracion',`¿Qué valor tiene la cifra de la ${idx+1}.ª posición desde la izquierda en ${fmt(n)}?`,a,[dig[idx],a/10,a*10,u,2*u,3*u],`Esa cifra es ${dig[idx]} y cada unidad de su posición vale ${fmt(u)}.`);
    const partes=dig.map((v,k)=>v*10**(dig.length-k-1)).filter(Boolean);
    num('numeracion',`¿Qué número forman ${partes.filter((_,k)=>k%2===0).concat(partes.filter((_,k)=>k%2===1)).map(fmt).join(' + ')}?`,n,[n+100,n-100,n+10000],`Al sumar los valores de cada posición obtenemos ${fmt(n)}.`);
    const unit=[100,1000,10000,100000][i%4];
    const label={100:'centena',1000:'unidad de millar',10000:'decena de millar',100000:'centena de millar'}[unit];
    const rounded=Math.round(n/unit)*unit;
    num('numeracion',`Redondea ${fmt(n)} a la ${label} más próxima.`,rounded,[rounded-unit,rounded+unit,Math.round(n/(10*unit))*10*unit],`Los dos múltiplos de ${fmt(unit)} que lo rodean son ${fmt(Math.floor(n/unit)*unit)} y ${fmt((Math.floor(n/unit)+1)*unit)}. El más próximo es ${fmt(rounded)}.`);
  });
  [[93248,93428,92483,93824],[819506,819560,819650,815690],[5018200,5102800,5021800,5028100],[7000901,7001900,7010009,7009010]].forEach((a,i)=>{
    const ordered=[...a].sort((x,y)=>x-y), correct=i%2===0?ordered[0]:ordered[3];
    add('numeracion',`¿Cuál es el número ${i%2===0?'menor':'mayor'} de este grupo: ${list(a)}?`,correct,a.filter(x=>x!==correct),`Compáralos de izquierda a derecha. La primera cifra diferente decide cuál es mayor.`);
  });

  [[2836,4179],[7536,1984],[15742,8129],[40805,17698],[90546,28074],[151803,20965]].forEach(([a,b],i)=>{
    num('operaciones',`Completa: ${fmt(a)} + ${fmt(b)} = □.`,a+b,[a+b+100,a+b-100,a-b],`Alinea las posiciones y suma con llevadas: ${fmt(a)} + ${fmt(b)} = ${fmt(a+b)}.`);
    const total=a+b;
    num('operaciones',`¿Qué número falta? □ + ${fmt(b)} = ${fmt(total)}.`,a,[b,total+b,a+10],`La suma se comprueba con la operación inversa: ${fmt(total)} − ${fmt(b)} = ${fmt(a)}.`);
  });
  [[670,24],[835,37],[128,56],[405,62],[519,84],[687,31],[264,75],[305,16]].forEach(([a,b],i)=>{
    num('operaciones',`Calcula el producto de ${fmt(a)} por ${fmt(b)}.`,a*b,[a*(b-1),a*(b+1),a+b],`Separa las decenas y unidades del segundo factor: ${fmt(a*Math.floor(b/10)*10)} + ${fmt(a*(b%10))} = ${fmt(a*b)}.`);
    const q=28+13*i,r=3+i,n=b*q+r;
    num('operaciones',`Al dividir ${fmt(n)} entre ${fmt(b)}, ¿cuál es el cociente entero?`,q,[q-1,q+1,r],`${fmt(b)} × ${fmt(q)} + ${fmt(r)} = ${fmt(n)}. El resto ${fmt(r)} es menor que ${fmt(b)}.`);
    const n2=b*q+r+7, q2=Math.floor(n2/b), r2=n2%b;
    const nearby=vals(0,1,b).filter(x=>x!==r2).sort((a,b)=>Math.abs(a-r2)-Math.abs(b-r2));
    num('operaciones',`Al dividir ${fmt(n2)} entre ${fmt(b)}, ¿qué resto queda?`,r2,[r,...nearby],`${fmt(n2)} − ${fmt(b)} × ${fmt(q2)} = ${fmt(r2)}.`);
  });
  [[72004,38297],[66020,36028],[904802,528691],[300150,197487],[302530,69927],[17462,7318]].forEach(([a,b])=>{
    num('operaciones',`¿Cuánto da ${fmt(a)} − ${fmt(b)}?`,a-b,[a-b-100,a-b+100,a-b+1000],`Resta alineando las cifras y pide prestado si hace falta. ${fmt(a-b)} + ${fmt(b)} = ${fmt(a)}.`);
  });

  [[2,5],[3,4],[4,3],[5,4],[6,2],[7,3],[8,2],[9,3],[10,4],[11,2],[12,2],[13,2]].forEach(([a,e])=>{
    num('potencias',`Calcula ${pow(a,e)}.`,a**e,[a*e,e**a,a**(e-1)],`Multiplica ${a} por sí mismo ${e} veces: ${Array(e).fill(a).join(' × ')} = ${fmt(a**e)}.`);
  });
  [[3,5],[4,2],[6,3],[2,7],[7,4],[9,2],[8,3],[5,2],[4,4],[2,6]].forEach(([a,e])=>{
    add('potencias',`¿Qué potencia representa ${Array(e).fill(a).join(' × ')}?`,pow(a,e),[pow(e,a),pow(a,e+1),pow(a,e+2),pow(a+1,e)],`La base es el factor repetido, ${a}. El exponente indica cuántas veces aparece: ${e}.`);
  });
  [[3,6],[4,3],[2,7],[6,4],[7,5],[8,2]].forEach(([a,e],i)=>{
    if(i%2)num('potencias',`En ${pow(a,e)}, ¿cuál es la base?`,a,[e,a+1,e+2],`La base es ${a}, el número que se repite como factor.`);
    else num('potencias',`En ${pow(a,e)}, ¿cuál es el exponente?`,e,[a,e-1,e+1],`El exponente es ${e}: el factor ${a} aparece ${e} veces.`);
  });

  const combos = [
    [14,6,5],[17,9,3],[45,3,7],[23,11,8],[40,4,6],[28,8,2],
    [20,7,5],[30,4,6],[48,4,7],[18,8,3],[37,2,9],[29,5,4]
  ];
  combos.forEach(([a,b,c],i)=>{
    if(i<6){
      num('combinadas',`Calcula ${a} + ${b} × ${c}.`,a+b*c,[(a+b)*c,a+b+c,a*b+c],`La multiplicación va antes que la suma: ${b} × ${c} = ${b*c}; después suma ${a}.`);
      num('combinadas',`Calcula (${a} + ${b}) × ${c}.`,(a+b)*c,[a+b*c,a+b+c,a*b+c],`Primero resuelve el paréntesis: ${a} + ${b} = ${a+b}; luego multiplica por ${c}.`);
    }else{
      const k=i-3, dividend=b*c*k;
      num('combinadas',`Calcula ${dividend} ÷ ${b} ÷ ${c} + ${a}.`,k+a,[dividend/(b/c)+a,k+a-1,k+a+2],`Las dos divisiones tienen la misma prioridad y se hacen de izquierda a derecha: ${dividend} ÷ ${b} = ${c*k}; ${c*k} ÷ ${c} = ${k}. Finalmente, suma ${a}.`);
      num('combinadas',`Calcula ${pow(c,2)} + (${a} − ${b}) × 2.`,c*c+(a-b)*2,[(c*c+a-b)*2,c*2+(a-b)*2,c*c+a-b],`Paréntesis: ${a-b}. Potencia: ${c*c}. Multiplica ${a-b} por 2 y suma ${c*c}.`);
    }
  });
  [[24,6,4],[36,9,3],[48,8,5],[30,5,2]].forEach(([a,b,c])=>{
    num('combinadas',`¿Qué vale ${a} ÷ ${b} × ${c}?`,a/b*c,[a/(b*c),a/b+c,a/b*c+c],`División y multiplicación tienen la misma prioridad: resolvemos de izquierda a derecha.`);
  });

  [[-5,8],[-9,15],[-12,6],[-4,11],[-8,3],[-15,20],[-7,2],[-12,19]].forEach(([a,b],i)=>{
    const temp=a+b;
    num('enteros',`El termómetro marca ${fmt(a)} °C y sube ${b} °C. ¿Qué marca ahora?`,temp,[a-b,b-a,b],`Subir es sumar: ${fmt(a)} + ${b} = ${fmt(temp)} °C.`);
    const floor=1+(i%5), down=3+(i%6), out=floor-down;
    if(i!==6)num('enteros',`Un ascensor está en la planta ${floor} y baja ${down} plantas (la planta baja es 0). ¿Dónde para?`,out,[floor+down,down-floor,out-1],`Bajar es restar: ${floor} − ${down} = ${fmt(out)}.`);
    const low=-b-5, high=a;
    if(low<high)num('enteros',`¿Cuántas posiciones separan ${fmt(low)} y ${fmt(high)} en la recta numérica?`,high-low,[low-high,Math.abs(low)+Math.abs(high),Math.abs(high)],`Cuenta desde el menor hasta el mayor: ${fmt(high)} − (${fmt(low)}) = ${high-low}.`);
    const a1=-b-i, a2=-Math.max(1,b-i-1);
    add('enteros',`Ordena de menor a mayor: ${fmt(a2)}, ${fmt(a1)}, 0 y ${i+1}.`,list([a1,a2,0,i+1]),[list([a2,a1,0,i+1]),list([0,a1,a2,i+1]),list([i+1,0,a2,a1])],`En la recta, el entero que queda más a la izquierda es menor. Todos los negativos son menores que 0.`);
  });
  [[-11,4],[-6,9],[7,-13],[14,-8],[-9,-5],[-3,-7],[-13,-11]].forEach(([a,b])=>{
    num('enteros',`Calcula ${fmt(a)} ${b<0?'− '+Math.abs(b):'+ '+b}.`,a+b,[a-b,-a+b,Math.abs(a)+Math.abs(b)],`En la recta numérica, empieza en ${fmt(a)} y avanza ${Math.abs(b)} a la ${b<0?'izquierda':'derecha'}. Llegas a ${fmt(a+b)}.`);
  });

  [17,19,23,29,31,37,43,47].forEach((b,i)=>{
    const a=[3,4,5,6,7,8,9,12][i], multiple=a*b;
    add('divisibilidad',`¿Cuál de estos números es múltiplo de ${a}?`,multiple,[multiple-1,multiple+1,multiple+2],`Es múltiplo porque ${a} × ${b} = ${fmt(multiple)}.`);
  });
  [[252,7],[384,12],[576,9],[135,15],[144,16],[182,14],[195,13],[430,10],[210,21]].forEach(([n,d])=>{
    const candidates=vals(2,1,25).filter(x=>n%x!==0);
    add('divisibilidad',`¿Cuál de estos números es divisor de ${fmt(n)}?`,d,candidates.slice(2,5),`${fmt(n)} ÷ ${d} = ${fmt(n/d)}, con resto 0.`);
  });
  const criteria={
    2:n=>`La última cifra de ${n} es ${n%10}, que es par.`,
    3:n=>`La suma de las cifras es ${sum([...String(n)].map(Number))}, múltiplo de 3.`,
    4:n=>`El número formado por las dos últimas cifras, ${n%100}, es múltiplo de 4.`,
    5:n=>`Acaba en ${n%10}: los múltiplos de 5 terminan en 0 o en 5.`,
    6:n=>`Es par y sus cifras suman un múltiplo de 3; por eso es divisible por 2 y por 3.`,
    9:n=>`La suma de las cifras es ${sum([...String(n)].map(Number))}, múltiplo de 9.`,
    10:n=>`Acaba en 0. Todos los números que terminan en 0 se pueden dividir exactamente entre 10.`
  };
  [[2,4218],[3,3417],[4,5184],[5,4615],[6,5046],[9,4212],[10,7290],[3,6324],[4,6632],[6,3414],[9,8172],[5,8550]].forEach(([d,n],i)=>{
    const wrong=vals(n-6,1,13).filter(x=>x%d!==0).sort((a,b)=>Math.abs(a-n)-Math.abs(b-n));
    add('divisibilidad',`Aplica un criterio: ¿qué número cercano a ${fmt(n+i%3)} es divisible por ${d}?`,n,wrong,criteria[d](n));
  });
  [[30,[2,3,5,7]],[36,[4,6,9,11]],[42,[2,3,7,8]],[54,[2,6,9,10]],[75,[3,5,15,12]]].forEach(([n,a])=>{
    const bad=a.find(x=>n%x);
    add('divisibilidad',`¿Cuál NO es divisor de ${n}?`,bad,a.filter(x=>x!==bad),`${n} no se puede dividir exactamente entre ${bad}; con los otros números el resto sí es 0.`);
  });

  [[17,15,21,27],[29,33,39,49],[37,35,45,51],[47,42,55,57],[53,52,63,69],[61,60,65,77],[73,75,81,91],[89,85,87,93],[97,91,95,99]].forEach(([a,...w])=>{
    if(!prime(a)||!w.every(x=>!prime(x)))throw Error('Primos incorrectos');
    add('primos',`¿Cuál de estos números es primo: ${list([w[1],a,w[2],w[0]])}?`,a,w,`${a} solo tiene dos divisores positivos: 1 y ${a}. Los otros tienen al menos un divisor más.`);
  });
  [60,84,108,126,150,180,196,220,231,252,270,315,360,420,480,525].forEach(n=>{
    const p=factor(n), a=factorText(p);
    add('primos',`¿Cuál es la descomposición de ${fmt(n)} en factores primos?`,a,[factorText(p.concat(2)),factorText(p.slice(1)),factorText(p.concat(3)),factorText(p.concat(5))],`Todos los factores de ${a} son primos y su producto vale ${fmt(n)}.`);
  });
  add('primos','¿Por qué el número 1 no es primo?', 'Porque solo tiene un divisor positivo', ['Porque tiene dos divisores positivos','Porque tiene tres divisores positivos','Porque no tiene ningún divisor positivo'],'Un primo tiene exactamente dos divisores positivos distintos. El 1 solo tiene uno: el 1.');
  const composite=[91,77,121,143,169];
  composite.forEach(n=>{
    const f=factor(n);
    const wrong=[n-2,n-1,n+1,n+2,n+4,n+6].filter(x=>!prime(x)).map(x=>factorText(factor(x)));
    add('primos',`¿Qué producto demuestra que ${n} no es primo?`,`${f[0]} × ${f[1]}`,wrong,`${f[0]} × ${f[1]} = ${n}. Por eso ${n} tiene un divisor distinto de 1 y de él mismo.`);
  });

  const sets=[[12,18],[18,24],[21,35],[24,40],[28,42],[30,45],[36,54],[45,60],[64,96],[75,125],[120,180],[126,220],[144,216],[168,252],[180,300],[225,375],[315,420],[420,630],[132,180,252],[126,220,315],[150,225,300],[168,252,420],[180,240,360],[210,280,350],[216,324,432],[240,360,480],[252,336,420],[270,405,540],[315,420,630],[360,480,720]];
  sets.forEach((a,i)=>{
    const small=a.reduce(gcd), large=a.reduce(lcm);
    num('mcm',`¿Cuál es el mcm de ${list(a)}?`,large,[large*2,large/2,small,a[0]],`Las factorizaciones son ${a.map(n=>fmt(n)+' = '+factorText(factor(n))).join('; ')}. Toma todos los primos con el exponente mayor: ${factorText(factor(large))} = ${fmt(large)}.`);
    num('mcd',`¿Cuál es el MCD de ${list(a)}?`,small,[large,small*2,Math.max(1,small/2|0),a[0]],`Las factorizaciones son ${a.map(n=>fmt(n)+' = '+factorText(factor(n))).join('; ')}. Usa solo los primos comunes con el exponente menor${small===1?'. No hay ninguno, así que el MCD es 1.':': '+factorText(factor(small))+' = '+fmt(small)+'.'}`);
  });
  [[8,12,'Dos luces del escenario parpadean cada','segundos'],[15,20,'Dos autobuses salen de una estación cada','minutos'],[6,14,'Dos jardineros riegan un arriate cada','días'],[21,28,'Dos revistas publican un suplemento cada','días'],[18,30,'Dos alarmas suenan cada','minutos'],[24,36,'Dos aspersores se encienden cada','minutos'],[16,24,'Dos robots se detienen para revisar su ruta cada','segundos'],[12,15,'Dos grupos pasan por una caseta de control cada','minutos']].forEach(([a,b,s,u])=>{
    const n=lcm(a,b);
    num('mcm',`${s} ${a} y ${b} ${u}. Si coinciden ahora, ¿dentro de cuántos ${u} volverán a coincidir por primera vez?`,n,[a+b,gcd(a,b),n*2,a*b],`Buscamos la primera coincidencia: el menor múltiplo común de ${a} y ${b} es ${n}.`);
  });
  [[24,36,'cromos y pegatinas'],[42,70,'lápices y gomas'],[54,72,'manzanas y peras'],[72,96,'botellas de agua y zumos'],[96,120,'cuadernos y bolígrafos'],[105,140,'tarjetas y fichas'],[126,168,'pétalos rojos y amarillos'],[132,180,'canicas azules y verdes']].forEach(([a,b,goods])=>{
    const d=gcd(a,b);
    const pieces=goods.split(' y ');
    num('mcd',`Hay ${a} ${pieces[0]} y ${b} ${pieces[1]}. ¿Cuál es el máximo número de lotes idénticos que se puede hacer, sin que sobre nada?`,d,[lcm(a,b),a/d,b/d,d+1,d*2],`El número de lotes debe dividir ambas cantidades. El MCD es ${d}; cada lote lleva ${a/d} del primer tipo y ${b/d} del segundo.`);
  });

  [[7,24,13],[9,18,17],[12,26,38],[15,32,41],[8,45,29],[6,56,85],[11,33,22],[10,48,35]].forEach(([a,b,c],i)=>{
    const fields=[
      ['cajas con cuadernos','cuadernos','entregamos'],
      ['bandejas de galletas','galletas','vendemos'],
      ['sobres de cromos','cromos','regalamos'],
      ['paquetes de folios','folios','utilizamos'],
      ['cestas con naranjas','naranjas','repartimos'],
      ['rollos con etiquetas','etiquetas','pegamos'],
      ['bolsas con tapones','tapones','apartamos'],
      ['cajas con rotuladores','rotuladores','prestamos']
    ];
    const [containers,item,verb]=fields[i];
    num('problemas',`Hay ${a} ${containers}. Hay ${b} ${item} en cada una de esas unidades. En total, ${verb} ${c}. ¿Cuántos quedan?`,a*b-c,[a*b+c,(a+b)-c,a*b],`Primero calcula el total: ${a} × ${b} = ${a*b}. Después resta ${c}: quedan ${a*b-c}.`);
  });
  [[125,28,'viajeros','autobuses','plazas'],[215,36,'libros','cajas','libros'],[171,25,'personas','mesas','plazas'],[150,32,'revistas','paquetes','revistas'],[243,50,'excursionistas','autocares','plazas'],[310,42,'botellas','cajas','botellas']].forEach(([a,b,items,units,cap])=>{
    const ans=Math.ceil(a/b);
    num('problemas',`Tenemos ${a} ${items}. Cada unidad admite hasta ${b} ${cap}. ¿Cuántas unidades de tipo «${units}» hacen falta como mínimo?`,ans,[ans-1,ans+1,a%b,ans+2],`Se llenan ${Math.floor(a/b)} por completo y sobran ${a%b} ${items}. Hace falta un grupo más: ${ans} en total.`);
  });
  [[24,30,18],[36,24,48],[20,35,25],[27,45,33],[16,21,14],[42,18,24]].forEach(([a,b,c],i)=>{
    add('problemas',`Tres avisos saltan cada ${a}, ${b} y ${c} minutos. Para saber cuándo coinciden de nuevo, ¿qué estrategia conviene?`,'Calcular el mcm',['Calcular el MCD','Sumar los tres intervalos','Dividir el mayor entre el menor'],'Buscamos un tiempo que sea múltiplo de los tres intervalos, y tiene que ser el menor posible.');
    add('problemas',`Hay ${a}, ${b} y ${c} piezas de tres colores. Para hacer el mayor número de lotes iguales sin sobras, ¿qué estrategia conviene?`,'Calcular el MCD',['Calcular el mcm','Buscar el primer número primo mayor que las cantidades','Sumar todas las piezas'],'El número de lotes tiene que dividir las tres cantidades. Por eso se busca el divisor común más grande.');
  });
  globalThis.REPASO_MATH = {topics,rows};
})();
