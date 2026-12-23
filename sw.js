'use strict';
/* Polderstad – offline spelen. Eerst het netwerk, zodat een nieuwe versie meteen binnenkomt; zonder internet de bewaarde kopie. */
const CACHE='polderstad-v1',FILES=['./','index.html','sim.js','render.js','ui.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('polderstad-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(CACHE).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r,n.clone());return n}));return}
 if(u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const n=await fetch(r.url,{cache:'no-cache',signal:AbortSignal.timeout(6000)});if(n.ok)c.put(r,n.clone());return n}catch(x){const h=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'&&await c.match('./'));if(h)return h;throw x}})())});
