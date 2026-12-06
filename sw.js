const C='hoshipiku-v8';
const F=['./','index.html','style.css','app.js','nube.js','firebase-config.js','filtros.json','manifest.json','logo.png','icon-192.png','yidhari-1.png','fondo.jpg','poster-1.jpg','poster-2.jpg','poster-3.jpg','poster-4.jpg','poster-5.jpg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// primero internet (así ves tus cambios), si no hay señal usa la copia guardada
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
