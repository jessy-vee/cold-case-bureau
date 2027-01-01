// Offline support. Local files are network-first, so an edit synced through
// Google Drive shows up on the next refresh. The cache is only the fallback.
// Voices are fetched after the rest, and a missing one never blocks installing.
// Bump VERSION when a file is added to or removed from PRECACHE.
const VERSION = 'ccb-v8';
const TAILWIND = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5/dist/index.global.js';
const PRECACHE = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'vendor/gsap.min.js',
  'cases/case01.json', 'cases/case02.json', 'cases/case03.json', 'js/config.js', 'js/ui.js', 'js/prefs.js', 'js/audio.js',
  'js/faces.js', 'js/player.js', 'js/assets.js', 'js/art.js', 'js/state.js',
  'js/rules.js', 'js/stage.js', 'js/papers.js', 'js/scenes.js', 'js/phone.js',
  'js/rooms.js', 'js/office.js', 'js/computer.js', 'js/records.js', 'js/court.js',
  'js/intro.js', 'js/caseLoader.js', 'js/cloud.js', 'js/saveFile.js', 'js/board.js',
  'js/game.js', 'js/main.js', 'assets/fonts/vt323.woff2', 'assets/fonts/jersey.woff2', 'assets/case01/atm.webp',
  'assets/case01/bag.webp', 'assets/case01/berth-boat.webp', 'assets/case01/berth-chain.webp', 'assets/case01/berth.webp', 'assets/case01/boots.webp',
  'assets/case01/cast.webp', 'assets/case01/cast/celia.webp', 'assets/case01/cast/crane.webp', 'assets/case01/cast/dembrow.webp', 'assets/case01/cast/dunmore.webp',
  'assets/case01/cast/fisk.webp', 'assets/case01/cast/harkell.webp', 'assets/case01/cast/jo.webp', 'assets/case01/cast/kip.webp', 'assets/case01/cast/marsh.webp',
  'assets/case01/cast/owen.webp', 'assets/case01/cast/pell.webp', 'assets/case01/cast/pruett.webp', 'assets/case01/cast/ren.webp', 'assets/case01/cast/roper.webp',
  'assets/case01/cast/toft.webp', 'assets/case01/cast/tolland.webp', 'assets/case01/cast/vane.webp', 'assets/case01/clerk-desk.webp', 'assets/case01/clerk-shelf.webp',
  'assets/case01/clerk.webp', 'assets/case01/cuffs.webp', 'assets/case01/diner.webp', 'assets/case01/door.webp', 'assets/case01/hall-clerk.webp',
  'assets/case01/hall-tea.webp', 'assets/case01/hall.webp', 'assets/case01/intro-1.png', 'assets/case01/intro-2.png', 'assets/case01/intro-4.png',
  'assets/case01/keyenv.webp', 'assets/case01/letter.webp', 'assets/case01/locker.webp', 'assets/case01/office-desk.webp', 'assets/case01/office-drawer.webp',
  'assets/case01/office-wall.webp', 'assets/case01/office.webp', 'assets/case01/press.webp', 'assets/case01/shop-board.webp', 'assets/case01/shop-bucket-uv.webp',
  'assets/case01/shop-bucket.webp', 'assets/case01/shop-floor-uv.webp', 'assets/case01/shop-floor.webp', 'assets/case01/shop-uv.webp', 'assets/case01/shop.webp',
  'assets/case01/slip-boots.webp', 'assets/case01/slip-head-uv.webp', 'assets/case01/slip-head.webp', 'assets/case01/slip-phone-uv.webp', 'assets/case01/slip-phone.webp',
  'assets/case01/slip-uv.webp', 'assets/case01/slip.webp', 'assets/case01/store.webp', 'assets/case01/tray.webp', 'assets/case01/weigh.webp',
  'assets/office/l-day.webp', 'assets/office/l-eve.webp', 'assets/office/p-day.webp', 'assets/office/p-eve.webp', 'assets/office/r-day.webp',
  'assets/office/r-eve.webp', 'assets/office/rp-day.webp', 'assets/office/rp-eve.webp', 'assets/team/amory.webp', 'assets/team/bodnar.webp',
  'assets/team/drv.webp', 'assets/team/harlan.webp', 'assets/team/ines.webp', 'assets/team/lomax.webp', 'assets/team/rusk.webp',
  'assets/team/sandoval.webp', 'assets/team/shadow.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'assets/case02/barcam.webp', 'assets/case02/canal-bridge.webp', 'assets/case02/canal-shoes.webp', 'assets/case02/canal-uv.webp', 'assets/case02/canal.webp',
  'assets/case02/card.webp', 'assets/case02/depot-office.webp', 'assets/case02/depot.webp', 'assets/case02/diary.webp', 'assets/case02/flat-door.webp',
  'assets/case02/flat-table.webp', 'assets/case02/flat.webp', 'assets/case02/line-board.webp', 'assets/case02/line-desk.webp', 'assets/case02/line.webp',
  'assets/case02/ropewalk-kerb.webp', 'assets/case02/ropewalk-uv.webp', 'assets/case02/ropewalk.webp', 'assets/case02/stairs-rail.webp', 'assets/case02/stairs-shoes.webp',
  'assets/case02/stairs-uv.webp', 'assets/case02/stairs.webp', 'assets/case02/store.webp', 'assets/case02/cast/ava.webp', 'assets/case02/cast/carys.webp',
  'assets/case02/cast/dee.webp', 'assets/case02/cast/graham.webp', 'assets/case02/cast/helen.webp', 'assets/case02/cast/julian.webp', 'assets/case02/cast/leon.webp',
  'assets/case02/cast/mack.webp', 'assets/case02/cast/marek.webp', 'assets/case02/cast/nora.webp', 'assets/case02/cast/olu.webp', 'assets/case02/cast/poole.webp',
  'assets/case02/cast/ross.webp', 'assets/case02/cast/sid.webp', 'assets/case02/cast/simon.webp', 'assets/case02/cast/tomas.webp', 'assets/case02/cast/vic.webp',
  'assets/team/carver.webp', 'assets/team/dawes.webp',
  'assets/case03/cctv.webp', 'assets/case03/cottage-door.webp', 'assets/case03/cottage.webp', 'assets/case03/drawing.webp', 'assets/case03/drop-locker.webp',
  'assets/case03/drop.webp', 'assets/case03/fair-gate.webp', 'assets/case03/fair-horse.webp', 'assets/case03/fair.webp', 'assets/case03/negatives.webp',
  'assets/case03/note.webp', 'assets/case03/room-desk.webp', 'assets/case03/room.webp', 'assets/case03/sickbay-tin.webp', 'assets/case03/sickbay.webp',
  'assets/case03/stage.webp', 'assets/case03/cast/amir.webp', 'assets/case03/cast/daniel.webp', 'assets/case03/cast/dunn.webp', 'assets/case03/cast/gail.webp',
  'assets/case03/cast/ida.webp', 'assets/case03/cast/jade.webp', 'assets/case03/cast/mark.webp', 'assets/case03/cast/miriam.webp', 'assets/case03/cast/orb.webp',
  'assets/case03/cast/petr.webp', 'assets/case03/cast/pippa.webp', 'assets/case03/cast/rex.webp', 'assets/case03/cast/rosa.webp', 'assets/case03/cast/sofia.webp',
  'assets/case03/cast/tom.webp', 'assets/case03/cast/vince.webp', 'assets/team/ashe.webp', 'assets/team/brandt.webp',
  'icons/apple-touch-icon.png',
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
