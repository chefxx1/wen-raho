// Keeps the app shell available offline. Prices always come from the network and are never stored here.
const CACHE = 'wen-raho-__VERSION__'
const FILES = __FILES__

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('wen-raho-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  // The saved copy comes first, so the app opens at once on a slow connection. A new version is fetched
  // in the background by the browser's own check of this file, and is used the next time the app opens.
  const wanted = request.mode === 'navigate' ? './' : request
  // Files carry a content hash in their name, so a Vary header from the host does not matter.
  event.respondWith(caches.match(wanted, { ignoreVary: true }).then((hit) => hit ?? fetch(request)))
})
