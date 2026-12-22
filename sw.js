// Service Worker von HeldenQuest (generiert von scripts/postbuild.mjs)
const BUILD = '56baa8b40d'
const CACHE = `hq-${BUILD}`
const PRECACHE = ["./","./app.enc","./assets/fredoka-latin-wght-normal-DM6njrJ3.woff2","./assets/nunito-latin-wght-normal-BzFMHfZw.woff2","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/icon.svg","./index.html","./manifest.webmanifest"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hq-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return

  // Seitenaufrufe (auch mit ?kind=… / ?eltern=…): Netz, aber höchstens 3 s warten, sonst die gespeicherte Seite.
  // So bleibt die Home-Bildschirm-App bei schwachem Netz nicht schwarz.
  if (req.mode === 'navigate') {
    const cached = () => caches.match('./', { ignoreSearch: true }).then((r) => r || caches.match('./index.html', { ignoreSearch: true }))
    // Nur gute Antworten speichern, sonst würde eine Fehlerseite zur Offline-Seite. Läuft auch nach dem Timeout weiter.
    let saving
    const net = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone()
        saving = caches.open(CACHE).then((c) => c.put('./', copy))
      }
      return res
    })
    e.waitUntil(net.then(() => saving).catch(() => {}))
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000))
    e.respondWith(
      Promise.race([net, timeout])
        .then((res) => res || cached().then((hit) => hit || net))
        .catch(() => cached().then((hit) => hit || net)),
    )
    return
  }

  // Alles andere: Cache zuerst, dann Netz (und nachlegen).
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        }),
    ),
  )
})
