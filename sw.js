// Service worker del Calendario de horas.
// Si cambias algo de la app, sube el número de VERSION para que los móviles renueven la copia guardada.
const VERSION = 'v1';
const CACHE = 'calendario-horas-' + VERSION;
const ARCHIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // La página: primero internet (para tener siempre la última versión); sin conexión, la copia guardada.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copia));
          return r;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // El resto (iconos, letras): primero la copia guardada; si no está, internet y se guarda.
  const mio = url.origin === self.location.origin;
  const letras = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!mio && !letras) return;
  e.respondWith(
    caches.match(req).then((hit) =>
      hit ||
      fetch(req)
        .then((r) => {
          if (r && (r.ok || r.type === 'opaque')) {
            const copia = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => hit)
    )
  );
});
