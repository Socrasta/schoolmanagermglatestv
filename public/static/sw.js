// School Manager MG - Service Worker (PWA 100% offline)
// =============================================================================
//  Stratégies par type de ressource :
//   - HTML navigation  : Cache First → réseau → fallback "/" cachée
//   - Assets locaux    : Cache First → réseau (mise en cache) → fallback offline
//   - CDN tiers        : Stale-While-Revalidate (cache prioritaire, MAJ en BG)
//   - API (legacy)     : Network Only → JSON OFFLINE silencieux
//
//  Objectif : démarrage et utilisation 100% hors-ligne après le premier
//  chargement (zones rurales Madagascar). Toutes les données métiers vivent
//  dans IndexedDB côté client — aucune dépendance serveur en runtime.
// =============================================================================

const CACHE_VERSION = 'smg-v5';
const STATIC_CACHE  = CACHE_VERSION + '-static';
const CDN_CACHE     = CACHE_VERSION + '-cdn';
const RUNTIME_CACHE = CACHE_VERSION + '-runtime';

// === Assets locaux indispensables (pré-cachés à l'install) ===
// IMPORTANT : la racine "/" sert l'index — on la liste pour le shell d'app.
const LOCAL_ASSETS = [
  '/',
  '/index.html',
  '/static/style.css',
  '/static/manifest.json',
  '/static/icon.svg',
  '/static/img/logo-men.png',
  '/static/img/men-building.jpg',
  // Core JS
  '/static/db.js',
  '/static/i18n.js',
  '/static/utils.js',
  '/static/journal.js',
  '/static/exports.js',
  '/static/ai.js',
  '/static/app.js',
  // Views
  '/static/views/dashboard.js',
  '/static/views/students.js',
  '/static/views/teachers.js',
  '/static/views/classes.js',
  '/static/views/timetable.js',
  '/static/views/attendance.js',
  '/static/views/grades.js',
  '/static/views/cashier.js',
  '/static/views/hr.js',
  '/static/views/documents.js',
  '/static/views/reports.js',
  '/static/views/journal.js',
  '/static/views/settings.js',
];

// === CDN tiers à pré-cacher pour fonctionnement 100% offline ===
// Doivent correspondre EXACTEMENT aux URLs utilisées dans index.html
const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.1/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.1/dist/jspdf.plugin.autotable.min.js',
  'https://cdn.jsdelivr.net/npm/dayjs@1.11.10/dayjs.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
];

// =============================================================================
// INSTALL : pré-cache local (obligatoire) + CDN (best effort)
// =============================================================================
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // 1) Assets locaux : on tente un cache individuel pour ne pas tout casser
    // si un seul fichier est manquant (cache.addAll est all-or-nothing).
    try {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.all(LOCAL_ASSETS.map(async (url) => {
        try {
          const req = new Request(url, { cache: 'reload' });
          const resp = await fetch(req);
          if (resp && (resp.ok || resp.type === 'opaque')) {
            await cache.put(url, resp.clone());
          }
        } catch (err) {
          console.warn('[SW] local non pré-cachable:', url);
        }
      }));
    } catch (e) {
      console.warn('[SW] Erreur pré-cache local:', e);
    }

    // 2) CDN : best effort, ne bloque pas l'install si réseau indisponible
    try {
      const cdnCache = await caches.open(CDN_CACHE);
      await Promise.all(CDN_ASSETS.map(async (url) => {
        try {
          const req = new Request(url, { mode: 'no-cors', credentials: 'omit' });
          const resp = await fetch(req);
          if (resp) await cdnCache.put(url, resp.clone());
        } catch (err) {
          // pas grave : sera mis en cache au premier accès en ligne
        }
      }));
    } catch (e) {
      console.warn('[SW] Erreur pré-cache CDN:', e);
    }

    await self.skipWaiting();
  })());
});

// =============================================================================
// ACTIVATE : nettoyage des anciens caches
// =============================================================================
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k !== STATIC_CACHE && k !== CDN_CACHE && k !== RUNTIME_CACHE)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

