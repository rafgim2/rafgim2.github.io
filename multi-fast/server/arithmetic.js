'use strict';
(function(){
 const LIMIT=20;
 function shuffle(list,random){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
 }
 function deck(random=Math.random){
  const adds=[],subs=[];
  for(let a=1;a<=LIMIT;a++){
   for(let b=a;b<=LIMIT-a;b++)adds.push([a,b,'+']);
   for(let b=1;b<=a;b++)subs.push([a,b,'−']);
  }
  shuffle(adds,random);shuffle(subs,random);
  let subtract=random()<.5;
  return ()=>{
   const row=(subtract?subs:adds).pop()||(subtract?adds:subs).pop();
   subtract=!subtract;
   if(!row)return null;
   let [a,b,op]=row;
   if(op==='+'&&random()<.5)[a,b]=[b,a];
   const actual=op==='+'?a+b:a-b,match=random()<.5;
   const near=[-3,-2,-1,1,2,3].map(delta=>actual+delta).filter(v=>v>=0&&v<=LIMIT);
   return {op,a,b,actual,match,proposal:match?actual:near[Math.floor(random()*near.length)]};
  };
 }
 const api={deck};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else globalThis.MultiFastArithmetic=api;
})();
