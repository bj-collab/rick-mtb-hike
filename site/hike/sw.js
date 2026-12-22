// Scope restricted to /hk/. A completed, versioned pack is activated atomically.
const base=self.registration.scope
const manifest=new URL('saved-version',base).href
const meta='rick-hike-meta'
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
let active
async function installed(){
 if(active===undefined){
  const rec=await (await caches.open(meta)).match(manifest)
  active=rec?await rec.json():null
 }
 return active
}
self.addEventListener('message',event=>{
 if(event.data==='refresh')active=undefined
})
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(base)||u.pathname.endsWith('/pack.bin')||u.pathname.endsWith('/pack.json'))return
 const path=u.href.split('?')[0]
 e.respondWith((async()=>{
  const pack=await installed()
  if(pack){
   const cache=await caches.open(pack.key)
   const stored=await cache.match(path===base?base+'index.html':path)
   if(stored)return stored
  }
  return fetch(e.request)
 })())
})

