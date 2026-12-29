/* Componente del romano de Latine.
   const r = Roman.create(contenedor, {animation, size, onAnimationComplete, autonomous})
   r.play('saludo')  ·  r.destroy()
   Animaciones: reposo, saludo, explicacion, lectura, celebracion, animo, reflexion, despedida, escribir, susto, caminar, correr */
window.Roman=(function(){
 const C=400,names=['idle','wave','think','write','cheer','scare','explain','support','w0','w1','w2','w3','w4','w5','w6','w7','r0','r1','r2','r3','r4','r5'];
 const atlas=new Image();atlas.src='roman.webp';
 /* [fotogramas, duración en s, texto] */
 const A={reposo:[['idle'],0],saludo:[['wave'],2.8,'Salve!'],explicacion:[['explain','support'],5],lectura:[['write'],6],escribir:[['write'],6],celebracion:[['cheer'],3,'Euge!'],animo:[['support'],3.5,'Macte!'],reflexion:[['think'],4.5,'Hmm…'],despedida:[['wave'],2.8,'Vale!'],susto:[['scare'],.8,'¡Ay!'],caminar:[[8,9,10,11,12,13,14,15].map(i=>names[i]),0],correr:[[16,17,18,19,20,21].map(i=>names[i]),0]};
 function create(box,o={}){
  const el=document.createElement('div');el.className='roman';el.setAttribute('aria-hidden','true');
  el.innerHTML='<span class="bubble"></span><canvas width="400" height="400"></canvas><i class="hit"></i>';
  if(o.size)el.style.setProperty('--size',o.size+'px');box.append(el);
  const cv=el.querySelector('canvas'),g=cv.getContext('2d'),bubble=el.querySelector('.bubble'),still=matchMedia('(prefers-reduced-motion: reduce)');
  let anim='reposo',t=0,dir=1,frame='idle',prev=null,fade=1,x=10,to=10,dist=0,raf=0,wait=0,last=0,hidden=false,next=2,after=null;
  const W=()=>el.offsetWidth,max=()=>Math.max(0,innerWidth-W());
  function play(name){anim=A[name]?name:'reposo';t=0;bubble.textContent=A[anim][2]||'';el.dataset.anim=anim}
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
   if(document.hidden||!el.offsetParent&&getComputedStyle(el).display==='none'){last=0;wait=setTimeout(()=>raf=requestAnimationFrame(tick),500);return}
   raf=requestAnimationFrame(tick);const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;t+=dt;
   const moving=anim==='caminar'||anim==='correr',k=cv.clientHeight/C,frames=A[anim][0];
   if(moving&&!still.matches){
    const run=anim==='correr',H=360*k,d=Math.min(Math.abs(to-x),H*(run?2.1:.55)*dt);x+=d*dir;dist+=d;
    if(Math.abs(to-x)<.5){if(run){hidden=true;el.style.visibility='hidden';play('reposo');next=6+Math.random()*4;after=()=>{hidden=false;x=dir>0?max()+W():-W();el.style.visibility='';walk()}}else{play('reposo');next=1+Math.random()*2}}
   }else if(anim==='reposo'){if(o.autonomous&&!still.matches&&(next-=dt)<=0){const f=after;after=null;f?f():decide()}}
   else if(A[anim][1]&&t>A[anim][1])end();
   const H=360*k,cycle=anim==='correr'?H*1.2:H*.7;
   const f=moving?frames[Math.floor(dist/(cycle/frames.length))%frames.length]:A[anim][0][Math.floor(t/1.25)%A[anim][0].length];
   if(f!==frame){prev=frame;frame=f;fade=moving?1:0}
   fade=Math.min(1,fade+dt*7);
   if(o.autonomous)el.style.transform=`translateX(${x}px)`;
   if(!hidden)draw();
  }
  el.querySelector('.hit').addEventListener('pointerdown',()=>{if(!still.matches&&!['susto','correr'].includes(anim)&&!hidden){after=null;play('susto')}else if(still.matches)play('saludo')});
  play(o.animation||'reposo');raf=requestAnimationFrame(tick);
  return {play,el,destroy(){cancelAnimationFrame(raf);clearTimeout(wait);el.remove()}};
 }
 return {create,animations:Object.keys(A)};
})();
