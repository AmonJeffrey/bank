const cachePrefix = 'bank-app-';
const cacheName = cachePrefix + 'v21';
const scope = self.registration.scope;
const appUrl = new URL('./', scope).href;
const indexUrl = new URL('index.html', scope).href;
const files = new Set([
  appUrl,
  new URL('manifest.webmanifest', scope).href,
  new URL('assets/dice-intro.mp4?v=3', scope).href,
  new URL('assets/dice-intro.jpg?v=3', scope).href,
  ...['dice-impact.wav', 'bank-call.mp3', 'seven-bonus.mp3', 'seven-bust.mp3', 'double-yay.mp3']
    .map(name => new URL('assets/' + name, scope).href),
  ...[
    'logo.svg', 'favicon.svg', 'favicon.ico', 'icon-180.png',
    'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
  ].map(file => new URL('assets/bank-3d/' + file, scope).href)
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...files].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const cleanUrl = url.origin + url.pathname;
  if (request.mode === 'navigate' && (cleanUrl === appUrl || cleanUrl === indexUrl)) {
    event.respondWith(loadPage(request));
  } else if (files.has(request.url)) {
    event.respondWith(loadAsset(request));
  }
});

async function loadPage(request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) return response;
  } catch {
    // The app shell is available from the initial cache while offline.
  }
  return await cache.match(appUrl) ?? Response.error();
}

async function loadAsset(request) {
  const cache = await caches.open(cacheName);
  return await cache.match(request) ?? fetch(request);
}
