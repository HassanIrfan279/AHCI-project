const NAME = 'internship-workspace-v2';
const SHELL = ['./', './index.html', './style.css?v=4', './app.js?v=4', './Inter-Latin.woff'];
self.addEventListener('install', event => event.waitUntil(caches.open(NAME).then(cache => cache.addAll(SHELL))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('internship-workspace-') && key !== NAME).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') event.respondWith(fetch(event.request).catch(() => caches.match('./index.html')));
  else if (SHELL.some(file => new URL(file, self.location.href).href === url.href)) event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
});
