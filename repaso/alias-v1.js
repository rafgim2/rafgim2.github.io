/* Repaso Quest alias check. No network calls; existing scores are not modified. */
const RQ_ALIAS_TERMS=new Set((
 'puta putas puto putos putita putito putazo putada putero mierda mierdas mierdoso mierdosa joder jodete jodido jodida cojones '+
 'cojon cabron cabrones cabrona gilipollas gilipolla gilipolles gilipollesa imbecil subnormal '+
 'maricon maricones maricona marica maricas retrasado retrasada mongolo mongola mongolico mongolica zorra zorras perra perras '+
 'polla pollas pene penis pito picha verga poronga concha conchadetumadre culo culos pedo pija tetas tetes teta sexo sexe sexual porno porn xxx '+
 'chupapollas chupapenes capullo capulla mamon mamona mamaguevo comemierda comemerdas pendejo pendeja culero culera huevon huevona '+
 'filldeputa cabro cabrona collons collon merda merdes mamon marico follar follador folladora pajero '+
 'bollera bolleras nenaza nazi nazis hitler nigger nigga putero fuck fucking fucker shit bitch asshole dick cocksucker slut whore faggot retard'
).split(' ').filter(x=>/^[a-z]+$/.test(x)));
const RQ_ALIAS_PHRASE=/hij[oa]s?deputa|hij[oa]s?delagranputa|fill[as]?deputa|fillesdeputa|tup[bv]?utamadre|lamadrequetepario|vetealamierda|chupamelapolla|gilipoll[ae]s?|maricon(?:es|a)?|comemierda|cocksucker|motherfucker/i;
const RQ_ALIAS_SUBSTITUTIONS={'0':'o','1':'i','2':'z','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g','@':'a','$':'s','!':'i','|':'i','α':'a','а':'a','е':'e','і':'i','ο':'o','о':'o','с':'c','р':'p','х':'x','υ':'u','у':'y'};
function rqAliasNeutral(value){
 let hash=2166136261,extra=5381;
 for(const ch of value){const c=ch.codePointAt(0);hash=Math.imul(hash^c,16777619);extra=Math.imul(extra,33)^c}
 return 'Jugador-'+(hash>>>0).toString(36).padStart(7,'0').toUpperCase()+(extra>>>0).toString(36).slice(-3).padStart(3,'0').toUpperCase();
}
function rqAliasText(input){
 if(typeof input!=='string')return '';
 const raw=input.trim().normalize('NFKC').replace(/[\p{Cf}\p{Cc}]/gu,'');
 if(!raw)return input.trim()?rqAliasNeutral(input.trim()):'';
 if(/^jugador-[0-9a-z]{10}$/i.test(raw))return 'Jugador-'+raw.slice(8).toUpperCase();
 const lower=raw.toLowerCase(),flat=lower.normalize('NFKD').replace(/\p{M}/gu,'');
 const variants=[flat,Array.from(flat,ch=>RQ_ALIAS_SUBSTITUTIONS[ch]??ch).join('')];
 function offensive(v){
  const words=v.match(/[a-z]+/gu)??[],squash=t=>t.replace(/([a-z])\1+/gu,'$1');
  const joined=words.join(''),simple=squash(joined);
  return RQ_ALIAS_PHRASE.test(joined)||RQ_ALIAS_PHRASE.test(simple)||
   RQ_ALIAS_TERMS.has(joined)||RQ_ALIAS_TERMS.has(simple)||
   words.some(w=>RQ_ALIAS_TERMS.has(w)||RQ_ALIAS_TERMS.has(squash(w))||
    (/^x+[a-z]+x+$/.test(w)&&RQ_ALIAS_TERMS.has(w.replace(/^x+|x+$/g,''))));
 }
 const cleaned=raw.replace(/(\p{L})\1{2,}/giu,'$1').replace(/([0-9])\1{2,}/gu,'$1')
  .replace(/[’‘]/gu,"'").replace(/[–—]/gu,'-').replace(/[\s_]+/gu,' ')
  .replace(/[^\p{L}\p{M}\p{N} '·-]/gu,'').replace(/([ '·-])\1+/gu,'$1')
  .replace(/^[ '·-]+|[ '·-]+$/gu,'').slice(0,24).replace(/[ '·-]+$/gu,'').normalize('NFC');
 if(/(?:^|[^\p{L}])coñ[oa]s?(?=$|[^\p{L}])/iu.test(raw)||variants.some(offensive)||/@.*\.|https?:|www\./iu.test(raw)||
  (cleaned.match(/\p{L}/gu)?.length??0)<2||
  /^(?:asdf\w*|qwert\w*|zxcv\w*|123\s*(?:456)?|[xkhsj]{4,}|(?:ja){3,}|(?:ha){3,})$/iu.test(cleaned)||
  /^rafa1234$/iu.test(cleaned))
  return rqAliasNeutral(lower);
 return cleaned;
}
function rqAliasDisplay(input){return rqAliasText(input)||(input.trim()?rqAliasNeutral(input.trim().toLowerCase()):'')}
function rqApplyPlayerAlias(){
 if(!rqPlayer.trim()||rqAdminAlias(rqPlayer))return '';
 const entered=rqPlayer, name=rqAliasText(entered);
 if(name===entered)return name;
 if(!name)return '';
 rqPlayer=name;
 const field=document.querySelector('#rqPlayer');
 if(field)field.value=name;
 const note=document.querySelector('#rqAliasNotice');
 if(note)note.textContent=rqLabel('Tu alias se mostrará como «'+name+'».','El teu àlies es mostrarà com a «'+name+'».');
 return name;
}
