const CACHE = 'frota-manutencao-v2';
const ASSETS = [
  '/frota-app/manutencao.html',
  '/frota-app/icon-192.png',
  '/frota-app/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.url.includes('onrender.com')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request))
  );
});

self.addEventListener('push', e => {
  let data = {};
  try{ data = e.data ? e.data.json() : {}; }catch(err){}
  const title = data.title || 'Frota Conecta';
  const options = {
    body: data.body || '',
    icon: '/frota-app/icon-192.png',
    badge: '/frota-app/icon-192.png',
    data: { url: data.url || '/frota-app/manutencao.html' },
  };
  // Uma notificação por solicitação: a mais nova substitui a anterior e avisa de novo.
  if (data.tag) { options.tag = data.tag; options.renotify = true; }
  e.waitUntil(self.registration.showNotification(title, options));
});

// Ao tocar na notificação: se o app já estiver aberto, traz para frente e
// abre a solicitação; senão, abre o app já na solicitação (…manutencao.html?id=…).
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || '/frota-app/manutencao.html', self.location.origin);
  e.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of list) {
      if (client.url.includes('manutencao.html') && 'focus' in client) {
        await client.focus();
        const id = alvo.searchParams.get('id');
        if (id) client.postMessage({ type: 'abrir-solicitacao', id });
        return;
      }
    }
    if (clients.openWindow) return clients.openWindow(alvo.href);
  })());
});
