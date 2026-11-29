// MTA LAB: sin cache persistente; conexión a internet necesaria.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
