// Service Worker liviano para instalar la app en el celular y practicar sin conexión.
// Reglas de seguridad:
// 1. Solo atiende GET del mismo origen dentro de su scope (jamás intercepta Firestore, Auth, Google ni App Check).
// 2. Ignora rutas reservadas de Firebase Hosting (/__/*) y pedidos parciales de video (Range / .mp4).
// 3. Navegación (index.html): red primero (cada deploy se ve al instante) y copia local si no hay señal.
// 4. Archivos con hash de Vite (assets/*): caché primero. Imágenes estáticas (juego/*, avatar/*): caché + actualización en segundo plano.
const CACHE = 'mate-pwa-v1'
const scopeUrl = (rel) => new URL(rel, self.registration.scope).href
const BASE_REL = ['./', './index.html', './manifest.webmanifest', './icono.svg', './icono-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(BASE_REL.map(scopeUrl))).catch(() => {}).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  const url = new URL(req.url)
  const base = new URL(self.registration.scope)
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return
  const rel = url.pathname.slice(base.pathname.length) // ruta relativa al scope (sin barra inicial)
  if (url.pathname.startsWith('/__/') || rel.startsWith('__/') || rel.endsWith('.mp4')) return

  const indexKey = scopeUrl('./index.html')

  // 1. HTML / navegación y manifiesto: siempre intenta la red primero para no retener versiones viejas.
  if (req.mode === 'navigate' || rel === '' || rel === 'index.html' || rel === 'manifest.webmanifest') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? indexKey : req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(indexKey))),
    )
    return
  }

  // 2. Bundles con hash de Vite (assets/*: JS, CSS y fuentes KaTeX): inmutables -> caché primero.
  if (rel.startsWith('assets/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {})
        }
        return res
      })),
    )
    return
  }

  // 3. Láminas del modo aventura, avatares e íconos: responde rápido y refresca de fondo.
  if (rel.startsWith('juego/') || rel.startsWith('avatar/') || rel.startsWith('icono')) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          const red = fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone()).catch(() => {})
            return res
          })
          return hit || red
        }),
      ),
    )
  }
})
