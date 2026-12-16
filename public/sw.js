// Service worker do Fechou: mostra os avisos que chegam e abre o orçamento quando a pessoa toca neles.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { corpo: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'Fechou', {
      body: d.corpo || '',
      tag: d.tag,
      renotify: !!d.tag,
      icon: '/icone-192.png',
      badge: '/icone-192.png',
      data: { url: d.url || '/painel' },
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/painel', self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
      const aberta = abertas.find((w) => w.url.startsWith(self.location.origin));
      if (!aberta) return self.clients.openWindow(url);
      // navigate() só funciona em abas que este worker controla; se falhar, abre uma nova.
      return aberta.focus().then(() => aberta.navigate(url)).catch(() => self.clients.openWindow(url));
    }),
  );
});
