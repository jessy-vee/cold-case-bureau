// Offline support. Local files are network-first, so an edit synced through
// Google Drive shows up on the next refresh. The cache is only the fallback.
// Voices are fetched after the rest, and a missing one never blocks installing.
// Bump VERSION when a file is added to or removed from PRECACHE.
const VERSION = 'ccb-v4';
const TAILWIND = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5/dist/index.global.js';
const PRECACHE = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'vendor/gsap.min.js',
  'js/config.js', 'js/ui.js', 'js/prefs.js', 'js/audio.js', 'js/player.js', 'js/portrait.js', 'js/assets.js', 'js/motion.js',
  'js/scene.js', 'js/state.js', 'js/engine.js', 'js/intro.js', 'js/caseLoader.js', 'js/documents.js',
  'js/lightbox.js', 'js/dossier.js', 'js/cloud.js', 'js/saveFile.js', 'js/board.js', 'js/workstation.js', 'js/main.js',
  'cases/case01.json',
  'assets/ui/desk.webp', 'assets/ui/stamp-verified.webp', 'assets/ui/stamp-disputed.webp', 'assets/ui/cork.jpg', 'assets/ui/paper.jpg',
  'assets/case01/scene-slip.webp', 'assets/case01/scene-slip-uv.webp', 'assets/case01/scene-shop.webp', 'assets/case01/scene-shop-uv.webp',
  'assets/case01/post-p-couch.webp', 'assets/case01/intro-1.webp', 'assets/case01/intro-2.webp', 'assets/case01/intro-4.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

const VOICES = [
  'briefing-01', 'briefing-02', 'briefing-03', 'briefing-04', 'call-01', 'call-02', 'call-03',
  'witness-harkell', 'witness-owen', 'witness-sipe',
].map((name) => `assets/audio/case01-${name}.mp3`);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })));
    // The CDN must not be able to block installation.
    await cache.add(TAILWIND).catch(() => {});
    await Promise.all(VOICES.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((key) => key.startsWith('ccb-') && key !== VERSION);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const local = new URL(request.url).origin === self.location.origin;
  if (local) event.respondWith(networkFirst(event));
  else if (request.url === TAILWIND) event.respondWith(cacheFirst(event));
});

async function networkFirst(event) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(event.request);
    if (response.status === 200) event.waitUntil(cache.put(event.request, response.clone()));
    return response;
  } catch (error) {
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    if (event.request.mode === 'navigate') return cache.match('index.html');
    throw error;
  }
}

async function cacheFirst(event) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(cache.put(event.request, response.clone()));
  return response;
}
