'use strict';

const CACHE = 'isobara-shell-v1';
const shell = new Set([
  './', 'dashboard.js', 'extras.js', 'map.js', 'install.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png'
].map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...shell])));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('isobara-shell-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !shell.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(request).catch(() => null);
    if (!response?.ok) return (await cache.match(request)) || response || Response.error();
    await cache.put(request, response.clone()).catch(() => {});
    return response;
  })());
});
