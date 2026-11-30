/* Service worker: membuat aplikasi bisa dibuka tanpa sinyal.
   Naikkan angka versi di bawah setiap kali index.html diubah, supaya HP mengambil versi baru. */
var CACHE = 'copy-computer-app-v182';
var SHELL = ['./', 'index.html', 'coco-ai.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo-copy-computer.PNG', 'copycomputer-tech-bg.jpg', 'assets/backgrounds/app-background.webp', 'assets/backgrounds/app-background-mobile.png', 'page-refresh.css', 'cctv.html', 'servisan/index.html', 'servisan/app.html', 'servisan/manifest.webmanifest', 'nota.html', 'operasional.html', 'jadwal.html', 'absensi.html', 'tools-pekerjaan.html', 'offline-sync.js', 'cek-servisan.html', 'tools-teknis.html', 'troubleshooting.html', 'kalkulator-teknis.html', 'poe-power-calculator.html', 'ping-port-test.html', 'ip-subnet-calculator.html', 'ip-gateway-finder.html', 'ip-scanner.html', 'tiandy-discovery.html', 'hikvision-discovery.html', 'hdd-cctv-calculator.html', 'bandwidth-calculator.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // Jangan gagalkan pemasangan SW hanya karena satu aset opsional gagal di-cache.
      return Promise.all(SHELL.map(function (url) {
        return c.add(url).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var googleFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !googleFont) return;

  var isNavigation = req.mode === 'navigate';
  var isStaticAsset = ['style', 'script', 'image', 'font'].indexOf(req.destination) >= 0;
  var useFastCache = isNavigation || isStaticAsset;

  if (useFastCache) {
    // Network-first: perangkat selalu mencoba mengambil versi terbaru.
    // Cache hanya menjadi cadangan saat perangkat benar-benar offline.
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.open(CACHE).then(function (cache) {
          return cache.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            return isNavigation
              ? cache.match('./').then(function (rootHit) { return rootHit || cache.match('index.html'); })
              : Promise.reject(new Error('Aset belum tersedia di cache dan jaringan tidak dapat dijangkau.'));
          });
        });
      })
    );
    return;
  }

  // Permintaan data/non-aset tetap memakai jaringan terlebih dahulu.
  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      return fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || Promise.reject(new Error('Jaringan tidak tersedia.'));
        });
      });
    })
  );
});


/* Web Push chat pelanggan servis */
self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) {}
  var title = data.title || 'COPY COMPUTER · Pesan pelanggan baru';
  var body = data.body || 'Ada pesan chat pelanggan baru.';
  var target = data.url || new URL('servisan/app.html#jobs', self.registration.scope).href;
  event.waitUntil((async function () {
    var clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    var visibleClient = clientsList.find(function (client) {
      return client.visibilityState === 'visible' && client.focused;
    });
    if (visibleClient) {
      visibleClient.postMessage({ type: 'SERVICE_CHAT_PUSH', title: title, body: body, ticket: data.ticket || '' });
      return;
    }
    await self.registration.showNotification(title, {
      body: body,
      icon: new URL('icon-192.png', self.registration.scope).href,
      badge: new URL('icon-192.png', self.registration.scope).href,
      tag: 'service-chat-' + (data.ticket || 'new'),
      renotify: true,
      data: { url: target }
    });
  })());
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) ||
    new URL('servisan/app.html#jobs', self.registration.scope).href;
  event.waitUntil((async function () {
    var windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < windows.length; i++) {
      if ('focus' in windows[i]) {
        await windows[i].focus();
        windows[i].navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
