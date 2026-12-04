'use strict';
/* Service worker: l'app funziona anche senza connessione. Cambia VERSION a ogni nuova versione per aggiornare la copia in cache. */
const VERSION = 'schede-dnd-1.5.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'src/style.css', 'src/data.js', 'src/formula.js', 'src/rules.js', 'src/store.js', 'src/rich.js', 'src/sync.js', 'src/pages.js', 'src/app.js', 'src/cloudui.js',
  'assets/logo.png', 'assets/dadi.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;   // le chiamate a GitHub non passano di qui
  // prima la copia in cache (veloce, anche offline), poi si aggiorna in silenzio dalla rete
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then((res) => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || (r.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});
