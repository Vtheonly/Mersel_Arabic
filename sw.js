// Increment on shell or curriculum changes. Keep unrelated origin caches intact.
const prefix='mersel-ar:'+self.registration.scope+':'
const version=prefix+'3'
const assets=['./','./index.html','./src/app.css','./src/app.mjs','./src/catalog.mjs','./src/books.svg','./src/mark.svg','./data/engine.mjs',
  ...['core','analysis','variants','grade1','grade2','grade3','grade4','grade5'].map(x=>'./data/parts/'+x+'.json')]
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
  e.respondWith((async()=>{
    const c=await caches.open(version)
    return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)
  })())
})
