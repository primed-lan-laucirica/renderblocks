// Older Android builds registered Workbox at /sw.js. Replace it once on
// upgrade. A clean install never registers this file. The web PWA keeps
// its own generated worker. Game progress lives in separate storage.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const scope = self.registration.scope
    const windows = await self.clients.matchAll({ type: 'window' })
    await self.registration.unregister()
    await Promise.allSettled([
      caches.delete('workbox-precache-v2-' + scope),
      ...windows.map(client => client.navigate(client.url)),
    ])
  })())
})
