'use strict';
const $=id=>document.getElementById(id);
const labels={
 es:{check:'Comprobar',prev:'Anterior',next:'Siguiente',finish:'Ver resumen',ok:'¡Correcto!',bad:'Todavía no. ¡Prueba otra vez!',incomplete:'Completa todos los apartados antes de comprobar.',show:'Ver solución',shown:'Solución',solved:'Resuelta',read:'Pregunta',keys:'Teclado numérico'},
 ca:{check:'Comprovar',prev:'Anterior',next:'Següent',finish:'Veure el resum',ok:'Correcte!',bad:'Encara no. Torna-ho a provar!',incomplete:'Completa tots els apartats abans de comprovar.',show:'Veure la solució',shown:'Solució',solved:'Resolta',read:'Pregunta',keys:'Teclat numèric'}
};
const newState=()=>({cursor:0, entries:questions.map(q=>({values:q[2].map(f=>f.kind==='number'?'':f.kind==='multi'?[]:null),status:''}))});
function restore(){
 try{const s=JSON.parse(localStorage.getItem('mision20-board-v1'));
 if(s&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=questions.length&&s.entries?.length===questions.length&&s.entries.every((e,i)=>e?.values?.length===questions[i][2].length))return s;}catch{}
 return newState();
}
function save(){try{localStorage.setItem('mision20-board-v1',JSON.stringify(state));}catch{}}
function isAnswered(f,v){return f.kind==='multi'?v.length>0:f.kind==='number'?/^-?\d+$/.test(v):Number.isInteger(v);}
function isCorrect(f,v){return f.kind==='multi'?v.length===f.correct.length&&f.correct.every(x=>v.includes(x)):f.kind==='number'?isAnswered(f,v)&&Number(v)===f.correct:v===f.correct;}
function el(tag,props={}){return Object.assign(document.createElement(tag),props);}
function button(text,cls,fn){const b=el('button',{type:'button',textContent:text,className:cls});b.addEventListener('click',fn);return b;}
function updateActions(){
 const end=state.cursor===20;
 $('prev').hidden=end;$('check').hidden=end;$('next').hidden=end;$('prev').disabled=state.cursor===0;
 if(end)return;
 const l=labels[subjects[Math.floor(state.cursor/5)].lang],s=state.entries[state.cursor].status;
 $('check').textContent=l.check;$('prev').textContent=l.prev;$('next').textContent=state.cursor===19?l.finish:l.next;
 $('check').disabled=s==='correct'||s==='shown';
 $('next').disabled=!['correct','shown','wrong'].includes(s);
}
function feedback(status){
 const i=state.cursor, n=$('notice'), l=labels[subjects[Math.floor(i/5)].lang];
 n.className='notice';n.replaceChildren();
 if(!status)return;
 if(status==='correct'||status==='wrong')n.classList.add(status==='correct'?'good':'bad');
 const text=el('div'), head=el('strong',{textContent:({correct:l.ok,wrong:l.bad,shown:l.shown,incomplete:l.incomplete})[status]});
 text.append(head);
 if(status==='correct'||status==='shown')text.append(el('span',{textContent:questions[i][3]}));
 n.append(text);
 if(status==='wrong')n.append(button(l.show,'quiet',()=>{state.entries[i].status='shown';save();render(false);$('next').focus({preventScroll:true});}));
}
function modifyEntry(){
 const e=state.entries[state.cursor];
 if(e.status==='wrong')e.status='';
 save();feedback(e.status);updateActions();
}
function render(moveFocus=true){
 const i=state.cursor,end=i===20;
 const subject=end?{hue:'#ffe296',name:'Misión completa',topic:'Repaso del primer trimestre',icon:'★',lang:'es'}:subjects[Math.floor(i/5)];
 $('card').style.setProperty('--accent',subject.hue);$('card').lang=subject.lang;
 $('subject').textContent=subject.name;$('topic').textContent=subject.topic;$('subjectIcon').textContent=subject.icon;
 $('counter').textContent=end?'20 / 20':String(i+1).padStart(2,'0')+' / 20';
 $('questionContent').hidden=end;$('finish').hidden=!end;
 updateActions();
 if(end){
  const n=state.entries.filter(x=>x.status==='correct').length;
  $('summary').textContent=n+' de 20 preguntas acertadas en esta sesión. Puedes volver a cualquiera desde «Preguntas».';
  if(moveFocus)$('finishTitle').focus();return;
 }
 const [prompt,reading,fields]=questions[i],e=state.entries[i],locked=e.status==='correct'||e.status==='shown';
 $('prompt').textContent=prompt;
 $('reading').hidden=!reading||reading==='circuit';$('reading').textContent=reading==='circuit'?'':reading??'';
 $('drawing').hidden=reading!=='circuit';
 const list=$('fields');list.replaceChildren();list.classList.toggle('numbers',fields.every(f=>f.kind==='number'));
 inputs=[];active=null;
 fields.forEach((f,j)=>{
  const box=el('fieldset',{className:'field'});box.append(el('legend',{textContent:f.label}));
  if(f.kind==='number'){
   const wrap=el('div',{className:'numwrap'}),input=el('input',{type:'text',value:e.values[j],inputMode:'none',maxLength:7,disabled:locked,autocomplete:'off'});
   input.setAttribute('aria-label',f.label);
   const item={input,j};
   input.addEventListener('focus',()=>target(item));input.addEventListener('click',()=>target(item));
   input.addEventListener('input',()=>{input.value=input.value.replace(/[^\d-]/g,'').replace(/(?!^)-/g,'');e.values[j]=input.value;modifyEntry();});
   input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();grade();}});
   inputs.push(item);wrap.append(input,el('span',{textContent:f.unit}));box.append(wrap);
  }else{
   const set=el('div',{className:'choices'});
   f.choices.forEach((label,k)=>{
    const b=button(label,'choice'+(label.length>19?' long':''),()=>{
     if(f.kind==='multi'){
      const a=e.values[j];e.values[j]=a.includes(k)?a.filter(x=>x!==k):[...a,k];
     }else e.values[j]=k;
     [...set.children].forEach((opt,k2)=>opt.setAttribute('aria-pressed',String(f.kind==='multi'?e.values[j].includes(k2):e.values[j]===k2)));
     modifyEntry();
    });
    b.disabled=locked;b.setAttribute('aria-pressed',String(f.kind==='multi'?e.values[j].includes(k):e.values[j]===k));set.append(b);
   });
   box.append(set);
  }
  list.append(box);
 });
 $('keypad').hidden=!inputs.length||locked;$('keypad').setAttribute('aria-label',labels[subject.lang].keys);
 if(inputs.length&&!locked)target(inputs[0]);
 feedback(e.status);
 if(moveFocus)$('prompt').focus({preventScroll:true});
}
function target(x){active=x;inputs.forEach(y=>y.input.classList.toggle('current',x===y));}
function useKey(symbol){
 if(!active)return;
 const {input,j}=active, old=input.value;
 if(symbol==='⌫')input.value=old.slice(0,-1);
 else if(symbol==='−')input.value=old.startsWith('-')?old.slice(1):'-'+old;
 else if(old.length<input.maxLength)input.value=old+symbol;
 state.entries[state.cursor].values[j]=input.value;modifyEntry();
}
function grade(){
 const i=state.cursor;
 if(i>=questions.length)return;
 const e=state.entries[i],f=questions[i][2];
 if(e.status==='shown'||e.status==='correct')return;
 if(!f.every((x,j)=>isAnswered(x,e.values[j]))){feedback('incomplete');return;}
 e.status=f.every((x,j)=>isCorrect(x,e.values[j]))?'correct':'wrong';save();render(false);
 if(e.status==='correct'){celebrate();$('next').focus({preventScroll:true});}
}
function move(i){
 state.cursor=Math.max(0,Math.min(20,i));save();render();
 window.scrollTo(0,0);
}
function openMap(){
 const list=$('mapList');list.replaceChildren();
 subjects.forEach((s,j)=>{
   const row=el('section',{className:'maprow'}),buttons=el('div');
   row.append(el('h3',{textContent:s.name}),buttons);
   for(let i=j*5;i<j*5+5;i++){
    const isSolved=state.entries[i].status==='correct';
    const b=button(String(i+1),(isSolved?'solved ':'')+(state.cursor===i?'current':''),()=>{$('map').close();move(i);});
    b.setAttribute('aria-label','Pregunta '+(i+1)+(isSolved?', acertada':''));
    buttons.append(b);
   }
   list.append(row);
 });
 $('map').showModal();
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const c=$('confetti'),g=c.getContext('2d');if(!g)return;cancelAnimationFrame(anim);
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
 c.width=w*d;c.height=h*d;g.scale(d,d);
 const colors=['#ffc774','#70e7c2','#79ccff','#fb9fbe','#b8a0ff','#ffe680'];
 const parts=Array.from({length:105},(_,i)=>({x:w*(i%2?.17:.83),y:h*.62,vx:(i%2?1:-1)*(45+Math.random()*435),vy:-240-Math.random()*520,s:4+Math.random()*9,a:Math.random()*7,v:Math.random()*12-6,c:colors[i%6]}));
 let start;
 function draw(timestamp){
  start??=timestamp;const t=(timestamp-start)/1000;g.clearRect(0,0,w,h);
  if(t>2.25)return;
  g.globalAlpha=Math.max(0,Math.min(1,(2.25-t)*2));parts.forEach(p=>{g.save();g.translate(p.x+p.vx*t,p.y+p.vy*t+380*t*t);g.rotate(p.a+p.v*t);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/2,p.s,p.s*.56);g.restore();});
  anim=requestAnimationFrame(draw);
 }
 anim=requestAnimationFrame(draw);
}
let state=restore(), inputs=[], active=null, anim;
for(const s of ['1','2','3','4','5','6','7','8','9','0','−','⌫']){
 const b=button(s,'',()=>useKey(s));if(s==='⌫')b.setAttribute('aria-label','Borrar');if(s==='−')b.setAttribute('aria-label','Cambiar signo');$('keypad').append(b);
}
$('index').onclick=openMap;$('check').onclick=grade;$('prev').onclick=()=>move(state.cursor-1);$('next').onclick=()=>move(state.cursor+1);$('again').onclick=()=>$('resetDialog').showModal();
$('resetTop').onclick=()=>$('resetDialog').showModal();
$('resetNo').onclick=()=>$('resetDialog').close();
$('resetYes').onclick=()=>{state=newState();$('resetDialog').close();move(0);};
$('full').onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return;}
 try{if(!document.documentElement.requestFullscreen)throw new Error('not supported');await document.documentElement.requestFullscreen();}
 catch{$('full').setAttribute('title','Usa la opción de pantalla completa de tu navegador');}
};
document.addEventListener('fullscreenchange',()=>{$('full').setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa');});
render(false);
