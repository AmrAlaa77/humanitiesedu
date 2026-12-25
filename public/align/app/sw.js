/* Align offline support.
   Keeps the board's own files on this device so it opens without the internet.
   It stores app files only. Your board's data never goes through here: it stays
   in this device's browser storage and is not sent anywhere. */
const VERSION = 'align-2026-12-25a';
const BOT_CACHE = 'align-bot-v1'; // kept across updates, the bot files don't change
const SHELL = [
  './',
  './index.html',
  './theme.css',
  './align-bot.js',
  './align-pwa.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
  './fonts/poppins-latin-300-normal.woff2',
  './fonts/poppins-latin-400-normal.woff2',
  './fonts/poppins-latin-500-normal.woff2',
  './fonts/poppins-latin-600-normal.woff2',
  './fonts/cormorant-garamond-latin-500-normal.woff2',
  './fonts/cormorant-garamond-latin-600-normal.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('align-') && k !== VERSION && k !== BOT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // The page itself: try the network first so updates arrive, fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        if (r.ok) caches.open(VERSION).then(c => c.put('./index.html', copy));
        return r;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // The bot's 3D files are large and never change: save them the first time they load.
  if (url.pathname.startsWith('/Align-AI/bot/')) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(BOT_CACHE).then(c => c.put(req, copy)); }
        return r;
      }))
    );
    return;
  }

  // The board's own files: use the saved copy at once, refresh it in the background.
  if (url.pathname.startsWith(new URL('./', self.location).pathname)) {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(r => {
          if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
          return r;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