// =============================================================================
// Helpers : détection du type de ressource
// =============================================================================
function isLocalAsset(url) {
  return url.origin === self.location.origin;
}
function isCDN(url) {
  const host = url.host;
  return host.includes('cdn.jsdelivr.net') ||
         host.includes('cdn.tailwindcss.com') ||
         host.includes('cdnjs.cloudflare.com') ||
         host.includes('fonts.googleapis.com') ||
         host.includes('fonts.gstatic.com') ||
         host.includes('unpkg.com');
}
function isAPI(url) {
  return url.pathname.startsWith('/api/');
}
function isNavigation(req) {
  return req.mode === 'navigate' || (
    req.method === 'GET' &&
    (req.headers.get('accept') || '').includes('text/html')
  );
}

// =============================================================================
// FETCH : routage par stratégie
// =============================================================================
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Ignore les schémas non-http (chrome-extension, etc.)
  if (!req.url.startsWith('http')) return;

  const url = new URL(req.url);

  // -------- 1. API legacy : Network Only, ne JAMAIS bloquer si offline --------
  if (isAPI(url)) {
    event.respondWith(
      fetch(req).catch(() => new Response(
        JSON.stringify({ ok: false, error: 'OFFLINE', message: 'Hors-ligne — fonctionnalité indisponible.' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ))
    );
    return;
  }

  // -------- 2. Navigation HTML : Cache First + revalidation + fallback "/" --
  if (isNavigation(req)) {
    event.respondWith((async () => {
      // 1) Tente le cache (URL exacte)
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) {
        // Revalidation en arrière-plan
        fetch(req).then(r => {
          if (r && r.ok) {
            caches.open(STATIC_CACHE).then(c => c.put(req, r.clone()));
          }
        }).catch(() => {});
        return cached;
      }
      // 2) Tente le réseau
      try {
        const resp = await fetch(req);
        if (resp && resp.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(req, resp.clone());
        }
        return resp;
      } catch (e) {
        // 3) Fallback shell d'app : "/" ou "/index.html"
        const root = (await caches.match('/')) || (await caches.match('/index.html'));
        if (root) return root;
        return new Response(
          '<!DOCTYPE html><meta charset="utf-8"><title>Hors-ligne</title>' +
          '<h1>Hors-ligne</h1><p>Veuillez ouvrir l\'application au moins une fois en ligne pour mettre en cache les ressources.</p>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  // -------- 3. Assets locaux : Cache First + remplissage à la demande -------
  if (isLocalAsset(url)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const resp = await fetch(req);
        if (resp && resp.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(req, resp.clone());
        }
        return resp;
      } catch (e) {
        // Dernier recours : match sans query string
        const noQuery = await caches.match(url.pathname);
        if (noQuery) return noQuery;
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // -------- 4. CDN tiers : Stale-While-Revalidate (cache prioritaire) -------
  if (isCDN(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      const cached = await cache.match(req);
      if (cached) {
        // Revalidation silencieuse en arrière-plan
        fetch(req, { mode: 'no-cors', credentials: 'omit' })
          .then(r => { if (r) cache.put(req, r.clone()); })
          .catch(() => {});
        return cached;
      }
      try {
        const resp = await fetch(req, {
          mode: req.mode === 'navigate' ? 'cors' : (req.mode || 'no-cors'),
          credentials: 'omit'
        });
        if (resp) cache.put(req, resp.clone());
        return resp;
      } catch (e) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // -------- 5. Autres requêtes : Network First, fallback cache --------------
  event.respondWith((async () => {
    try {
      const resp = await fetch(req);
      if (resp && resp.ok && url.origin === self.location.origin) {
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(req, resp.clone());
      }
      return resp;
    } catch (e) {
      const cached = await caches.match(req);
      if (cached) return cached;
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

// =============================================================================
// MESSAGES : pilotage depuis l'app (mise à jour, purge cache)
// =============================================================================
self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data.type === 'CLEAR_CACHE') {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    })());
  }
});
