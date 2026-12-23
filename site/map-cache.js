// Scope all keys to this project. Never store GPS drafts, satellite images or external responses.
const prefix='rick-beijing-'+new URL(self.registration.scope).pathname+'-'
const version=prefix+'2f6ed4c9fb'
const home=self.registration.scope
const cacheReady=caches.open(version)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 await self.skipWaiting()
 // Prime only from the browser HTTP cache. Never download a duplicate map on first visit.
 await Promise.all(['','app-2f6ed4c9fb.js'].map(async name=>{
  try{
   const url=home+name
   const cached=await fetch(url,{mode:'same-origin',cache:'only-if-cached'})
   if(cached.ok)await store(await cacheReady,url,cached)
  }catch{}
 }))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
async function store(cache,key,response){
 if(response.status!==200||response.redirected)return
 try{
  await cache.put(key,response)
  if(++writes%32===0){
   const keys=await cache.keys()
   const tiles=keys.filter(k=>/\/(maps|compact)\//.test(k.url))
   if(tiles.length>160)await Promise.all(tiles.slice(0,-144).map(k=>cache.delete(k)))
  }
 }catch{/* Disk full and private browsing must never prevent online use. */}
}
let writes=0
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('Range')||!req.url.startsWith(home))return
 const rel=req.url.slice(home.length).split('?')[0]
 const entry=req.mode==='navigate'&&(rel===''||rel==='index.html')
 if(!entry&&!/^(?:app-[0-9a-f]+\.js|data\/(?:editor|labels|walk)\.js|thumbs\/ride-\w+\.webp|hike\/(?:thumb\/[\w-]+\.webp|nearby\/[\d-]+\.json|catalog\.json|photos\.json|route-worker\.js)|compact\/[\w-]+\.bin|maps\/[\w-]+\.js)$/.test(rel))return
 const key=entry?home:req
 const lookup=cacheReady.then(cache=>cache.match(key)).catch(()=>undefined)
 // Revalidate the last usable entry without blocking the map on a slow international connection.
 const refresh=lookup.then(hit=>hit&&!entry?null:fetch(req))
 const copy=refresh.then(r=>r?.clone())
 event.waitUntil(copy.then(async response=>{
  if(response)await store(await cacheReady,key,response)
 }).catch(()=>{}))
 event.respondWith(lookup.then(hit=>hit||refresh))
})
