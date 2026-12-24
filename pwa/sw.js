// The server injects a build fingerprint. Never cache dialogue or API responses.
const cacheName='tyklab-__BUILD__';
const files=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-180.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(files);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('tyklab-')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin)return;
 const path=u.pathname==='/index.html'?'/':u.pathname;
 if(!files.includes(path)||u.search)return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(req);
   if(response.ok)return response;
   return await caches.match(path)||response
  }catch{
   return await caches.match(path)||Response.error()
  }
 })());
});
