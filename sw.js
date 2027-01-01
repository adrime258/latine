/* Latine: avisos del Pomodoro y uso sin conexión.
   La app se pide siempre primero a la red, para que las actualizaciones lleguen; si no hay red, se usa la copia. */
const V='latine-7',APP=['./','index.html','vocabula.js','app.js'],EXTRA=['lexico.json','manifest.webmanifest','apple-touch-icon.png'],FIJOS=/(lexico\.json|pdf\.min\.js|pdf\.worker\.min\.js)$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(APP);await Promise.allSettled(EXTRA.map(u=>c.add(u)))}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('latine-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
const guarda=async(q,r)=>{if(r.ok||r.type==='opaque'){const c=await caches.open(V);c.put(q,r.clone()).catch(()=>{})}return r};
const red=(q,ms)=>new Promise((a,b)=>{const t=setTimeout(b,ms);fetch(q).then(r=>{clearTimeout(t);a(r)},b)});
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
 const fuentes=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 /* las llamadas a GitHub, Google, Wiktionary… no pasan por la caché */
 if(u.origin!==location.origin&&!fuentes)return;
 const copia=()=>caches.match(q,{ignoreSearch:u.origin===location.origin}).then(r=>r||(q.mode==='navigate'?caches.match('./'):null));
 if(fuentes||FIJOS.test(u.pathname))e.respondWith(copia().then(r=>r||fetch(q).then(x=>guarda(q,x))));
 else e.respondWith(red(q,5000).then(r=>guarda(q,r)).catch(()=>copia().then(r=>r||fetch(q))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():clients.openWindow('./')))});
