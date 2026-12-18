const shell='aurea-shell-1', media='aurea-photos-1'
const assets=['/','/app.js','/app.css','/hair-1.webp','/hair-2.webp','/hair-3.webp','/hair-4.webp','/aurea.png','/aurea-rays.webp','/ImperialScript-Regular.ttf','/royal-damask.svg','/app.webmanifest']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(shell)
 await cache.addAll(assets)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
async function page(request){
 const cache=await caches.open(shell)
 try{
  const response=await fetch(request,{signal:AbortSignal.timeout(3000)})
  if(!response.ok)throw Error()
  await cache.put('/',response.clone()).catch(()=>{})
  return response
 }catch{return await cache.match('/')||Response.error()}
}
async function photo(request,path){
 const cache=await caches.open(media)
 const saved=await cache.match(request)
 if(saved)return saved
 if(path.startsWith('/thumb/')){
  const original=await cache.match('/photo/'+path.split('/').pop())
  if(original)return original
 }
 return fetch(request)
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.headers.has('X-Offline-Copy')||req.method!=='GET'||url.origin!==location.origin)return
 const path=url.pathname
 if(path==='/'&&req.mode==='navigate')event.respondWith(page(req))
 else if(assets.includes(path))event.respondWith(caches.open(shell).then(async cache=>await cache.match(path)||fetch(req)))
 else if(/^\/(photo|thumb\/(400|600))\/[a-f0-9]{64}$/.test(path))event.respondWith(photo(req,path))
 // Never answer live inventory requests, writes or backup downloads from storage.
})
