/* Componente del romano de Latine.
   const r = Roman.create(contenedor, {animation, size, onAnimationComplete, autonomous})
   r.play('saludo')  ·  r.destroy()
   Animaciones: reposo, saludo, explicacion, lectura, celebracion, animo, reflexion, despedida, escribir, susto, caminar, correr */
window.Roman=(function(){
 const C=400,names=['idle','wave','think','write','cheer','scare','explain','support','w0','w1','w2','w3','w4','w5','w6','w7','r0','r1','r2','r3','r4','r5'];
 const atlas=new Image();atlas.src='roman.webp';
 /* [fotogramas, duración en s, texto] */
 const A={reposo:[['idle'],0],saludo:[['wave'],2.8,['Salve!','Quid agis?','Ave, discipula!','Carpe diem!','Bonum diem!']],explicacion:[['explain','support'],5,['Audi, quaeso.','Repetitio mater studiorum.','Nulla dies sine linea.']],lectura:[['write'],9],escribir:[['write'],9],celebracion:[['cheer'],3,['Euge!','Optime!','Bene facis!','Macte virtute!']],animo:[['support'],3.5,['Labor omnia vincit.','Perfer et obdura!','Festina lente.','Perge, ne desistas!','Audentes fortuna iuvat.']],reflexion:[['think'],4.5,['Hmm…','Quid sibi vult?','Ablativusne an dativus?','Ubi est verbum?','Cogito…']],despedida:[['wave'],2.8,['Vale!','Cura ut valeas!','Ad proximum!']],susto:[['scare'],.8,['Eheu!','Di immortales!','Me miserum!']],caminar:[[8,9,10,11,12,13,14,15].map(i=>names[i]),0],correr:[[16,17,18,19,20,21].map(i=>names[i]),0]};
 /* Citas que escribe, de las obras de la app */
 const Q=[['Arma virumque cano','Virgilio, Eneida I, 1'],['Timeo Danaos et dona ferentes','Virgilio, Eneida II, 49'],['In nova fert animus mutatas dicere formas','Ovidio, Metamorfosis I, 1'],['Omnia mutantur, nihil interit','Ovidio, Metamorfosis XV, 165'],['Quo usque tandem abutere, Catilina, patientia nostra?','Cicerón, Catilinarias I, 1'],['O tempora, o mores!','Cicerón, Catilinarias I, 2'],['Odi et amo','Catulo, 85'],['Vivamus, mea Lesbia, atque amemus','Catulo, 5'],['Gallia est omnis divisa in partes tres','César, Guerra de las Galias I, 1'],['Concordia parvae res crescunt','Salustio, Yugurta 10'],['Homo sum, humani nihil a me alienum puto','Terencio, Heautontimorumenos 77'],['Cynthia prima suis miserum me cepit ocellis','Propercio, I, 1']];
 let bag=[];const quote=()=>{if(!bag.length)bag=[...Q].sort(()=>Math.random()-.5);return bag.pop()};
 const pick=v=>Array.isArray(v)?v[Math.floor(Math.random()*v.length)]:v||'';
 function create(box,o={}){
  const el=document.createElement('div');el.className='roman';el.setAttribute('aria-hidden','true');
  el.innerHTML='<span class="bubble"></span><canvas width="400" height="400"></canvas><i class="hit"></i>';
  if(o.size)el.style.setProperty('--size',o.size+'px');box.append(el);
  const cv=el.querySelector('canvas'),g=cv.getContext('2d'),bubble=el.querySelector('.bubble'),still=matchMedia('(prefers-reduced-motion: reduce)');
  let anim='reposo',t=0,dir=1,frame='idle',prev=null,fade=1,x=10,to=10,dist=0,raf=0,wait=0,last=0,hidden=false,next=2,after=null;
  const W=()=>el.offsetWidth,max=()=>Math.max(0,innerWidth-W());
  let cita=null,away=false;
  function play(name){anim=A[name]?name:'reposo';t=0;cita=A[anim][0][0]==='write'?quote():null;bubble.textContent=cita?'':pick(A[anim][2]);el.dataset.anim=anim}
  /* Espera fuera de la pantalla y entra por un lateral */
  function offstage(){if(still.matches)return;hidden=true;el.style.visibility='hidden';play('reposo');x=Math.random()<.5?-(W()||220):innerWidth;el.style.transform=`translateX(${x}px)`;next=4+Math.random()*3;after=enter}
  function enter(){hidden=false;el.style.visibility='';walk()}
  function walk(){to=x<max()/2?max()*(.55+Math.random()*.45):max()*Math.random()*.45;dir=to<x?-1:1;play('caminar')}
  function decide(){
   const n=Math.random(),list=['saludo','reflexion','lectura','celebracion','animo','explicacion'];
   if(n<.4){ /* antes de girar, se vuelve un instante de frente */ play('reposo');next=.5;after=walk}
   else play(list[Math.floor((n-.4)/.6*list.length)])}
  function end(){
   const done=anim;
   if(done==='susto'){to=x<max()/2?-W():innerWidth;dir=to<x?-1:1;play('correr');return}
   play(done==='despedida'?'reposo':'reposo');next=1.5+Math.random()*2.5;o.onAnimationComplete?.(done)}
  function draw(){
   g.clearRect(0,0,C,C);
   const bob=frame==='idle'&&!still.matches?Math.sin(performance.now()/650):0;
   const hop=anim==='celebracion'?-Math.abs(Math.sin(t*5))*14*Math.max(0,1-t/2):anim==='susto'?-Math.sin(Math.min(1,t/.45)*Math.PI)*16:0;
   const sway=['saludo','despedida'].includes(anim)?Math.sin(t*6)*.012:['lectura','escribir','reflexion','animo'].includes(anim)?Math.sin(t*1.6)*.008:0;
   const put=(n,a)=>{const i=names.indexOf(n);g.globalAlpha=a;g.drawImage(atlas,i%6*C,Math.floor(i/6)*C,C,C,-200,-396,C,C)};
   g.save();g.translate(200,396+hop);g.scale(dir,1+bob*.004);g.rotate(sway);
   if(fade<1&&prev)put(prev,1-fade);put(frame,fade<1?fade:1);g.globalAlpha=1;
   if(frame==='idle'&&fade===1&&performance.now()%4200<130){
    for(const [ex,ey] of [[201,68],[214,67]]){g.fillStyle='#e39a76';g.beginPath();g.ellipse(ex-200,ey-396,3,4,0,0,7);g.fill();g.fillStyle='#5a3325';g.fillRect(ex-203,ey-396,6,1.3)}}
   g.restore();
  }
  function tick(now){
   if(document.hidden||!el.offsetParent&&getComputedStyle(el).display==='none'){last=0;if(!document.hidden)away=true;wait=setTimeout(()=>raf=requestAnimationFrame(tick),500);return}
   raf=requestAnimationFrame(tick);if(away){away=false;if(o.autonomous)offstage()}const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;t+=dt;
   const moving=anim==='caminar'||anim==='correr',k=cv.clientHeight/C,frames=A[anim][0];
   if(moving&&!still.matches){
    const run=anim==='correr',H=360*k,d=Math.min(Math.abs(to-x),H*(run?2.1:.55)*dt);x+=d*dir;dist+=d;
    if(Math.abs(to-x)<.5){if(run){hidden=true;el.style.visibility='hidden';play('reposo');next=6+Math.random()*4;after=()=>{x=Math.random()<.5?-W():innerWidth;enter()}}else{play('reposo');next=1+Math.random()*2}}
   }else if(anim==='reposo'){if(o.autonomous&&!still.matches&&(next-=dt)<=0){const f=after;after=null;f?f():decide()}}
   else if(A[anim][1]&&t>A[anim][1])end();
   const H=360*k,cycle=anim==='correr'?H*1.2:H*.7;
   const f=moving?frames[Math.floor(dist/(cycle/frames.length))%frames.length]:A[anim][0][Math.floor(t/1.25)%A[anim][0].length];
   if(f!==frame){prev=frame;frame=f;fade=moving?1:0}
   fade=Math.min(1,fade+dt*7);
   if(o.autonomous)el.style.transform=`translateX(${x}px)`;
   if(cita){const n=Math.max(0,Math.floor((t-1.2)*16));bubble.textContent=n<cita[0].length?cita[0].slice(0,n):cita[0]+'\n— '+cita[1]}
   if(o.autonomous)el.classList.toggle('izq',x+W()/2>innerWidth/2);
   if(!hidden)draw();
  }
  el.querySelector('.hit').addEventListener('pointerdown',()=>{if(!still.matches&&!['susto','correr'].includes(anim)&&!hidden){after=null;play('susto')}else if(still.matches)play('saludo')});
  play(o.animation||'reposo');if(o.autonomous)offstage();raf=requestAnimationFrame(tick);
  return {play,el,destroy(){cancelAnimationFrame(raf);clearTimeout(wait);el.remove()}};
 }
 return {create,animations:Object.keys(A)};
})();
