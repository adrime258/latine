'use strict';
/* Nadie debe poder incrustar Latine en otra web para robar clics */
if(window.top!==window.self){document.body.textContent='Latine no se puede abrir dentro de otra página.';throw Error('incrustada')}
const $=s=>document.querySelector(s),v=$('#v');
/* ───── Claves ─────
   Sin contraseña, las claves se guardan en este navegador tal cual. Con contraseña se cifran (AES-GCM, clave derivada con
   PBKDF2-SHA-256, 600 000 vueltas) y solo se descifran en memoria al entrar. La contraseña no se guarda en ningún sitio. */
const SECRETAS=['gh','key'],VUELTAS=600000;let caja=null;
const conLlave=()=>!!localStorage.lt_caja;
const a64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),de64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function deriva(pw,sal){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:VUELTAS},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function guardaCaja(c){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},c.k,new TextEncoder().encode(JSON.stringify(c.v)));localStorage.lt_caja=JSON.stringify({v:1,sal:a64(c.sal),iv:a64(iv),ct:a64(ct)})}
async function abreCaja(pw){const o=JSON.parse(localStorage.lt_caja),sal=de64(o.sal),k=await deriva(pw,sal);const t=await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(o.iv)},k,de64(o.ct));return{k,sal,v:JSON.parse(new TextDecoder().decode(t))}}
async function ponLlave(pw){const sal=crypto.getRandomValues(new Uint8Array(16)),c={k:await deriva(pw,sal),sal,v:{gh:get('gh',null),key:get('key','')}};await guardaCaja(c);const p=await abreCaja(pw);if(JSON.stringify(p.v)!==JSON.stringify(c.v)){delete localStorage.lt_caja;throw Error('cifrado')}delete localStorage.lt_gh;delete localStorage.lt_key;caja=p}
function quitaLlave(){const x=caja.v;delete localStorage.lt_caja;caja=null;put('gh',x.gh);put('key',x.key)}
const get=(k,d)=>{if(SECRETAS.includes(k)&&conLlave())return caja?.v[k]??d;try{return JSON.parse(localStorage['lt_'+k])??d}catch(e){return d}};
/* full: evita repetir el aviso cada segundo */
const put=(k,x)=>{if(SECRETAS.includes(k)&&conLlave()){if(!caja)return false;caja.v[k]=x;guardaCaja(caja).catch(()=>toast('No se ha podido guardar la clave','err'));return true}try{localStorage['lt_'+k]=JSON.stringify(x);return true}catch(e){if(Date.now()-full>30000){full=Date.now();setTimeout(()=>toast('No se ha podido guardar: la memoria de este navegador está llena'),0)}return false}};
var full=0;
/* ───── Datos de fuera ─────
   Lo que llega de una copia, del repositorio o de un archivo se convierte al tipo esperado antes de guardarse. */
const TOPE=60e6,T_=(x,n=4000)=>typeof x==='string'?x.slice(0,n):typeof x==='number'?String(x):'',N_=(x,d=0)=>Number.isFinite(+x)&&x!==null&&typeof x!=='object'?+x:d,L_=x=>Array.isArray(x)?x.filter(o=>o&&typeof o==='object'&&!Array.isArray(o)):[];
const conT=(o,x)=>x.t===undefined?o:{...o,t:N_(x.t)},frag=f=>{f=f&&typeof f==='object'?f:{};return{...f,id:typeof f.id==='number'?f.id:T_(f.id,200),autor:T_(f.autor,200),obra:T_(f.obra,300),pas:T_(f.pas,200),ctx:T_(f.ctx),la:T_(f.la,200000),es:T_(f.es,200000),len:T_(f.len,20)}};
const SANO={
 book:l=>L_(l).map(x=>conT({...x,w:T_(x.w,200),s:T_(x.s),a:T_(x.a,200)},x)).filter(x=>x.w),
 temas:l=>L_(l).map(x=>conT({n:N_(x.n),s:T_(x.s,2)},x)).filter(x=>x.n>=1&&x.n<=68&&'erh'.includes(x.s)&&x.s),
 hist:l=>L_(l).map(x=>{const o=conT({...x,f:frag(x.f),date:N_(x.date),secs:N_(x.secs),text:T_(x.text,200000),fb:T_(x.fb,200000)},x);if(x.ex!==undefined)o.ex=N_(x.ex);if(x.err!==undefined)o.err=L_(x.err).map(e=>({t:T_(e.t,60),g:T_(e.g,20),c:T_(e.c,200),l:T_(e.l,300)}));return o}).filter(x=>x.date),
 bank:l=>L_(l).map(frag).filter(x=>x.id!==''&&x.la),
 horas:o=>{const r={};if(o&&typeof o==='object')for(const [k,x] of Object.entries(o))if(k!=='__proto__'&&Number.isFinite(x))r[k]=x;return r},
 prefs:p=>{const r={},ok={font:x=>fonts.includes(x),dark:x=>typeof x==='boolean',music:x=>typeof x==='boolean',exam:x=>x===''||/^\d{4}-\d\d-\d\d$/.test(x),icon:x=>x===''||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]*$/.test(x),order:x=>['date','az','au'].includes(x),mins:x=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isFinite(n)&&n>=1),count:x=>x&&typeof x.d==='string'&&Number.isFinite(x.n),tx:()=>true,authors:x=>Array.isArray(x)&&x.every(y=>typeof y==='string'),run:x=>x===false||x&&typeof x==='object'&&x.f};
  for(const [k,f] of Object.entries(ok))if(p?.[k]!==undefined&&f(p[k]))r[k]=p[k];if(r.run)r.run={...r.run,f:frag(r.run.f),t0:N_(r.run.t0,Date.now()),text:T_(r.run.text,200000),...(r.run.ex!==undefined&&{ex:N_(r.run.ex,60)})};return r}};
