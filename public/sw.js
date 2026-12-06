const SHELL='ana-shell-v2', PRIVATE='ana-private-v1';
const SHELL_FILES=['/','/index.html','/manifest.webmanifest','/icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(SHELL_FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>![SHELL,PRIVATE].includes(key)).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(url.pathname==='/api/logout'&&request.method==='POST'){
  event.respondWith(fetch(request).then(async response=>{await caches.delete(PRIVATE);return response}));return;
 }
 if(request.method==='GET'&&url.pathname.startsWith('/assets/')){event.respondWith((async()=>{const cache=await caches.open(SHELL),saved=await cache.match(request);if(saved)return saved;const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response})());return;}
 const privateGet=request.method==='GET'&&(/^\/api\/(session|calendar|gifts\/\d{1,2}|gifts\/\d{1,2}\/photos|media\/[0-9a-f-]{36})$/.test(url.pathname));
 const giftOpen=request.method==='POST'&&/^\/api\/gifts\/\d{1,2}\/open$/.test(url.pathname);
 if(giftOpen){event.respondWith((async()=>{const cache=await caches.open(PRIVATE);try{const response=await fetch(request);if(response.ok){const key=new Request(url.pathname.replace(/\/open$/,'')+url.search,{credentials:'same-origin'});await cache.put(key,response.clone())}return response}catch{const key=new Request(url.pathname.replace(/\/open$/,'')+url.search,{credentials:'same-origin'});const cached=await cache.match(key);return cached||Response.json({error:'Este regalo necesita conexión para abrirse por primera vez.'},{status:503})}})());return;}
 if(privateGet){event.respondWith((async()=>{const cache=await caches.open(PRIVATE);try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch{return await cache.match(request)||Response.json({error:'Sin conexión.'},{status:503})}})());return;}
 if(request.method==='GET'&&request.mode==='navigate'&&!url.pathname.startsWith('/admin')){event.respondWith(fetch(request).catch(()=>caches.match('/index.html')));}
});
