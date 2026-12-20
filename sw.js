// Increment VERSION whenever app shell or curriculum JSON changes.
const PREFIX = 'mersel-ar:';
const VERSION = `${PREFIX}v12`;

const ASSETS = [
  './icons/ui.svg',
  './src/icons.css',
  './src/icons.js',
  './src/install.js',
  './src/update.js',
  './src/guide.js',
  './src/finder.js',
  './src/grade4/analysis.js',
  './src/grade4/examples.js',
  './src/grade4/content.js',
  './src/grade5/content.js',
  './src/grade5/contrasts.js',
  './src/grade4/contrasts.js',
  './src/grade4/lab.js',
  './src/grade4/modules.js',
  './src/engine/animation-controller.js',
  './src/engine/arabic-normalize.js',
  './src/engine/concept-animations.js',
  './src/engine/coverage-registry.js',
  './src/engine/infer-engine.js',
  './src/engine/lesson-animator.js',
  './src/engine/letter-pairs-data.js',
  './src/engine/practice.js',
  './src/engine/search-engine.js',
  './src/styles/animations.css',
  './src/visualizations/domain-labs.js',
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/app.js',
  './src/store.js',
  './src/lessons.js',
  './src/player.js',
  './src/catalog.mjs',
  './data/engine.mjs',
  './data/example.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  ...['core', 'analysis', 'variants', 'grade1', 'grade2', 'grade3', 'grade4', 'grade5']
    .map(name => `./data/parts/${name}.json`)
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => (k.startsWith(PREFIX) || k.startsWith('mersel-interactive-')) && k !== VERSION)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          const cache = await caches.open(VERSION);
          cache.put('./index.html', res.clone());
        }
        return res;
      } catch {
        const cache = await caches.open(VERSION);
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});