const sano=d=>({book:SANO.book(d.book),hist:SANO.hist(d.hist),temas:SANO.temas(d.temas),gone:SANO.horas(d.gone),st:SANO.horas(d.st),prefs:SANO.prefs(d.prefs)});
/* ───── Freno: nadie, ni un fallo nuestro, puede disparar peticiones sin fin ───── */
const FRENO={gemini:[15,6e4],wikt:[60,6e4],tradu:[90,6e4],vici:[24,6e4]},uso={};
function freno(k){const [n,ms]=FRENO[k],t=Date.now(),u=uso[k]=(uso[k]||[]).filter(x=>t-x<ms);if(u.length>=n)throw Error('Demasiadas consultas seguidas. Espera un minuto');u.push(t)}
/* Consulta pública: sin cookies, sin decir de dónde viene y con tiempo límite */
const pide=(k,u)=>{freno(k);return fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})};
/* Cada cambio lleva su hora y los borrados se anotan */
const ID={book:x=>'b|'+x.w+'|'+(x.a||''),hist:x=>'h|'+x.date,temas:x=>'t|'+x.n};
const PREF=['font','dark','exam','mins','music','order','authors','count','icon','run','tx'];
let pending,rev=0;
const touch=ms=>{rev++;put('dirty',true);status('Cambios pendientes');clearTimeout(pending);pending=setTimeout(()=>sync(),ms)};
const set=(k,x)=>{
 if(ID[k]){const old=new Map(get(k,[]).map(o=>[ID[k](o),JSON.stringify(o)])),gone=get('gone',{}),now=Date.now();
  x.forEach(o=>{const i=ID[k](o);if(old.get(i)!==JSON.stringify(o))o.t=now;old.delete(i)});
  old.forEach((_,i)=>gone[i]=now);put('gone',gone)}
 if(PREF.includes(k))put('st',{...get('st',{}),[k]:Date.now()});
 put(k,x);
 if(k==='bank')put('bdirty',true);
 if(ID[k]||PREF.includes(k)||k==='bank')touch(k==='run'?5000:1500);
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fonts=['Nunito','Quicksand','Lora','EB Garamond','Cormorant Garamond','Comfortaa','Caveat','Merriweather','Josefin Sans','Fraunces'];
const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?'+fonts.map(f=>'family='+f.replace(/ /g,'+')+':wght@400;700').join('&')+'&display=swap';document.head.append(l);
function look(){document.documentElement.style.setProperty('--f',`'${get('font','Nunito')}'`);document.documentElement.classList.toggle('dark',get('dark',false))}

/* Icono */
function icon(url){
 if(!/^data:image\//.test(url||'')){if(!$('link[rel=manifest]'))for(const [rel,href] of [['manifest','manifest.webmanifest'],['apple-touch-icon','apple-touch-icon.png']]){const l=document.createElement('link');l.rel=rel;l.href=href;document.head.append(l)}return}
 $('link[rel=manifest]')?.remove();
 const add=(rel,href)=>{let e=$(`link[rel="${rel}"]`);if(!e){e=document.createElement('link');e.rel=rel;document.head.append(e)}e.href=href};
 add('apple-touch-icon',url);add('icon',url);
 const u=location.href.split('#')[0];
 if(u.startsWith('http')&&/Android/.test(navigator.userAgent))add('manifest','data:application/manifest+json,'+encodeURIComponent(JSON.stringify({name:'Latine',short_name:'Latine',start_url:u,display:'standalone',background_color:'#dcefdc',icons:[{src:url,sizes:'512x512',type:'image/png'}]})));
}
function draw(src,isImg){
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 x.fillStyle='#bfe3b9';x.fillRect(0,0,512,512);
 if(isImg){const m=Math.min(src.width,src.height);x.drawImage(src,(src.width-m)/2,(src.height-m)/2,m,m,0,0,512,512)}
 else{x.font='300px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(src,256,276)}
 return c.toDataURL('image/png');
}
function pickIcon(){
 document.body.classList.add('isHome');
 v.innerHTML=`<div class="card"><h2>${get('icon','')?'Icono de la app':'Salve! Elige el icono de tu app'}</h2><div class="row">${['🦉','🏛️','🌿','📜','🕯️','🐈','☕','🌙'].map(e=>`<button class="big">${e}</button>`).join('')}</div>
 <input id="em" placeholder="U otro emoji" style="margin-top:12px"><label class="fl wide">${ico('imagen')}Usar una foto<input type="file" id="ph" accept="image/*"></label>
 <div style="text-align:center;margin-top:14px"><img id="pv" width="90" style="border-radius:22px" alt="Vista previa del icono" src="${esc(get('icon','')||draw('🦉'))}"></div>
 <button class="p wide" id="ok">Guardar icono</button>${get('icon','')?'<button class="wide b3" id="can">Cancelar</button>':''}<small style="margin-top:12px">Después, en el iPhone: Safari → Compartir → Añadir a pantalla de inicio. En Android: menú de Chrome → Añadir a pantalla de inicio.</small></div>`;
 let cur=$('#pv').src;const show=u=>{cur=$('#pv').src=u;icon(u)};
 v.querySelectorAll('.big').forEach(b=>b.onclick=()=>show(draw(b.textContent)));
 $('#em').oninput=e=>e.target.value&&show(draw(e.target.value));
 $('#ph').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image;i.onload=()=>show(draw(i,true));i.src=URL.createObjectURL(f)};
 if($('#can'))$('#can').onclick=()=>{icon(get('icon',''));options()};
 $('#ok').onclick=()=>{set('icon',cur);icon(cur);$('link[rel=manifest]')?.remove();get('icon','')&&location.protocol==='https:'?location.reload():home()};
}

/* Gráficos */
const P={voc:'<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 012 2v12M7 12h5M7 16h3"/>',temas:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',prac:'<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',dict:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zv14"/>',timer:'<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',book:'<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15zM4 21L14 10"/>',opt:'<path d="M4 7h16M4 12h16M4 17h16"/>',go:'<path d="M9 5l7 7-7 7"/>'};
const ico=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
let back=null;
const head=(k,t,x='')=>{back=null;$('#menuw')?.remove();document.body.dataset.s=k;$('#music').hidden=k!=='timer';$('#sheet')?.remove();document.body.classList.remove('isHome');scrollTo(0,0);return`<div class="top"><span>${ico(k)}</span><h1>${t}</h1>${x?`<div class="der">${x}</div>`:''}</div>`};
/* Iconos: una sola familia, trazo de 1,6 en cuadrícula de 24 */
Object.assign(P,{mas:'<path d="M12 5v14M5 12h14"/>',puntos:'<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',editar:'<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',borrar:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',buscar:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',baja:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',sube:'<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',sync:'<path d="M4 11a8 8 0 0114-4l2 2M20 5v4h-4M20 13a8 8 0 01-14 4l-2-2M4 19v-4h4"/>',estrella:'<path d="M12 4l2.5 5.2 5.7.8-4.1 4 1 5.6L12 17l-5.1 2.6 1-5.6-4.1-4 5.7-.8z"/>',ver:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',texto:'<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>',pegar:'<path d="M8 5H5v16h14V5h-3M8 3h8v4H8zM9 12h6M9 16h4"/>',datos:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',llave:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7"/>',alerta:'<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',libros:'<path d="M5 4h4v16H5zM9 4h4v16H9zM14 5l4-1 3 15-4 1z"/>',fuera:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',imagen:'<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="9" r="1.3"/>',reloj:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',letra:'<path d="M5 19L11 5h2l6 14M7.5 14h9"/>',
 cambia:'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',par:'<path d="M4 6h6v5H4zM14 13h6v5h-6zM10 8.5h4v7"/>',intruso:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M14 14l6 6M20 14l-6 6"/>',persona:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',repite:'<path d="M5 5v5h5M5 10a8 8 0 112 8"/>',forma:'<path d="M12 21v-9M12 12L6 5M12 12l6-7M9 21h6"/>',teclado:'<path d="M3 7h18v11H3zM7 11h.01M11 11h.01M15 11h.01M8 15h8"/>'});
/* Ilustraciones: trazo fino y tres tintas del tema; pesan menos de 1 kB cada una y cambian con el modo oscuro */
const hoja5=(n,r0,a0,a1,cx,cy)=>Array.from({length:n},(_,i)=>{const a=a0+(a1-a0)*i/(n-1),x=cx+r0*Math.cos(a),y=cy+r0*Math.sin(a),d=a*180/Math.PI+90;return[-1,1].map(s=>`<ellipse class="f2 o" style="fill:var(--il2)" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8.5" ry="3.6" transform="rotate(${(d+s*36*(a1>a0?1:-1)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)}) translate(${a1>a0?8:-8} 0)"/>`).join('')}).join('');
const ILU={
 volumen:['0 0 160 100','<path class="f3 o" d="M34 20h92v60H34z"/><path class="o" d="M48 34h52M48 44h62M48 54h58M48 64h36" opacity=".6"/><path class="f4" d="M44 30h3v8h-3z"/><rect class="f2 o" x="24" y="14" width="14" height="72" rx="7"/><rect class="f2 o" x="122" y="14" width="14" height="72" rx="7"/><path class="o" d="M31 14V6M31 86v8M129 14V6M129 86v8"/>'],
 tabla:['0 0 160 100','<rect class="f1 o" x="16" y="18" width="58" height="70" rx="6"/><rect class="f1 o" x="80" y="18" width="58" height="70" rx="6"/><rect class="f3 o" x="24" y="27" width="42" height="52" rx="2"/><rect class="f3 o" x="88" y="27" width="42" height="52" rx="2"/><path class="o" d="M30 38h28M30 47h30M30 56h22M94 38h28M94 47h20" opacity=".6"/><path class="o" d="M74 36h6M74 70h6"/><path class="f4 o" d="M112 88l30-50 5 3-30 50-7 4z"/>'],
 capsa:['0 0 160 100','<rect class="f3 o" x="52" y="12" width="14" height="50" rx="7"/><rect class="f3 o" x="70" y="4" width="14" height="58" rx="7"/><rect class="f3 o" x="90" y="14" width="14" height="50" rx="7"/><path class="o" d="M59 12V6M77 4v-3M97 14V8"/><path class="f4" d="M80 30h9v8h-9z"/><path class="f2 o" d="M42 46v40c0 7 76 7 76 0V46"/><path class="f2 o" d="M42 46c0 8 76 8 76 0"/><path class="o" d="M42 60c0 8 76 8 76 0M42 76c0 8 76 8 76 0" opacity=".6"/>'],
 tintero:['0 0 160 100','<path class="f3 o" d="M22 80l14-52h70l-14 52z"/><path class="o" d="M46 42h44M43 52h44M40 62h28" opacity=".6"/><path class="f2 o" d="M106 60h32l4 26c0 5-40 5-40 0z"/><ellipse class="f1 o" cx="122" cy="60" rx="16" ry="4"/><path class="f4 o" d="M121 60l17-52 5 2-17 50z"/>'],
 estela:['0 0 160 100','<path class="f3 o" d="M50 30h60v60H50z"/><path class="f1 o" d="M46 30l34-20 34 20z"/><circle class="o" cx="80" cy="23" r="3.500"/><path class="f2 o" d="M42 90h76v6H42z"/><text x="81" y="50" text-anchor="middle">VERBA</text><text x="81" y="64" text-anchor="middle">DISCO</text><path class="o" d="M62 76h36" opacity=".5"/>'],
 codice:['0 0 160 100','<path class="f2 o" d="M14 22v64c24-6 46-5 66 4 20-9 42-10 66-4V22"/><path class="f3 o" d="M80 22C62 12 42 10 22 14v62c20-4 40-2 58 7 18-9 38-11 58-7V14c-20-4-40-2-58 8z"/><path class="o" d="M80 22v61"/><path class="o" d="M34 28c12-1 24 0 34 5M34 39c12-1 24 0 34 5M34 50c12-1 24 0 34 5M92 33c10-5 22-6 34-5M92 44c10-5 22-6 34-5" opacity=".6"/><path class="f4" d="M108 10h9v26l-4.500-5-4.500 5z"/>'],
 corona:['0 0 160 100',hoja5(8,38,1.75,4.35,80,50)+hoja5(8,38,1.39,-1.21,80,50)+'<path class="o" d="M72 90q8-6 16 0"/>']};
const ilu=(k,c='')=>`<svg class="ilu ${c}" viewBox="${ILU[k][0]}" aria-hidden="true">${ILU[k][1]}</svg>`;
const vacio=(k,t,b='')=>`<div class="vacio">${ilu(k)}<p>${t}</p>${b}</div>`;
/* Inicio: columna jónica, rollo abierto y ánfora sobre una misma línea */
const art=`<svg class="art ilu" viewBox="0 0 330 150" aria-hidden="true"><circle cx="165" cy="66" r="56" style="fill:var(--il1);opacity:.75"/>
<g transform="translate(58 0)"><path class="f3 o" d="M-16 48h32l3 80h-38z"/><path class="o" d="M-9 50l-1.500 77M-3 50l-.5 77M3 50l.5 77M9 50l1.500 77" opacity=".5"/><path class="f3 o" d="M-20 36c0-6 40-6 40 0v8h-40z"/><circle class="f3 o" cx="-21" cy="42" r="8"/><circle class="f3 o" cx="21" cy="42" r="8"/><path class="o" d="M-21 46a4 4 0 114-4M21 46a4 4 0 10-4-4"/><path class="f2 o" d="M-28 26h56v6h-56zM-23 128h46v6h-46zM-27 134h54v7h-54z"/></g>
<path class="f3 o" d="M112 52h108v72H112z"/><path class="f4" d="M124 62h4v11h-4z"/><path class="o" d="M132 66h66M124 80h80M124 92h72M124 104h80M124 115h40" opacity=".55"/><rect class="f2 o" x="101" y="46" width="15" height="84" rx="7.500"/><rect class="f2 o" x="216" y="46" width="15" height="84" rx="7.500"/><path class="o" d="M108.5 46v-9M108.5 130v9M223.500 46v-9M223.500 130v9"/>
<g transform="translate(275 0)"><path class="f4 o" style="fill-opacity:.55" d="M-13 44h26v6h-5v13c18 7 23 25 16 45-4 11-11 19-14 27h-20c-3-8-10-16-14-27-7-20-2-38 16-45V50h-5z"/><path class="o" d="M-9 53c-17-1-22 10-18 24M9 53c17-1 22 10 18 24M-26 84h52M-26 91h52M-23 102h46"/><path class="o" d="M-22 88l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3" opacity=".7"/></g><path class="o" d="M16 141h298"/></svg>`;

/* Menú contextual: se abre junto al botón, no se sale de la pantalla y se maneja con teclado */
function menu(b,items){
 $('#menuw')?.remove();items=items.filter(Boolean);const w=document.createElement('div');w.id='menuw';
 w.innerHTML=`<div class="pop" role="menu">${items.map((x,i)=>(x.x&&i?'<hr>':'')+`<button role="menuitem" data-mi="${i}" class="${x.x?'bx':''}">${ico(x.i)}<span>${esc(x.t)}${x.s?`<small>${esc(x.s)}</small>`:''}</span></button>`).join('')}</div>`;
 document.body.append(w);const p=w.firstChild,r=b.getBoundingClientRect(),h=p.offsetHeight,an=p.offsetWidth,W=document.documentElement.clientWidth;
 p.style.left=Math.max(12,Math.min(r.right-an,W-an-12))+'px';p.style.top=(r.bottom+8+h<innerHeight-12?r.bottom+8:Math.max(12,r.top-h-8))+'px';
 b.setAttribute('aria-expanded','true');const bs=[...p.querySelectorAll('button')];
 const fin=foco=>{w.remove();removeEventListener('scroll',cierra);removeEventListener('resize',cierra);b.setAttribute('aria-expanded','false');if(foco&&b.isConnected)b.focus({preventScroll:true})},cierra=()=>fin();
 w.onclick=e=>{const m=e.target.closest('[data-mi]');fin(!m);if(m)items[m.dataset.mi].f()};
 w.onkeydown=e=>{const i=bs.indexOf(document.activeElement);if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();fin(true)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus()}};
 setTimeout(()=>{addEventListener('scroll',cierra,{passive:true});addEventListener('resize',cierra)},0);bs[0].focus({preventScroll:true});
}
const PTS=`<button class="ib" id="acc" aria-label="Más acciones" aria-haspopup="menu" aria-expanded="false">${ico('puntos')}</button>`;
const hojaBase=(html,rot='')=>{$('#sheet')?.remove();const d=document.createElement('div');d.id='sheet';d.innerHTML=`<div class="card" role="dialog" aria-modal="true" ${rot?`aria-label="${esc(rot)}"`:''}>${html}</div>`;d.onclick=e=>{if(e.target===d)d.remove()};document.body.append(d);return d};
/* Confirmación para lo que no tiene vuelta atrás */
function confirma(t,txt,si,f){const d=hojaBase(`<h2>${esc(t)}</h2><p>${esc(txt)}</p><div class="fila"><button id="cno">Cancelar</button><button class="bx lleno" id="csi">${esc(si)}</button></div>`,t);d.querySelector('#cno').onclick=()=>d.remove();d.querySelector('#csi').onclick=()=>{d.remove();f()};d.querySelector('#cno').focus({preventScroll:true})}
/* Botón trabajando: devuelve la función que lo deja como estaba o con otro texto */
function carga(b,t){const h=b.innerHTML;b.disabled=true;b.setAttribute('aria-busy','true');b.innerHTML='<i class="spin"></i><span></span>';b.lastChild.textContent=t;return x=>{b.disabled=false;b.removeAttribute('aria-busy');b.innerHTML=x??h}}
function toast(t,k='',a){document.querySelectorAll('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast '+k;d.setAttribute('role','alert');d.innerHTML=(k?ico(k==='ok'?'ok':'alerta'):'')+'<span></span>'+(a?`<button>${esc(a.t)}</button>`:'');d.querySelector('span').textContent=t;if(a)d.querySelector('button').onclick=()=>{d.remove();a.f()};document.body.append(d);setTimeout(()=>d.remove(),a?8000:5500)}
const seg=(k,ops,sel,rot='')=>`<div class="seg" data-seg="${k}" role="group" aria-label="${esc(rot||k)}">${ops.map(([x,t,s])=>`<button type="button" data-x="${esc(x)}" aria-pressed="${String(x)===String(sel)}"><span>${esc(t)}</span>${s?`<small>${esc(s)}</small>`:''}</button>`).join('')}</div>`;
const onSeg=(k,f,r=document)=>r.querySelectorAll(`[data-seg="${k}"] button`).forEach(b=>b.onclick=()=>{b.parentElement.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z===b));f(b.dataset.x,b)});
const li=(id,i,t,s='')=>`<button class="li" id="${id}">${ico(i)}<span>${t}${s?`<small>${s}</small>`:''}</span></button>`;
const liF=(id,i,t,s,ac)=>`<label class="li fl">${ico(i)}<span>${t}<small>${s}</small></span><input type="file" id="${id}" accept="${ac}"></label>`;
/* Texto latino como en una edición: en verso, numera cada cinco líneas (con el número real si la referencia lo da) */
function edicion(t,pal,r=''){
 const L=String(t).split('\n'),verso=L.length>3&&L.length>t.length/75;if(!verso)return{c:'ed',h:pal(t)};
 const m=String(r).match(/(\d+)\s*[-–]\s*(\d+)\s*$/),n0=m&&+m[2]-m[1]+1===L.length?+m[1]:1;
 return{c:'ed vv',h:L.map((l,i)=>`<span class="ve"${(n0+i)%5===0||!i&&n0>1?` data-n="${n0+i}"`:''}>${pal(l)}${i<L.length-1?'\n':''}</span>`).join('')}}
const latin=(t,pal,r)=>{const e=edicion(t,pal,r);return`<div class="${e.c}" lang="la">${e.h}</div>`};
/* Inicio */
function hoyToca(){
 if(run)return{t:'Traducción a medias',s:ref(run.f),b:'Continuar',f:exercise};
 return VOC.hoy()||(get('bank',[]).length?{t:'Practica una traducción',s:'Elige extensión y empieza',b:'Traducir',f:prac}:{t:'Empieza por un texto',s:'Vocabula preparará sus palabras difíciles',b:'Añadir',f:()=>VOC.anadir()});
}
function home(){
 back=null;delete document.body.dataset.s;$('#menuw')?.remove();
 const d=get('exam',''),n=d?Math.ceil((new Date(d)-new Date)/864e5):null,h=hoyToca();
 document.body.classList.add('isHome');$('#music').hidden=true;scrollTo(0,0);
 v.innerHTML=`<div class="hero">${art}<h1>Latine</h1><p>¿Qué vamos a hacer hoy?</p></div><div class="card hoy"><span><b>${esc(h.t)}</b><small>${esc(h.s)}</small></span><button class="p" id="hoy">${h.b}</button></div>${[['voc','Vocabula','Léxico y tarjetas'],['prac','Traducción','Como en el examen'],['dict','Diccionario','Busca una palabra'],['book','Mi cuaderno','Palabras anotadas'],['temas','Temas','Los 68 del temario'],['timer','Pomodoro','Tiempo de estudio']].map(m=>`<button class="menu" data-go="${m[0]}"><i>${ico(m[0])}</i><span><b>${m[1]}</b><small>${m[2]}</small></span></button>`).join('')}
 ${n>0?`<small class="foot">Quedan ${n} ${n===1?'día':'días'} para el examen. Paulatim, sed firmiter.</small>`:'<button class="b3" id="fex">Anotar la fecha del examen</button>'}`;
 v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>({dict,prac,timer,book,temas,voc:()=>VOC.home()})[b.dataset.go]());
 $('#hoy').onclick=()=>h.f();if($('#fex'))$('#fex').onclick=()=>{options();$('#ex').scrollIntoView({block:'center'});$('#ex').focus({preventScroll:true})};
}

/* Diccionario */
const T={'first-person':'1.ª persona','second-person':'2.ª persona','third-person':'3.ª persona',singular:'singular',plural:'plural',nominative:'nominativo',genitive:'genitivo',dative:'dativo',accusative:'acusativo',ablative:'ablativo',vocative:'vocativo',locative:'locativo',present:'presente',imperfect:'imperfecto',future:'futuro',perfect:'perfecto',pluperfect:'pluscuamperfecto',active:'activa',passive:'pasiva',indicative:'indicativo',subjunctive:'subjuntivo',imperative:'imperativo',infinitive:'infinitivo',participle:'participio',supine:'supino',masculine:'masculino',feminine:'femenino',neuter:'neutro',declension:'declinación',conjugation:'conjugación',first:'primera',second:'segunda',third:'tercera',fourth:'cuarta',fifth:'quinta',comparative:'comparativo',superlative:'superlativo',deponent:'deponente',irregular:'irregular',indeclinable:'indeclinable',Noun:'Sustantivo',Verb:'Verbo',Adjective:'Adjetivo',Adverb:'Adverbio',Pronoun:'Pronombre',Preposition:'Preposición',Conjunction:'Conjunción',Participle:'Participio',Numeral:'Numeral',Interjection:'Interjección',of:'de',and:'y',or:'o',m:'masculino',f:'femenino',n:'neutro'};
const gram=s=>s.replace(/ first-| second-| third-/g,m=>m).replace(/[A-Za-z]+(-person)?/g,w=>T[w]||w);
async function entry(word){
 const r=await pide('wikt','https://en.wiktionary.org/w/api.php?action=parse&prop=text&format=json&redirects=1&origin=*&page='+encodeURIComponent(word));
 const j=await r.json();if(!j.parse)return[];
 const doc=new DOMParser().parseFromString(j.parse.text['*'],'text/html');
 let on=false,pos='',out=[],cur;
 doc.querySelectorAll('h2,h3,h4,h5,p,ol').forEach(e=>{
  if(e.tagName==='H2')on=e.textContent.trim().startsWith('Latin');
  else if(!on)return;
  else if(e.tagName[0]==='H')pos=e.textContent.replace(/\[.*\]|\s*\d+$/g,'').trim();
  else if(e.tagName==='P'&&e.querySelector('.headword')){cur={pos,head:e.textContent.trim(),means:[],forms:[],lemmas:[]};out.push(cur)}
  else if(e.tagName==='OL'&&cur&&!e.parentElement.closest('ol')){
   [...e.children].forEach(li=>{
    const c=li.cloneNode(true);c.querySelectorAll('dl,ul,style,sup,.citation-whole').forEach(x=>x.remove());
    const t=c.textContent.trim();if(!t)return;
    if(c.querySelector('.form-of-definition')){cur.forms.push(t);c.querySelectorAll('.form-of-definition-link a').forEach(a=>cur.lemmas.push(a.textContent))}
    else cur.means.push(t);
   });cur=null;
  }
 });
 return out;
}
async function es(t){
 try{const j=await(await pide('tradu','https://api.mymemory.translated.net/get?langpair=en|es&q='+encodeURIComponent(t.slice(0,450)))).json();
 if(j.responseStatus==200&&typeof j.responseData?.translatedText==='string')return j.responseData.translatedText}catch(e){}
 return t+' (en inglés)';
}
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function dict(q=''){
 v.innerHTML=`${head('dict','Diccionario')}<div class="card"><div class="buscar"><input id="q" type="search" placeholder="amavit…" aria-label="Palabra latina" autocapitalize="off" autocorrect="off" value="${esc(q)}"><button class="p" id="go">${ico('buscar')}Buscar</button></div></div><div id="res" aria-live="polite"><div class="card">${vacio('codice','Escribe la palabra tal como aparece en el texto. Encontraré su lema, sus significados y su análisis.')}</div></div>`;
 const find=async()=>{
  const w=plain($('#q').value.trim()),res=$('#res');if(!w)return $('#q').focus();
  const fin=carga($('#go'),'Buscando');res.innerHTML='';
  try{
   let a=await entry(w.toLowerCase());
   if(!a.length)a=await entry(w[0].toUpperCase()+w.slice(1).toLowerCase());
   const lem=[...new Set(a.flatMap(x=>x.lemmas.map(plain)))].filter(x=>x!==w).slice(0,3);
   for(const x of lem)a=a.concat(await entry(x));
   const links=`<div class="fila"><a class="b b3" target="_blank" rel="noopener" href="https://en.wiktionary.org/wiki/${encodeURIComponent(w)}#Latin">${ico('fuera')}Wiktionary</a><a class="b b3" target="_blank" rel="noopener" href="https://www.nihilscio.it/">${ico('fuera')}NihilScio</a></div>`;
   if(!res.isConnected)return;
   if(!a.length){res.innerHTML='<div class="card"><h2>No encuentro esa forma</h2><p>Revisa la escritura o consúltala en otra fuente.</p>'+links+'</div>';return}
   const means=[...new Set(a.flatMap(x=>x.means))].slice(0,8);
   const tr=await Promise.all(means.map(es));if(!res.isConnected)return;
   const info=a.map(x=>`<p><b>${esc(x.head)}</b><small>${esc(gram(x.pos))}</small></p><ul>${x.forms.map(f=>`<li>${esc(gram(f))}</li>`).join('')}</ul><small>${esc(gram((x.head.match(/;.*|\(.*\)|\s[mfn]\b/g)||[]).join(' ')))}</small><br>`).join('');
   res.innerHTML=`<div class="card"><h2 class="lat" style="font-size:1.9rem">${esc(w)}</h2>${tr.length?`<ul>${tr.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'Sin significado disponible.'}<small style="margin:18px 0 8px">¿De qué autor es?</small><div class="row" style="justify-content:flex-start" id="aus" role="group" aria-label="Autor"></div><div class="fila"><button class="p" id="save">Guardar en mi cuaderno</button><button id="tov">${ico('voc')}Añadir a Vocabula</button></div></div>
   <div class="card"><div class="cinta"><h2>Gramática</h2><button id="eye" class="b3" aria-pressed="false"></button></div><div id="inf" class="hide" aria-hidden="true">${info}</div>${links}</div>`;
   const eye=$('#eye'),inf=$('#inf');
   const paint=h=>{inf.classList.toggle('hide',h);inf.setAttribute('aria-hidden',h);eye.setAttribute('aria-pressed',!h);eye.innerHTML=ico('ver')+(h?'Ver gramática':'Ocultar')};
   paint(true);eye.onclick=()=>paint(!inf.classList.contains('hide'));
   let sel='';authorButtons(a=>sel=a);
   $('#tov').onclick=()=>VOC.capture(w,{autor:sel});
   $('#save').onclick=e=>{keepWord(w,tr.slice(0,3).join('; '),sel);e.currentTarget.innerHTML=ico('ok')+'Guardada';toast(sel?'Guardada en tu cuaderno, en '+sel:'Guardada en tu cuaderno','ok')};
  }catch(e){if(res.isConnected)res.innerHTML='<div class="card"><h2>No se pudo conectar</h2><p>Comprueba tu conexión y vuelve a buscar.</p></div>'}
  finally{fin()}
 };
 $('#go').onclick=find;$('#q').onkeydown=e=>{if(e.key==='Enter')find()};
}

const AUTHORS=['Catulo','Julio César','Ovidio','Virgilio','Cicerón','Séneca','Tácito'];
let place={}; /* de dónde sale el texto que se está leyendo: autor, obra, ref, tx */
const placeOf=f=>({autor:VOC.canon(f.autor),obra:f.obra,ref:f.pas});
const authors=()=>[...new Set([...AUTHORS,...get('authors',[]),...get('book',[]).map(x=>x.a),...get('bank',[]).map(x=>x.autor),...VOC.autores()].filter(Boolean).map(VOC.canon))];
/* Botones de autor y ventana de «Otro» */
function authorButtons(on,sel=''){
 const list=AUTHORS.includes(sel)||!sel?AUTHORS:[...AUTHORS,sel];
 $('#aus').innerHTML=list.map(a=>`<button class="chip" aria-pressed="${a===sel}">${esc(a)}</button>`).join('')+'<button class="chip" id="more">Otro…</button>';
 const choose=a=>{on(a);authorButtons(on,a)};
 v.querySelectorAll('#aus .chip:not(#more)').forEach(b=>b.onclick=()=>choose(b.textContent===sel?'':b.textContent));
 $('#more').onclick=()=>{
  const mine=authors().filter(a=>!AUTHORS.includes(a)),d=document.createElement('div');d.id='sheet';
  d.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Otro autor"><h2>Otro autor</h2><div class="row">${mine.map(a=>`<button class="chip">${esc(a)}</button>`).join('')}</div><input id="other" class="wide" placeholder="Escribe un nombre nuevo" aria-label="Nombre del autor"><button class="p wide" id="addau">Añadir</button><button class="wide b3" id="shut">Cerrar</button></div>`;
  document.body.append(d);d.onclick=e=>{if(e.target===d)d.remove()};$('#shut').onclick=()=>d.remove();
  d.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{d.remove();choose(b.textContent)});
  $('#addau').onclick=()=>{const n=$('#other').value.trim();if(!n)return toast('Escribe el nombre del autor','err');
   const a=authors().find(x=>x.toLowerCase()===n.toLowerCase())||VOC.canon(n);if(!AUTHORS.includes(a))set('authors',[...new Set([...get('authors',[]),a])]);d.remove();choose(a)};
 };
}
function keepWord(w,s,a){set('book',[{w,s,a},...get('book',[]).filter(x=>x.w!==w||(x.a||'')!==a)])}
/* Cuaderno (las palabras se guardan de más nueva a más antigua) */
function book(){
 const all=get('book',[]),order=()=>get('order','date'),who=x=>x.a||'Sin autor',faltan=all.filter(x=>!VOC.inVoc(x));
 v.innerHTML=`${head('book','Mi cuaderno',all.length?PTS:'')}<div class="card">${all.length?`<input type="search" id="find" placeholder="Buscar en latín o español" aria-label="Buscar en el cuaderno"><div style="margin:12px 0 4px">${seg('orden',[['date','Recientes'],['az','A a Z'],['au','Autor']],order(),'Orden')}</div><div id="list"></div>`:vacio('tabla','Tu cuaderno está vacío. Guarda palabras desde el diccionario o mientras traduces.','<button class="p" id="ird">Abrir el diccionario</button>')}</div>${faltan.length?`<button class="p wide" id="tov">Llevar ${faltan.length===1?'la palabra nueva':faltan.length+' palabras'} a Vocabula</button>`:''}`;
 if(!all.length){$('#ird').onclick=()=>dict();return}
 const abc=(a,b)=>a.w.localeCompare(b.w,'la',{sensitivity:'base'});
 const sorted=()=>order()==='az'?[...all].sort(abc):order()==='au'?[...all].sort((a,b)=>who(a).localeCompare(who(b),'es')||abc(a,b)):all;
 const norm=t=>plain(t).toLowerCase();
 const quita=x=>{const i=ID.book(x);set('book',get('book',[]).filter(y=>ID.book(y)!==i));const y=scrollY;book();scrollTo(0,y);toast(`«${x.w}» ya no está en tu cuaderno`,'',{t:'Deshacer',f:()=>{set('book',[{w:x.w,s:x.s,a:x.a},...get('book',[]).filter(z=>ID.book(z)!==i)]);if(document.body.dataset.s==='book')book()}})};
 const list=()=>{
  const q=norm($('#find').value.trim()),f=sorted().filter(x=>norm(x.w+' '+x.s+' '+who(x)).includes(q));
  $('#list').innerHTML=f.map((x,n)=>`${order()==='au'&&(!n||who(f[n-1])!==who(x))?`<h2 style="margin:22px 0 6px"><span class="autor">${esc(who(x))}</span></h2>`:''}<div class="cx" style="display:flex;gap:6px;align-items:flex-start"><div style="flex:1;min-width:0;overflow-wrap:anywhere"><b lang="la">${esc(x.w)}</b>${order()!=='au'&&x.a?`<small style="display:inline"> <span class="autor">${esc(x.a)}</span></small>`:''}<p class="sub2">${esc(x.s)}</p></div><button class="ib b3" data-i="${all.indexOf(x)}" aria-label="Acciones de ${esc(x.w)}" aria-haspopup="menu">${ico('puntos')}</button></div>`).join('')||'<p style="margin-top:14px">No hay palabras que coincidan.</p>';
  v.querySelectorAll('[data-i]').forEach(e=>e.onclick=()=>{const x=all[e.dataset.i];menu(e,[VOC.inVoc(x)?{t:'Ver en Vocabula',i:'voc',f:()=>VOC.busca(x.w)}:{t:'Llevar a Vocabula',i:'voc',f:()=>VOC.fromBook([x])},{t:'Consultar en el diccionario',i:'buscar',f:()=>{dict(x.w);$('#go').click()}},{t:'Quitar del cuaderno',i:'borrar',x:1,f:()=>quita(x)}])});
 };
 onSeg('orden',x=>{set('order',x);list()});
 $('#find').oninput=list;list();
 if($('#tov'))$('#tov').onclick=()=>VOC.fromBook(faltan);
 $('#acc').onclick=e=>menu(e.currentTarget,[{t:'Exportar en PDF',i:'baja',s:'En el orden que ves',f:()=>exportPdf([['Latine: mi cuaderno',true],...sorted().flatMap(w=>[[w.w+(w.a?' ('+w.a+')':''),true],[w.s||'']])],null,'latine-cuaderno.pdf')},{t:'Vaciar el cuaderno',i:'borrar',x:1,f:()=>confirma('¿Vaciar el cuaderno?',`Se borrarán ${all.length===1?'la palabra guardada':'las '+all.length+' palabras'} en todos tus dispositivos. Tu léxico de Vocabula no cambia.`,'Vaciar',()=>{set('book',[]);book();toast('Cuaderno vaciado')})}]);
}

/* Prácticas de traducción */
let run=get('run',null),clock=0;
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const ref=f=>`${f.autor}, ${f.obra} ${f.pas}`;
/* Google Gemini: elige el modelo Flash estable más reciente disponible para la clave */
/* x: {config, tools, wait, onMeta} para respuestas estructuradas o con búsqueda */
async function gemini(key,text,show,quick,x={}){
 while(x.wait&&(uso.gemini||[]).filter(t=>Date.now()-t<6e4).length>=FRENO.gemini[0])await new Promise(r=>setTimeout(r,1000)); /* un texto largo espera su turno */
 freno('gemini');
 const api='https://generativelanguage.googleapis.com/v1beta/',h={'x-goog-api-key':key,'Content-Type':'application/json'};
 const fail=s=>Object.assign(new Error(s===429?'Has llegado al límite de uso. Prueba más tarde':s===400||s===401||s===403?'Google rechaza la clave o la petición':'Google no responde ('+s+')'),{badKey:s===401||s===403,status:s});
 const l=await fetch(api+'models?pageSize=200',{headers:h});if(!l.ok)throw Object.assign(fail(l.status),{badKey:[400,401,403].includes(l.status)}); /* Google responde 400 si la clave no es válida */
 const ver=n=>parseFloat(n.split('-')[1]);
 const all=(await l.json()).models.map(m=>m.name),pick=re=>all.filter(n=>re.test(n)).sort((a,b)=>ver(b)-ver(a));
 const big=pick(/^models\/gemini-[\d.]+-flash$/),lite=pick(/^models\/gemini-[\d.]+-flash-lite$/);
 const ms=(quick?[lite[0],big[0],big[1]]:[big[0],lite[0],big[1]]).filter(Boolean);
 let status=404;
 for(const [n,m] of ms.entries())for(const fast of [true,false]){
  const stop=new AbortController();let timer=setTimeout(()=>stop.abort(),x.wait||(n?60000:20000));
  try{
   const r=await fetch(api+m+':streamGenerateContent?alt=sse',{method:'POST',headers:h,signal:stop.signal,body:JSON.stringify({contents:[{parts:[{text}]}],...(x.tools&&{tools:x.tools}),...((fast||x.config)&&{generationConfig:{...x.config,...(fast&&{thinkingConfig:{thinkingLevel:'low'}})}})})});
   if(!r.ok){status=r.status;if(status===400&&fast)continue;break}
   const rd=r.body.getReader(),dec=new TextDecoder();let buf='',out='',done=false,end='';
   while(!done){
    const c=await rd.read();done=c.done;buf+=dec.decode(c.value,{stream:!done});if(done)buf+='\n';
    clearTimeout(timer);timer=setTimeout(()=>stop.abort(),x.wait||30000);
    const lines=buf.split('\n');buf=lines.pop();
    for(const l of lines){if(!l.startsWith('data:'))continue;const d=JSON.parse(l.slice(5)).candidates?.[0];
     out+=(d?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');end=d?.finishReason||end;if(d?.groundingMetadata)x.onMeta?.(d.groundingMetadata)}
    if(out)show(out);
   }
   if(out&&end==='STOP')return out;
   throw new Error('La respuesta llegó incompleta. Vuelve a intentarlo');
  }catch(err){if(n===ms.length-1)throw err;show('');break}
  finally{clearTimeout(timer)}
 }
 throw fail(status);
}
async function load(file,then){
 try{if(file.size>TOPE)throw 0;const d=JSON.parse(await file.text()),n0=Array.isArray(d)?d:d.bank;
  if(!Array.isArray(n0)||!n0.every(x=>x.id&&x.la&&x.es))throw 0;const n=SANO.bank(n0);
  set('bank',[...get('bank',[]).filter(x=>!n.some(y=>y.id===x.id)),...n]);if(typeof d.key==='string'&&d.key)put('key',d.key);toast('Latine ya está preparada','ok');then()}
 catch(err){toast('Ese archivo no es válido','err')}
}
/* Tocar una palabra del texto latino: significado en contexto y guardar */
const tap=t=>esc(t).replace(/\p{L}+/gu,w=>`<span class="lw" role="button" tabindex="0">${w}</span>`);
async function lookup(el){
 const w=el.textContent,ctx=(el.closest('[lang=la]')||el.parentElement).textContent;
 const d=hojaBase(`<div class="cinta"><h2 class="lat" style="font-size:1.9rem">${esc(w)}</h2><button class="ib b3" id="shut" aria-label="Cerrar">${ico('cerrar')}</button></div><p id="mean" aria-live="polite">Buscando…</p><button class="p wide" id="tovoc" style="margin-top:18px">Añadir a Vocabula</button><button class="wide" id="keep" disabled>Guardar en mi cuaderno</button>`,'Significado');
 $('#shut').onclick=()=>d.remove();
 const where={...place};d.querySelector('#tovoc').onclick=()=>VOC.capture(w,{...where,ctx});
 const m=d.querySelector('#mean'),btn=d.querySelector('#keep');
 try{
  let s='';const k=get('key','');
  if(k)try{s=await gemini(k,`Palabra latina "${w}" en este texto: "${ctx}". Responde en español, en una sola línea de texto plano: enunciado de diccionario, significado en este contexto y análisis morfológico breve.`,t=>m.textContent=t,true)}catch(e){}
  if(!s){const a=await entry(plain(w).toLowerCase()),more=[...a];for(const l of [...new Set(a.flatMap(x=>x.lemmas.map(plain)))].slice(0,2))more.push(...await entry(l));s=(await Promise.all([...new Set(more.flatMap(x=>x.means))].slice(0,3).map(es))).join('; ')}
  if(!s)throw 0;
  m.textContent=s.trim();btn.disabled=false;
  const from=where.autor||'';
  btn.onclick=()=>{keepWord(w.toLowerCase(),s.trim(),from);btn.innerHTML=ico('ok')+'Guardada en mi cuaderno';btn.disabled=true};
 }catch(e){m.textContent='No he podido encontrar el significado. Toca la palabra otra vez para reintentar.'}
}
document.addEventListener('click',e=>{if(e.target.classList.contains('lw'))lookup(e.target)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('lw'))lookup(e.target)});
function prac(){
 clearInterval(clock);
 if(run)return exercise();
 const B=get('bank',[]),H=get('hist',[]),S={l:'corta',n:60,...get('simu',{})},cu=l=>B.filter(x=>x.len===l).length;
 v.innerHTML=`${head('prac','Traducción')}<div class="card" id="prac0">${B.length?`<h2>Nueva práctica</h2><small style="margin:0 0 8px">Extensión</small>${seg('ext',['corta','media','larga'].map(n=>[n,n[0].toUpperCase()+n.slice(1),cu(n)+(cu(n)===1?' texto':' textos')]),S.l,'Extensión')}<label class="chk"><input type="checkbox" id="exm" ${S.on?'checked':''}><span><b>Simulacro sin diccionario</b><small>No podrás consultar palabras y el tiempo corre hacia atrás.</small></span></label><label class="chk" id="exl" ${S.on?'':'hidden'}><span style="flex:1">Minutos</span><input type="number" id="exn" min="5" max="300" value="${+S.n||60}" style="width:110px"></label><button class="p wide" id="emp" style="margin-top:18px">Empezar a traducir</button>`:vacio('tintero','Carga tu banco de textos (mis-datos-latine.json) para practicar con fragmentos y su traducción de referencia.',`<label class="p fl">${ico('sube')}Cargar mi banco<input type="file" id="cb" accept=".json,application/json"></label>`)}</div>
 <div class="card"><h2>Prácticas anteriores</h2>${H.length?H.map((x,i)=>`<div class="par2"><button class="li" data-h="${i}"><span><b>${esc(ref(x.f))}</b><small>${new Date(x.date).toLocaleDateString('es-ES',{day:'numeric',month:'long'})} · ${mmss(x.secs)}${x.ex?' · simulacro':''} · ${x.fb?'corregida':'sin corregir'}</small></span></button><button class="ib b3" data-bo="${i}" aria-label="Borrar la práctica de ${esc(ref(x.f))}">${ico('borrar')}</button></div>`).join(''):B.length?vacio('tintero','Aquí se guardarán tus traducciones con su corrección.'):'<p>Todavía no has guardado ninguna.</p>'}</div>${errores(H)}`;
 const simu=()=>put('simu',{on:$('#exm').checked,n:Math.min(300,Math.max(5,+$('#exn').value||60)),l:S.l});
 if($('#exm')){$('#exm').onchange=()=>{$('#exl').hidden=!$('#exm').checked;simu()};$('#exn').onchange=simu;onSeg('ext',x=>{S.l=x;simu()})}
 if($('#cb'))$('#cb').onchange=e=>load(e.target.files[0],prac);
 if($('#emp'))$('#emp').onclick=()=>{
  const all=B.filter(x=>x.len===S.l),fresh=all.filter(x=>!H.some(y=>y.f.id===x.id)),pool=fresh.length?fresh:all;
  if(!pool.length)return toast('No hay fragmentos de esa extensión','err');simu();
  run={f:pool[Math.floor(Math.random()*pool.length)],t0:Date.now(),text:'',...($('#exm').checked&&{ex:get('simu',{}).n||60})};set('run',run);exercise();
 };
 v.querySelectorAll("[data-bo]").forEach(b=>b.onclick=()=>{const x=H[+b.dataset.bo];confirma('¿Borrar esta práctica?',`${ref(x.f)}, del ${new Date(x.date).toLocaleDateString('es-ES')}. Se perderán tu traducción y su corrección.`,'Borrar',()=>{set('hist',get('hist',[]).filter(y=>y.date!==x.date));prac();toast('Práctica borrada')})});
 v.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>report(+b.dataset.h));
}
const title=f=>`<h2>${esc(ref(f))}</h2><small>${esc(f.ctx)}</small>`;
function exercise(){
 clearInterval(clock);const f=run.f;place=placeOf(f);
 v.innerHTML=`${head('prac','Traduce')}<div class="card">${title(f)}<div style="margin-top:14px">${latin(f.la,run.ex?esc:tap,f.pas)}</div><small style="margin-top:12px">${run.ex?`Simulacro de ${run.ex} minutos, sin diccionario.`:'Toca una palabra para ver su significado y guardarla.'}</small></div><div class="card"><div class="cinta"><h2>Tu traducción</h2><span class="crono" id="cr"></span></div><textarea id="tr" aria-label="Mi traducción" placeholder="Escribe aquí tu traducción">${esc(run.text)}</textarea><button class="p wide" id="send">Terminar y corregir</button><button class="b3 wide" id="no">Descartar</button><small style="text-align:center">Se guarda sola mientras escribes.</small></div>`;
 const t=()=>{if(!$('#cr')||!run)return clearInterval(clock);const s=Math.round((Date.now()-run.t0)/1000);
  if(!run.ex)return $('#cr').textContent=mmss(s);
  const q=run.ex*60-s;$('#cr').textContent=q>0?mmss(q):'Tiempo agotado';if(q<=0&&!$('#tr').disabled){$('#tr').disabled=true;toast('Se ha acabado el tiempo. Termina para ver la corrección.')}};t();clock=setInterval(t,1000);
 $('#tr').oninput=e=>{if(!run)return;run.text=e.target.value;set('run',run)};
 const fuera=()=>{run=null;set('run',false);clearInterval(clock);prac()};
 $('#no').onclick=()=>run?.text.trim()?confirma('¿Descartar esta traducción?','Perderás lo que has escrito.','Descartar',fuera):fuera();
 $('#send').onclick=()=>{
  if(!run)return prac();
  if(!run.text.trim())return toast('Escribe tu traducción antes de terminar','err');
  set('hist',[{f,date:Date.now(),secs:run.ex?Math.min(run.ex*60,Math.round((Date.now()-run.t0)/1000)):Math.round((Date.now()-run.t0)/1000),text:run.text,fb:'',...(run.ex&&{ex:run.ex})},...get('hist',[])]);run=null;set('run',false);clearInterval(clock);report(0);if(get('key',''))$('#ai').click();
 };
}
/* Errores de traducción: el corrector añade una lista que la app guarda y agrupa */
const ERR_ASK='\n\nCuando termines, escribe en una línea aparte #ERR y a continuación, en una sola línea, un array JSON con los errores reales de mi traducción (máximo 10; [] si no hay): [{"t":"morfología|sintaxis|léxico|estilo|omisión","g":"grave|leve","c":"construcción o fenómeno en dos o tres palabras, p. ej. ablativo absoluto","l":"palabras latinas afectadas"}]';
function splitErr(raw){const [t,j]=raw.split('#ERR');let e=null;if(j)try{e=JSON.parse(j.slice(j.indexOf('['),j.lastIndexOf(']')+1)).filter(x=>x&&x.t&&x.c).slice(0,10)}catch(_){}return [t.trim(),e]}
function errores(H){
 const all=H.flatMap((x,i)=>(x.err||[]).map(e=>({...e,i})));if(!all.length)return'';
 const by=new Map();all.forEach(e=>{const k=e.t+'|'+String(e.c).toLowerCase();by.set(k,[...(by.get(k)||[]),e])});
 return `<div class="card"><h2>Errores habituales</h2><small>Recogidos de tus traducciones corregidas (${H.filter(x=>x.err).length}).</small>${[...by.values()].sort((a,b)=>b.length-a.length).slice(0,12).map(g=>`<details class="err"><summary><b>${esc(g[0].c)}</b><small>${esc(g[0].t)}, ${g.length} ${g.length===1?'vez':'veces'}${g.some(x=>x.g==='grave')?', con errores graves':''}</small></summary>${g.map(e=>`<p><i lang="la">${esc(e.l||'')}</i><small>${esc(ref(H[e.i].f))}</small></p>`).join('')}</details>`).join('')}</div>`;
}
function report(i){
 const H=get('hist',[]),x=H[i],f=x.f;place=placeOf(f);
 v.innerHTML=`${head('prac','Informe',PTS)}<div class="card">${title(f)}<p class="sub2">Tiempo: ${mmss(x.secs)}${x.ex?` (simulacro de ${x.ex} min)`:''}</p><div style="margin-top:14px">${latin(f.la,tap,f.pas)}</div></div>
 <div class="card">${seg('ver',[['t','Mi traducción'],['r','Referencia']],'t','Traducción')}<p id="tt" style="white-space:pre-wrap;margin-top:16px;line-height:1.6"></p></div>
 <div class="card"><h2>Corrección</h2><div ${get('key','')?'hidden':''} id="kb"><small>Pega tu clave de Google AI Studio</small><input type="password" id="key" autocomplete="off" aria-label="Clave de API"></div><p id="fb" aria-live="polite" style="white-space:pre-wrap;line-height:1.6">${esc(x.fb)}</p><div class="fila"><button class="${x.fb?'':'p'}" id="ai">${x.fb?'Volver a corregir':'Corregir'}</button><button class="${x.fb?'p':''}" id="xv">Extraer vocabulario</button></div></div>`;
 const ver=k=>$('#tt').textContent=k==='t'?x.text:f.es;ver('t');onSeg('ver',ver);
 const q=`Actúa como corrector de una oposición de Latín de secundaria. Corrige mi traducción comparándola con el original (la referencia es orientativa y puede tener erratas). Distingue errores graves y leves, explica cada uno (morfología, sintaxis, léxico, estilo), di qué mejorar y cambiar, propón una versión corregida y una nota orientativa.\n\n${ref(f)}\nLATÍN:\n${f.la}\n\nMI TRADUCCIÓN:\n${x.text}\n\nREFERENCIA:\n${f.es}`;
 $('#xv').onclick=()=>VOC.fromPractice(f);
 $('#ai').onclick=async e=>{
  const k=$('#key').value.trim()||get('key','');if(!k){$('#kb').hidden=false;$('#key').focus();return toast('Falta la clave de Google AI Studio','err')}
  const b=e.currentTarget,out=$('#fb'),fin=carga(b,'Corrigiendo…');let s=0;
  const tic=setInterval(()=>b.lastChild.textContent=`Corrigiendo… ${++s} s`,1000);let bien=!!x.fb;
  try{const raw=await gemini(k,q+'\n\nResponde en español, en texto plano sin Markdown, de forma concisa (máximo 350 palabras).'+ERR_ASK,t=>out.textContent=t.split('#ERR')[0]);put('key',k);const [t,er]=splitErr(raw);x.fb=t;out.textContent=t;const now=get('hist',[]);const y=now.find(z=>z.date===x.date);if(y){y.fb=t;if(er)y.err=er;set('hist',now)}bien=true;b.classList.remove('p');$('#xv')?.classList.add('p')}
  catch(err){out.textContent=x.fb;if(err.badKey){put('key','');if($('#kb')){$('#kb').hidden=false;$('#key').value=''}}toast(err.name==='AbortError'?'Google tarda demasiado. Vuelve a intentarlo':err instanceof TypeError?'No se pudo conectar':err.message,'err')}
  clearInterval(tic);fin(bien?'Volver a corregir':'Corregir');
 };
 $('#acc').onclick=e=>menu(e.currentTarget,[{t:'Descargar en PDF',i:'baja',s:'Texto, traducción y corrección',f:()=>exportPdf([[ref(f),true],['Tiempo: '+mmss(x.secs)],['Texto latino',true],[f.la],['Mi traducción',true],[x.text],['Traducción de referencia',true],[f.es],['Informe del corrector',true],[x.fb||'Sin informe todavía.']],null,'latine-practica.pdf')},{t:'Todas mis prácticas',i:'prac',f:prac},{t:'Borrar esta práctica',i:'borrar',x:1,f:()=>confirma('¿Borrar esta práctica?','Se perderán tu traducción y su corrección.','Borrar',()=>{set('hist',get('hist',[]).filter(y=>y.date!==x.date));prac();toast('Práctica borrada')})}]);
 back=prac;
}

/* PDF: páginas A4 dibujadas con la fuente elegida, 12 pt */
async function exportPdf(blocks,btn,name){
 const f=get('font','Nunito'),K=3;toast('Preparando el PDF…');
 try{await Promise.all([document.fonts.load(`36px '${f}'`),document.fonts.load(`bold 36px '${f}'`)])}catch(e){}
 const pages=[];let c,x,y;
 const page=()=>{c=document.createElement('canvas');c.width=595*K;c.height=842*K;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#222';pages.push(c);y=60*K};
 const line=(t,bold)=>{if(y>790*K)page();x.font=`${bold?'bold ':''}${12*K}px '${f}', serif`;x.fillText(t,56*K,y);y+=17*K};
 const wrap=t=>{x.font=`${12*K}px '${f}', serif`;let l='';for(const w of t.split(' ')){const n=l?l+' '+w:w;if(l&&x.measureText(n).width>483*K){line(l);l=w}else l=n}line(l)};
 page();
 blocks.forEach(([t,bold])=>{if(bold){y+=9*K;if(y>750*K)page();line(t,true)}else String(t).split('\n').forEach(wrap)});
 const parts=[],off=[];let len=0;
 const add=d=>{const u=typeof d=='string'?new TextEncoder().encode(d):d;parts.push(u);len+=u.length};
 const obj=(n,body,bin)=>{off[n]=len;add(`${n} 0 obj\n${body}`);if(bin){add('\nstream\n');add(bin);add('\nendstream')}add('\nendobj\n')};
 add('%PDF-1.4\n');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');
 obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
 pages.forEach((p,i)=>{const n=3+i*3,img=Uint8Array.from(atob(p.toDataURL('image/jpeg',.92).split(',')[1]),ch=>ch.charCodeAt(0)),cmd='q 595 0 0 842 0 0 cm /I Do Q';
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
  obj(n+1,`<</Length ${cmd.length}>>`,cmd);
  obj(n+2,`<</Type/XObject/Subtype/Image/Width ${p.width}/Height ${p.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`,img)});
 const xr=len,N=off.length;
 add(`xref\n0 ${N}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);
 const file=new File(parts,name,{type:'application/pdf'});
 const down=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove()};
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
 if(ios&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')down()}}else down();
 toast('PDF listo','ok');
}

/* Pomodoro */
const mins=get('mins',[25,5,15]),names=['Concentración','Descanso corto','Descanso largo'];
let mode=0,left=mins[0]*60,end=0,loaded=false;
const au=new Audio();
const today=()=>new Date().toDateString();
const count=()=>{const c=get('count',{});return c.d===today()?c.n:0};
let resting=false;
function mini(s){const b=$('#mini'),rest=mode>0;b.hidden=document.body.dataset.s==='timer'&&!document.body.classList.contains('isHome')||!(end||resting);b.textContent=rest?'Descanso '+s:s;b.classList.toggle('rest',rest)}
function change(m){resting=false;mode=m;end=0;loaded=false;left=mins[m]*60;tick()}
function tick(){
 if(end){left=Math.max(0,Math.round((end-Date.now())/1000));
  if(!left){notify();if(mode===0){const n=count()+1;set('count',{d:today(),n});change(n%4?1:2);resting=true}else change(0);return}}
 const s=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 document.title=end?s+' Latine':'Latine';
 mini(s);
 if(end)lockArt();
 if($('#t')){$('#t').textContent=s;$('#arc').style.strokeDashoffset=100-100*left/(mins[mode]*60);$('#m').textContent=names[mode];$('#s').textContent=end?'Pausar':'Empezar';$('#c').textContent=`Pomodoros de hoy: ${count()}. Cada 4, descanso largo.`}
}
/* Audio: silencio mientras corre el tiempo y campanada al final. Sigue con la pantalla bloqueada y muestra el tiempo como un reproductor */
function wav(sec){
 const R=8000,q=Math.round(sec*R),n=q+R*2,b=new Uint8Array(44+n),d=new DataView(b.buffer);
 const str=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
 str(0,'RIFF');d.setUint32(4,36+n,true);str(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,R,true);d.setUint32(28,R,true);d.setUint16(32,1,true);d.setUint16(34,8,true);str(36,'data');d.setUint32(40,n,true);
 b.fill(128,44);
 for(let i=0;i<R*2;i++){const t=i/R,h=t<.35?880:1175,u=t<.35?t:t-.35;b[44+q+i]=128+Math.round(110*Math.exp(-3*u)*Math.sin(2*Math.PI*h*t))}
 return new Blob([b],{type:'audio/wav'});
}
let shown='';
function lockArt(force){
 if(spot()||!('mediaSession'in navigator))return;
 const min=left>60,n=min?Math.ceil(left/60):Math.ceil(left/10)*10,key=mode+' '+n+min;
 if(!force&&key===shown)return;shown=key;
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 x.fillStyle='#1d2a21';x.fillRect(0,0,512,512);x.fillStyle='#fff';x.textAlign='center';
 x.font='bold 300px sans-serif';x.fillText(n,256,330);x.font='bold 56px sans-serif';
 x.fillText(min?'minutos':'segundos',256,420);x.fillText(names[mode],256,80);
 navigator.mediaSession.metadata=new MediaMetadata({title:`Quedan ${n} ${min?'min':'s'}`,artist:names[mode],artwork:[{src:c.toDataURL('image/png'),sizes:'512x512',type:'image/png'}]});
}
function toggle(){
 resting=false;
 if(end){tick();if(!end)return;end=0;au.pause()}
 else{
  if(spot()){ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}else{if(!loaded){URL.revokeObjectURL(au.src);au.src=URL.createObjectURL(wav(left));loaded=true}
  au.play().catch(()=>toast('No se pudo activar el sonido'))}end=Date.now()+left*1000;
  if(window.Notification&&Notification.permission==='default')Notification.requestPermission();
  if(!spot()&&'mediaSession'in navigator){const m=navigator.mediaSession;lockArt(true);m.setActionHandler('play',toggle);m.setActionHandler('pause',toggle)}
 }
 tick();
}
let ac;
function chime(){if(!ac)return;[880,1175].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.35;o.frequency.value=f;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+1);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+1)})}
/* Reproductor: se queda cargado al cambiar de pantalla para que la música no se corte */
const TRACK='https://soundcloud.com/lofi_girl/compilation';
const spot=()=>get('music',true)?TRACK:'';
function player(){
 const url=spot();
 $('#music').innerHTML=url?`<div class="vinyl"><iframe id="sc" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%234d7552&visual=false&show_comments=false&hide_related=true&show_teaser=false" height="166" title="Reproductor de SoundCloud" allow="autoplay; encrypted-media"></iframe></div>`:'';
}
/* Al terminar (la última pista, si es una lista) vuelve a empezar. Se habla con el reproductor por mensajes:
   su código no se carga aquí, así que no puede leer las claves ni los datos. */
const SC_='https://w.soundcloud.com';let pistas=0;
const sc=(method,value=null)=>$('#sc')?.contentWindow?.postMessage(JSON.stringify({method,value}),SC_);
addEventListener('message',e=>{if(e.origin!==SC_||e.source!==$('#sc')?.contentWindow)return;let m;try{m=JSON.parse(e.data)}catch(_){return}
 if(m.method==='ready')sc('addEventListener','finish');
 else if(m.method==='finish'){pistas=0;sc('getSounds')}
 else if(m.method==='getSounds'&&Array.isArray(m.value)){pistas=m.value.length;if(pistas<2){sc('seekTo',0);sc('play')}else sc('getCurrentSoundIndex')}
 else if(m.method==='getCurrentSoundIndex'&&pistas>1&&m.value===pistas-1){sc('skip',0);sc('play')}});
function notify(){
 if(spot())chime();
 const t=mode?'Fin del descanso. Volvemos al latín.':'Pomodoro terminado. Toca descansar.';
 toast(t);navigator.vibrate?.(400);
 if(window.Notification&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification('Latine',{body:t,icon:get('icon','')||undefined})).catch(()=>{});
}
au.ontimeupdate=()=>tick();
function timer(){
 v.innerHTML=`${head('timer','Pomodoro')}<div class="card" style="text-align:center">${seg('modo',["Estudio","Pausa","Pausa larga"].map((n,i)=>[i,n,mins[i]+" min"]),mode,'Modo')}<h2 id="m" style="margin-top:18px"></h2><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" stroke="var(--line)"/><circle id="arc" cx="60" cy="60" r="54" stroke="var(--p1)" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/></svg><div class="time" id="t"></div></div><button class="p wide" id="s"></button>${/iPhone|iPad/.test(navigator.userAgent)?`<button class="wide" id="nat">${ico('reloj')}Usar el temporizador del iPhone</button>`:''}<small id="c" style="margin-top:14px"></small></div>`;
 $('#s').onclick=toggle;
 if($('#nat'))$('#nat').onclick=()=>{const min=Math.max(1,Math.ceil(left/60));if(!end)toggle();location.href='shortcuts://run-shortcut?name=Latine&input=text&text='+min};
 onSeg('modo',x=>{au.pause();change(+x)});
 tick();
}
setInterval(tick,500);

/* Temas */
const TT=`El latín en el contexto de las lenguas indoeuropeas. Alfabetos griego y latino
Vocales y diptongos. Consonantes y semiconsonantes. Las sonantes
Cantidad vocálica y silábica. El acento latino y su pervivencia
Métrica griega. Prosodia y métrica latina
Composición y derivación de palabras de raíz grecolatina. El léxico latino
Evolución del latín a las lenguas románicas
La flexión nominal. Fundamentos indoeuropeos y sincretismos
La flexión nominal: temas en -a y en -e
La flexión nominal: temas en -o y en -u
La flexión nominal: temas en -i y en consonante
La flexión nominal griega y su influjo en el latín
El adjetivo: clasificación y grados. La concordancia
La flexión pronominal. Personales, reflexivo y posesivos
Relativos, interrogativos e indefinidos. Oraciones de relativo
Demostrativos, anafórico e identificativos. Los numerales
Adverbios y preposiciones
La flexión verbal: tiempo, aspecto, modo, persona, número y voz
El tema de presente
El tema de perfecto
Formas nominales del verbo: el infinitivo
Participios, ablativo absoluto, gerundio, gerundivo y supino
Verbos irregulares, deponentes, impersonales y defectivos
La sintaxis y los casos. Nominativo y vocativo
El acusativo
El genitivo y el dativo
El ablativo y el locativo
El modo verbal y la modalidad de la frase
El indicativo en el sistema de los modos
El orden de palabras. Coordinación y subordinación
Las proposiciones sustantivas
Adverbiales: temporales, causales y comparativas
Adverbiales: consecutivas, finales, condicionales y concesivas
Atracción modal. Correlación de tiempos. Estilo directo e indirecto
Evolución de la épica grecolatina. Virgilio
Poesía didáctica latina
Poesía lírica y bucólica
Poesía elegíaca. Ovidio
La poesía dramática y el teatro romano
La comedia latina. Plauto y Terencio
La sátira y el epigrama. Horacio y Marcial
La historiografía grecolatina y latina
La fábula y la novela
Literatura epistolar
Retórica y oratoria romanas. Cicerón
La literatura jurídica. El derecho romano
La filosofía romana
Ciencia y técnica en Roma
La literatura cristiana
La religión romana. El culto imperial
Cosmogonía, teogonía y antropogonía. Leyendas heroicas
Fiestas y juegos. Ocio, deporte y salud
El cómputo del tiempo en Roma. Pesas y medidas
Las interpretaciones de los mitos clásicos
Geografía del mundo grecorromano
Origen de Roma. La conquista de Italia
La lucha por la hegemonía del Mediterráneo
El principado de Augusto y sus sucesores hasta el 193 d. C.
Griegos y romanos en Hispania
La romanización de Europa. La descomposición del Imperio
Clases sociales en Roma
Formas de gobierno en Roma. Comparación con Atenas
Las magistraturas y las asambleas
El ejército en el mundo grecorromano
La vida privada. La mujer en la Antigüedad
Arquitectura en el mundo grecorromano
Escultura, pintura, cerámica, mosaico y otras artes
Fuentes: arqueología, epigrafía, paleografía, numismática y codicología
Pervivencia del mundo grecorromano en las comunidades autónomas`.split('\n');
const ST={e:'Por estudiar',r:'Por repasar',h:'Estudiado'};
function temas(){
 const L=get('temas',[]),state=new Map(L.map(x=>[x.n,x.s])),c=s=>L.filter(x=>x.s===s).length,e=c('e'),r=c('r'),h=c('h'),total=e+r+h,done=r+h,pct=total?done/total*100:0;
 v.innerHTML=`${head('temas','Temas')}<div class="card sum"><div class="cinta"><h2>${total?`${done} de ${total} estudiados`:'Marca los temas que vas a llevar'}</h2><b>${pct.toFixed(1).replace('.',',')} %</b></div><div class="bar" style="margin:0" role="progressbar" aria-label="Progreso de mis temas" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total||1}"><i style="width:${pct}%"></i></div><small style="margin-top:12px">${total?`${e} por estudiar, ${r} por repasar y ${h} ${h===1?'terminado':'terminados'}.`:'Toca un número para ver el título y marcar su estado.'}</small></div>
 <div class="legt"><span><i class="e"></i>Por estudiar</span><span><i class="r"></i>Por repasar</span><span><i class="h"></i>Estudiado</span></div><div class="temas">${TT.map((_,i)=>`<button class="tm ${state.get(i+1)||''}" data-n="${i+1}" title="${esc(TT[i])}" aria-label="Tema ${i+1}, ${ST[state.get(i+1)]||'sin marcar'}">${i+1}</button>`).join('')}</div>`;
 v.querySelectorAll('.tm').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.n,s=state.get(n)||'',d=hojaBase(`<div class="cinta"><small>Tema ${n}</small><button class="ib b3" id="shut" aria-label="Cerrar">${ico('cerrar')}</button></div><h2>${esc(TT[n-1])}</h2>${Object.entries(ST).map(([k,t])=>`<button class="wide tm-o ${k}" data-s="${k}" aria-pressed="${s===k}"><i></i>${t}${s===k?ico('ok'):''}</button>`).join('')}${s?'<button class="wide b3" data-s="">Quitar la marca</button>':''}`,'Tema '+n);
  d.querySelector('#shut').onclick=()=>d.remove();
  d.querySelectorAll('[data-s]').forEach(o=>o.onclick=()=>{const y=scrollY,now=get('temas',[]).filter(x=>x.n!==n);if(o.dataset.s)now.push({n,s:o.dataset.s});set('temas',now);temas();scrollTo(0,y)});
 });
}

/* Sincronización con un repositorio privado de GitHub: datos.json y banco.json */
let busy=false,again=false;
const b64=t=>{const u=new TextEncoder().encode(t);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
function status(t){const b=document.getElementById('st');if(!b)return;b.hidden=!get('gh',null)&&t!=='Bloqueada';b.textContent=t;b.dataset.e=t==='Sincronizado'?'ok':t.startsWith('Error')?'err':''}
const snapshot=()=>({book:get('book',[]),hist:get('hist',[]),temas:get('temas',[]),gone:get('gone',{}),st:get('st',{}),prefs:Object.fromEntries(PREF.map(k=>[k,get(k,undefined)]).filter(e=>e[1]!==undefined))});
function merge(a,b,first){
 const gone={...a.gone};for(const [i,t] of Object.entries(b.gone||{}))gone[i]=Math.max(t,gone[i]||0);
 const out={gone,prefs:{...a.prefs},st:{...a.st}};
 for(const k of ['book','hist','temas']){const m=new Map();
  for(const o of [...(a[k]||[]),...(b[k]||[])]){const i=ID[k](o),p=m.get(i);
   if(!p)m.set(i,o);else{const [win,lose]=(o.t||0)>(p.t||0)?[o,p]:[p,o];m.set(i,k==='hist'&&!win.fb&&lose.fb?{...win,fb:lose.fb}:win)}}
  out[k]=[...m].filter(([i,o])=>!(i in gone)||(o.t||0)>gone[i]).map(e=>e[1]).sort((x,y)=>k==='hist'?y.date-x.date:(y.t||0)-(x.t||0))}
 for(const k of PREF){const r=b.prefs?.[k];if(r===undefined)continue;
  const lt=a.st?.[k]||0,rt=b.st?.[k]||0;
  if(k==='authors')out.prefs[k]=[...new Set([...(a.prefs[k]||[]),...r])];
  else if((first&&!(k==='run'&&lt>rt))||a.prefs[k]===undefined||rt>lt){out.prefs[k]=r;out.st[k]=rt}}
 for(const k in out.st)if(!out.st[k])delete out.st[k]; /* un 0 hacía que dos dispositivos se reescribieran sin fin */
 return out;
}
/* el orden de las listas no cuenta como cambio */
const ord=d=>{const o={...d};for(const k of ['book','hist','temas'])o[k]=[...(d[k]||[])].sort((x,y)=>ID[k](x)<ID[k](y)?-1:1);return o};
const same=(a,b)=>{const s=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);return s(a)===s(b)};
function apply(all){
 const before=snapshot();
 for(const k of ['book','hist','temas','gone','st'])put(k,all[k]);
 for(const [k,x] of Object.entries(all.prefs))put(k,x);
 if(same(before,snapshot()))return false;
 look();mins.splice(0,3,...get('mins',mins));if(!end){left=mins[mode]*60}
 if(before.prefs.music!==all.prefs.music)player();
 if(before.prefs.icon!==all.prefs.icon)icon(get('icon',''));
 if(!same(before.prefs.run,all.prefs.run)){run=get('run',null);if($('#tr')&&run&&document.activeElement!==$('#tr'))$('#tr').value=run.text}
 return true;
}
/* Repinta la pantalla abierta, salvo si estás escribiendo */
function refresh(){
 if($('#sheet')||$('#menuw')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return;
 const y=scrollY,s=document.body.dataset.s;
 if(document.body.classList.contains('isHome')){if(!$('#ok'))home()}
 else if($('.temas'))temas();else if(s==='voc')VOC.refresh();else if(s==='book')book();else if($('#sy'))options();else if(s==='prac'&&$('#prac0'))prac();else if(s==='prac'&&$('#tr')&&!run)prac();else if(s==='timer')timer();
 scrollTo(0,y);
}
let fallos=0,pausa=0,privado=null;
async function sync(tell){
 if(conLlave()&&!caja)return status('Bloqueada');
 const c=get('gh',null);if(!c)return status('');
 if(!tell&&Date.now()<pausa)return; /* tras un fallo espera 30 s, 1 min, 2 min… hasta 15 */
 if(!navigator.onLine)return status('Sin conexión');
 if(busy){again=true;return}busy=true;status('Sincronizando');await VOC.ready;
 const url=`https://api.github.com/repos/${encodeURIComponent(c.u)}/latine-datos/contents/`,auth={Authorization:'Bearer '+c.k};
 const api=async(path,opt={})=>{const stop=new AbortController(),t=setTimeout(()=>stop.abort(),30000);try{return await fetch(url+path,{cache:'no-store',...opt,headers:{...auth,...opt.headers},signal:stop.signal})}finally{clearTimeout(t)}};
 const read=async n=>{const r=await api(n,{headers:{Accept:'application/vnd.github.raw+json'}});if(!r.ok)throw r.status;return r.json()};
 const write=async(n,data,sha)=>{const r=await api(n,{method:'PUT',body:JSON.stringify({message:'Latine',content:b64(JSON.stringify(data)),sha})});if(!r.ok)throw r.status;return (await r.json()).content?.sha};
 let ok=false,start=rev,late=false;
 try{
  /* los datos solo suben si el repositorio es privado */
  if(privado!==c.u){const r=await fetch(url.replace(/\/contents\/$/,''),{headers:auth,cache:'no-store',signal:AbortSignal.timeout(30000)}).catch(()=>null),d=r?.ok?await r.json().catch(()=>null):null;if(!r)throw 'red';if(!r.ok)throw r.status;if(d?.private!==true)throw 'publico';privado=c.u}
  for(let n=0;n<4&&!ok;n++){
   try{
    start=rev;
    const l=await api('');if(!l.ok&&l.status!==404)throw l.status;
    const shas=l.ok?Object.fromEntries((await l.json()).map(f=>[f.name,f.sha])):{};
    let remote={};
    if(shas['datos.json']){remote=await read('datos.json');
     if(!remote.prefs)remote.prefs={}}
    const all=merge(snapshot(),{...sano(remote)},!get('synced',false));
    const changed=apply(all)||late;late=false;
    if(!same(ord(all),ord(remote)))await write('datos.json',all,shas['datos.json']);
    let bsha=shas['banco.json'],newBank=false;
    if(get('bdirty',true)||bsha!==get('bsha',null)){
     const theirs=bsha?SANO.bank(await read('banco.json')):[],mine=get('bank',[]),have=new Set(mine.map(x=>x.id));
     const extra=theirs.filter(x=>!have.has(x.id)),bank=[...mine,...extra];
     if(extra.length){if(!put('bank',bank))throw 'mem';newBank=true}
     if(bank.length&&!same(bank,theirs))bsha=await write('banco.json',bank,bsha);
     put('bsha',bsha||null);if(rev===start)put('bdirty',false);
    }
    if(await VOC.sync(shas,read,write))newBank=true;
    ok=true;put('synced',true);
    if(changed||newBank)refresh();
   }catch(e){if((e===409||e===422)&&n<3){late=true;continue}throw e}
  }
  fallos=0;pausa=0;
  if(rev===start){put('dirty',false);status('Sincronizado')}else again=true;
  if(tell)toast('Todo sincronizado','ok');
 }catch(e){
  pausa=Date.now()+Math.min(9e5,3e4*2**fallos++);
  status(e==='publico'?'Error: repositorio público':!navigator.onLine?'Sin conexión':e instanceof SyntaxError?'Error: fichero dañado':'Error de sincronización');
  if(tell||e===401||e==='publico')toast(e==='publico'?'Tu repositorio latine-datos es público y cualquiera podría leer tus datos. Hazlo privado en GitHub (Settings → General) y vuelve a sincronizar':e===401?'GitHub rechaza la clave: puede haber caducado':e===403||e===404?'Revisa usuario, repositorio latine-datos y permisos':e instanceof SyntaxError?'Un fichero de tu repositorio está dañado. No lo he sobrescrito: recupera la versión anterior en el historial de GitHub':'No se ha podido sincronizar. Tus cambios siguen guardados aquí y lo reintentaré');
 }
 busy=false;if(again&&ok){again=false;sync()}
}
addEventListener('online',()=>{pausa=0;sync()});addEventListener('focus',()=>sync());addEventListener('offline',()=>status('Sin conexión'));
document.addEventListener('visibilitychange',()=>sync());
setInterval(()=>{if(!document.hidden)sync()},60000);
let pomo='';setInterval(()=>{const s=mode+'|'+end;if(s!==pomo){pomo=s;put('pomo',{mode,end})}},1000);

/* Copia de seguridad (sin claves) */
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...snapshot(),bank:get('bank',[]),voc:VOC.dump()})],{type:'application/json'}));a.download='copia-latine.json';document.body.append(a);a.click();a.remove()}
async function restore(file){
 try{if(file instanceof Blob&&file.size>TOPE)throw 0;const d0=file instanceof Blob?JSON.parse(await file.text()):file;if(!d0.prefs||!Array.isArray(d0.book))throw 0;const d={...sano(d0),bank:SANO.bank(d0.bank),voc:d0.voc};
  for(const k of ['book','hist','temas']){const have=new Set(get(k,[]).map(ID[k]));set(k,[...get(k,[]),...(d[k]||[]).filter(o=>!have.has(ID[k](o)))])}
  const have=new Set(get('bank',[]).map(x=>x.id));set('bank',[...get('bank',[]),...(d.bank||[]).filter(x=>!have.has(x.id))]);
  VOC.restore(d.voc);toast('Copia restaurada: se ha añadido lo que faltaba','ok')}catch(e){toast('Ese archivo no es una copia válida','err')}
}

