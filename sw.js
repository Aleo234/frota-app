const CACHE = 'frota-conecta-v12';
const ASSETS = [
  '/frota-app/',
  '/frota-app/index.html',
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
  // Sempre busca da rede primeiro (ignorando cache HTTP), usa cache só se falhar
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
    data: { url: data.url || '/frota-app/' },
  };
  // Uma notificação por solicitação: a mais nova substitui a anterior e avisa de novo.
  if (data.tag) { options.tag = data.tag; options.renotify = true; }
  e.waitUntil(self.registration.showNotification(title, options));
});

// Ao tocar na notificação: se a página certa já estiver aberta, traz para frente
// e pede para abrir a solicitação; senão, abre a página já na solicitação.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || '/frota-app/', self.location.origin);
  const pagina = p => (p.endsWith('/') ? p + 'index.html' : p);
  e.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of list) {
      if (pagina(new URL(client.url).pathname) === pagina(alvo.pathname) && 'focus' in client) {
        await client.focus();
        const id = alvo.searchParams.get('id');
        if (id) client.postMessage({ type: 'abrir-solicitacao', id });
        return;
      }
    }
    if (clients.openWindow) return clients.openWindow(alvo.href);
  })());
});
