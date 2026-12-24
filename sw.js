/* Keeps a copy of the app on the phone, so the Home Screen app also opens with no internet.
   Online it always asks for the newest files (never a mix of old and new); offline it uses the saved copy. */
const CACHE = 'braingym-v18';
const FILES = ['./', 'index.html', 'css/style.css', 'js/util.js', 'js/levels.js', 'js/explain.js', 'js/core.js', 'js/sync.js', 'js/games.js', 'js/logic.js', 'js/puzzles.js', 'js/boards.js', 'js/more.js', 'js/five.js', 'js/boxes.js', 'js/why.js', 'js/clues.js', 'js/cross.js', 'js/pzlevels.js', 'js/demos.js', 'js/how.js', 'js/howlogic.js', 'js/lesson.js', 'js/tricks.js', 'js/train.js', 'js/coach.js', 'js/plus.js', 'js/duel.js', 'js/faster.js', 'js/ask.js', 'js/see.js', 'js/spot.js', 'js/mine.js', 'js/rate.js', 'js/pair.js', 'js/think.js', 'js/memo.js', 'js/course.js', 'js/look.js', 'js/ink.js', 'js/ui.js', 'js/trainui.js', 'js/guide.js', 'js/plusui.js', 'js/about.js', 'js/riddles.js', 'js/road.js', 'js/learnui.js', 'js/newui.js', 'js/wowui.js', 'js/v31ui.js', 'js/plui.js', 'js/coachui.js', 'js/duelui.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
