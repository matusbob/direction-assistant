const CACHE = 'direction-assistant-v70';
const ASSETS = ['./', './index.html', './reader.html', './manifest.json', './icon-192.png', './icon-512.png'];
// The text reader's recognition files (about 6 MB, version 70): saved the first time the reader uses them, kept across versions
const OCR_CACHE = 'direction-assistant-ocr-1';
// Present only in the real app page, so a Wi-Fi login page or error page is never saved in its place
const APP_MARKER = 'name="app-id" content="direction-assistant"';

self.addEventListener('install', (e) => {
// cache: 'reload' skips the browser's HTTP cache, so a new version never stores a stale copy of the page
e.waitUntil(Promise.all([
caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))),
// The reader's two small scripts; its big files are saved when it first uses them
caches.open(OCR_CACHE).then((c) => c.addAll(['./ocr/tesseract.min.js', './ocr/worker.min.js'])).catch(() => {})
]));
self.skipWaiting();
});

self.addEventListener('activate', (e) => {
e.waitUntil((async () => {
const keys = await caches.keys();
// Versions before 38 kept showing their saved (old) page even after an update. If this version replaces
// one of those, the page that is open right now is that old page: reload it once so the new one shows.
const legacy = keys.some((k) => { const m = /^direction-assistant-v(\d+)$/.exec(k); return m && parseInt(m[1], 10) < 38; });
await Promise.all(keys.filter((k) => k !== CACHE && k !== OCR_CACHE).map((k) => caches.delete(k)));
await self.clients.claim();
if (legacy) {
const wins = await self.clients.matchAll({ type: 'window' });
wins.forEach((c) => { try { c.navigate(c.url).catch(() => {}); } catch (err) {} });
}
})());
});

self.addEventListener('fetch', (e) => {
if (e.request.method !== 'GET') return;
const url = new URL(e.request.url);
// Map lookups (OpenStreetMap) go straight to the network
if (url.origin !== self.location.origin) return;
if (url.pathname.indexOf('/ocr/') !== -1) {
e.respondWith(caches.open(OCR_CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
return;
}
if (e.request.mode === 'navigate' && /\/reader\.html$/.test(url.pathname)) {
// The text reader page: newest when online, saved copy offline
e.respondWith(fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./reader.html', copy)); } return res; }).catch(() => caches.match('./reader.html')));
return;
}
if (e.request.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname)) {
// The app page itself: newest version when online, saved copy when offline or the network is very slow
const fromNetwork = fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).then(async (res) => {
if (!res.ok) return null;
const text = await res.clone().text();
if (text.indexOf(APP_MARKER) === -1) return null;
const copy = res.clone();
caches.open(CACHE).then((c) => c.put('./index.html', copy));
return res;
}).catch(() => null);
const fromCache = () => caches.match('./index.html');
const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 5000));
e.respondWith(
Promise.race([fromNetwork, timeout])
.then((res) => res || fromCache())
.then((res) => res || fromNetwork)
.then((res) => res || fetch(e.request))
);
return;
}
e.respondWith(
caches.match(e.request).then((cached) => cached || fetch(e.request).catch(() => cached))
);
});
