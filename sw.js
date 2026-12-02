const cacheName='na-correria-shell-v26';
const shell=['./','./index.html','./style.css','./main.js','./renderer.js','./traffic.js','./regions.js','./rural.js','./places.js','./interior.js','./regional.js','./sim.js','./network.js','./manifest.webmanifest','./icon.svg','./assets/mapa-regional-16x16.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('na-correria-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
 event.respondWith(fetch(event.request).catch(async()=>{const cache=await caches.open(cacheName);return await cache.match(event.request,{ignoreSearch:true})||(event.request.mode==='navigate'?await cache.match('./index.html'):Response.error())}));
});













