// Remove the old offline auction shell. Every page and asset now checks access online.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('mbdpl-shell-')).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