/* Opciones */
/* Pantalla de entrada */
let malos=0;
function entrar(){
 if($('.llave'))return;const d=document.createElement('div');d.className='llave';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Entrar en Latine');
 d.innerHTML=`<div class="card">${ilu('estela')}<h1>Latine</h1><p>Escribe tu contraseña para entrar.</p><form><input type="text" name="username" autocomplete="username" value="Latine" hidden><input type="password" autocomplete="current-password" aria-label="Contraseña" required><p id="lerr" role="alert"></p><button class="p wide" style="margin-top:4px">Entrar</button></form><button class="b3 wide" id="olv">He olvidado la contraseña</button></div>`;
 document.body.append(d);document.querySelector('main').inert=true;const f=d.querySelector('form'),i=d.querySelector('[type=password]'),b=f.querySelector('button'),er=d.querySelector('#lerr');i.focus();
 const fuera=()=>{d.remove();document.querySelector('main').inert=false;malos=0;pausa=0;sync();if(document.body.classList.contains('isHome')&&$('.hero'))home()};
 f.onsubmit=async e=>{e.preventDefault();const fin=carga(b,'Abriendo…');er.textContent='';try{const c=await abreCaja(i.value);i.value='';caja=c;fuera()}catch(_){i.value='';malos++;const s=malos<4?0:Math.min(300,15*2**(malos-4));er.textContent='Contraseña incorrecta.'+(s?` Espera ${s} segundos.`:'');await new Promise(r=>setTimeout(r,s*1000));fin();i.focus()}};
 d.querySelector('#olv').onclick=()=>{d.style.zIndex=7;confirma('¿Borrar las claves cifradas?','Sin la contraseña no se pueden recuperar. Tus textos, palabras y progreso siguen aquí; después tendrás que volver a pegar tus claves de GitHub y Google.','Borrar claves',()=>{delete localStorage.lt_caja;caja=null;fuera();toast('Claves borradas. Vuelve a ponerlas en Ajustes')});const s=$('#sheet');s.style.zIndex=21;d.style.zIndex=20};
}
let oculto=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)oculto=Date.now();else if(caja&&oculto&&Date.now()-oculto>9e5){caja=null;entrar()}});
addEventListener('storage',e=>{if(e.key==='lt_caja'&&conLlave()&&!caja)entrar()});
function options(open=false){
 const gh=get('gh',null),dark=get('dark',false),F=get('font','Nunito');
 v.innerHTML=`${head('opt','Ajustes')}<div class="card"><h2>Sincronización</h2><small>${gh?`Cuenta de GitHub: ${esc(gh.u)}. Se sincroniza sola; este botón la fuerza.`:'Conecta tu repositorio privado latine-datos para tener lo mismo en todos tus dispositivos.'}</small><form id="ghf"><details class="mas" style="margin-top:0" ${gh?'':'open'}><summary>Cuenta de GitHub</summary><input id="ghu" name="username" autocomplete="username" class="wide" style="margin-top:0" placeholder="Tu usuario de GitHub" aria-label="Usuario de GitHub" autocapitalize="off" autocorrect="off" value="${esc(gh?.u||'')}"><input id="ghk" name="password" autocomplete="current-password" class="wide" type="password" aria-label="Clave de GitHub" placeholder="${gh?'Clave guardada':'Pega tu clave latine-sync'}"></details></form><button class="p wide" id="sy">${ico('sync')}${gh?'Sincronizar ahora':'Conectar y sincronizar'}</button></div>
 <div class="card"><h2>Copias y datos</h2>${li('bkp','baja','Descargar una copia','Todo lo tuyo, sin las claves')}${liF('rst','sube','Restaurar una copia','Añade lo que falte; no borra nada','.json,application/json')}${liF('setup','texto','Cargar mi banco de textos','Archivo mis-datos-latine.json','.json,application/json')}<details class="mas" style="margin-top:0" id="recd"><summary>Puntos de recuperación</summary><small>Una copia automática por cada uno de los últimos siete días de uso. Restaurar solo añade lo que falte.</small><div id="rec"></div></details></div>
 <div class="card"><h2>Inteligencia artificial</h2><small>Clave de Google AI Studio. Se queda en este dispositivo: no se sincroniza ni entra en las copias.</small><input type="password" id="gk" style="width:100%" autocomplete="off" aria-label="Clave de Google AI Studio" placeholder="${get('key','')?'Clave guardada':'Pega tu clave'}"><div class="fila"><button id="gks">Guardar y comprobar</button>${gh||get('key','')?'<button class="b3 bx" id="wipe">Borrar mis claves</button>':''}</div></div>
 <div class="card"><h2>Seguridad</h2>${conLlave()?`<p class="sub2" style="margin:0">Tus claves están cifradas con tu contraseña. Latine la pide al abrirse y tras 15 minutos en segundo plano.</p><div class="fila"><button id="blq">Bloquear ahora</button><button class="b3" id="sinll">Quitar la contraseña</button></div>`:`<p class="sub2" style="margin:0">${gh||get('key','')?'Tus claves están guardadas sin cifrar en este navegador.':'Todavía no hay claves guardadas.'} Con una contraseña se cifran y Latine la pide al entrar.</p><form id="llf"><input type="text" name="username" autocomplete="username" value="Latine" hidden><input type="password" id="ll1" class="wide" style="margin-top:14px" autocomplete="new-password" minlength="10" aria-label="Contraseña nueva" placeholder="Contraseña nueva (10 caracteres o más)"><input type="password" id="ll2" class="wide" autocomplete="new-password" aria-label="Repite la contraseña" placeholder="Repítela"><button class="wide" id="llok">${ico('llave')}Proteger con contraseña</button></form>`}</div>
 <div class="card"><h2>Apariencia</h2>${seg('tema',[['0','Claro'],['1','Oscuro']],dark?1:0,'Tema')}<details class="mas" id="ed" ${open?'open':''}><summary>Tipo de letra<small>${esc(F)}</small></summary><div style="display:grid;gap:8px;padding-bottom:12px">${fonts.map(f=>`<button class="op" data-f="${f}" aria-pressed="${f===F}" style="font-family:'${f}';justify-content:flex-start">${f}: Carpe diem, niña</button>`).join('')}</div></details><button class="li" id="ic" style="border-top:1px solid var(--line)">${ico('imagen')}<span>Icono de la app<small>Cambiarlo o descargarlo</small></span></button></div>
 <div class="card"><h2>Estudio</h2><label class="f" style="margin-top:0"><small>Fecha del examen</small><input type="date" id="ex" value="${esc(get('exam',''))}"></label><small style="margin:18px 0 8px">Minutos del Pomodoro</small><div class="tresn">${mins.map((n,i)=>`<label><input type="number" min="1" data-n="${i}" value="${n}"><small style="margin-top:5px">${['Concentración','Descanso','Descanso largo'][i]}</small></label>`).join('')}</div><label class="chk"><input type="checkbox" id="mu" ${spot()?'checked':''}><span><b>Música en el Pomodoro</b><small>Lista lofi de SoundCloud</small></span></label></div>`;
 v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{set('font',b.dataset.f);look();const y=scrollY;options(true);scrollTo(0,y)});
 v.querySelectorAll('[data-n]').forEach(e=>e.onchange=()=>{mins[e.dataset.n]=Math.max(1,+e.value||1);set('mins',mins);au.pause();change(mode);toast('Minutos guardados','ok')});
 onSeg('tema',x=>{set('dark',x==='1');look()});
 $('#setup').onchange=e=>load(e.target.files[0],()=>options());
 $('#ic').onclick=e=>menu(e.currentTarget,[{t:'Cambiar el icono',i:'editar',f:pickIcon},{t:'Descargar mi icono',i:'baja',f:()=>{const a=document.createElement('a');a.href=get('icon','')||'icon-512.png';a.download='icono-latine.png';document.body.append(a);a.click();a.remove()}}]);
 $('#bkp').onclick=()=>{download();toast('Copia descargada','ok')};$('#rst').onchange=e=>restore(e.target.files[0]);
 $('#sy').onclick=async e=>{const u=$('#ghu').value.trim(),k=$('#ghk').value.trim()||get('gh',{})?.k;if(!u||!k)return toast('Faltan el usuario o la clave','err');const fin=carga(e.currentTarget,'Sincronizando…');put('gh',{u,k});put('synced',false);put('bsha',null);put('bdirty',true);privado=null;VOC.resetSync();await sync(true);fin()};
 $('#gks').onclick=async e=>{const k=$('#gk').value.trim()||get('key','');if(!k)return toast('Pega primero tu clave','err');const fin=carga(e.currentTarget,'Comprobando…');
  try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',{headers:{'x-goog-api-key':k}});if(r.ok){put('key',k);toast('La clave funciona y queda guardada en este dispositivo','ok');$('#gk').value='';$('#gk').placeholder='Clave guardada'}else toast('Google rechaza esa clave','err')}catch(_){toast('No se pudo conectar con Google','err')}
  fin()};
 if($('#wipe'))$('#wipe').onclick=()=>confirma('¿Borrar tus claves?','Se borrarán de este dispositivo las claves de GitHub y de Google. Tus datos siguen aquí, pero dejarán de sincronizarse.','Borrar claves',()=>{put('key','');put('gh',null);status('');toast('Claves borradas de este dispositivo');options()});
 $('#ghf').onsubmit=e=>e.preventDefault();
 if($('#llf'))$('#llf').onsubmit=async e=>{e.preventDefault();const p=$('#ll1').value;if(p.length<10)return toast('Usa al menos 10 caracteres','err');if(p!==$('#ll2').value)return toast('Las dos contraseñas no coinciden','err');const fin=carga($('#llok'),'Cifrando…');try{await ponLlave(p);options();toast('Claves cifradas. Apunta la contraseña: no se puede recuperar','ok')}catch(_){fin();toast('No se ha podido cifrar. Todo sigue como estaba','err')}};
 if($('#blq'))$('#blq').onclick=()=>{caja=null;entrar()};
 if($('#sinll'))$('#sinll').onclick=()=>confirma('¿Quitar la contraseña?','Tus claves volverán a guardarse sin cifrar en este dispositivo.','Quitar',()=>{quitaLlave();options();toast('Contraseña quitada')});
 $('#recd').ontoggle=()=>VOC.recovery($('#rec'));
 $('#mu').onchange=()=>{set('music',!spot());au.pause();end=0;loaded=false;player();tick()};
 $('#ex').onchange=e=>{set('exam',e.target.value);toast('Fecha guardada','ok')};
}
$('#mini').onclick=()=>timer();
addEventListener('keydown',e=>{if(e.key==='Escape')$('#sheet')?.remove()});
$('#home').onclick=()=>(back||home)();$('#opt').onclick=()=>options();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

navigator.storage?.persist?.();
{const s=get('pomo',null);if(s&&s.end>Date.now()){mode=s.mode;end=s.end;left=Math.round((end-Date.now())/1000)}}
$('#st').onclick=()=>conLlave()&&!caja?entrar():sync(true);
status(get('dirty',false)?'Cambios pendientes':'Sincronizando');
player();
look();icon(get('icon',''));get('icon','')?home():pickIcon();VOC.start();if(conLlave())entrar();else sync();
