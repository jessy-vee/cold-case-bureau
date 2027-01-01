// Offline support. Local files are network-first, so an edit synced through
// Google Drive shows up on the next refresh. The cache is only the fallback.
// Voices are fetched after the rest, and a missing one never blocks installing.
// Bump VERSION when a file is added to or removed from PRECACHE.
const VERSION = 'ccb-v5';
const TAILWIND = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5/dist/index.global.js';
const PRECACHE = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'vendor/gsap.min.js', 'cases/case01.json',
  'js/config.js', 'js/ui.js', 'js/prefs.js', 'js/audio.js', 'js/faces.js', 'js/player.js', 'js/assets.js',
  'js/art.js', 'js/state.js', 'js/rules.js', 'js/stage.js', 'js/papers.js', 'js/scenes.js', 'js/phone.js',
  'js/court.js', 'js/intro.js', 'js/caseLoader.js', 'js/cloud.js', 'js/saveFile.js', 'js/board.js', 'js/game.js',
  'js/main.js',
  'assets/fonts/vt323.woff2', 'assets/fonts/jersey.woff2',
  'assets/case01/atm.png', 'assets/case01/bag.png', 'assets/case01/berth-boat.png', 'assets/case01/berth-chain.png', 'assets/case01/berth.png',
  'assets/case01/boots.png', 'assets/case01/cast.png', 'assets/case01/clerk-desk.png', 'assets/case01/clerk-shelf.png', 'assets/case01/clerk.png',
  'assets/case01/cuffs.png', 'assets/case01/diner.png', 'assets/case01/door.png', 'assets/case01/hall-clerk.png', 'assets/case01/hall-tea.png',
  'assets/case01/hall.png', 'assets/case01/intro-1.png', 'assets/case01/intro-2.png', 'assets/case01/intro-4.png', 'assets/case01/keyenv.png',
  'assets/case01/letter.png', 'assets/case01/locker.png', 'assets/case01/office-desk.png', 'assets/case01/office-drawer.png', 'assets/case01/office-wall.png',
  'assets/case01/office.png', 'assets/case01/press.png', 'assets/case01/shop-board.png', 'assets/case01/shop-bucket-uv.png', 'assets/case01/shop-bucket.png',
  'assets/case01/shop-floor-uv.png', 'assets/case01/shop-floor.png', 'assets/case01/shop-uv.png', 'assets/case01/shop.png', 'assets/case01/slip-boots.png',
  'assets/case01/slip-head-uv.png', 'assets/case01/slip-head.png', 'assets/case01/slip-phone-uv.png', 'assets/case01/slip-phone.png', 'assets/case01/slip-uv.png',
  'assets/case01/slip.png', 'assets/case01/store.png', 'assets/case01/tray.png', 'assets/case01/weigh.png',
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
