self.addEventListener('install',e=>e.waitUntil(caches.open('zy-static-v1').then(c=>c.addAll(['/leaf.svg','/icon-192.png']))))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&u.pathname.startsWith('/_next/static/'))e.respondWith(caches.open('zy-static-v1').then(async c=>{const cached=await c.match(e.request);if(cached)return cached;const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r}))
})
