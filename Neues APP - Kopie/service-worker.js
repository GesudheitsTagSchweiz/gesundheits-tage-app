// service-worker.js
// ---------------------------------------------------------
// PWA-Basis: Offline-Caching + Web-Push-Handling
// ---------------------------------------------------------

// ⚠️ Versioniere den Cache-Namen bei Änderungen, damit alte Einträge sauber ersetzt werden.
const CACHE_NAME = 'gesundtag-static-v3';

// Diese Dateien direkt bei Installation cachen.
// Passe die Liste an, falls Dateien anders heißen/liegen.
const ASSETS = [
  '/',                 // Root (funktioniert auf Netlify)
  '/index.html',
  '/styles.css',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
  // Wenn du eine eigene app.js-Datei hast, hier ergänzen:
  // '/app.js',
];

// ---------------------------------------------------------
// Install: Assets in den Cache legen
// ---------------------------------------------------------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting(); // sofort aktiv werden
});

// ---------------------------------------------------------
// Activate: alte Caches aufräumen
// ---------------------------------------------------------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// ---------------------------------------------------------
// Fetch: Cache-first mit Update (stabil & schnell)
// - Bedient erst aus dem Cache (wenn vorhanden)
// - Holt parallel neu aus dem Netz und aktualisiert den Cache
// ---------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Nur GET-Anfragen cachen
  if (req.method !== 'GET') return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);

      // Netz-Anfrage im Hintergrund (nicht blockierend)
      const fetchPromise = fetch(req)
        .then((netRes) => {
          // Nur “gute” Antworten cachen
          if (
            netRes &&
            netRes.status === 200 &&
            (netRes.type === 'basic' || netRes.type === 'cors')
          ) {
            // Response klonen, weil sie nur einmal gelesen werden kann
            cache.put(req, netRes.clone()).catch(() => {});
          }
          return netRes;
        })
        .catch(() => null); // offline oder Netzwerkfehler

      // Wenn wir was im Cache haben → sofort liefern
      if (cached) {
        // Und im Hintergrund aktualisieren lassen
        event.waitUntil(fetchPromise);
        return cached;
      }

      // Nichts im Cache → versuche Netz
      const netRes = await fetchPromise;
      if (netRes) return netRes;

      // Fallback: index.html (für einfache Offline-Seite)
      return cache.match('/index.html');
    })()
  );
});

// ---------------------------------------------------------
// PUSH: Web Push empfangen und Notification anzeigen
// - Der Server (Netlify Function mit web-push) sendet JSON
//   { title, body, url, actions, trackingId }
// ---------------------------------------------------------
self.addEventListener('push', (event) => {
  let data = {};
  try {
    if (event.data) data = event.data.json();
  } catch {
    // Fallback, falls kein JSON
    data = { title: 'Mein Gesundheits-Tag', body: 'Neue Nachricht', url: '/' };
  }

  const title = data.title || 'Mein Gesundheits-Tag';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: {
      url: data.url || '/',           // wohin bei Klick
      trackingId: data.trackingId,    // optional fürs Analytics
    },
    actions: data.actions || [
      { action: 'open', title: 'Öffnen' }
    ],
    timestamp: Date.now()
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// ---------------------------------------------------------
// Notification-Klick: App/Seite öffnen oder fokussieren
// ---------------------------------------------------------
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
      });

      // Wenn bereits ein Tab unserer App offen ist → fokussieren & navigieren
      for (const client of allClients) {
        // Gleicher Origin-Bereich (Scope) reicht – optional könntest du hier genauer prüfen
        if ('focus' in client) {
          client.focus();
          client.navigate(targetUrl).catch(() => {});
          return;
        }
      }

      // Sonst neues Fenster/Tab öffnen
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

// ---------------------------------------------------------
// Optional: Notification schließen (Analytics/Logging-Hook)
// ---------------------------------------------------------
self.addEventListener('notificationclose', (event) => {
  // Hier könntest du z. B. ein fetch() an dein Analytics senden
  // const id = event.notification?.data?.trackingId;
});
