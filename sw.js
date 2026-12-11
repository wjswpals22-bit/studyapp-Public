// 새 버전이 바로 반영되도록: 네트워크 먼저, 안 되면 저장본
const C='studyapp-v0.2.22';
const F=['./','index.html','app.css','orbs.js','app.js','community.js','vendor/supabase.js','config.js','srv.js','demo.js','group.js','mission.js','orbgl.js','orbgl_app.js','shop2.js','ach.js','manifest.json','font/PretendardVariable.woff2','img/lofi_tall.jpg','img/lofi_wide.jpg','img/icon-180.png','img/icon-192.png','img/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||/\.mp4(\?|$)/.test(e.request.url))return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
