/* Vocabula: textos, léxico, tarjetas, juegos y estadísticas de Latine.
   Usa las funciones comunes de index.html ($, v, get, put, esc, head, toast, gemini, touch…).
   Los datos viven en IndexedDB (local) y en vocabula.json y progreso.json (repositorio). */
var VOC=(()=>{
'use strict';
const nl=s=>String(s||'').normalize('NFD').replace(/[^\p{L}]/gu,'').toLowerCase().replace(/v/g,'u').replace(/j/g,'i').replace(/æ/g,'ae').replace(/œ/g,'oe');
const nes=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const mezcla=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const DIA=864e5,plural=(n,s,p)=>n+' '+(n===1?s:p);

/* ───────── Autores ───────── */
const AUT=['Apuleyo','Catulo','Cicerón','Cornelio Nepote','Eutropio','Fedro','Aulo Gelio','Horacio','Julio César','Juvenal','Livio Andrónico','Lucano','Lucrecio','Marcial','Ovidio','Petronio','Plauto','Plinio el Joven','Plinio el Viejo','Propercio','Quintiliano','Salustio','Séneca','Suetonio','Tácito','Terencio','Tibulo','Tito Livio','Valerio Flaco','Varrón','Virgilio','Vitruvio'];
const ALIAS={virigilio:'Virgilio',cesar:'Julio César','c. julio cesar':'Julio César','cayo julio cesar':'Julio César',livio:'Tito Livio','ciceron':'Cicerón','marco tulio ciceron':'Cicerón',nepote:'Cornelio Nepote',gelio:'Aulo Gelio','cayo salustio crispo':'Salustio','salustio crispo':'Salustio','publio ovidio nason':'Ovidio','publio virgilio maron':'Virgilio','quinto horacio flaco':'Horacio','cayo valerio catulo':'Catulo','lucio anneo seneca':'Séneca','seneca el joven':'Séneca','seneca el filosofo':'Séneca','cornelio tacito':'Tácito','publio cornelio tacito':'Tácito','plinio':'Plinio el Joven'};
AUT.forEach(a=>ALIAS[nes(a)]=a);
const canon=a=>{a=String(a||'').trim();return ALIAS[nes(a)]||a};
/* Páginas de autor de Vicifons (Wikisource en latín) → nombre en español */
const SCR=[['Iulius Caesar','Julio César'],['Tullius Cicero','Cicerón'],['Vergilius Maro','Virgilio'],['Ovidius Naso','Ovidio'],['Horatius Flaccus','Horacio'],['Valerius Catullus','Catulo'],['Titus Livius','Tito Livio'],['Sallustius Crispus','Salustio'],['Cornelius Tacitus','Tácito'],['Annaeus Seneca','Séneca'],['Cornelius Nepos','Cornelio Nepote'],['Plinius Caecilius','Plinio el Joven'],['Plinius Secundus','Plinio el Viejo'],['Suetonius Tranquillus','Suetonio'],['Valerius Martialis','Marcial'],['Iunius Iuvenalis','Juvenal'],['Annaeus Lucanus','Lucano'],['Lucretius Carus','Lucrecio'],['Propertius','Propercio'],['Tibullus','Tibulo'],['Phaedrus','Fedro'],['Petronius','Petronio'],['Apuleius','Apuleyo'],['Plautus','Plauto'],['Terentius Afer','Terencio'],['Fabius Quintilianus','Quintiliano'],['Gellius','Aulo Gelio'],['Eutropius','Eutropio'],['Terentius Varro','Varrón'],['Vitruvius','Vitruvio']];
const scriptor=t=>{const n=t.replace(/^Scriptor:/,'');return SCR.find(x=>n.includes(x[0]))?.[1]||''};

/* ───────── Léxico de referencia y lematizador ───────── */
let LEX=null,lexP=null;
const CLASE={sust:{1:'1.ª declinación',2:'2.ª declinación',3:'3.ª declinación',4:'4.ª declinación',5:'5.ª declinación',ind:'Indeclinable'},
 adj:{12:'1.ª y 2.ª declinación (tres terminaciones)','12p':'Declinación pronominal (gen. -ius)',3:'3.ª declinación',gr:'Declinación griega',ind:'Indeclinable'},
 verbo:{1:'1.ª conjugación',2:'2.ª conjugación',3:'3.ª conjugación','3m':'Conjugación mixta',4:'4.ª conjugación',irr:'Irregular'}};
const CAT={sust:'Sustantivo',adj:'Adjetivo',verbo:'Verbo',adv:'Adverbio',prep:'Preposición',conj:'Conjunción',pron:'Pronombre',num:'Numeral',expr:'Expresión',otra:'Otra'};
const GEN={m:'masculino',f:'femenino',n:'neutro','m/f':'masculino o femenino'};
const VTIPO={dep:'Deponente',semidep:'Semideponente',impers:'Impersonal',def:'Defectivo'};
const DIF={1:'Fácil',2:'Intermedia',3:'Avanzada',4:'Muy avanzada'};
const FR='ABCDEFGIMNX',frDif=f=>({A:1,B:2,C:3}[f]||4);
const FRTXT={A:'muy frecuente',B:'frecuente',C:'común',D:'poco común',E:'rara',F:'muy rara'};
function indexar(j){
 const rows=j.lem.split('\n').map(l=>{let [lema,enun,cat,cl,g,fr,en,ls,ek,st]=l.split('\t');if(cat==='adj'&&(cl==='12'||cl==='3')&&!st.split('|')[2]&&/^ADJ(1[12]|3)/.test(ek)&&!/er$/.test(lema)){const s=st.split('|');s[2]=s[1]+'i';s[3]=s[1]+'issi';st=s.join('|')} /* grados regulares que el léxico no detalla */
  return{lema,enun,cat,cl,g,fr,en,ls:+ls,ek,st}});
 const stems=new Map(),byLema=new Map();
 rows.forEach((r,i)=>{r.st.split('|').forEach((s,k)=>{if(!s&&!(k===1&&r.ek==='V51'))return;let a=stems.get(s);if(!a)stems.set(s,a=[]);a.push(i*4+k)});
  const k=nl(r.lema);let b=byLema.get(k);if(!b)byLema.set(k,b=[]);b.push(r)});
 const ends={};for(const k in j.ends)ends[k]=new Set(j.ends[k].split(' '));
 return{rows,stems,byLema,ends,pron:j.pron};
}
function loadLex(){return lexP||(lexP=fetch('lexico.json').then(r=>{if(!r.ok)throw Error('lexico '+r.status);return r.json()}).then(j=>LEX=indexar(j)).catch(e=>{lexP=null;throw e}))}
const lexOk=async()=>{try{await loadLex();return true}catch(e){return false}};
function raw(f){
 const out=new Set();
 for(let i=0;i<=f.length;i++){const a=LEX.stems.get(f.slice(0,i));if(!a)continue;const e=f.slice(i);
  for(const x of a){const r=LEX.rows[x>>2],k=(x&3)+1;if(LEX.ends[r.ek]?.has(k+e))out.add(r)}}
 return[...out];
}
const VAR=[[/^adc/,'acc'],[/^adf/,'aff'],[/^adg/,'agg'],[/^adl/,'all'],[/^adn/,'ann'],[/^adp/,'app'],[/^adr/,'arr'],[/^ads/,'ass'],[/^adt/,'att'],[/^conl/,'coll'],[/^conm/,'comm'],[/^conp/,'comp'],[/^conr/,'corr'],[/^inl/,'ill'],[/^inm/,'imm'],[/^inp/,'imp'],[/^inb/,'imb'],[/^subr/,'surr'],[/^inr/,'irr'],[/^obp/,'opp'],[/^subp/,'supp'],[/^subm/,'summ'],[/^exs/,'ex'],[/uolt/,'uult'],[/uort/,'uert'],[/quom/,'cum']];
/* Lemas posibles de una forma, del más al menos frecuente */
function lemmas(form){
 if(!LEX)return[];const f=nl(form);if(!f)return[];
 const pr=x=>LEX.pron[x]?[{lema:LEX.pron[x],enun:LEX.pron[x],cat:'pron',cl:'',g:'',fr:'A',en:'',ls:1}]:[];
 const once=x=>{let r=[...pr(x),...raw(x)];
  if(!r.length)for(const [a,b] of VAR){if(a.test(x)){r=raw(x.replace(a,b));if(r.length)break}const c=new RegExp((a.source[0]==='^'?'^':'')+b);const y=x.replace(c,a.source.replace('^',''));if(y!==x){r=raw(y);if(r.length)break}}
  /* perfectos sincopados: amasti, audisse, laudarunt, audiit */
  if(!r.length){const m=x.match(/^(.*[aeio])(sti|stis|sse\w*|runt|ra[mst]\w*|ri[mst]\w*|ro)$/);if(m)r=raw(m[1]+(m[2][0]==='s'?'ui':'ue')+m[2])}
  if(!r.length){const m=x.match(/^(.*i)(er\w+|it|imus|isti\w*|isse\w*)$/);if(m)r=raw(m[1]+'u'+m[2])} /* prodierat = prodiverat */
  if(!r.length&&/ii/.test(x))r=raw(x.replace(/ii/,'iui'));
  return r};
 let r=once(f);
 if(!r.length||/que$/.test(f)&&!r.some(x=>'AB'.includes(x.fr)))for(const e of['que','ne','ue'])if(f.endsWith(e)&&f.length>e.length+1){const q=once(f.slice(0,-e.length));if(q.length){r=[...q,...r];break}}
 const seen=new Set();
 return r.filter(x=>{const k=nl(x.lema)+x.cat+x.enun;return seen.has(k)?false:seen.add(k)}).sort((a,b)=>FR.indexOf(a.fr)-FR.indexOf(b.fr)||(b.cat==='adv')-(a.cat==='adv'));
}
/* Contrasta una ficha con el léxico. Devuelve la fila elegida y un dictamen */
function verificar(it,form){
 if(it.cat==='expr')return{ver:{s:'no',x:'Expresión: el léxico de referencia solo cubre palabras sueltas.'}};
 if(!LEX)return{ver:{s:'no',x:'No se pudo cargar el léxico de referencia.'}};
 const L=nl(it.lema),same=r=>r.cat===it.cat||(['adj','num','pron'].includes(r.cat)&&['adj','num','pron'].includes(it.cat));
 const por=[...(LEX.byLema.get(L)||[])],deForma=form?lemmas(form):por;
 const src=r=>r.ls?'Whitaker y Lewis & Short':'Whitaker';
 const enun=nl(it.enun),pts=r=>(nl(r.enun)===enun?8:0)+(it.cl&&r.cl===it.cl?4:0)+(it.g&&r.g===it.g?3:0)+(r.enun.split(', ')[1]&&enun.includes(nl(r.enun.split(', ')[1]))?3:0)-FR.indexOf(r.fr)/20;
 const best=a=>[...a].sort((x,y)=>pts(y)-pts(x))[0];
 let c=deForma.filter(r=>ENTK(r.lema,'')===ENTK(it.lema,'')&&same(r));
 if(c.length){let r=best(c);const dudas=[];
  /* inponuntur → se muestra el enunciado de «impono» si es el lema pedido */
  if(nl(r.lema)!==L)r=por.find(x=>same(x)&&x.cl===r.cl&&x.g===r.g)||r;
  if(it.g&&r.g&&it.cat==='sust'&&!r.g.includes(it.g)&&!it.g.includes(r.g))dudas.push(`el género propuesto (${GEN[it.g]||it.g}) no coincide con el del léxico (${GEN[r.g]||r.g})`);
  if(it.cl&&r.cl&&it.cl!==r.cl&&CLASE[r.cat]?.[it.cl])dudas.push(`la clase propuesta (${CLASE[r.cat][it.cl]}) no coincide con la del léxico (${CLASE[r.cat][r.cl]})`);
  if(r.ls===2)dudas.push('Whitaker y Lewis & Short no coinciden en género o declinación');
  return{row:r,ver:dudas.length?{s:'disc',x:'Ojo: '+dudas.join('; ')+'.'}:{s:'ok',x:`Lema y enunciado contrastados con ${src(r)}.`}}}
 /* lema en plural (castra) o participio lexicalizado: la propia entrada lleva a la misma fila */
 if(form){const mine=lemmas(it.lema);const r=deForma.find(x=>mine.includes(x)&&(same(x)||x.cat==='verbo'));
  if(r)return{ver:{s:'ok',x:`El léxico (${src(r)}) lo recoge como «${r.enun}».`},alt:r}}
 if(por.some(same)&&form)return{ver:{s:'disc',x:`El lema existe, pero no he podido derivar de él la forma «${form}».`+(deForma[0]?` El léxico propone «${deForma[0].enun}».`:'')}};
 if(deForma.length)return{ver:{s:'disc',x:`El léxico propone otro lema para esta forma: «${deForma[0].enun}».`}};
 return{ver:{s:'no',x:'No figura en el léxico de referencia. Contrástalo antes de darlo por bueno.'}};
}

/* ───────── Almacén ───────── */
const STORES=['texts','entries','marks','sess'],FILES={'vocabula.json':['texts','entries'],'progreso.json':['marks','sess']};
const M={texts:new Map,entries:new Map,marks:new Map,sess:new Map};let gone={},db=null,ver=0,nrev={},started=false;
const fileOf=s=>s==='texts'||s==='entries'?'vocabula.json':'progreso.json';
const req=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
const canal=window.BroadcastChannel?new BroadcastChannel('latine'):null;
let avisado=0;const fallo=e=>{if(Date.now()-avisado>3e4){avisado=Date.now();setTimeout(()=>toast('No se ha podido guardar el vocabulario en este navegador. Sincroniza o descarga una copia.'),0)}};
const ready=(async()=>{
 try{const o=indexedDB.open('latine',1);o.onupgradeneeded=()=>{STORES.forEach(s=>o.result.createObjectStore(s,{keyPath:'id'}));o.result.createObjectStore('kv')};
  db=await req(o);db.onversionchange=()=>db.close();
  const t=db.transaction([...STORES,'kv']);const all=await Promise.all([...STORES.map(s=>req(t.objectStore(s).getAll())),req(t.objectStore('kv').get('gone'))]);
  STORES.forEach((s,i)=>all[i].forEach(o=>M[s].set(o.id,o)));gone=all[4]||{};ver++;
 }catch(e){db=null;setTimeout(()=>typeof toast==='function'&&toast('Este navegador no permite guardar el vocabulario (¿modo privado?). Sincroniza antes de cerrar.'),1500)}
})();
const tx=(s,f)=>{if(!db)return Promise.resolve();return new Promise((a,b)=>{let t;try{t=db.transaction(s,'readwrite');f(t)}catch(e){fallo(e);return a()}t.oncomplete=a;t.onerror=t.onabort=()=>{fallo(t.error);a()}})};
const kvSet=(k,x)=>tx(['kv'],t=>t.objectStore('kv').put(x,k)),kvDel=k=>tx(['kv'],t=>t.objectStore('kv').delete(k));
const kvGet=k=>db?req(db.transaction('kv').objectStore('kv').get(k)).catch(()=>undefined):Promise.resolve();
const kvKeys=()=>db?req(db.transaction('kv').objectStore('kv').getAllKeys()).catch(()=>[]):Promise.resolve([]);
const sucio=f=>{nrev[f]=(nrev[f]||0)+1;put('vd_'+f,true)};
function save(s,o,ms=1500){return saveAll(s,[o],ms)}
function saveAll(s,os,ms=1500){const now=Date.now();os.forEach(o=>{o.t=now;M[s].set(o.id,o)});ver++;
 const p=tx([s],t=>os.forEach(o=>t.objectStore(s).put(o))).then(()=>canal?.postMessage({s,ids:os.map(o=>o.id)}));
 sucio(fileOf(s));touch(ms);return p}
function del(s,id){const now=Date.now();M[s].delete(id);gone[s+'|'+id]=now;ver++;
 tx([s,'kv'],t=>{t.objectStore(s).delete(id);t.objectStore('kv').put(gone,'gone')}).then(()=>canal?.postMessage({s,ids:[id]}));sucio(fileOf(s));touch(1500)}
/* Otra pestaña ha cambiado algo: releer esos registros */
if(canal)canal.onmessage=async e=>{const {s,ids}=e.data;if(!db)return;const t=db.transaction([s,'kv']);const r=await Promise.all([...ids.map(i=>req(t.objectStore(s).get(i))),req(t.objectStore('kv').get('gone'))]);gone=r.pop()||gone;
 r.forEach((o,i)=>{if(!o)M[s].delete(ids[i]);else pon(s,o)});ver++;typeof refresh==='function'&&refresh()};
const pon=(s,o)=>{const a=M[s].get(o.id);if(a&&s==='sess'){Object.keys(a).forEach(k=>delete a[k]);Object.assign(a,o)}else M[s].set(o.id,o)};

/* ───────── Fusión entre dispositivos ───────── */
const occK=o=>(o.tx||[o.autor,o.obra,o.ref].map(nes).join('/'))+'|'+nl(o.form);
/* Fichas, textos y sesiones que llegan de fuera: cada campo, con su tipo */
const AL=x=>Array.isArray(x)?x.filter(y=>typeof y==='string').map(y=>y.slice(0,1000)):[],ob=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},idOk=x=>typeof x==='string'&&x.length>0&&x.length<300&&!/[<>"'&`\\]/.test(x);
const VALE={
 texts:x=>({...x,la:T_(x.la,2e6),autor:T_(x.autor,200),obra:T_(x.obra,300),lugar:T_(x.lugar,300),ref:T_(x.ref,300),obs:T_(x.obs,20000),just:T_(x.just,5000),atr:['conf','prob','desc','manual'].includes(x.atr)?x.atr:'desc',src:L_(x.src).map(s=>({t:T_(s.t,500),...(/^https:\/\//.test(s.u||'')&&{u:String(s.u).slice(0,2000)})})),d:N_(x.d)}),
 entries:x=>{const r={...x};for(const k of ['lema','enun','g','cl','tipo','reg','con','part','fa','nota','campo','fr','src'])r[k]=T_(x[k],2000);r.cat=Object.hasOwn(CAT,x.cat)?x.cat:'otra';r.dif=[1,2,3,4].includes(x.dif)?x.dif:3;r.sig=AL(x.sig);r.rel=AL(x.rel);r.ok2=AL(x.ok2);r.ver={s:['ok','disc','no'].includes(x.ver?.s)?x.ver.s:'no',x:T_(x.ver?.x,2000)};r.d=N_(x.d);
  r.occ=L_(x.occ).map(o=>{const q={...o};for(const k of ['form','frag','sig','trad','autor','obra','ref','tx'])if(o[k]!==undefined)q[k]=T_(o[k],4000);q.form=T_(o.form,300);if(o.n!==undefined)q.n=N_(o.n,1);return q});return r},
 marks:x=>{const r={...x};if(x.st!==undefined&&!Object.hasOwn(EST,x.st))delete r.st;for(const k of ['stT','favT','v'])if(x[k]!==undefined)r[k]=N_(x[k]);if(x.fav!==undefined)r.fav=!!x.fav;return r},
 sess:x=>({...x,d:N_(x.d),q:AL(x.q),i:N_(x.i),vis:SANO.horas(x.vis),mk:Object.fromEntries(Object.entries(ob(x.mk)).filter(([k,m])=>/^\d+$/.test(k)&&Array.isArray(m)&&'sdn'.includes(m[0])&&Number.isFinite(m[1]))),r:(Array.isArray(x.r)?x.r:[]).filter(y=>Array.isArray(y)&&y.length>=4&&y.every(Number.isFinite)),te:N_(x.te),tj:N_(x.tj),lim:N_(x.lim),fin:N_(x.fin),juego:Object.hasOwn(G,x.juego)?x.juego:'trad',cfg:{...ob(x.cfg),autores:AL(ob(x.cfg).autores)}})};
const valida=(s,l)=>L_(l).filter(x=>idOk(x.id)).map(x=>{const r=VALE[s](x);if(x.t!==undefined)r.t=N_(x.t);return r});
const uneOcc=(a,b)=>{const m=new Map();[...(a||[]),...(b||[])].forEach(o=>{const k=occK(o),p=m.get(k);if(!p||(!p.sig&&o.sig)||(!p.frag&&o.frag))m.set(k,{...p,...o})});return[...m.values()].sort((x,y)=>occK(x)<occK(y)?-1:1)};
const uniq=a=>[...new Set(a)];
const FUS={
 texts:(a,b)=>(b.t||0)>(a.t||0)?b:a,
 entries:(a,b)=>{const [w,l]=(b.t||0)>(a.t||0)?[b,a]:[a,b];return{...w,occ:uneOcc(w.occ,l.occ),ok2:uniq([...(w.ok2||[]),...(l.ok2||[])]).sort()}},
 marks:(a,b)=>{const s=(b.stT||0)>(a.stT||0)?b:a,f=(b.favT||0)>(a.favT||0)?b:a;return{...a,...b,st:s.st,stT:s.stT,fav:f.fav,favT:f.favT,t:Math.max(a.t||0,b.t||0)}},
 /* una misma sesión continuada en dos dispositivos: se suman respuestas y tarjetas vistas */
 sess:(a,b)=>{const w=(b.t||0)>(a.t||0)?b:a,r=new Map([...a.r,...b.r].map(x=>[x.slice(0,2).join()+x[3],x])),vis={...a.vis},mk={...a.mk};
  for(const k in b.vis)vis[k]=vis[k]?Math.min(vis[k],b.vis[k]):b.vis[k];for(const k in b.mk)if(!mk[k]||b.mk[k][1]>mk[k][1])mk[k]=b.mk[k];
  return{...w,vis,mk,r:[...r.values()].sort((x,y)=>x[0]-y[0]||x[1]-y[1]),te:Math.max(a.te,b.te),tj:Math.max(a.tj,b.tj),fin:a.fin||b.fin||0}}};
function fundir(f,re){
 const g={...gone};const rg=SANO.horas(re.gone);for(const k in rg)g[k]=Math.max(g[k]||0,rg[k]);
 const o={v:1,gone:{}};
 for(const s of FILES[f]){const m=new Map(M[s]);for(const x of valida(s,re[s])){const p=m.get(x.id);m.set(x.id,p?FUS[s](p,x):x)}
  for(const [id,x] of m)if((g[s+'|'+id]||0)>=(x.t||1))m.delete(id);
  o[s]=[...m.values()].sort((a,b)=>a.id<b.id?-1:1);for(const k in g)if(k.startsWith(s+'|'))o.gone[k]=g[k]}
 if(o.entries)o.entries=o.entries.map(e=>e.occ?.some(c=>c.tx&&g['texts|'+c.tx])?{...e,occ:e.occ.filter(c=>!(c.tx&&g['texts|'+c.tx]))}:e);
 return o;
}
function aplicar(f,o){
 let n=0;Object.assign(gone,o.gone);const w=[];
 for(const s of FILES[f]){const ids=new Set(o[s].map(x=>x.id));
  for(const x of o[s])if(!M[s].has(x.id)||!same(M[s].get(x.id),x)){pon(s,x);w.push([s,x]);n++}
  for(const id of [...M[s].keys()])if(!ids.has(id)){M[s].delete(id);w.push([s,null,id]);n++}}
 ver++;
 tx([...FILES[f],'kv'],t=>{w.forEach(([s,x,id])=>x?t.objectStore(s).put(x):t.objectStore(s).delete(id));t.objectStore('kv').put(gone,'gone')}).then(()=>{if(w.length)FILES[f].forEach(s=>canal?.postMessage({s,ids:w.filter(z=>z[0]===s).map(z=>z[1]?.id||z[2])}))});
 return n>0;
}
/* Lo llama sync() de index.html con las huellas de los ficheros remotos */
async function sync2(shas,read,write){
 let cambio=false;
 for(const f of Object.keys(FILES)){const sha=shas[f];
  if(!get('vd_'+f,M[FILES[f][0]].size+M[FILES[f][1]].size>0)&&(sha||null)===get('vs_'+f,null))continue;
  const re=sha?await read(f):{};if(sha&&!Array.isArray(re[FILES[f][0]]))throw new SyntaxError(f);
  const mine=nrev[f]||0,o=fundir(f,re);
  if(aplicar(f,o))cambio=true;
  let ns=sha;const copia=JSON.parse(JSON.stringify(o));
  if((sha||o[FILES[f][0]].length||o[FILES[f][1]].length||Object.keys(o.gone).length)&&!same(copia,re))ns=await write(f,copia,sha);
  put('vs_'+f,ns||null);if((nrev[f]||0)===mine)put('vd_'+f,false);
 }
 return cambio;
}
const resetSync=()=>Object.keys(FILES).forEach(f=>{put('vs_'+f,null);put('vd_'+f,true)});

/* ───────── Copias y recuperación ───────── */
const dump=()=>({texts:[...M.texts.values()],entries:[...M.entries.values()],marks:[...M.marks.values()],sess:[...M.sess.values()]});
function restaurar(d0){if(!d0)return 0;const d={};for(const s of STORES)d[s]=valida(s,d0[s]);let n=0;for(const s of STORES){const add=(d[s]||[]).filter(o=>o?.id&&!M[s].has(o.id));
  /* si la palabra ya existe, se conserva tu ficha y se suman los contextos que falten */
  if(s==='entries')for(const o of d[s]||[]){const e=o?.id&&M[s].get(o.id);if(e){const occ=uneOcc(e.occ,o.occ);if(occ.length>e.occ.length)add.push({...e,occ})}}
 if(add.length){saveAll(s,add);n+=add.length}}return n}
async function copiaDiaria(){
 if(!db)return;const viejo=get('backup1',null);if(viejo){await kvSet('bk|inicial',viejo);if(await kvGet('bk|inicial'))delete localStorage.lt_backup1}
 const k='bk|'+new Date().toLocaleDateString('sv');if(await kvGet(k))return;
 const s=snapshot();delete s.prefs.icon;if(!(s.book.length||s.hist.length||s.temas.length||M.entries.size||M.texts.size))return;
 await kvSet(k,{...s,bank:get('bank',[]),voc:dump()});
 const ks=(await kvKeys()).filter(x=>/^bk\|\d/.test(x)).sort();for(const x of ks.slice(0,-7))await kvDel(x);
}
async function recovery(el){
 const ks=(await kvKeys()).filter(x=>x.startsWith('bk|')).sort().reverse();
 el.innerHTML=ks.length?ks.map(k=>`<button class="wide" data-k="${esc(k)}">${k==='bk|inicial'?'Copia inicial de la versión anterior':'Copia del '+new Date(k.slice(3)+'T12:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})}</button>`).join(''):'<p style="margin-top:10px">Todavía no hay ninguna.</p>';
 el.querySelectorAll('button').forEach(b=>b.onclick=async()=>{const fin=carga(b,'Recuperando…');await restore(await kvGet(b.dataset.k));fin()});
}

/* ───────── Progreso: se calcula siempre desde el registro de respuestas ───────── */
const G={trad:'Traducción rápida',inv:'Del español al latín',esc:'Respuesta escrita',ctx:'En contexto',forma:'De la forma al lema',par:'Emparejamiento',intr:'El intruso',aut:'Reto de autores',err:'Ronda de errores',int:'Repaso inteligente'};
const GK=Object.keys(G),APREN=new Set(['trad','inv','esc','ctx','forma','par']); /* juegos que miden si sabes la palabra */
const EST={pend:'Pendiente',apr:'En aprendizaje',sab:'Aprendida',rep:'Necesita repaso'},INT=[0,1,3,7,16,35];
let cache=null,cver=-1,cday=0;
function P(){
 const hora=Math.floor(Date.now()/6e5);if(cver===ver&&cday===hora)return cache;
 const ev=[];
 for(const s of M.sess.values()){for(const q in s.vis)ev.push([s.vis[q],s.q[q],'v']);for(const q in s.mk)ev.push([s.mk[q][1],s.q[q],'m',s.mk[q][0]]);
  for(const [dt,q,ok,g] of s.r)if(APREN.has(GK[g]))ev.push([s.d+dt*1000,s.q[q],'r',ok])}
 for(const m of M.marks.values())if(m.st)ev.push([m.stT,m.id,'e',m.st]);
 ev.sort((a,b)=>a[0]-b[0]);const m=new Map(),now=Date.now();
 for(const [t,id,k,x] of ev){let p=m.get(id);if(!p)m.set(id,p={st:'pend',ok:0,ko:0,seen:0,str:0,iv:0,due:0,last:0});
  if(k==='v'){p.seen++;if(p.st==='pend')p.st='apr'}
  else if(k==='m'){if(x==='n'){p.st='rep';p.due=t;p.str=0}else if(x==='d')p.due=Math.min(p.due||Infinity,t+DIA)}
  else if(k==='e'){p.st=x;if(x==='sab'){p.iv=Math.max(p.iv,3);p.due=t+INT[p.iv]*DIA}else if(x==='rep')p.due=t;else if(x==='pend'){p.iv=0;p.str=0;p.due=0}}
  else{p.last=t;if(x){p.ok++;p.str++;if(!p.iv||t>=p.due){p.iv=Math.min(5,p.iv+1);p.due=t+INT[p.iv]*DIA}
    if(p.st==='pend'||p.st==='rep'&&p.str>1)p.st='apr';if(p.iv>=3)p.st='sab'}
   else{p.ko++;p.str=0;p.iv=Math.max(0,p.iv-2);p.due=t;p.st='rep'}}}
 for(const p of m.values())if(p.st==='sab'&&p.due&&p.due<now)p.st='rep';
 cache=m;cver=ver;cday=hora;return m;
}
const NADA={st:'pend',ok:0,ko:0,seen:0,str:0,iv:0,due:0,last:0};
const pr=id=>P().get(id)||NADA,falla=p=>p.ko>0,habitual=p=>p.ko>=2&&p.ko/(p.ok+p.ko)>=.4,fav=id=>!!M.marks.get(id)?.fav;
const marca=(id,x)=>save('marks',{id,...M.marks.get(id),...x});

/* ───────── Palabras y contextos ───────── */
const occA=o=>{const t=o.tx&&M.texts.get(o.tx);return t?{autor:canon(t.autor),obra:t.obra||'',ref:[t.lugar,t.ref].filter(Boolean).join(', '),atr:t.atr}:{autor:canon(o.autor),obra:o.obra||'',ref:o.ref||'',atr:'manual'}};
const doc=a=>a.autor&&(a.atr==='conf'||a.atr==='manual');
const autoresDe=(e,solo)=>uniq((e.occ||[]).map(occA).filter(a=>a.autor&&(!solo||doc(a))).map(a=>a.autor)).sort((a,b)=>a.localeCompare(b,'es'));
const cita=a=>[a.autor||'Autor desconocido',a.obra,a.ref].filter(Boolean).join(', ')+(a.atr==='prob'?' (atribución probable)':'');
const veces=e=>(e.occ||[]).reduce((n,o)=>n+(o.n||1),0);
const todos=()=>[...M.entries.values()];
const autores=()=>uniq([...todos().flatMap(e=>autoresDe(e)),...[...M.texts.values()].map(t=>canon(t.autor))].filter(Boolean)).sort((a,b)=>a.localeCompare(b,'es'));
/* adgredior y aggredior, inmensus e immensus, voltus y vultus son la misma entrada */
const asim=s=>s.replace(/^ad(?=[cfglnprt])/,(m,i,x)=>'a'+x[2]).replace(/^ads(?=[aeiou])/,'ass').replace(/^adqu/,'acqu').replace(/^con(?=[lmr])/,(m,i,x)=>'co'+x[3]).replace(/^conp/,'comp').replace(/^in(?=[lmr])/,(m,i,x)=>'i'+x[2]).replace(/^inp/,'imp').replace(/^inb/,'imb').replace(/^conb/,'comb').replace(/^exs(?=[aeiou])/,'ex').replace(/^uol(?=t|n|g)/,'uul').replace(/^uort/,'uert');
const ENTK=(lema,cat)=>asim(nl(lema))+'|'+cat;
/* ¿Es la misma palabra? Mismo lema y categoría, sin contradicción de clase o género (populus m./f., lego 1.ª/3.ª) */
function buscar(it){return todos().find(e=>ENTK(e.lema,e.cat)===ENTK(it.lema,it.cat)&&!(e.cl&&it.cl&&e.cl!==it.cl)&&!(it.cat==='sust'&&e.g&&it.g&&!e.g.includes(it.g)&&!it.g.includes(e.g)))}
function crear(it){const id=[nl(it.lema)||uid(),it.cat,it.cl||'',it.cat==='sust'?it.g||'':''].join('|');
 const e={id:M.entries.has(id)?id+'|'+uid():id,lema:it.lema,cat:it.cat,enun:it.enun||it.lema,g:it.g||'',cl:it.cl||'',tipo:it.tipo||'',reg:it.reg||'',con:it.con||'',part:it.part||'',fa:it.fa||'',rel:it.rel||[],nota:it.nota||'',campo:it.campo||'',dif:it.dif||3,fr:it.fr||'',sig:it.sig||[],ok2:[],occ:[],ver:it.ver||{s:'no',x:''},src:it.src||'ia',d:Date.now()};return e}
/* Guarda una ficha nueva o añade el contexto a la que ya existía */
function guarda(it,occ){let e=buscar(it),nueva=!e;if(!e)e=crear(it);else e={...e};if(!e.sig.length&&it.sig?.length)e.sig=it.sig;
 if(occ)e.occ=uneOcc(e.occ,[occ]);M.entries.set(e.id,e);return{e,nueva}}
const inVoc=x=>{const f=nl(x.w),a=canon(x.a);return todos().some(e=>nl(e.lema)===f||e.occ.some(o=>nl(o.form)===f&&(!a||occA(o).autor===a)))};

const tok=t=>[...String(t).matchAll(/\p{L}[\p{L}\u0300-\u036f]*/gu)].map(m=>({w:m[0],i:m.index}));
const frases=t=>String(t).match(/[^.!?;]+[.!?;]*["»”’]?\s*/g)||[String(t)];
const fraseDe=(t,form)=>{const f=nl(form);return(frases(t).find(s=>tok(s).some(x=>nl(x.w)===f))||'').trim().slice(0,320)};
/* Veces que un lema aparece en un texto (con el léxico) y palabras ya conocidas que reaparecen */
/* Lema de una forma solo si no hay ambigüedad: «mores» (mos/moror) o «malo» no se atribuyen a ciegas */
function claro(x,la){if(/^\p{Lu}/u.test(x.w)&&x.i&&!/[.!?:«"'\n]\s*$/.test(la.slice(0,x.i)))return null;const c=lemmas(x.w),v=c.filter(y=>!'EF'.includes(y.fr));const u=v.length?v:c;return u.length&&u.every(y=>ENTK(y.lema,y.cat)===ENTK(u[0].lema,u[0].cat)&&y.cl===u[0].cl)?u[0]:null}
function cuenta(la,e){const L=ENTK(e.lema,e.cat);let n=0;for(const x of tok(la)){const c=claro(x,la);if(c&&ENTK(c.lema,c.cat)===L)n++}return n}
function cruzar(t){if(!LEX)return 0;const idx=new Map();todos().forEach(e=>{const k=ENTK(e.lema,e.cat);idx.set(k,idx.has(k)?null:e)});
 const h=new Map();for(const x of tok(t.la)){const c=claro(x,t.la);if(!c)continue;const e=idx.get(ENTK(c.lema,c.cat));if(!e||(e.cl&&c.cl&&e.cl!==c.cl)||e.occ.some(o=>o.tx===t.id))continue;const p=h.get(e.id)||{form:x.w,n:0};p.n++;h.set(e.id,p)}
 const w=[];h.forEach((p,id)=>{const e=M.entries.get(id);w.push({...e,occ:uneOcc(e.occ,[{tx:t.id,form:p.form,n:p.n,frag:fraseDe(t.la,p.form)}])})});if(w.length)saveAll('entries',w);return w.length}

/* ───────── IA: selección y redacción de fichas ───────── */
const CAMPOS=['guerra','política','derecho','religión','naturaleza','mar','cuerpo','emociones','pensamiento','palabra','movimiento','tiempo','vida cotidiana','familia','economía','poesía','abstracto','otro'];
const S={type:'STRING'},A={type:'ARRAY',items:S};
const ESQ={type:'ARRAY',items:{type:'OBJECT',properties:{forma:S,lema:S,cat:{type:'STRING',enum:Object.keys(CAT)},enunciado:S,genero:{type:'STRING',enum:['m','f','n','m/f','ninguno']},clase:{type:'STRING',enum:['1','2','3','3m','4','5','12','irr','ind','ninguna']},tipo:S,regimen:S,construcciones:S,significados:A,contextual:S,fragmento:S,traduccion:S,particularidades:S,falso_amigo:S,relacionadas:A,nota:S,dificultad:{type:'INTEGER'},campo:{type:'STRING',enum:CAMPOS},seguro:{type:'BOOLEAN'}},
 required:['forma','lema','cat','enunciado','genero','clase','significados','contextual','fragmento','traduccion','dificultad','campo','seguro']}};
const REGLAS=`Reglas de cada ficha, en español:
- forma: tal como aparece en el texto. lema: entrada de diccionario (1.ª persona del presente, nominativo singular, masculino). Nunca des como lema una forma flexionada.
- enunciado completo: "mons, montis"; "acer, acris, acre"; "fero, ferre, tuli, latum". Sin cantidades vocálicas.
- clase: declinación (1-5; 12 para adjetivos en -us/-er -a -um) o conjugación (1, 2, 3, 3m mixta, 4, irr).
- regimen: solo si es relevante (p. ej. "+ dativo"). construcciones: sintaxis habitual del verbo.
- significados: acepciones principales en español, breves, una por elemento, de la más general a la más específica.
- contextual: el significado exacto en este pasaje. fragmento: copia literal del texto latino, de 4 a 15 palabras, que contenga la forma. traduccion: traducción de ese fragmento.
- particularidades: irregularidades o usos especiales. falso_amigo: solo si hay riesgo real para un hispanohablante. relacionadas: sinónimos o palabras de la familia, en latín. nota: una observación breve para memorizar (etimología o derivado español ciertos).
- dificultad: 1 fácil, 2 intermedia, 3 avanzada, 4 muy avanzada, para un opositor.
- Rigor: apóyate en lo que recogen Lewis & Short, Gaffiot o el Oxford Latin Dictionary. No inventes nada. Deja vacío lo que no sepas y pon seguro=false si dudas del lema, del enunciado o del sentido.`;
const limpia=x=>{const t=String(x||'').trim();return/^(ninguno|ninguna|no|n\/a|-|null)\.?$/i.test(t)?'':t};
function deIA(x){return{lema:String(x.lema||'').normalize('NFD').replace(/[\u0304\u0306]/g,'').normalize('NFC').trim(),cat:CAT[x.cat]?x.cat:'otra',enun:limpia(x.enunciado).normalize('NFD').replace(/[\u0304\u0306]/g,'').normalize('NFC'),g:limpia(x.genero),cl:limpia(x.clase),tipo:limpia(x.tipo),reg:limpia(x.regimen),con:limpia(x.construcciones),part:limpia(x.particularidades),fa:limpia(x.falso_amigo),rel:(x.relacionadas||[]).map(limpia).filter(Boolean).slice(0,6),nota:limpia(x.nota),campo:CAMPOS.includes(x.campo)?x.campo:'',dif:Math.min(4,Math.max(1,x.dificultad|0||3)),sig:(x.significados||[]).map(limpia).filter(Boolean).slice(0,8),src:'ia',
 occ:{form:String(x.forma||'').trim(),sig:limpia(x.contextual),frag:String(x.fragmento||'').trim(),trad:limpia(x.traduccion)},seguro:x.seguro!==false}}
/* Une ficha y léxico: lo verificable manda sobre lo que diga la IA */
function contrasta(it,la){
 const f=it.occ.form;
 if(la){const N=' '+tok(la).map(x=>nl(x.w)).join(' ')+' ',F=tok(f).map(x=>nl(x.w)).join(' ');if(!F||!N.includes(' '+F+' '))return null; /* la forma no está en el texto */
  const G2=tok(it.occ.frag).map(x=>nl(x.w)).join(' ');if(!G2||!N.includes(' '+G2+' ')){it.occ.frag=fraseDe(la,tok(f)[0].w);it.occ.trad=''}}
 const {row,ver}=verificar(it,f);
 if(row){it.enun=row.enun;it.cl=row.cl;if(row.g&&row.cat==='sust')it.g=row.g;if(row.cat==='verbo'&&row.g)it.tipo=VTIPO[row.g]+(row.g==='semidep'&&it.lema==='fio'?'':'');it.fr=row.fr;it.lema=row.lema}
 it.ver=ver;if(!it.seguro&&ver.s==='ok')it.ver={s:'no',x:ver.x+' La IA duda de alguno de los datos de esta ficha.'};
 return it;
}
async function pideFichas(prompt,on){
 const k=get('key','');if(!k)throw Object.assign(Error('Falta la clave de Google AI Studio (Ajustes)'),{badKey:true});
 const t=await gemini(k,prompt,x=>on?.((x.match(/"lema"/g)||[]).length),false,{config:{responseMimeType:'application/json',responseSchema:ESQ},wait:120000});
 let a;try{a=JSON.parse(t.replace(/^```(json)?|```$/g,''))}catch(e){throw Error('La IA ha devuelto una respuesta que no se puede leer. Vuelve a intentarlo')}
 return(Array.isArray(a)?a:[]).filter(x=>x&&x.lema&&x.forma).map(deIA);
}
function trozos(la,max=2600){const out=[];let b='';for(const s of frases(la)){if(b&&(b+s).length>max){out.push(b);b=''}b+=s;while(b.length>max*1.5){out.push(b.slice(0,max));b=b.slice(max)}}if(b.trim())out.push(b);return out}
function pista(la){if(!LEX)return'';const v=new Map();for(const x of tok(la)){const c=lemmas(x.w)[0];if(c&&c.fr!=='A'&&!v.has(nl(c.lema)))v.set(nl(c.lema),`${x.w} → ${c.enun} (${CAT[c.cat].toLowerCase()}; ${FRTXT[c.fr]||'rara'}): ${c.en.slice(0,90)}`)}
 return v.size?`\n\nConsulta de un léxico latino (Whitaker) para las formas menos frecuentes. Es automática: puede fallar en los homógrafos.\n${[...v.values()].slice(0,90).join('\n')}`:''}
async function analizar(t,amplio,on,stop){
 await lexOk();const ps=trozos(t.la),out=[];
 for(const [i,p] of ps.entries()){if(stop())break;const n=Math.max(4,Math.round(tok(p).length/(amplio?6:11)));
  const quien=t.autor?`${t.autor}${t.obra?', '+t.obra:''}`:'autor sin identificar';
  const r=await pideFichas(`Preparo la prueba de traducción sin diccionario de las oposiciones de Latín de Secundaria. Del texto siguiente (${quien}) elige las ${n} palabras o expresiones que más dificultarían una traducción sin diccionario y redacta su ficha.
Prioriza: verbos poco frecuentes, irregulares, polisémicos o de forma compleja; sustantivos raros; adjetivos de sentido poco evidente; adverbios, preposiciones y conjunciones problemáticos; giros idiomáticos y propios del autor; léxico poético, historiográfico, filosófico o retórico; falsos amigos y términos con un sentido distinto del habitual. Excluye el vocabulario elemental con su sentido corriente y los nombres propios. No repitas lemas.
${REGLAS}${pista(p)}

TEXTO:
${p}`,m=>on(i,ps.length,out.length+m));
  for(const x of r){const c=contrasta(x,t.la);if(c&&!out.some(o=>ENTK(o.lema,o.cat)===ENTK(c.lema,c.cat)))out.push(c)}}
 return out;
}
/* Sin IA: selección por frecuencia léxica y traducción automática de las acepciones */
async function analizarLocal(t,amplio,on){
 if(!await lexOk())throw Error('No se ha podido cargar el léxico');const v=new Map();let ini=true;
 for(const f of frases(t.la)){ini=true;for(const x of tok(f)){const c=lemmas(x.w)[0],may=/^\p{Lu}/u.test(x.w)&&!ini;ini=false;if(!c||may||/^[A-Z]/.test(c.lema)||'AB'.includes(c.fr)||!['sust','adj','verbo','adv'].includes(c.cat))continue;if(!v.has(ENTK(c.lema,c.cat)))v.set(ENTK(c.lema,c.cat),[c,x.w])}}
 const n=Math.max(4,Math.round(tok(t.la).length/(amplio?6:11)));
 const l=[...v.values()].sort((a,b)=>FR.indexOf(b[0].fr)-FR.indexOf(a[0].fr)).slice(0,Math.min(n,40)),out=[];
 for(const [c,w] of l){on(0,1,out.length);out.push(await deLexico(c,w,t.la))}return out;
}
async function deLexico(c,w,la,sig){return{lema:c.lema,cat:c.cat,enun:c.enun,g:c.cat==='sust'?c.g:'',cl:c.cl,tipo:c.cat==='verbo'?VTIPO[c.g]||'':'',reg:c.cat==='prep'&&c.g?'+ '+c.g:'',fr:c.fr,dif:frDif(c.fr),sig:sig||(await es(c.en.replace(/\[.*?\]/g,'').split(';').slice(0,4).join('; '))).split(';').map(s=>s.trim()).filter(Boolean).slice(0,6),src:sig?'cuaderno':'auto',rel:[],seguro:true,occ:{form:w,sig:'',frag:la?fraseDe(la,w):'',trad:''},
 ver:{s:c.ls===2?'disc':'ok',x:c.ls===2?'Whitaker y Lewis & Short no coinciden en género o declinación.':`Lema y enunciado contrastados con Whitaker${c.ls?' y Lewis & Short':''}.`}}}

/* ───────── Autoría ───────── */
function muestras(la){const w=tok(la).map(x=>x.w),n=w.length,L=Math.min(6,n);if(n<4)return[];const k=n<12?1:n<24?2:4,out=[];for(let i=0;i<k;i++){const p=k===1?0:Math.round(i*(n-L)/(k-1));out.push(w.slice(p,p+L).join(' '))}return uniq(out)}
async function vicifons(la){
 const pg=new Map(),ph=muestras(la);
 await Promise.all(ph.map(async f=>{const r=await pide('vici','https://la.wikisource.org/w/api.php?action=query&generator=search&gsrlimit=8&gsrnamespace=0&prop=links&plnamespace=102&pllimit=max&format=json&origin=*&gsrsearch='+encodeURIComponent('"'+f+'"'));if(!r.ok)throw Error('Vicifons '+r.status);
  const j=await r.json();for(const p of Object.values(j.query?.pages||{})){const o=pg.get(p.title)||{t:p.title,n:0,aut:uniq((p.links||[]).map(l=>scriptor(l.title)).filter(Boolean)),otros:(p.links||[]).length};o.n++;pg.set(p.title,o)}}));
 return{total:ph.length,pag:[...pg.values()].sort((a,b)=>b.n-a.n)};
}
const urlV=t=>'https://la.wikisource.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_'));
function enBanco(la){const w=' '+tok(la).map(x=>nl(x.w)).join(' ')+' ',m=tok(la).map(x=>nl(x.w));if(m.length<8)return null;const g=[' '+m.slice(0,8).join(' ')+' ',' '+m.slice(-8).join(' ')+' '];
 return get('bank',[]).find(f=>{const b=' '+tok(f.la).map(x=>nl(x.w)).join(' ')+' ';return b.includes(w)||g.every(x=>b.includes(x))})}
async function identificar(t,google){
 const src=[];let r={atr:'desc',just:''};
 const b=enBanco(t.la);if(b)return{autor:canon(b.autor),obra:b.obra,ref:b.pas,atr:'conf',just:'El texto coincide con un fragmento de tu banco de traducción.',src:[{t:'Tu banco: '+ref(b)}]};
 let vic=null,red=false;try{vic=await vicifons(t.la)}catch(e){red=true}
 if(vic){const cl=vic.pag.filter(p=>p.aut.length===1),dos=cl.filter(p=>p.n>=2),au=uniq(dos.map(p=>p.aut[0]));
  const best=dos[0]||cl[0];cl.slice(0,3).forEach(p=>src.push({t:`Vicifons: ${p.t} (${p.n} de ${vic.total} muestras literales)`,u:urlV(p.t)}));
  if(best){const [o,...l]=best.t.split('/');r={autor:best.aut[0],obra:o.replace(/ \(.*\)$/,''),lugar:l.join(', '),atr:au.length===1?'conf':'prob',just:au.length===1?`${best.n} pasajes del texto aparecen literalmente en esta obra.`:au.length>1?'El pasaje aparece en obras de varios autores: puede ser una cita.':'Un pasaje del texto aparece literalmente en esta obra, pero no basta para confirmarla.'}}
  if(r.atr==='conf')return{...r,src}}
 const k=get('key','');
 if(k){let meta=null;const q=`Identifica el autor y la obra de este texto latino. Analiza la lengua, el estilo y el léxico, y di si reconoces el pasaje literal. No inventes: si no lo sabes con seguridad suficiente, usa confianza "baja" y deja autor vacío.${google?' Busca el pasaje en la web y contrasta el resultado.':''}
Responde solo con un objeto JSON: {"autor":"nombre habitual en español","obra":"título","lugar":"libro, capítulo o verso si lo conoces","confianza":"alta|media|baja","razones":"dos frases en español"}

TEXTO:
${t.la.slice(0,3000)}`;
  try{const x=await gemini(k,q,()=>{},false,google?{tools:[{google_search:{}}],wait:90000,onMeta:m=>meta=m}:{config:{responseMimeType:'application/json'},wait:90000});
   const j=JSON.parse(x.slice(x.indexOf('{'),x.lastIndexOf('}')+1)),a=canon(j.autor);
   (meta?.groundingChunks||[]).forEach(c=>c.web?.uri&&src.push({t:'Google: '+(c.web.title||c.web.uri),u:c.web.uri}));
   if(a&&j.confianza!=='baja'){if(r.autor&&r.autor!==a)r={...r,just:r.just+` La IA propone, en cambio, ${a}${j.obra?', '+j.obra:''}: ${j.razones||''}`};
    else if(r.autor)r={...r,lugar:r.lugar||limpia(j.lugar),just:r.just+' La IA coincide: '+(j.razones||'')};
    else r={autor:a,obra:limpia(j.obra),lugar:limpia(j.lugar),atr:'prob',just:'Propuesta de la IA'+(src.some(s=>s.t.startsWith('Google'))?', con las fuentes que se indican':', sin una fuente que la confirme')+'. '+(j.razones||'')}}
   else if(!r.autor)r.just='No reconozco el pasaje con seguridad suficiente. '+(j.razones||'')}
  catch(e){r.just=(r.just||'')+` La consulta a la IA ha fallado: ${e.message}.`}}
 if(!r.autor&&!r.just)r.just=red?'No se ha podido consultar Vicifons. Comprueba la conexión.':'No hay coincidencias literales en Vicifons'+(k?'.':' y no hay clave de IA para analizar el estilo.');
 return{...r,src};
}

/* ───────── Interfaz: piezas ───────── */
let scr='home',filt=null,cfg=null,cur=null,job=null,lastKey='';
let nav=0;
const pinta=(s,html,t='Vocabula',b=null,x='')=>{nav++;scr=s;v.innerHTML=head('voc',t,x)+html;back=b};
const on=(q,f)=>v.querySelectorAll(q).forEach(e=>e.onclick=ev=>f(e,ev));
const chips=(k,ops,sel,multi)=>`<div class="chips" data-k="${k}" role="group">${ops.map(([x,t])=>`<button type="button" data-x="${esc(x)}" aria-pressed="${multi?sel.map(String).includes(String(x)):String(sel)===String(x)}">${esc(t)}</button>`).join('')}</div>`;
const estado=id=>{const s=pr(id).st;return`<span class="es ${s}">${EST[s]}</span>`};
const clase=e=>e.cat==='verbo'&&VTIPO[Object.keys(VTIPO).find(k=>VTIPO[k]===e.tipo)]?[CLASE.verbo[e.cl],e.tipo.toLowerCase()].filter(Boolean).join(', '):CLASE[e.cat]?.[e.cl]||'';
const gramatica=e=>[CAT[e.cat],e.cat==='sust'&&GEN[e.g],clase(e)].filter(Boolean).join(', ');
const minutos=s=>s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':(s/3600).toFixed(1).replace('.',',')+' h';
const reloj=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const resalta=(frag,form)=>{const F=new Set(tok(form).map(x=>nl(x.w)));return esc(frag).replace(/\p{L}[\p{L}\u0300-\u036f]*/gu,w=>F.has(nl(w))?`<mark>${w}</mark>`:w)};
const hoja=html=>{const d=hojaBase(html);d.querySelector('button')?.focus({preventScroll:true});return d};
const reparto=(c,n)=>`<div class="dist" aria-hidden="true">${['sab','apr','rep','pend'].map(k=>c[k]?`<i class="${k}" style="flex:${c[k]}"></i>`:'').join('')}</div><div class="ley">${['sab','apr','rep','pend'].map(k=>`<p><span class="es ${k}">${{sab:'Aprendidas',apr:'Aprendiendo',rep:'Por repasar',pend:'Pendientes'}[k]}</span><b>${c[k]}</b></p>`).join('')}</div>`;
const nuevoMenu=b=>menu(b,[{t:'Pegar un texto',i:'pegar',f:()=>anadir()},{t:'Importar archivos',i:'sube',s:'TXT o PDF, uno o varios',f:()=>{anadir();$('#fi').click()}},{t:'Añadir una palabra a mano',i:'editar',f:()=>editar(null,{})}]);

/* ───────── Portada ───────── */
const METAS=[50,100,150,250];
function semana(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);const ini=+d;let n=0;for(const s of M.sess.values())n+=s.r.filter(r=>s.d+r[0]*1000>=ini).length;return n}
const abiertas=()=>[...M.sess.values()].filter(s=>!s.fin&&s.q.some(id=>M.entries.has(id))).sort((a,b)=>(b.t||0)-(a.t||0));
function home(){
 const E=todos(),c={pend:0,apr:0,sab:0,rep:0};E.forEach(e=>c[pr(e.id).st]++);const ab=abiertas()[0],rec=E.length?recomienda():null,meta=M.marks.get('meta|semana')?.v||0,sem=semana();
 pinta('home',`${job?`<div class="card" aria-live="polite"><p style="display:flex;gap:12px;align-items:center"><i class="spin"></i>${esc(job.txt)}</p></div>`:''}
 ${ab?`<div class="card"><h2>Sesión sin terminar</h2><p>${plural(Object.keys(ab.vis).length,'tarjeta vista','tarjetas vistas')} de ${ab.q.length}${ab.r.length?`, ${plural(ab.r.length,'respuesta','respuestas')}`:''}. ${minutos(ab.te+ab.tj)} de trabajo.</p><div class="fila"><button class="p" id="seg">Continuar</button><button class="b3" id="cer">Darla por terminada</button></div></div>`:''}
 ${E.length?`<div class="card con">${ilu('volumen','marca')}<div class="deja"><h2 style="font-size:1.9rem;line-height:1;margin:0">${E.length}</h2><p class="sub2" style="margin:2px 0 26px">${E.length===1?'palabra':'palabras'} de ${plural(autores().length,'autor','autores')}</p></div>${reparto(c,E.length)}<button class="${ab?'':'p '}wide" id="est" style="margin-top:20px">Preparar una sesión</button></div>`
 :`<div class="card">${vacio('capsa','Añade un pasaje latino. Vocabula elegirá las palabras que más complicarían una traducción sin diccionario y preparará sus fichas.',`<button class="p" id="add0">Añadir un texto</button>${get('book',[]).length?'<br><button class="b3" id="bk0">Traer las palabras de mi cuaderno</button>':''}`)}</div>`}
 <div class="g2 tres"><button id="txs">${ico('texto')}<span><b>Textos</b><small>${M.texts.size||'Ninguno'}</small></span></button><button id="lis">${ico('libros')}<span><b>Léxico</b><small>Buscar</small></span></button><button id="sta">${ico('datos')}<span><b>Progreso</b><small>Estadísticas</small></span></button></div>
 ${rec?`<div class="card"><h2>Recomendación</h2><p>${esc(rec.txt)}</p><button class="wide" id="rec" style="margin-top:14px">${esc(rec.btn)}</button></div>`:''}
 ${E.length?`<div class="card"><div class="cinta"><h2>Objetivo semanal</h2><button class="b3" id="met" aria-haspopup="menu">${meta?'Cambiar':'Fijar'}</button></div>${meta?`<p style="margin-bottom:10px">${sem} de ${meta} respuestas esta semana.</p><div class="bar" role="progressbar" aria-label="Objetivo semanal" aria-valuenow="${Math.min(sem,meta)}" aria-valuemin="0" aria-valuemax="${meta}"><i style="width:${Math.min(100,sem/meta*100)}%"></i></div>`:'<p>Fija cuántas respuestas quieres hacer cada semana.</p>'}</div>`:''}`,'Vocabula',null,`<button id="add" aria-haspopup="menu">${ico('mas')}Nuevo</button>`);
 back=null;
 const g=(q,f)=>{if($(q))$(q).onclick=f};
 g('#seg',()=>sesion(ab.id));g('#cer',()=>{ab.fin=Date.now();save('sess',ab);home();toast('Sesión cerrada. Tus respuestas cuentan','ok')});g('#est',()=>config());g('#add0',()=>anadir());g('#add',e=>nuevoMenu(e.currentTarget));g('#bk0',()=>fromBook(get('book',[]).filter(x=>!inVoc(x))));
 g('#rec',()=>rec.id?ficha(rec.id):config(rec.cfg));g('#txs',textos);g('#lis',()=>lexico());g('#sta',stats);
 g('#met',e=>menu(e.currentTarget,[...METAS,0].map(n=>({t:n?n+' respuestas':'Sin objetivo',i:n===meta?'ok':n?'reloj':'cerrar',f:()=>{save('marks',{id:'meta|semana',...M.marks.get('meta|semana'),v:n});const y=scrollY;home();scrollTo(0,y)}}))));
}
/* Lo que conviene hacer hoy, para la pantalla de inicio */
function hoy(){
 const ab=abiertas()[0];if(ab)return{t:'Sesión sin terminar',s:`${Object.keys(ab.vis).length} de ${ab.q.length} tarjetas vistas`,b:'Continuar',f:()=>sesion(ab.id)};
 const T=todos().filter(e=>e.sig.length),r=T.filter(e=>pr(e.id).st==='rep').length;if(r)return{t:plural(r,'palabra por repasar','palabras por repasar'),s:'Repaso inteligente',b:'Repasar',f:()=>config({est:'rep',n:Math.min(20,r),juego:'int'})};
 const p=T.filter(e=>pr(e.id).st==='pend').length;if(p)return{t:plural(p,'palabra sin estudiar','palabras sin estudiar'),s:'Empieza una sesión corta',b:'Estudiar',f:()=>config({est:'pend',n:Math.min(15,p)})};return null}

/* ───────── Añadir textos ───────── */
const selAutor=(id,val)=>`<input id="${id}" list="auts" value="${esc(val||'')}" placeholder="Sin identificar" autocapitalize="words"><datalist id="auts">${uniq([...authors(),...AUT]).sort((a,b)=>a.localeCompare(b,'es')).map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`;
function anadir(pre){
 const d=pre||get('vdraft',{});
 pinta('add',`<div class="card"><label class="f" style="margin-top:0"><small>Texto latino</small><textarea id="la" lang="la" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Pega aquí el pasaje" style="min-height:200px">${esc(d.la||'')}</textarea></label>
 <label class="fl wide">${ico('sube')}Importar TXT o PDF<input type="file" id="fi" multiple accept=".txt,.md,.pdf,text/plain,application/pdf"></label><p id="fis" class="sub2" aria-live="polite"></p></div>
 <div class="card"><label class="f" style="margin-top:0"><small>Autor. Si lo dejas vacío, intentaré identificarlo</small>${selAutor('au',d.autor)}</label><label class="f"><small>Obra</small><input id="ob" value="${esc(d.obra||'')}"></label><details class="mas" ${d.lugar||d.ref||d.obs?'open':''}><summary>Más datos<small>Pasaje y notas</small></summary><label class="f" style="margin-top:0"><small>Libro, capítulo o apartado</small><input id="lu" value="${esc(d.lugar||'')}"></label><label class="f"><small>Referencia exacta del pasaje</small><input id="re" value="${esc(d.ref||'')}"></label><label class="f"><small>Observaciones</small><textarea id="no">${esc(d.obs||'')}</textarea></label><div style="height:14px"></div></details>
 <small style="margin:16px 0 8px">Selección de vocabulario</small>${seg('amp',[['0','Lo más difícil'],['1','Amplia']],d.amp||'0','Selección')}
 <button class="p wide" id="ga" style="margin-top:18px">Guardar y extraer vocabulario</button><button class="wide b3" id="gs">Solo guardar el texto</button></div>`,'Nuevo texto',()=>M.texts.size?textos():home());
 const lee=()=>({la:$('#la').value,autor:$('#au').value.trim(),obra:$('#ob').value.trim(),lugar:$('#lu').value.trim(),ref:$('#re').value.trim(),obs:$('#no').value.trim(),amp:v.querySelector('[data-seg=amp] [aria-pressed=true]').dataset.x});
 const draft=()=>put('vdraft',lee());v.querySelectorAll('input:not([type=file]),textarea').forEach(e=>e.addEventListener('input',draft));
 onSeg('amp',draft);
 $('#fi').onchange=async e=>{const fs=[...e.target.files],p=$('#fis');if(!fs.length)return;const ok=[];
  for(const [i,f] of fs.entries()){p.textContent=`Leyendo ${f.name} (${i+1} de ${fs.length})…`;try{const t=await leeFichero(f);if(tok(t).length<3)throw Error(/pdf$/i.test(f.name)?'no contiene texto que se pueda extraer; parece un PDF escaneado':'está vacío');ok.push([f.name,t])}catch(x){toast(`${f.name}: ${x.message||'no se puede leer'}`,'err')}}
  if(!p.isConnected)return;e.target.value='';
  if(!ok.length)return p.textContent='No se ha podido importar nada.';
  if(ok.length===1&&!$('#la').value.trim()){$('#la').value=ok[0][1];const d=deNombre(ok[0][0]);if(d&&!$('#au').value.trim()){$('#au').value=d.autor;if(!$('#ob').value.trim())$('#ob').value=d.obra}draft();p.textContent='Texto importado. Repásalo antes de guardarlo: los PDF pueden traer títulos o notas.';return}
  const b=lee();ok.forEach(([n,t])=>{const d=!b.autor&&deNombre(n);nuevoTexto(d?{...b,...d,obra:b.obra||d.obra,la:t}:{...b,la:t,ref:b.ref||n.replace(/\.\w+$/,'')})});toast(`${plural(ok.length,'texto guardado','textos guardados')}${b.autor?' en '+canon(b.autor):''}. Ábrelos para extraer su vocabulario.`,'ok');textos()};
 const guarda1=()=>{const d=lee();if(tok(d.la).length<3){toast('Escribe o pega un texto latino','err');return}const same1=[...M.texts.values()].find(x=>nl(x.la)===nl(d.la));put('vdraft',{});if(same1){toast('Ese texto ya estaba guardado');return same1}return nuevoTexto(d)};
 $('#gs').onclick=()=>{const n=M.texts.size,t=guarda1();if(t){texto(t.id);if(M.texts.size>n)toast('Texto guardado','ok')}};
 $('#ga').onclick=()=>{const amp=lee().amp==='1',t=guarda1();if(t){texto(t.id);procesa(t.id,amp)}};
}
function nuevoTexto(d){const t={id:uid(),la:d.la.trim(),autor:canon(d.autor),obra:d.obra||'',lugar:d.lugar||'',ref:d.ref||'',obs:d.obs||'',atr:d.autor?'manual':'desc',src:[],just:'',d:Date.now()};save('texts',t);lexOk().then(o=>{if(o&&M.texts.has(t.id))cruzar(t)});return t}
async function leeFichero(f){
 if(f.size>40e6)throw Error('pesa demasiado');const buf=await f.arrayBuffer();
 if(/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name))return leePdf(buf);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1252').decode(buf)}
}
async function leePdf(buf){
 let L;try{L=await import('./pdf.min.js')}catch(e){throw Error('no se ha podido cargar el lector de PDF')}
 L.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.js',location.href).href;
 let d;try{d=await L.getDocument({data:buf,isEvalSupported:false}).promise}catch(e){throw Error(e.name==='PasswordException'?'está protegido con contraseña':'no es un PDF válido')}
 const pg=[];for(let i=1;i<=d.numPages;i++){const c=await(await d.getPage(i)).getTextContent();let s='';for(const x of c.items)s+=x.str+(x.hasEOL?'\n':'');pg.push(s)}
 d.loadingTask?.destroy?.();
 return limpiaTexto(pg.join('\n'));
}
/* Ediciones con numeración al margen (3.1.1.1, 5, 2.1…): el latín no usa cifras arábigas, así que se quitan todas.
   Si hay palabras partidas a final de línea es prosa y se recompone el párrafo; si no, se respeta el verso. */
function limpiaTexto(t){
 t=t.replace(/[\u00ad\u200b\u200c\u200d\ufeff†]/g,'').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n');
 t=t.replace(/(^|\s)\(?§?\d[\d.]*\)?(?=\s|$)/g,'$1').replace(/ *\n */g,'\n').replace(/[ \t]+/g,' ');
 const prosa=/\p{Ll}-\n\s*\p{Ll}/u.test(t);t=t.replace(/(\p{Ll})-\n\s*(\p{Ll})/gu,'$1$2');
 return(prosa?t.replace(/\n+/g,' '):t.replace(/\n{2,}/g,'\n')).trim();
}
/* «Cicerón- Ad Atticum. I.1.pdf» → autor y obra */
function deNombre(n){const m=n.replace(/\.\w+$/,'').replace(/_/g,' ').match(/^\s*([^-–—]+?)\s*[-–—]+\s*(.+?)[. ]*$/);const a=m&&canon(m[1]);return m&&authors().concat(AUT).includes(a)?{autor:a,obra:m[2].replace(/\s+/g,' ')}:null}
function textos(){
 const T=[...M.texts.values()].sort((a,b)=>(a.autor||'~').localeCompare(b.autor||'~','es')||a.d-b.d),n=new Map();todos().forEach(e=>uniq(e.occ.map(o=>o.tx)).forEach(i=>i&&n.set(i,(n.get(i)||0)+1)));
 pinta('textos',`${T.length?uniq(T.map(t=>t.autor)).map(a=>`<div class="card"><h2>${esc(a||'Autor sin identificar')}</h2>${T.filter(t=>t.autor===a).map(t=>`<button class="wl" data-t="${esc(t.id)}"><b>${esc([t.obra,t.lugar,t.ref].filter(Boolean).join(', ')||'Sin título')}</b><small>${esc(t.la.slice(0,80))}…</small><small>${plural(n.get(t.id)||0,'palabra','palabras')}${t.atr==='prob'?' · atribución probable':''}</small></button>`).join('')}</div>`).join(''):`<div class="card">${vacio('capsa','Aquí reunirás los pasajes que trabajes, ordenados por autor.','<button class="p" id="add0">Añadir el primero</button>')}</div>`}`,'Mis textos',home,`<button class="p" id="add" aria-haspopup="menu">${ico('mas')}Nuevo</button>`);
 $('#add').onclick=e=>nuevoMenu(e.currentTarget);if($('#add0'))$('#add0').onclick=()=>anadir();on('[data-t]',b=>texto(b.dataset.t));
}
const ATR={conf:'Autoría confirmada',prob:'Atribución probable',desc:'Autoría desconocida',manual:'Autoría asignada por ti'};
async function texto(id){
 const t=M.texts.get(id);if(!t)return textos();cur=id;const E=todos().filter(e=>e.occ.some(o=>o.tx===id)).sort((a,b)=>a.lema.localeCompare(b.lema,'la')),forms=new Set(E.flatMap(e=>e.occ.filter(o=>o.tx===id).flatMap(o=>tok(o.form).map(x=>nl(x.w)))));
 const n0=nav,rev=await kvGet('rev|'+id);if(cur!==id||nav!==n0)return;
 const conf=t.atr==='conf'||t.atr==='manual',R=[t.lugar,t.ref].filter(Boolean).join(', ');
 pinta('texto',`<div class="card"><h2 style="margin-bottom:4px">${esc(cita({autor:t.autor,obra:t.obra,ref:R}))}</h2><small>${ATR[t.atr]}</small>${t.just?`<p style="margin-top:8px">${esc(t.just)}</p>`:''}${t.src?.length?`<ul style="margin-top:8px">${t.src.map(s=>`<li>${/^https:/.test(s.u||'')?`<a href="${esc(s.u)}" target="_blank" rel="noopener" style="color:inherit">${esc(s.t)}</a>`:esc(s.t)}</li>`).join('')}</ul>`:''}${t.obs?`<p style="margin-top:12px;white-space:pre-wrap">${esc(t.obs)}</p>`:''}
 ${conf?'':`<div class="fila">${t.atr==='prob'?'<button id="cfm">Dar por buena la atribución</button>':'<button id="asg">Asignar autor</button>'}<button class="b3" id="idn">${t.just?'Volver a buscar':'Buscar la autoría'}</button></div>`}</div>
 <div class="card" id="job" aria-live="polite" ${job?.id===id?'':'hidden'}><div style="display:flex;gap:12px;align-items:center"><i class="spin"></i><p style="flex:1">${job?.id===id?esc(job.txt):''}</p></div><button class="wide b3" id="stop">Detener y quedarme con lo que hay</button></div>
 ${rev?`<div class="card"><h2>Vocabulario por revisar</h2><p>Hay ${plural(rev.items.length,'ficha preparada','fichas preparadas')} que aún no has guardado.</p><button class="p wide" id="rev" style="margin-top:14px">Revisar</button></div>`:''}
 <div class="card">${latin(t.la,x=>esc(x).replace(/\p{L}[\p{L}\u0300-\u036f]*/gu,w=>`<span class="lw${forms.has(nl(w))?' kn':''}" role="button" tabindex="0">${w}</span>`),t.ref)}<small style="margin-top:12px">Toca una palabra para consultarla. Las señaladas ya están en tu léxico.</small></div>
 ${E.length?`<div class="card"><div class="cinta"><h2>${plural(E.length,'palabra','palabras')} de este texto</h2></div><button class="${rev?'':'p '}wide" id="es1" style="margin:0 0 14px">Estudiarlas</button>${E.slice(0,8).map(fila).join('')}${E.length>8?`<button class="wide b3" id="tod">Ver las ${E.length} en el léxico</button>`:''}</div>`:''}
 ${rev?'':`<div class="card"><h2>${E.length?'Buscar más vocabulario':'Vocabulario'}</h2><p>${get('key','')?'Elegiré las palabras que más dificultarían una traducción sin diccionario y prepararé sus fichas.':'Sin clave de IA, elegiré las palabras por su rareza y sus significados saldrán de una traducción automática. Con clave (Ajustes) las fichas son mucho mejores.'}</p><div class="fila"><button class="${E.length?'':'p'}" id="x0">Lo más difícil</button><button class="${E.length?'':'b3'}" id="x1">Selección amplia</button></div></div>`}`,'Texto',textos,PTS);
 place={autor:t.atr==='desc'?'':t.autor,obra:t.obra,ref:t.ref,tx:id};
 const g=(q,f)=>{if($(q))$(q).onclick=f};
 on('[data-e]',b=>ficha(b.dataset.e,()=>texto(id)));
 g('#idn',()=>autoria(id));g('#goo',()=>autoria(id,true));g('#cfm',()=>{t.atr='manual';save('texts',t);texto(id)});g('#rev',()=>revisar('rev|'+id));
 g('#x0',()=>procesa(id,false));g('#x1',()=>procesa(id,true));g('#es1',()=>config({texto:id,autores:[],n:Math.min(50,E.length)}));g('#stop',()=>{if(job)job.stop=true;$('#stop').disabled=true});
 const datos=()=>{const d=hoja(`<div class="cinta"><h2>Datos del texto</h2><button class="ib b3" id="cx" aria-label="Cerrar">${ico('cerrar')}</button></div><label class="f" style="margin-top:0"><small>Autor</small>${selAutor('au',t.autor)}</label><label class="f"><small>Obra</small><input id="ob" value="${esc(t.obra)}"></label><label class="f"><small>Libro, capítulo o apartado</small><input id="lu" value="${esc(t.lugar)}"></label><label class="f"><small>Referencia</small><input id="re" value="${esc(t.ref)}"></label><label class="f"><small>Observaciones</small><textarea id="no">${esc(t.obs)}</textarea></label><button class="p wide" id="gu" style="margin-top:18px">Guardar cambios</button>`);d.querySelector('#cx').onclick=()=>d.remove();
  d.querySelector('#gu').onclick=()=>{const x=k=>d.querySelector(k).value.trim(),a=canon(x('#au'));if(a!==t.autor){t.autor=a;t.atr=a?'manual':'desc';if(a){t.src=[];t.just=''}}t.obra=x('#ob');t.lugar=x('#lu');t.ref=x('#re');t.obs=x('#no');save('texts',t);d.remove();toast('Datos guardados','ok');texto(id)}};
 const borra=()=>confirma('¿Eliminar este texto?',E.length?`Sus ${E.length} palabras se quedan en tu léxico, pero pierden este contexto. No se puede deshacer.`:'No se puede deshacer.','Eliminar',()=>{const w=todos().filter(e=>e.occ.some(o=>o.tx===id)).map(e=>({...e,occ:e.occ.filter(o=>o.tx!==id)}));if(w.length)saveAll('entries',w);del('texts',id);kvDel('rev|'+id);textos();toast('Texto eliminado')});
 g('#asg',datos);g('#tod',()=>lexico({...F0(),texto:id}));
 g('#acc',e=>menu(e.currentTarget,[{t:'Editar datos',i:'editar',f:datos},{t:conf?'Comprobar la autoría':'Buscar la autoría',i:'buscar',s:'En tu banco y en Vicifons',f:()=>autoria(id)},get('key','')&&{t:'Buscar también en Google',i:'buscar',s:'Puede tener coste según tu plan',f:()=>autoria(id,true)},{t:'Eliminar este texto',i:'borrar',x:1,f:borra}]));
}
function trabajo(id,txt){if(!job||job.id!==id)job={id,txt,stop:false};job.txt=txt;const e=$('#job');if(scr==='texto'&&cur===id&&e){e.hidden=false;e.querySelector('p').textContent=txt}}
const finJob=()=>{job=null;if(scr==='texto'&&cur)$('#job')&&($('#job').hidden=true)};
async function autoria(id,google,encadenado){
 const t=M.texts.get(id);if(!t||(job&&!encadenado))return;trabajo(id,google?'Buscando el pasaje en Google…':'Buscando el pasaje en tu banco y en Vicifons…');
 try{const r=await identificar(t,google);const n=M.texts.get(id);if(!n)return;
  if(n.atr==='manual'&&n.autor){r.just=r.autor?(r.autor===n.autor?'La búsqueda coincide con el autor que asignaste. ':`Ojo: la búsqueda apunta a ${r.autor}${r.obra?', '+r.obra:''}. `)+(r.just||''):'La búsqueda no aporta nada concluyente. '+(r.just||'')}
  else if(r.autor||!n.autor){n.autor=r.autor||'';if(r.obra&&!n.obra)n.obra=r.obra;if(r.lugar&&!n.lugar)n.lugar=r.lugar;if(r.ref&&!n.ref)n.ref=r.ref;n.atr=r.atr}
  n.just=r.just;n.src=r.src;save('texts',n)}
 finally{if(!encadenado){finJob();if(scr==='texto'&&cur===id)texto(id)}}
}
async function procesa(id,amplio){
 if(job)return toast('Ya hay un análisis en marcha');let t=M.texts.get(id);
 try{if(!t.autor)await autoria(id,false,true);trabajo(id,'Leyendo el texto…');t=M.texts.get(id);if(!t)return;
  let items,ia=!!get('key','');const prog=(i,n,m)=>trabajo(id,`Preparando fichas${n>1?` (parte ${i+1} de ${n})`:''}: ${m}`);
  items=ia?await analizar(t,amplio,prog,()=>job?.stop):await analizarLocal(t,amplio,prog);
  if(!items.length)return toast('No he encontrado palabras difíciles en este texto');
  await kvSet('rev|'+id,{tx:id,items});
  if(scr==='texto'&&cur===id){finJob();return await revisar('rev|'+id)}toast('Vocabulario listo para revisar en «Mis textos»');
 }catch(e){aviso(e)}
 finally{finJob();if(scr==='texto'&&cur===id)texto(id)}
}
function aviso(e){toast(e.name==='AbortError'?'Google tarda demasiado. Vuelve a intentarlo':e instanceof TypeError?'No se pudo conectar. Tu texto está guardado':e.message,'err');if(e.badKey&&e.status)put('key','')}

/* ───────── Revisión antes de guardar ───────── */
async function revisar(k){
 const r=await kvGet(k);if(!r?.items?.length){kvDel(k);return home()}
 const it=r.items,vuelve=()=>r.tx&&M.texts.has(r.tx)?texto(r.tx):r.libro?book():home();
 const ya=it.map(x=>!!buscar(x));
 pinta('revisar',`<div class="card"><div class="cinta" style="align-items:flex-start"><p>Marca las palabras que quieres guardar. Las que discrepan del léxico vienen sin marcar.</p><button class="b3" id="tds" style="flex:none">Todas</button></div>${it.map((x,i)=>`<div class="cx"><label class="chk" style="margin:0;align-items:flex-start"><input type="checkbox" data-i="${i}" ${x.ver.s==='disc'||!x.sig.length?'':'checked'}><span><b class="lat" style="font-size:1.35rem">${esc(x.enun||x.lema)}</b><small>${esc(gramatica(x))}${ya[i]?' · ya la tienes: se añadirá este contexto':''}</small>${esc(x.sig.join('; '))||'<i>Sin significado: complétalo después</i>'}</span></label>${x.occ.frag?`<p lang="la" class="lat" style="font-size:1.1rem">${resalta(x.occ.frag,x.occ.form)}</p>`:''}${x.occ.sig?`<small>Aquí: ${esc(x.occ.sig)}</small>`:''}${x.ver.s!=='ok'?`<div class="ver ${x.ver.s}">${esc(x.ver.x)}</div>`:''}</div>`).join('')}</div>
 <div class="pie"><button class="b3 bx" id="no">Descartar</button><button class="p" id="ok"></button></div>`,'Revisar',vuelve);
 const sel=()=>[...v.querySelectorAll('[data-i]:checked')].map(e=>+e.dataset.i),txt=()=>{$('#ok').textContent=`Guardar ${plural(sel().length,'palabra','palabras')}`;$('#ok').disabled=!sel().length;$('#tds').textContent=v.querySelector('[data-i]:not(:checked)')?'Todas':'Ninguna'};txt();
 v.querySelectorAll('[data-i]').forEach(e=>e.onchange=txt);
 $('#tds').onclick=()=>{const c=[...v.querySelectorAll('[data-i]')],a=c.some(x=>!x.checked);c.forEach(x=>x.checked=a);txt()};
 $('#ok').onclick=()=>{const w=new Map();let n=0;const t=r.tx&&M.texts.get(r.tx);
  sel().forEach(i=>{const x=it[i],o={...x.occ,...(r.tx?{tx:r.tx}:x.meta)};if(t)o.n=Math.max(1,cuenta(t.la,x));const g=guarda(x,o);w.set(g.e.id,g.e);if(g.nueva)n++});
  saveAll('entries',[...w.values()]);kvDel(k);toast(`${plural(n,'palabra nueva','palabras nuevas')}${w.size-n?`; ${plural(w.size-n,'ya estaba y suma','ya estaban y suman')} un contexto`:''}.`,'ok');vuelve()};
 $('#no').onclick=()=>confirma('¿Descartar estas fichas?','Tendrás que volver a extraer el vocabulario para recuperarlas.','Descartar',()=>{kvDel(k);vuelve()});
}

/* ───────── Desde el cuaderno, el diccionario y las prácticas ───────── */
async function fromBook(ws){
 if(!ws.length)return;if(job)return toast('Ya hay un análisis en marcha');
 job={id:'libro',txt:'Preparando las palabras de tu cuaderno…'};const d=hoja('<h2>Llevar a Vocabula</h2><p id="lb" aria-live="polite">Buscando los lemas…</p>'),say=t=>{const e=d.querySelector('#lb');if(e)e.textContent=t};
 try{const lex=await lexOk(),out=[],meta=x=>({autor:canon(x.a),obra:x.o||'',ref:x.r||''}),k=get('key','');
  if(k)for(let i=0;i<ws.length;i+=15){const g=ws.slice(i,i+15);say(`Preparando fichas: ${i} de ${ws.length}`);
   const r=await pideFichas(`Redacta la ficha léxica de cada una de estas palabras latinas, guardadas por un opositor de Latín. Devuelve una ficha por palabra y en "forma" copia la palabra tal cual. No tienen texto: deja vacíos contextual, fragmento y traduccion. La nota entre paréntesis es lo que el opositor apuntó; respeta su sentido.\n${REGLAS}\n\nPALABRAS:\n${g.map(x=>`${x.w} (${x.a?'de '+x.a+'; ':''}${String(x.s||'').slice(0,160)})`).join('\n')}`);
   for(const x of g){const y=r.find(z=>nl(z.occ.form)===nl(x.w));if(y){y.occ={form:x.w,sig:'',frag:x.f||'',trad:''};const c=contrasta(y);c.meta=meta(x);out.push(c)}}}
  for(const x of ws)if(!out.some(o=>nl(o.occ.form)===nl(x.w)&&o.meta.autor===canon(x.a))){const c=lex?lemmas(x.w):[],s=String(x.s||'').replace(/\(en inglés\)/g,'').split(';').map(y=>y.trim()).filter(Boolean).slice(0,5);
   const y=c[0]?await deLexico(c[0],x.w,'',s.length?s:undefined):{lema:x.w,cat:'otra',enun:x.w,g:'',cl:'',sig:s,dif:3,rel:[],src:'cuaderno',occ:{form:x.w,sig:'',frag:'',trad:''},ver:{s:'no',x:'No figura en el léxico de referencia. Contrástalo.'}};
   if(c.length>1&&y.ver.s==='ok'&&nl(c[0].lema)!==nl(c[1].lema))y.ver={s:'no',x:`Hay varios lemas posibles; he elegido el más frecuente. Otros: ${c.slice(1,4).map(z=>z.enun).join('; ')}.`};
   y.meta=meta(x);out.push(y)}
  await kvSet('rev|libro',{libro:1,items:out});d.remove();revisar('rev|libro');
 }catch(e){d.remove();aviso(e)}finally{job=null}
}
async function capture(w,m={}){
 const d=hoja(`<h2 class="lat" style="font-size:1.7rem">${esc(w)}</h2><div id="cp" aria-live="polite"><p>Preparando la ficha…</p></div><button class="wide b3" id="cx">Cerrar</button>`),box=d.querySelector('#cp');d.querySelector('#cx').onclick=()=>d.remove();
 const frase=m.ctx?fraseDe(m.ctx,w):'',occ={form:w,frag:frase,sig:'',trad:'',...(m.tx&&M.texts.has(m.tx)?{tx:m.tx}:{autor:canon(m.autor),obra:m.obra||'',ref:m.ref||''})};
 await lexOk();const cs=lemmas(w).slice(0,5);
 const fin=(x,o)=>{const g=guarda(x,o);save('entries',g.e);box.innerHTML=`<p><b>${esc(g.e.enun)}</b><small>${esc(gramatica(g.e))}</small>${esc(g.e.sig.join('; '))}</p><p style="margin-top:10px">${g.nueva?'Añadida a tu léxico.':'Ya la tenías: he añadido este contexto.'}</p>`;if(scr==='texto'&&document.body.dataset.s==='voc'&&cur===m.tx)d.querySelector('#cx').onclick=()=>{d.remove();const y=scrollY;texto(cur).then(()=>scrollTo(0,y))}};
 const elige=nota=>{if(!cs.length){box.innerHTML=`<p>${nota||''}No encuentro esta forma en el léxico. Puedes crear la ficha a mano.</p><button class="p wide" id="mano">Crear ficha</button>`;box.querySelector('#mano').onclick=()=>{d.remove();editar(null,{lema:w,occ:[occ]})};return}
  box.innerHTML=`<p>${nota||''}${cs.length>1?'Elige el lema que corresponde:':'¿Es esta?'}</p>${cs.map((c,i)=>`<button class="wide op" data-c="${i}" style="text-align:left;border-radius:16px"><b>${esc(c.enun)}</b><small>${esc(gramatica({...c,tipo:VTIPO[c.g]||''}))}</small></button>`).join('')}`;
  box.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{const c=cs[b.dataset.c];box.innerHTML='<p>Guardando…</p>';const x=await deLexico(c,w,'');fin(x,occ)})};
 if(!get('key',''))return elige();
 try{const r=await pideFichas(`Redacta la ficha léxica de la palabra latina "${w}"${m.ctx?' tal como se usa en el texto':' (sin texto: deja vacíos contextual, fragmento y traduccion)'}. Devuelve un array con una sola ficha.\n${REGLAS}${pista(w)}${m.ctx?`\n\nTEXTO${m.autor?' de '+m.autor:''}:\n${m.ctx.slice(0,3000)}`:''}`);
  const x=r[0]&&contrasta({...r[0],occ:{...r[0].occ,form:w}},m.ctx||'');if(!d.isConnected&&!x)return;if(!x)return elige();
  if(x.ver.s==='disc'){box.innerHTML=`<p><b>${esc(x.enun)}</b><small>${esc(gramatica(x))}</small>${esc(x.sig.join('; '))}</p><div class="ver disc">${esc(x.ver.x)}</div><button class="p wide" id="si">Guardar así</button><button class="wide" id="ot">Elegir otro lema</button>`;box.querySelector('#si').onclick=()=>fin(x,{...occ,...x.occ});box.querySelector('#ot').onclick=()=>elige()}
  else fin(x,{...occ,...x.occ,frag:x.occ.frag||occ.frag})}
 catch(e){if(e.badKey&&e.status)put('key','');elige('La IA no ha respondido. ')}
}
function fromPractice(f){const p=placeOf(f),t=[...M.texts.values()].find(x=>nl(x.la)===nl(f.la))||nuevoTexto({la:f.la,autor:p.autor,obra:p.obra,ref:p.ref});texto(t.id).then(()=>{if(!todos().some(e=>e.occ.some(o=>o.tx===t.id&&o.sig)))procesa(t.id,false)})}

/* ───────── Léxico: filtros, lista y ficha ───────── */
const F0=()=>({q:'',autores:[],obra:'',texto:'',cats:[],dif:[],est:'todas',esp:'',min:0,ord:'az',n:60});
const ESTF=[['todas','Todas'],['pend','Pendientes'],['apr','En aprendizaje'],['rep','Necesitan repaso'],['sab','Aprendidas'],['fallo','He fallado'],['hab','Fallo a menudo'],['fav','Favoritas']];
const ESP=[['','Todo'],['reg','Con régimen'],['fa','Falsos amigos'],['irr','Verbos irregulares, deponentes y defectivos'],['expr','Expresiones'],['dud','Sin verificar']];
function pasa(e,f){
 const p=pr(e.id);
 if(f.autores?.length&&!autoresDe(e).some(a=>f.autores.includes(a)))return false;
 if(f.obra&&!e.occ.some(o=>occA(o).obra===f.obra))return false;
 if(f.texto&&!e.occ.some(o=>o.tx===f.texto))return false;
 if(f.cats?.length&&!f.cats.includes(e.cat))return false;
 if(f.dif?.length&&!f.dif.map(Number).includes(e.dif))return false;
 if(f.min&&veces(e)<f.min)return false;
 if(f.est&&f.est!=='todas'){if(f.est==='fallo'?!falla(p):f.est==='hab'?!habitual(p):f.est==='fav'?!fav(e.id):p.st!==f.est)return false}
 if(f.esp&&!(f.esp==='reg'?e.reg:f.esp==='fa'?e.fa:f.esp==='irr'?e.cat==='verbo'&&(e.cl==='irr'||e.tipo):f.esp==='expr'?e.cat==='expr':e.ver?.s!=='ok'))return false;
 if(f.q){const q=nes(f.q).trim(),l=nl(f.q);if(!(l&&(nl(e.lema).includes(l)||nl(e.enun).includes(l)||e.occ.some(o=>nl(o.form).includes(l))))&&!nes([...e.sig,...e.occ.map(o=>o.sig||'')].join(' ')).includes(q))return false}
 return true;
}
const ORD={az:['Alfabético',(a,b)=>nl(a.lema)<nl(b.lema)?-1:1],fr:['Más frecuentes en mis textos',(a,b)=>veces(b)-veces(a)],di:['Más difíciles',(a,b)=>b.dif-a.dif],re:['Más recientes',(a,b)=>b.d-a.d],fa:['Las que más me cuestan',(a,b)=>{const x=pr(a.id),y=pr(b.id),s=p=>p.ko?p.ko/(p.ok+p.ko)+p.ko/100:0;return s(y)-s(x)}]};
const fila=e=>`<button class="wl" data-e="${esc(e.id)}"><span class="wt"><b lang="la">${esc(e.enun)}</b>${estado(e.id)}</span><span>${esc(e.sig.slice(0,3).join('; '))||'<i>Sin significado</i>'}</span><small>${esc(CAT[e.cat])}${autoresDe(e).length?' · '+esc(autoresDe(e).join(', ')):''}${fav(e.id)?' · favorita':''}</small></button>`;
const opt=(o,sel)=>o.map(([x,t])=>`<option value="${esc(x)}" ${String(x)===String(sel)?'selected':''}>${esc(t)}</option>`).join('');
function lexico(f){
 filt=f||filt||F0();const obras=uniq(todos().flatMap(e=>e.occ.map(o=>occA(o)).filter(a=>!filt.autores.length||filt.autores.includes(a.autor)).map(a=>a.obra)).filter(Boolean)).sort();
 pinta('lexico',`<div class="card"><input type="search" id="q" placeholder="Buscar en latín o en español" aria-label="Buscar" value="${esc(filt.q)}" autocapitalize="off" autocorrect="off"><details class="mas" id="mas" ${filt.ab?'open':''}><summary>Filtros<small id="nf"></small></summary>
 <small>Autores (puedes elegir varios)</small>${chips('autores',autores().map(a=>[a,a]),filt.autores,true)}
 <label class="f"><small>Estado</small><select id="est">${opt(ESTF,filt.est)}</select></label>
 <small style="margin:12px 0 5px">Categoría</small>${chips('cats',Object.entries(CAT).filter(([k])=>todos().some(e=>e.cat===k)),filt.cats,true)}
 <small style="margin:12px 0 5px">Dificultad</small>${chips('dif',Object.entries(DIF),filt.dif,true)}
 <label class="f"><small>Obra</small><select id="obra">${opt([['','Todas'],...obras.map(o=>[o,o])],filt.obra)}</select></label>
 <label class="f"><small>Texto</small><select id="texto">${opt([['','Todos'],...[...M.texts.values()].map(t=>[t.id,cita({autor:t.autor,obra:t.obra,ref:[t.lugar,t.ref].filter(Boolean).join(', ')})])],filt.texto)}</select></label>
 <label class="f"><small>Frecuencia en mis textos</small><select id="min">${opt([[0,'Cualquiera'],[2,'Al menos 2 veces'],[3,'Al menos 3 veces'],[5,'Al menos 5 veces']],filt.min)}</select></label>
 <label class="f"><small>Repertorios</small><select id="esp">${opt(ESP,filt.esp)}</select></label>
 <button class="wide b3" id="lim" style="margin-bottom:8px">Quitar filtros</button></details></div>
 <div class="card"><div id="li" aria-live="polite"></div></div>`,'Léxico',home,`<button id="nue">${ico('mas')}Palabra</button>`);
 const li=()=>{const r=todos().filter(e=>pasa(e,filt)).sort(ORD[filt.ord][1]),n=filt.autores.length+filt.cats.length+filt.dif.length+(filt.est!=='todas')+!!filt.obra+!!filt.texto+!!filt.min+!!filt.esp;$('#nf').textContent=n?plural(n,'activo','activos'):'ninguno';
  $('#li').innerHTML=`<div class="cinta"><h2>${plural(r.length,'palabra','palabras')}</h2><button class="b3" id="ord" aria-haspopup="menu" aria-label="Orden: ${ORD[filt.ord][0]}">${ico('cambia')}${{az:'A a Z',fr:'Frecuencia',di:'Dificultad',re:'Recientes',fa:'Más falladas'}[filt.ord]}</button></div>${r.length&&r.length<=50&&r.length<M.entries.size?`<button class="wide" id="esl" style="margin:0 0 12px">Estudiar ${r.length===1?'esta palabra':'estas '+r.length}</button>`:''}`+(r.slice(0,filt.n).map(fila).join('')||(M.entries.size?'<p>Ninguna palabra cumple estos filtros.</p>':vacio('capsa','Tu léxico está vacío. Añade un texto para empezar.')))+(r.length>filt.n?'<button class="wide b3" id="mm">Mostrar más</button>':'');
  $('#ord').onclick=e=>menu(e.currentTarget,Object.entries(ORD).map(([k,x])=>({t:x[0],i:k===filt.ord?'ok':'cambia',f:()=>{filt.ord=k;li()}})));
  on('[data-e]',b=>ficha(b.dataset.e,()=>lexico()));if($('#mm'))$('#mm').onclick=()=>{filt.n+=60;li()};if($('#esl'))$('#esl').onclick=()=>nuevaSesion(r.filter(e=>e.sig.length).map(e=>e.id),{lim:0,juego:'trad'})};
 $('#q').oninput=e=>{filt.q=e.target.value;filt.n=60;li()};['est','obra','texto','min','esp'].forEach(k=>$('#'+k).onchange=e=>{filt[k]=k==='min'?+e.target.value:e.target.value;li()});
 on('.chips button',b=>{const k=b.parentElement.dataset.k,x=b.dataset.x,i=filt[k].indexOf(x);i<0?filt[k].push(x):filt[k].splice(i,1);b.setAttribute('aria-pressed',i<0);li()});
 $('#mas').ontoggle=e=>filt.ab=e.target.open;$('#lim').onclick=()=>lexico({...F0(),ab:true,ord:filt.ord});$('#nue').onclick=()=>editar(null,{});li();
}
function ficha(id,vuelta){
 const e=M.entries.get(id);if(!e)return lexico();const p=pr(id),vu=vuelta||(()=>lexico()),d=(t,x)=>x?`<dt>${t}</dt><dd>${x}</dd>`:'';
 const L=encodeURIComponent(e.lema.toLowerCase().split(' ')[0]);
 pinta('ficha',`<div class="card"><h2 class="lat" lang="la" style="font-size:2rem;line-height:1.1">${esc(e.enun)}</h2><small>${esc(gramatica(e))}</small>${e.sig.length?`<ul style="margin-top:14px;font-size:1.08rem">${e.sig.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:'<p style="margin-top:14px">Sin significado. Añádelo con «Editar la ficha», en el menú: hasta entonces no saldrá en las tarjetas.</p>'}
 <dl class="fi">${d('Régimen',esc(e.reg))}${d('Construcciones',esc(e.con))}${d('Particularidades',esc(e.part))}${d('Falso amigo',esc(e.fa))}${d('Relacionadas',`<span lang="la">${esc((e.rel||[]).join(', '))}</span>`.replace('<span lang="la"></span>',''))}${d('Para recordarla',esc(e.nota))}${d('Campo',esc(e.campo&&e.campo!=='otro'?e.campo:''))}${d('Dificultad',DIF[e.dif])}${d('En mis textos',plural(veces(e),'aparición','apariciones'))}${d('Frecuencia en latín',FRTXT[e.fr]?FRTXT[e.fr]+' (Whitaker)':'')}</dl>
 <div class="ver ${e.ver?.s||'no'}">${esc(e.ver?.x||'Sin verificar.')}${{ia:' Los significados los ha redactado la IA a partir del texto.',auto:' Los significados proceden de una traducción automática del inglés: revísalos.',cuaderno:' Los significados proceden de tu cuaderno.',base:' Los significados los ha redactado Claude al leer tus textos; no están copiados de un diccionario.',man:''}[e.src]||''}<br>Consultar: <a style="color:inherit" target="_blank" rel="noopener" href="https://logeion.uchicago.edu/${L}">Logeion</a>, <a style="color:inherit" target="_blank" rel="noopener" href="https://www.perseus.tufts.edu/hopper/morph?l=${L}&la=la">Perseus</a></div></div>
 ${e.occ.length?`<div class="card"><h2>Contextos</h2>${e.occ.map(o=>`<div class="cx"><small>${esc(cita(occA(o)))}</small>${o.frag?`<p class="lat" lang="la" style="font-size:1.2rem">${resalta(o.frag,o.form)}</p>`:`<p lang="la">${esc(o.form)}</p>`}${o.trad?`<p>${esc(o.trad)}</p>`:''}${o.sig?`<small>Aquí: ${esc(o.sig)}</small>`:''}</div>`).join('')}</div>`:''}
 <div class="card"><h2>Mi progreso</h2><p style="margin:0 0 14px">${p.ok+p.ko?`${p.ok} aciertos y ${p.ko} fallos.`:'Aún no te he preguntado esta palabra.'}${p.due&&p.st!=='pend'?` Próximo repaso: ${p.due<=Date.now()?'ya':new Date(p.due).toLocaleDateString('es-ES',{day:'numeric',month:'long'})}.`:''}</p>${chips('st',Object.entries(EST),p.st)}</div>`,'Ficha',vu,`<button class="ib" id="fav" aria-pressed="${fav(id)}" aria-label="${fav(id)?'Quitar de favoritas':'Añadir a favoritas'}">${ico('estrella')}</button>${PTS}`);
 on('[data-k=st] button',b=>{marca(id,{st:b.dataset.x,stT:Date.now()});const y=scrollY;ficha(id,vuelta);scrollTo(0,y)});
 $('#fav').onclick=()=>{marca(id,{fav:!fav(id),favT:Date.now()});toast(fav(id)?'Añadida a favoritas':'Quitada de favoritas','ok');const y=scrollY;ficha(id,vuelta);scrollTo(0,y)};
 $('#acc').onclick=x=>menu(x.currentTarget,[{t:'Editar la ficha',i:'editar',f:()=>editar(id,null,vuelta)},e.sig.length&&{t:'Estudiarla ahora',i:'voc',f:()=>nuevaSesion([id],{lim:0,juego:'esc'})},{t:'Eliminar del léxico',i:'borrar',x:1,f:()=>confirma(`¿Eliminar «${e.lema}»?`,'Se borrarán su ficha y sus contextos en todos tus dispositivos. No se puede deshacer.','Eliminar',()=>{del('entries',id);vu();toast('Palabra eliminada')})}]);
}
function editar(id,ini,vuelta){
 const e=id?M.entries.get(id):{lema:'',cat:'sust',enun:'',g:'',cl:'',sig:[],rel:[],dif:3,occ:[],...ini},vu=()=>id?ficha(id,vuelta):lexico();const c=(k,t,val,area)=>`<label class="f"><small>${t}</small>${area?`<textarea id="${k}">${esc(val||'')}</textarea>`:`<input id="${k}" value="${esc(val||'')}">`}</label>`;
 pinta('editar',`<div class="card">${c('lema','Lema',e.lema)}<button class="wide" id="aut">${ico('libros')}Completar desde el léxico</button><label class="f"><small>Categoría</small><select id="cat">${opt(Object.entries(CAT),e.cat)}</select></label>${c('enun','Enunciado',e.enun)}<label class="f"><small>Género (sustantivos)</small><select id="g">${opt([['','—'],...Object.entries(GEN)],e.g)}</select></label><label class="f"><small>Declinación o conjugación</small><select id="cl"></select></label>${c('sig','Significados, uno por línea',e.sig.join('\n'),1)}<details class="mas" ${id&&(e.reg||e.con||e.part||e.fa||e.nota)?'open':''}><summary>Más datos<small>Régimen, usos y notas</small></summary>${c('reg','Régimen',e.reg)}${c('con','Construcciones habituales',e.con)}${c('part','Particularidades',e.part)}${c('fa','Falso amigo',e.fa)}${c('rel','Palabras relacionadas, separadas por comas',(e.rel||[]).join(', '))}${c('nota','Para recordarla',e.nota,1)}<label class="f"><small>Dificultad</small><select id="dif">${opt(Object.entries(DIF),e.dif)}</select></label><div style="height:14px"></div></details>
 ${id?'':`<label class="f"><small>Autor (opcional)</small>${selAutor('au',e.occ[0]?occA(e.occ[0]).autor:'')}</label>`}<button class="p wide" id="ok" style="margin-top:18px">Guardar</button></div>`,id?'Editar ficha':'Nueva palabra',vu);
 const cls=x=>$('#cl').innerHTML=opt([['','—'],...Object.entries(CLASE[$('#cat').value]||{})],x);cls(e.cl);$('#cat').onchange=()=>cls('');
 $('#aut').onclick=async()=>{if(!await lexOk())return toast('No se ha podido cargar el léxico');const r=lemmas($('#lema').value);if(!r.length)return toast('No figura en el léxico');const pon1=x=>{$('#lema').value=x.lema;$('#cat').value=x.cat;$('#enun').value=x.enun;cls(x.cl);$('#g').value=x.cat==='sust'?x.g:'';$('#dif').value=frDif(x.fr)};
  if(r.length===1)return pon1(r[0]);const d=hoja(`<h2>¿Cuál es?</h2>${r.slice(0,6).map((x,i)=>`<button class="wide op" data-c="${i}">${esc(x.enun)}<small>${CAT[x.cat]}</small></button>`).join('')}`);d.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{pon1(r[b.dataset.c]);d.remove()})};
 $('#ok').onclick=async()=>{const x=k=>$('#'+k).value.trim();if(!x('lema'))return toast('Falta el lema','err');
  const n={...e,lema:x('lema'),cat:x('cat'),enun:x('enun')||x('lema'),g:x('cat')==='sust'?x('g'):'',cl:x('cl'),sig:x('sig').split('\n').map(s=>s.trim()).filter(Boolean),reg:x('reg'),con:x('con'),part:x('part'),fa:x('fa'),rel:x('rel').split(',').map(s=>s.trim()).filter(Boolean),nota:x('nota'),dif:+x('dif')};
  await lexOk();const w=verificar(n),au=id?'':x('au');n.ver=w.ver;if(w.row&&!n.fr)n.fr=w.row.fr;
  if(id){if(n.sig.join()!==e.sig.join())n.src='man';save('entries',n);ficha(id,vuelta);return toast('Ficha guardada','ok')}
  n.src='man';const o=e.occ[0]?{...e.occ[0],...(e.occ[0].tx?{}:{autor:canon(au)})}:au?{form:n.lema,autor:canon(au),obra:'',ref:'',frag:'',sig:'',trad:''}:null,g=guarda(n,o);save('entries',g.e);ficha(g.e.id);toast(g.nueva?'Palabra añadida':'Ya tenías esta palabra',g.nueva?'ok':'')};
}

/* ───────── Configurar la sesión ───────── */
const C0=()=>({autores:[],azar:false,n:15,lim:0,dif:[],cats:[],est:'todas',juego:'trad',obra:'',texto:''});
const NS=[5,10,15,20,30,50],LS=[[0,'Sin límite'],[120,'2 min'],[300,'5 min'],[600,'10 min'],[900,'15 min']];
function candidatas(c){const f={...c};if(c.juego==='err')f.est='fallo';let r=todos().filter(e=>e.sig.length&&pasa(e,f));if(c.juego==='int')r=r.filter(e=>{const p=pr(e.id);return p.st==='rep'||p.seen&&p.due&&p.due<=Date.now()||p.st==='apr'&&p.str<2});return r}
function baraja(c){const now=Date.now(),w=p=>p.st==='rep'?0:p.due&&p.due<=now&&p.st!=='pend'?1:p.st==='apr'?2:p.st==='pend'?3:4;return mezcla(candidatas(c)).map(e=>[w(pr(e.id))+Math.random()*1.5,e.id]).sort((a,b)=>a[0]-b[0]).slice(0,c.n).map(x=>x[1])}
function config(pre){
 const c=cfg=pre?{...C0(),...pre}:cfg||{...C0(),...get('vcfg',{}),texto:'',obra:''};c.autores=c.autores.filter(a=>autores().includes(a));
 const t=c.texto&&M.texts.get(c.texto);
 const fold=(k,n,txt,body)=>`<details class="fold" data-f="${k}"><summary><b>${n}</b><span id="r-${k}">${esc(txt)}</span></summary>${body}</details>`;
 const res={autores:()=>c.azar?'Uno al azar':c.autores.join(', ')||'Todos',n:()=>c.n,lim:()=>LS.find(x=>x[0]===c.lim)?.[1],dif:()=>c.dif.map(x=>DIF[x]).join(', ')||'Todas',cats:()=>c.cats.map(x=>CAT[x]).join(', ')||'Todas',est:()=>ESTF.find(x=>x[0]===c.est)[1],juego:()=>G[c.juego]};
 pinta('config',`<div class="card">${t?`<p style="margin-bottom:10px">Solo palabras de: <b>${esc(cita({autor:t.autor,obra:t.obra,ref:t.ref}))}</b> <button class="b3" id="qt">Quitar</button></p>`:''}
 ${fold('juego','Juego',res.juego(),chips('juego',Object.entries(G),c.juego)+'<small style="margin-bottom:12px">Podrás cambiarlo al terminar las tarjetas.</small>')}
 ${fold('autores','Autores',res.autores(),chips('autores',[['*','Todos'],['?','Uno al azar'],...autores().map(a=>[a,a])],c.azar?['?']:c.autores.length?c.autores:['*'],true))}
 ${fold('n','Número de palabras',res.n(),chips('n',NS.map(n=>[n,n]),c.n)+`<label class="chk" style="margin:0 0 12px"><span>Otro número</span><input type="number" id="nn" min="1" max="200" style="width:110px" value="${NS.includes(c.n)?'':c.n}"></label>`)}
 ${fold('lim','Duración',res.lim(),chips('lim',LS,c.lim)+'<small style="margin-bottom:12px">Cuenta el estudio y los juegos. Se detiene si sales de la sesión.</small>')}
 ${fold('est','Estado de aprendizaje',res.est(),chips('est',ESTF,c.est))}
 ${fold('cats','Tipo de vocabulario',res.cats(),chips('cats',[['*','Todas'],...['verbo','sust','adj','adv','prep','conj','expr'].map(k=>[k,CAT[k]])],c.cats.length?c.cats:['*'],true))}
 ${fold('dif','Dificultad',res.dif(),chips('dif',[['*','Todas'],...Object.entries(DIF)],c.dif.length?c.dif:['*'],true))}
 <p id="nd" aria-live="polite" style="margin-top:14px"></p><button class="p wide" id="go">Empezar con las tarjetas</button></div><small class="foot">Primero estudias las tarjetas. En los juegos solo saldrán palabras que hayas visto en ellas.</small>`,'Preparar sesión',home);
 const upd=()=>{for(const k in res)$('#r-'+k).textContent=res[k]();const n=candidatas({...c,autores:c.azar?[]:c.autores}).length;$('#nd').textContent=n?n<c.n?`Hay ${plural(n,'palabra','palabras')} con estos criterios; la sesión será más corta.`:`Hay ${n} palabras con estos criterios.`:c.juego==='err'?'No has fallado ninguna palabra con estos criterios.':'Ninguna palabra cumple estos criterios. Prueba a quitar alguno.';$('#go').disabled=!n;put('vcfg',{...c,texto:'',obra:''})};
 on('.chips button',b=>{const k=b.parentElement.dataset.k,x=b.dataset.x;
  if(k==='autores'||k==='cats'||k==='dif'){if(x==='*'){c[k]=[];if(k==='autores')c.azar=false}else if(x==='?'){c.azar=!c.azar;c.autores=[]}else{if(k==='autores')c.azar=false;const y=c[k].indexOf(x);y<0?c[k].push(x):c[k].splice(y,1)}
   b.parentElement.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z.dataset.x==='*'?!c[k].length&&!(k==='autores'&&c.azar):z.dataset.x==='?'?c.azar:c[k].includes(z.dataset.x)))}
  else{c[k]=k==='n'||k==='lim'?+x:x;b.parentElement.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z===b))}upd()});
 $('#nn').oninput=e=>{const n=Math.min(200,+e.target.value|0);if(n>0){c.n=n;v.querySelectorAll('[data-k=n] button').forEach(z=>z.setAttribute('aria-pressed',+z.dataset.x===n));upd()}};
 if($('#qt'))$('#qt').onclick=()=>config({...c,texto:''});
 $('#go').onclick=()=>{let a=c.autores;if(c.azar){const con=autores().filter(x=>candidatas({...c,autores:[x]}).length);if(!con.length)return toast('Ningún autor tiene palabras con estos criterios');a=[mezcla(con)[0]]}nuevaSesion(baraja({...c,autores:a}),{lim:c.lim,juego:c.juego,autores:a})};upd();
}

/* ───────── Sesión: tiempo, tarjetas y regla de vocabulario visto ───────── */
let SID=null,fase='',ult=0,qAct=null,ronda=null,sinG=0;
const ses=()=>M.sess.get(SID);
function nuevaSesion(ids,c){if(!ids.length)return toast('No hay palabras para esta sesión');const s={id:uid(),d:Date.now(),q:uniq(ids),i:0,vis:{},mk:{},r:[],te:0,tj:0,lim:c.lim||0,juego:c.juego||'trad',cfg:{autores:c.autores||[]},fin:0};save('sess',s,20000);SID=s.id;estudio();return s}
function sesion(id){SID=id;const s=ses();if(!s)return home();Object.keys(s.vis).length>=s.q.length?centro():estudio()}
/* ÚNICA puerta de entrada de palabras a los juegos: índices de tarjetas mostradas en ESTA sesión */
const vistas=s=>s.q.map((id,i)=>i).filter(i=>s.vis[i]&&M.entries.has(s.q[i])&&M.entries.get(s.q[i]).sig.length);
function soloVistas(s,q){const ok=new Set(vistas(s));if(!q.usa.every(i=>ok.has(i)))throw Error('Pregunta bloqueada: incluye una palabra que no has visto en las tarjetas');return q}
/* El reloj solo corre con la sesión en pantalla; se guarda, no se reinicia */
setInterval(()=>{const s=ses(),now=Date.now(),activo=s&&!s.fin&&document.body.dataset.s==='voc'&&!document.body.classList.contains('isHome')&&(scr==='estudio'||scr==='juego')&&!document.hidden;
 if(!activo){ult=0;return}if(ult){const d=Math.min(3,(now-ult)/1000),a=s.te+s.tj;s[scr==='estudio'?'te':'tj']=+(s[scr==='estudio'?'te':'tj']+d).toFixed(1);
  if(++sinG>=15){sinG=0;save('sess',s,20000)}
  if(s.lim&&a<s.lim&&s.te+s.tj>=s.lim){save('sess',s,20000);agotado(s)}pintaReloj(s)}ult=now},1000);
const quedan=s=>s.lim?'Quedan '+reloj(s.lim-s.te-s.tj):reloj(s.te+s.tj);
function pintaReloj(s){if($('#rl'))$('#rl').textContent=quedan(s)}
function agotado(s){const d=hoja(`<h2>Se ha acabado el tiempo</h2><p>Estudio: ${reloj(s.te)}. Juego: ${reloj(s.tj)}.</p><button class="p wide" id="t1">Terminar la sesión</button><button class="wide" id="t2">Seguir sin límite</button>`);d.querySelector('#t1').onclick=()=>{d.remove();resumen()};d.querySelector('#t2').onclick=()=>{s.lim=0;save('sess',s,20000);d.remove();pintaReloj(s)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){const s=ses();if(s&&!s.fin&&(scr==='estudio'||scr==='juego'))save('sess',s,20000)}});
const salir=()=>{const s=ses();if(s&&!s.fin)save('sess',s);home()};

const ASA=['a','z'].map(c=>`<svg class="asa ${c}" viewBox="0 0 13 40" aria-hidden="true"><path d="M13 12L1 2v36l12-10" fill="none" stroke="currentColor"/></svg>`).join('');
let girada=false,siempre=false;
function estudio(){
 const s=ses();if(!s)return home();const id=s.q[s.i],e=M.entries.get(id);
 if(!e){if(s.i<s.q.length-1){s.i++;return estudio()}return Object.keys(s.vis).length?centro():home()}
 siempre=get('vsig',false);girada=siempre;
 const o=e.occ.find(x=>x.frag&&(!s.cfg.autores?.length||s.cfg.autores.includes(occA(x).autor)))||e.occ.find(x=>x.frag)||e.occ[0],a=o&&occA(o),mk=s.mk[s.i]?.[0],n=s.i+1;
 pinta('estudio',`<div class="barra"><span>Tarjeta ${n} de ${s.q.length}</span><span id="rl">${quedan(s)}</span><button id="fin">Ir a los juegos</button></div><div class="prog"><i style="width:${n/s.q.length*100}%"></i></div>
 <div class="fcw"><div class="fc quieta ${girada?'v':''}" id="fc" role="button" tabindex="0" aria-label="Girar la tarjeta"><div class="anv" ${girada?'aria-hidden="true"':''}>${ASA}<small>${esc(a?.autor?cita(a):'Sin texto de procedencia')}</small><div class="lat lema" lang="la">${esc(e.lema)}</div><div lang="la">${esc(e.enun)}</div><small>${esc(gramatica(e))}${e.reg?' · '+esc(e.reg):''}</small>${o?.frag?`<p class="lat fr" lang="la">${resalta(o.frag,o.form)}</p>`:''}</div>
 <div class="rev" ${girada?'':'aria-hidden="true"'}>${ASA}<div class="lat" lang="la" style="font-size:1.5rem">${esc(e.enun)}</div><div class="sig">${esc(e.sig.join('; '))}</div>${o?.sig?`<p>Aquí: ${esc(o.sig)}</p>`:''}${o?.trad?`<small>${esc(o.trad)}</small>`:''}${e.fa?`<small>Falso amigo: ${esc(e.fa)}</small>`:''}${e.nota?`<small>${esc(e.nota)}</small>`:''}</div></div></div>
 <div class="g3" data-k="mk">${[['n','No la sé'],['d','Tengo dudas'],['s','La sé']].map(([k,t])=>`<button data-m="${k}" aria-pressed="${mk===k}">${t}</button>`).join('')}</div>
 <div class="g3" style="margin-top:8px;grid-template-columns:1fr 1fr"><button class="b3" id="an" ${s.i?'':'disabled'}>Anterior</button><button id="si" class="${n<s.q.length?'':'p'}">${n<s.q.length?'Siguiente':'Ir a los juegos'}</button></div>
 <label class="chk" style="justify-content:center"><input type="checkbox" id="sv" ${siempre?'checked':''}><span>Mostrar siempre el significado</span></label>`,'Tarjetas',salir);
 /* la tarjeta está en pantalla: desde ahora puede preguntarse */
 if(!s.vis[s.i]){s.vis[s.i]=Date.now();save('sess',s,20000)}
 const f=$('#fc');requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.remove('quieta')));
 const gira=()=>{girada=!girada;f.classList.toggle('v',girada);f.children[0].setAttribute('aria-hidden',girada);f.children[1].setAttribute('aria-hidden',!girada)};
 const mueve=d=>{const k=s.i+d;if(k<0)return;if(k>=s.q.length){save('sess',s);return centro()}s.i=k;save('sess',s,20000);estudio()};
 f.onclick=gira;$('#an').onclick=()=>mueve(-1);$('#si').onclick=()=>mueve(1);$('#fin').onclick=()=>{save('sess',s);centro()};
 on('[data-m]',b=>{s.mk[s.i]=[b.dataset.m,Date.now()];mueve(1)});$('#sv').onchange=ev=>{put('vsig',ev.target.checked);if(girada!==ev.target.checked)gira()};
 let x0=null,y0;f.addEventListener('touchstart',ev=>{x0=ev.touches[0].clientX;y0=ev.touches[0].clientY},{passive:true});f.addEventListener('touchend',ev=>{const dx=ev.changedTouches[0].clientX-x0,dy=ev.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)){ev.preventDefault();mueve(dx<0?1:-1)}});
}
addEventListener('keydown',e=>{if(document.body.dataset.s!=='voc'||$('#sheet')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const b=e.target.tagName==='BUTTON';
 if(scr==='estudio'){if(e.key===' '&&!b||e.key==='Enter'&&e.target.id==='fc'){e.preventDefault();$('#fc').click()}else if(e.key==='ArrowRight')$('#si').click();else if(e.key==='ArrowLeft'&&!$('#an').disabled)$('#an').click();else if('123'.includes(e.key))v.querySelectorAll('[data-m]')[e.key-1].click()}
 else if(scr==='juego'&&/^[1-6]$/.test(e.key))v.querySelectorAll('.ops button:not(:disabled)')[e.key-1]?.click()});

/* ───────── Juegos ───────── */
const ART=/^(el|la|los|las|un|una|unos|unas|lo|se)\s+/;
const partes=s=>nes(s).replace(/\([^)]*\)/g,' ').split(/[,;/]|\s+o\s+|\s+y\s+/).map(x=>x.replace(/[^a-zñ ]/g,' ').replace(/\s+/g,' ').trim().replace(ART,'')).filter(Boolean);
const norma=s=>nes(s).replace(/\([^)]*\)/g,' ').replace(/[^a-zñ ]/g,' ').replace(/\s+/g,' ').trim().replace(ART,'');
const acep=e=>uniq([...e.sig,...(e.ok2||[]),...e.occ.map(o=>o.sig||'')].flatMap(s=>[norma(s),...partes(s)]).filter(Boolean));
/* singular/plural y verbo pronominal cuentan igual; el género solo en adjetivos (puerto no es puerta) */
const raiz=(w,adj)=>w.split(' ').map(x=>{x=x.replace(/([aei]r)se$/,'$1');if(x.length>4)x=x.replace(/s$/,'').replace(/([^aeiou])e$/,'$1');return adj&&x.length>3?x.replace(/a$/,'o'):x}).join(' ');
const dist=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return d[b.length]};
/* 'ok' coincide con una acepción; 'casi' posible errata o sinónimo parcial: decides tú; 'no' */
function comprueba(resp,e){
 const A2=acep(e),r=uniq([norma(resp),...partes(resp)]).filter(Boolean);if(!r.length)return'no';
 const adj=['adj','num','pron'].includes(e.cat),R=new Set(A2.map(a=>raiz(a,adj)));if(r.some(x=>A2.includes(x)||R.has(raiz(x,adj))))return'ok';
 if(r.some(x=>x.length>4&&A2.some(a=>dist(x,a)===1||(x.length>5&&a.split(' ').includes(x)))))return'casi';return'no';
}
const solapa=(a,b)=>{const A1=new Set(acep(a).map(x=>raiz(x,true)));return acep(b).some(x=>A1.has(raiz(x,true)))||(a.rel||[]).some(x=>nl(x)===nl(b.lema))||(b.rel||[]).some(x=>nl(x)===nl(a.lema))||nl(a.lema)===nl(b.lema)};
const E=(s,i)=>M.entries.get(s.q[i]);
const formaRara=e=>e.occ.find(o=>o.form&&!o.form.includes(' ')&&nl(o.form)!==nl(e.lema)&&e.cat!=='expr');
/* Distractores: siempre de entre las tarjetas vistas, sin sinónimos, y mejor de la misma categoría */
function otras(s,i,pool,n){const e=E(s,i),r=[];for(const j of mezcla(pool).sort((a,b)=>(E(s,b).cat===e.cat)-(E(s,a).cat===e.cat))){if(j===i||solapa(e,E(s,j))||r.some(k=>solapa(E(s,k),E(s,j))))continue;r.push(j);if(r.length===n)break}return r}
const CRIT=[['decl',e=>e.cat==='sust'&&e.cl?'son sustantivos de la '+CLASE.sust[e.cl]:'',e=>e.cat==='sust'&&!!e.cl],['conj',e=>e.cat==='verbo'&&e.cl&&e.cl!=='irr'?'son verbos de la '+CLASE.verbo[e.cl]:'',e=>e.cat==='verbo'&&!!e.cl],['gen',e=>e.cat==='sust'&&['m','f','n'].includes(e.g)?'son sustantivos de género '+GEN[e.g]:'',e=>e.cat==='sust'&&['m','f','n'].includes(e.g)],['campo',e=>e.campo&&!['otro','abstracto'].includes(e.campo)?`pertenecen al campo de «${e.campo}»`:'',e=>e.campo&&!['otro','abstracto'].includes(e.campo)],['cat',e=>['sust','adj','verbo','adv'].includes(e.cat)?{sust:'son sustantivos',adj:'son adjetivos',verbo:'son verbos',adv:'son adverbios'}[e.cat]:'',e=>['sust','adj','verbo','adv'].includes(e.cat)]];
const crea={
 trad:(s,i,p)=>{const o=otras(s,i,p,3);return o.length<2?null:{t:'mc',i,usa:[i,...o],p:`<div class="lat lema" lang="la">${esc(E(s,i).lema)}</div><small lang="la">${esc(E(s,i).enun)}</small>`,h:'¿Qué significa?',ops:mezcla([i,...o]).map(j=>[j,E(s,j).sig.slice(0,3).join('; ')])}},
 inv:(s,i,p)=>{const o=otras(s,i,p,3);return o.length<2?null:{t:'mc',i,la:1,usa:[i,...o],p:`<div class="sig" style="font-size:1.4rem;font-weight:700">${esc(E(s,i).sig.slice(0,3).join('; '))}</div>`,h:'¿Qué palabra latina es?',ops:mezcla([i,...o]).map(j=>[j,E(s,j).enun])}},
 esc:(s,i)=>({t:'esc',i,usa:[i],p:`<div class="lat lema" lang="la">${esc(E(s,i).lema)}</div><small lang="la">${esc(E(s,i).enun)}</small>`,h:'Escribe su significado'}),
 ctx:(s,i,p)=>{const x=mezcla(E(s,i).occ.filter(o=>o.frag&&o.sig))[0];if(!x)return null;const o=otras(s,i,p,3);if(o.length<2)return null;const sig=j=>j===i?x.sig:(E(s,j).occ.find(y=>y.sig)?.sig||E(s,j).sig[0]);return{t:'mc',i,usa:[i,...o],p:`<small>${esc(cita(occA(x)))}</small><p class="lat" lang="la" style="font-size:1.4rem;line-height:1.45;margin-top:8px">${resalta(x.frag,x.form)}</p>`,h:'¿Qué significa aquí la palabra señalada?',ops:mezcla([i,...o]).map(j=>[j,sig(j)]),extra:x.trad}},
 forma:(s,i,p)=>{const x=formaRara(E(s,i));if(!x)return null;const cs=new Set(LEX?lemmas(x.form).map(c=>nl(c.lema)):[]);const o=otras(s,i,p.filter(j=>j===i||!cs.has(nl(E(s,j).lema))),3);return o.length<2?null:{t:'mc',i,la:1,usa:[i,...o],p:`<div class="lat lema" lang="la">${esc(x.form)}</div>`,h:'¿De qué palabra es forma?',ops:mezcla([i,...o]).map(j=>[j,E(s,j).enun])}},
 intr:(s,i,p)=>{const e=E(s,i);for(const [,txt,vale] of mezcla(CRIT)){if(!vale(e))continue;const g=new Map();for(const j of mezcla(p)){if(j===i)continue;const k=txt(E(s,j));if(k&&k!==txt(e))g.set(k,[...(g.get(k)||[]),j])}const ok=[...g].filter(x=>x[1].length>=3);if(ok.length){const [k,js]=mezcla(ok)[0],o=js.slice(0,3);return{t:'mc',i,la:1,usa:[i,...o],p:`<p style="font-size:1.1rem">Tres de estas palabras ${esc(k)}.</p>`,h:'¿Cuál es la intrusa?',ops:mezcla([i,...o]).map(j=>[j,E(s,j).lema]),extra:'«'+e.lema+'»: '+gramatica(e)+(e.campo&&k.includes('campo')?`; campo de «${e.campo}»`:'')}}}return null},
 aut:(s,i,p)=>{const sol=autoresDe(E(s,i),true),todosA=uniq(p.flatMap(j=>autoresDe(E(s,j),true)));if(!sol.length||todosA.length<2)return null;return{t:'multi',i,usa:[i],sol,p:`<div class="lat lema" lang="la">${esc(E(s,i).lema)}</div>`,h:'¿En qué autor o autores de tus textos la has encontrado?',ops:uniq([...sol,...mezcla(todosA.filter(a=>!sol.includes(a)))]).slice(0,Math.max(5,sol.length+1)).sort((a,b)=>a.localeCompare(b,'es'))}},
 par:(s,i,p)=>{const o=otras(s,i,p,3);return o.length<2?null:{t:'par',i,usa:[i,...o]}}
};
function preparaRonda(s,g,solo){
 const p=vistas(s);let ids=solo?solo.filter(i=>p.includes(i)):p;
 if(g==='err')ids=ids.filter(i=>falla(pr(s.q[i])));
 if(g==='int')ids=[...ids].sort((a,b)=>{const w=i=>{const x=pr(s.q[i]);return(x.st==='rep'?0:x.ok+x.ko?1:.5)+x.str*.3+(x.due>Date.now()+DIA?1:0)};return w(a)-w(b)}).slice(0,12);
 const qs=[],mix=['trad','inv','esc','ctx','forma'];
 if(g==='par'){let l=mezcla(ids);while(l.length>=3){const q=crea.par(s,l[0],l);if(!q)break;qs.push(soloVistas(s,q));l=l.filter(i=>!q.usa.includes(i))}}
 else for(const i of g==='int'?ids:mezcla(ids)){let q=null;if(g==='err'||g==='int'){for(const k of mezcla(mix)){q=crea[k](s,i,p);if(q){q.g=k;break}}}else{q=crea[g](s,i,p);if(q)q.g=g}if(q)qs.push(soloVistas(s,q));if(qs.length>=20)break}
 return qs;
}
const falta=(s,g)=>{const n=vistas(s).length;if(preparaRonda(s,g).length)return'';if(!n)return'Estudia antes alguna tarjeta';
 return{err:'Aún no has fallado ninguna de estas palabras',int:'Estudia más tarjetas',aut:'Hacen falta palabras vistas de dos autores documentados',intr:'Las tarjetas vistas no permiten formar grupos',ctx:n<3?'Estudia al menos 3 tarjetas':'Estas palabras no tienen contexto con significado',forma:n<3?'Estudia al menos 3 tarjetas':'Estas palabras no aparecen flexionadas'}[g]||(n<3?`Has visto ${plural(n,'tarjeta','tarjetas')}: estudia al menos 3`:'Estas palabras se parecen demasiado; estudia más tarjetas')};
const IG={trad:'cambia',inv:'cambia',ctx:'texto',forma:'forma',esc:'teclado',par:'par',intr:'intruso',aut:'persona',err:'repite',int:'reloj'};
function centro(){
 const s=ses();if(!s)return home();const n=vistas(s).length,ops=GK.map(g=>[g,falta(s,g)]),pref=ops.find(x=>x[0]===s.juego&&!x[1]);
 pinta('centro',`<div class="card"><p>Has visto ${plural(n,'palabra','palabras')} de ${s.q.length}. Los juegos solo usarán ${n===1?'esa':'esas'}.</p><small>Estudio: ${reloj(s.te)} · Juego: ${reloj(s.tj)}</small>${n<3?'<div class="ver no">Necesitas al menos 3 tarjetas vistas para los juegos de opciones.</div>':''}<div class="fila">${pref?`<button class="p" id="pr">${G[s.juego]}</button>`:''}<button class="${pref?'':'p'}" id="se">${n<s.q.length?'Seguir con las tarjetas':'Repasar las tarjetas'}</button></div></div>
 <div class="card"><h2 style="margin:0">Todos los juegos</h2>${[['Reconocer',['trad','inv','ctx','forma']],['Recordar y relacionar',['esc','par','intr','aut']],['Consolidar',['err','int']]].map(([t,gs])=>`<h3 class="grupo">${t}</h3><div class="jg">${gs.map(g=>{const f=ops.find(x=>x[0]===g)[1];return`<button data-g="${g}" ${f?'disabled':''}>${ico(IG[g])}<span><b>${G[g]}</b>${f?`<small>${f}</small>`:''}</span></button>`}).join('')}</div>`).join('')}</div><button class="b3 wide" id="tt">Terminar la sesión</button>`,'Sesión',salir);
 if(pref)$('#pr').onclick=()=>juega(s.juego);on('[data-g]',b=>juega(b.dataset.g));$('#se').onclick=()=>{if(n<s.q.length)s.i=s.q.findIndex((_,i)=>!s.vis[i]);else s.i=0;estudio()};$('#tt').onclick=()=>resumen();
}
async function juega(g,solo){const s=ses();if(g==='forma')await lexOk();const qs=preparaRonda(s,g,solo);if(!qs.length){toast(falta(s,g)||'No hay suficientes palabras vistas para este juego');return centro()}ronda={g,qs,k:0,ok:0,mal:[],n:qs.reduce((n,q)=>n+(q.t==='par'?q.usa.length:1),0)};pregunta()}
function anota(s,i,ok,g){let dt=Math.round((Date.now()-s.d)/1000);while(s.r.some(r=>r[0]===dt&&r[1]===i&&r[3]===GK.indexOf(g)))dt++;s.r.push([dt,i,ok?1:0,GK.indexOf(g)]);save('sess',s,20000);if(ok)ronda.ok++;else if(!ronda.mal.includes(i))ronda.mal.push(i)}
function pregunta(){
 const s=ses(),R=ronda;if(!s||!R)return home();if(R.k>=R.qs.length)return finRonda();const q=soloVistas(s,R.qs[R.k]);qAct=q;
 if(!q.usa.every(i=>E(s,i))){R.k++;return pregunta()}
 const cab=`<div class="barra"><span>${R.k+1} de ${R.qs.length}</span><span id="rl">${quedan(s)}</span><button id="sal">Dejar el juego</button></div><div class="prog"><i style="width:${R.k/R.qs.length*100}%"></i></div>`;
 const cuerpo=q.t==='par'?'':`<div class="card preg">${q.p}<small style="margin-top:14px">${q.h}</small></div>`;
 const pie='<div id="fb" aria-live="polite"></div>';
 pinta('juego',cab+cuerpo+(q.t==='mc'?`<div class="ops">${q.ops.map(([j,t])=>`<button data-j="${j}" ${q.la?'lang="la"':''}>${esc(t)}</button>`).join('')}</div>`:q.t==='multi'?`<div class="ops">${q.ops.map(a=>`<button data-a="${esc(a)}" aria-pressed="false">${esc(a)}</button>`).join('')}</div><button class="p wide" id="co" disabled>Comprobar</button>`:q.t==='esc'?`<form id="fo"><input id="rs" class="wide" style="margin:0;background:var(--card)" autocomplete="off" autocapitalize="off" aria-label="Significado en español" placeholder="Significado en español"><button class="p wide">Comprobar</button><button type="button" class="wide b3" id="ns">No lo sé</button></form>`:
  `<div class="card"><p style="margin-bottom:14px">Relaciona cada palabra con su significado.</p><div class="par"><div class="ops">${mezcla(q.usa).map(j=>`<button data-l="${j}" lang="la" aria-pressed="false">${esc(E(s,j).lema)}</button>`).join('')}</div><div class="ops">${mezcla(q.usa).map(j=>`<button data-r="${j}" aria-pressed="false">${esc(E(s,j).sig.slice(0,2).join('; '))}</button>`).join('')}</div></div></div>`)+pie,G[R.g],()=>centro());
 $('#sal').onclick=()=>centro();const e=q.t!=='par'&&E(s,q.i);
 const sigue=(ok,html='',btn='')=>{$('#fb').innerHTML=`<div class="fb"><b style="display:flex;gap:8px;align-items:center;color:var(--${ok?'deep':'bad'})">${ico(ok?'ok':'cerrar')}${ok?'Correcto':'No es correcto'}</b>${html}</div>${btn}<button class="p wide" id="nx">${R.k+1<R.qs.length?'Siguiente':'Ver el resultado'}</button>`;$('#nx').onclick=()=>{R.k++;pregunta()};$('#nx').focus({preventScroll:true});$('#nx').scrollIntoView({block:'nearest',behavior:'smooth'})};
 const sol=()=>`<p lang="la"><b>${esc(e.enun)}</b></p><p>${esc(e.sig.join('; '))}</p>${q.extra?`<small>${esc(q.extra)}</small>`:''}`;
 if(q.t==='mc')on('[data-j]',b=>{const j=+b.dataset.j,ok=j===q.i;v.querySelectorAll('[data-j]').forEach(x=>{x.disabled=true;if(+x.dataset.j===q.i)x.classList.add('bien')});if(!ok)b.classList.add('mal');anota(s,q.i,ok,q.g);
  sigue(ok,sol()+(ok?'':`<small>Has elegido: ${esc(E(s,j).enun)}, ${esc(E(s,j).sig[0])}</small>`))});
 else if(q.t==='multi'){const el=new Set();on('[data-a]',b=>{const a=b.dataset.a;el.has(a)?el.delete(a):el.add(a);b.setAttribute('aria-pressed',el.has(a));$('#co').disabled=!el.size});
  $('#co').onclick=()=>{const ok=el.size===q.sol.length&&q.sol.every(a=>el.has(a));v.querySelectorAll('[data-a]').forEach(x=>{x.disabled=true;x.setAttribute('aria-pressed',false);if(q.sol.includes(x.dataset.a))x.classList.add('bien');else if(el.has(x.dataset.a))x.classList.add('mal')});$('#co').hidden=true;anota(s,q.i,ok,'aut');sigue(ok,`<p>${esc(q.sol.join(', '))}</p><small>Según los textos que has incorporado con autoría confirmada o asignada por ti.</small>`)}}
 else if(q.t==='esc'){$('#rs').focus({preventScroll:true});const cierra=()=>$('#fo').querySelectorAll('input,button').forEach(x=>x.disabled=true);
  const fin=(ok,resp)=>{cierra();anota(s,q.i,ok,q.g);sigue(ok,sol())};
  const duda=(resp,c)=>{cierra();const acepta=()=>{const n={...M.entries.get(s.q[q.i])};n.ok2=uniq([...(n.ok2||[]),resp]);save('entries',n,20000);fin(true)};
   $('#fb').innerHTML=`<div class="fb"><b>${c==='casi'?'Se parece a una acepción de tu ficha':'No coincide con ninguna acepción de tu ficha'}</b>${sol()}<small>Tu respuesta: ${esc(resp)}</small><p id="ia"></p></div><button class="wide" id="va">Mi respuesta es válida: guardarla como acepción</button>${get('key','')?'<button class="wide b3" id="pi">Consultar a la IA</button>':''}<button class="wide" id="nv">Contar como fallo</button>`;
   $('#va').onclick=acepta;$('#nv').onclick=()=>fin(false);
   if($('#pi'))$('#pi').onclick=async ev=>{const b=ev.currentTarget;carga(b,'Consultando…');try{const t=await gemini(get('key',''),`¿Es "${resp}" una traducción española lexicográficamente válida del latín "${e.enun}" (${CAT[e.cat]}), según Lewis & Short, Gaffiot u OLD? Sus acepciones registradas: ${e.sig.join('; ')}. Responde en una línea: SÍ o NO, dos puntos y una razón breve.`,()=>{},true);if($('#ia'))$('#ia').textContent='IA: '+t.trim()}catch(x){toast('La IA no ha respondido')}if(b.isConnected)b.hidden=true}};
  $('#fo').onsubmit=ev=>{ev.preventDefault();const r=$('#rs').value.trim();if(!r)return;const c=comprueba(r,e);c==='ok'?fin(true,r):duda(r,c)};$('#ns').onclick=()=>fin(false)}
 else{let L=null,D=null;const mal=new Set(),hecho=new Set();const prueba=()=>{if(L===null||D===null)return;const a=v.querySelector(`[data-l="${L}"]`),b=v.querySelector(`[data-r="${D}"]`);[a,b].forEach(x=>x.setAttribute('aria-pressed',false));
   if(L===D){[a,b].forEach(x=>{x.disabled=true;x.classList.add('bien','hecho')});hecho.add(L);anota(s,L,!mal.has(L),'par');$('#fb').innerHTML='';if(hecho.size===q.usa.length)sigue(!mal.size,`<p>${mal.size?'Has confundido: '+esc([...mal].map(i=>E(s,i).enun+' ('+E(s,i).sig[0]+')').join('; ')):'Todas a la primera.'}</p>`)}
   else{mal.add(L);$('#fb').innerHTML='<div class="fb">Esa pareja no es correcta. Prueba otra vez.</div>'}L=D=null};
  on('[data-l]',b=>{v.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));L=+b.dataset.l;prueba()});on('[data-r]',b=>{v.querySelectorAll('[data-r]').forEach(x=>x.setAttribute('aria-pressed',x===b));D=+b.dataset.r;prueba()})}
}
function finRonda(){const s=ses(),R=ronda;save('sess',s);
 pinta('ronda',`<div class="card" style="text-align:center">${R.ok/R.n>=.8?ilu('corona','fin'):''}<h2>${G[R.g]}</h2><div class="tiles"><div><b>${R.ok} de ${R.n}</b><small>aciertos</small></div><div><b>${Math.round(R.ok/R.n*100)} %</b><small>de la ronda</small></div></div></div>${R.mal.length?`<div class="card"><h2>Para repasar</h2>${R.mal.map(i=>fila(E(s,i))).join('')}</div><button class="p wide" id="re">Repetir solo estas</button>`:''}<button class="wide ${R.mal.length?'':'p'}" id="ot">Elegir otro juego</button><button class="wide b3" id="tt">Terminar la sesión</button>`,'Resultado',centro);
 on('[data-e]',b=>ficha(b.dataset.e,finRonda));if($('#re'))$('#re').onclick=()=>{const g=['par','intr','aut'].includes(R.g)&&R.mal.length<4?'esc':R.g==='err'?'int':R.g;juega(g,R.mal)};$('#ot').onclick=centro;$('#tt').onclick=()=>resumen()}
function resumen(){const s=ses();s.fin=Date.now();save('sess',s);const ok=s.r.filter(r=>r[2]).length,n=s.r.length,mal=uniq(s.r.filter(r=>!r[2]).map(r=>r[1])).filter(i=>E(s,i));
 pinta('resumen',`<div class="card" style="text-align:center">${ilu('corona','fin')}<div class="tiles"><div><b>${Object.keys(s.vis).length}</b><small>palabras vistas</small></div><div><b>${n}</b><small>respuestas</small></div>${n?`<div><b>${Math.round(ok/n*100)} %</b><small>aciertos</small></div>`:''}</div><dl class="fi" style="text-align:left"><dt>Estudio</dt><dd>${reloj(s.te)}</dd><dt>Juego</dt><dd>${reloj(s.tj)}</dd><dt>Total</dt><dd>${reloj(s.te+s.tj)}</dd></dl></div>${mal.length?`<div class="card"><h2>Te han costado</h2>${mal.map(i=>fila(E(s,i))).join('')}</div>`:''}<button class="p wide" id="ok">Volver a Vocabula</button>`,'Sesión terminada',home);
 on('[data-e]',b=>ficha(b.dataset.e,home));$('#ok').onclick=home}

/* ───────── Estadísticas ───────── */
function porAutor(){const m=new Map();for(const e of todos())for(const a of autoresDe(e)){const x=m.get(a)||{a,n:0,sab:0,ok:0,ko:0,mal:[]},p=pr(e.id);x.n++;x.sab+=p.st==='sab';x.ok+=p.ok;x.ko+=p.ko;if(p.ko&&p.st!=='sab')x.mal.push(e);m.set(a,x)}return[...m.values()]}
const MINR=8,pc=x=>x.ok/(x.ok+x.ko);
function recomienda(){
 const A3=porAutor().filter(x=>x.ok+x.ko>=MINR&&pc(x)<.8&&x.mal.length).sort((a,b)=>pc(a)-pc(b))[0];
 if(A3){const c={};A3.mal.forEach(e=>c[e.cat]=(c[e.cat]||0)+1);const cs=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]),N={sust:'sustantivos',verbo:'verbos',adj:'adjetivos',adv:'adverbios',prep:'preposiciones',conj:'conjunciones',expr:'expresiones',pron:'pronombres',num:'numerales',otra:'otras palabras'},n=Math.min(15,A3.mal.filter(e=>cs.includes(e.cat)).length);
  return{txt:`Tienes dificultades con el vocabulario de ${A3.a}: ${Math.round(pc(A3)*100)} % de aciertos en ${A3.ok+A3.ko} respuestas. Te conviene una sesión de ${plural(n,'palabra','palabras')} centrada en los ${cs.map(x=>N[x]).join(' y ')} que has fallado.`.replace('los preposiciones','las preposiciones').replace('los conjunciones','las conjunciones').replace('los expresiones','las expresiones'),btn:'Preparar esta sesión',cfg:{autores:[A3.a],cats:cs,est:'fallo',n:Math.max(1,n),juego:'trad'}}}
 const r=todos().filter(e=>pr(e.id).st==='rep'&&e.sig.length).length;if(r)return{txt:`${plural(r,'palabra necesita','palabras necesitan')} repaso.`,btn:'Repasar ahora',cfg:{est:'rep',n:Math.min(20,r),juego:'int'}};
 const p=todos().filter(e=>pr(e.id).st==='pend'&&e.sig.length);if(p.length)return{txt:`Tienes ${plural(p.length,'palabra','palabras')} sin estudiar.`,btn:'Estudiarlas',cfg:{est:'pend',n:Math.min(15,p.length)}};return null}
function stats(){
 const T=todos(),c={pend:0,apr:0,sab:0,rep:0};T.forEach(e=>c[pr(e.id).st]++);const S2=[...M.sess.values()].sort((a,b)=>a.d-b.d),ok=S2.reduce((n,s)=>n+s.r.filter(r=>r[2]).length,0),n=S2.reduce((n,s)=>n+s.r.length,0),te=S2.reduce((n,s)=>n+s.te,0),tj=S2.reduce((n,s)=>n+s.tj,0);
 const ev=S2.filter(s=>s.r.length).slice(-20).map(s=>({d:s.d,n:s.r.length,p:Math.round(s.r.filter(r=>r[2]).length/s.r.length*100)})),A3=porAutor().sort((a,b)=>b.n-a.n),con=A3.filter(x=>x.ok+x.ko>=MINR).sort((a,b)=>pc(a)-pc(b)),mal=T.filter(e=>pr(e.id).ko).sort(ORD.fa[1]).slice(0,10),fe=d=>new Date(d).toLocaleDateString('es-ES',{day:'numeric',month:'short'}),rec=T.length?recomienda():null;
 const W=Math.min(640,Math.max(230,(v.clientWidth||360)-80)),H=170,bw=W/Math.max(ev.length,8),B=Math.min(24,bw-4);
 pinta('stats',!T.length&&!S2.length?`<div class="card">${vacio('estela','Cuando estudies tus primeras palabras, aquí quedará inscrita tu evolución.')}</div>`:`<div class="card con">${ilu('estela','marca')}<div class="deja"><h2 style="margin:0">Tu léxico</h2><p class="sub2" style="margin-bottom:34px">${plural(T.length,'palabra','palabras')}</p></div>${reparto(c,T.length)}</div>
 ${S2.length?`<div class="card"><h2>Tu trabajo</h2><div class="tiles"><div><b>${n?Math.round(ok/n*100)+' %':'—'}</b><small>aciertos</small></div><div><b>${S2.filter(s=>s.r.length||Object.keys(s.vis).length).length}</b><small>sesiones</small></div><div><b>${n}</b><small>respuestas</small></div><div><b>${minutos(te+tj)}</b><small>tiempo total</small></div></div>${n?`<small style="margin-top:12px">Estudio: ${minutos(te)}. Juego: ${minutos(tj)}.</small>`:''}</div>`:''}
 ${ev.length?`<div class="card"><h2>Aciertos por sesión</h2><svg class="gr" viewBox="0 0 ${W+34} ${H+22}" role="img" aria-label="Porcentaje de aciertos de las últimas ${ev.length} sesiones">${[0,50,100].map(y=>`<line x1="30" x2="${W+34}" y1="${H-y*1.5}" y2="${H-y*1.5}" stroke="var(--line)"/><text x="24" y="${H-y*1.5+3}" text-anchor="end">${y}</text>`).join('')}${ev.map((x,i)=>{const X=34+i*bw,h=Math.max(2,x.p*1.5),r=Math.min(4,h);return`<g tabindex="0" data-tip="${fe(x.d)}: ${x.p} % de ${x.n}"><rect class="hz" x="${X}" y="0" width="${bw}" height="${H}"/><path class="b" fill="var(--deep)" d="M${X+(bw-B)/2} ${H}v${-(h-r)}q0 ${-r} ${r} ${-r}h${B-2*r}q${r} 0 ${r} ${r}v${h-r}z"/></g>`}).join('')}<text x="34" y="${H+16}">${fe(ev[0].d)}</text>${ev.length>1?`<text x="${34+ev.length*bw}" y="${H+16}" text-anchor="end">${fe(ev.at(-1).d)}</text>`:''}</svg><p class="tip" id="tip" aria-live="polite">Toca una barra para ver el detalle.</p><details><summary><small style="display:inline">Ver como tabla</small></summary><table class="tb"><tr><th>Sesión</th><th>Respuestas</th><th>Aciertos</th></tr>${[...ev].reverse().map(x=>`<tr><td>${fe(x.d)}</td><td>${x.n}</td><td>${x.p} %</td></tr>`).join('')}</table></details></div>`:'<div class="card"><p>Cuando termines tu primera sesión verás aquí tu evolución.</p></div>'}
 ${rec?`<div class="card"><h2>Recomendación</h2><p>${esc(rec.txt)}</p><button class="p wide" id="rec" style="margin-top:14px">${esc(rec.btn)}</button></div>`:''}
 ${A3.length?`<div class="card"><h2>Autores</h2>${con[0]&&con.length>1?`<p style="margin-bottom:12px">Peor preparado: <b>${esc(con[0].a)}</b> (${Math.round(pc(con[0])*100)} %). Mejor: <b>${esc(con.at(-1).a)}</b> (${Math.round(pc(con.at(-1))*100)} %).</p>`:''}<table class="tb"><tr><th>Autor</th><th>Palabras</th><th>Aprendidas</th><th>Aciertos</th></tr>${A3.map(x=>`<tr><td>${esc(x.a)}</td><td>${x.n}</td><td>${x.sab}</td><td>${x.ok+x.ko>=MINR?`${Math.round(pc(x)*100)} %<div class="bar" style="margin-top:4px;height:6px"><i style="width:${pc(x)*100}%"></i></div>`:x.ok+x.ko?`<small>${x.ok+x.ko} resp.</small>`:'—'}</td></tr>`).join('')}</table><small style="margin-top:10px">El porcentaje aparece a partir de ${MINR} respuestas por autor.</small></div>`:''}
 ${mal.length?`<div class="card"><h2>Las que más me cuestan</h2>${mal.map(e=>`<button class="wl" data-e="${esc(e.id)}"><span class="wt"><b lang="la">${esc(e.enun)}</b><small>${pr(e.id).ko} de ${pr(e.id).ok+pr(e.id).ko} falladas</small></span><span>${esc(e.sig[0]||'')}</span></button>`).join('')}<button class="wide b3" id="vm">Ver todas</button></div>`:''}`,'Progreso',home);
 v.querySelectorAll('[data-tip]').forEach(g=>['mouseenter','focus','click'].forEach(k=>g.addEventListener(k,()=>$('#tip').textContent=g.dataset.tip)));
 on('[data-e]',b=>ficha(b.dataset.e,stats));if($('#rec'))$('#rec').onclick=()=>config(rec.cfg);if($('#vm'))$('#vm').onclick=()=>lexico({...F0(),est:'fallo',ord:'fa'});
}

/* Repintar tras sincronizar: nunca durante el estudio, un juego o una edición */
function refreshV(){const m={home,textos,lexico:()=>lexico(),stats,texto:()=>texto(cur)};m[scr]?.()}
function start(){if(started)return;started=true;ready.then(()=>{copiaDiaria().catch(()=>{});if(document.body.dataset.s==='voc')refreshV();else if(document.body.classList.contains('isHome')&&$('.hero')&&!$('#menuw'))window.home()})}
const busca=w=>{const l=lemmas(w)[0];lexico({...F0(),q:todos().some(e=>pasa(e,{...F0(),q:w}))?w:l?.lema||w})};
return{ready,start,home,hoy,anadir,busca,sync:sync2,resetSync,refresh:refreshV,dump,restore:restaurar,recovery,autores,canon,inVoc,fromBook,capture,fromPractice,
 /* Acceso para las pruebas: solo existe en el ordenador de desarrollo, nunca en la web publicada */
 ...(location.hostname==='localhost'&&{_t:{M,P,pr,lemmas,loadLex,verificar,contrasta,deIA,comprueba,crea,vistas,soloVistas,preparaRonda,nuevaSesion,sesion,centro,juega,config,candidatas,estudio,pasa,F0,guarda,save,saveAll,del,identificar,porAutor,recomienda,fundir,stats,lexico,texto,ses,G,GK,get ronda(){return ronda},get q(){return qAct},anadir,leeFichero,copiaDiaria,kvKeys,ficha,editar,lexico,limpiaTexto,deNombre,cuenta,cruzar,lemmas,fraseDe,ENTK,buscar,deLexico}})};
})();
