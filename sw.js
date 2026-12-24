const CACHE_PREFIX = 'seoul-fire-checklist-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const CORE_ASSETS = [
  './',
  './index.html',
  './본부_현장대응단_체크리스트.html',
  './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((asset) =>
            fetch(asset, { cache: 'no-store' }).then((res) => {
              if (res && res.ok) return cache.put(asset, res);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 네트워크 우선(최신 버전 즉시 반영), 오프라인 시 캐시 폴백
  event.respondWith(
    fetch(request, { cache: 'no-store' })
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const cloned = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, cloned))
            .catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html')
              .then((fallback) => fallback || caches.match('./본부_현장대응단_체크리스트.html'))
              .then((fallback) => fallback || caches.match('./'));
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        })
      )
  );
});