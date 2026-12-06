// Service worker – zabezpečuje:
//  1. fungovanie offline (súbory aplikácie sa uložia do cache),
//  2. kontrolu expirácie na pozadí (Periodic Background Sync, Chrome v nainštalovanej aplikácii),
//  3. otvorenie správnej obrazovky po kliknutí na notifikáciu.
//
// Pri každej zmene súborov aplikácie zvýš VERZIA, aby si telefóny stiahli novú verziu.

const VERZIA = 'chladnicka-v2';

const SUBORY = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/logic.js',
  './js/db.js',
  './js/notifications.js',
  './js/tema.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

// ---------- Inštalácia a aktualizácia ----------

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERZIA).then((cache) => cache.addAll(SUBORY)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((kluce) => Promise.all(kluce.filter((k) => k !== VERZIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Najprv cache, potom sieť. Pri navigácii offline sa vráti index.html.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((zCache) => {
      if (zCache) return zCache;
      return fetch(request).catch(() =>
        request.mode === 'navigate' ? caches.match('./index.html') : Response.error());
    }),
  );
});

// ---------- Kontrola expirácie na pozadí ----------
// Service worker nevie načítať ES moduly z js/, preto je tu malá kópia logiky
// z js/logic.js (expirujuZajtra, textNotifikacie) a js/db.js (čítanie IndexedDB).

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'kontrola-expiracie') event.waitUntil(kontrolaNaPozadi());
});

function otvorDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('chladnicka');
    // Databázu vytvára aplikácia; ak ešte neexistuje, nie je čo kontrolovať.
    req.onupgradeneeded = () => req.transaction.abort();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function citaj(db, ulozisko, metoda, kluc) {
  return new Promise((resolve, reject) => {
    const store = db.transaction(ulozisko, 'readonly').objectStore(ulozisko);
    const req = metoda === 'getAll' ? store.getAll() : store.get(kluc);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function zapis(db, ulozisko, hodnota, kluc) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(ulozisko, 'readwrite').objectStore(ulozisko).put(hodnota, kluc);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

const dvojmiestne = (n) => String(n).padStart(2, '0');
const isoDatum = (d) => `${d.getFullYear()}-${dvojmiestne(d.getMonth() + 1)}-${dvojmiestne(d.getDate())}`;

function sklonuj(n, jeden, dvaAzStyri, pat) {
  if (n === 1) return jeden;
  if (n >= 2 && n <= 4) return dvaAzStyri;
  return pat;
}

async function kontrolaNaPozadi() {
  let db;
  try {
    db = await otvorDb();
  } catch {
    return;
  }
  const zapnute = await citaj(db, 'nastavenia', 'get', 'notifikacie');
  if (!zapnute || Notification.permission !== 'granted') return;

  const teraz = new Date();
  const dnes = isoDatum(teraz);
  const zajtraDatum = new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate() + 1);
  const zajtra = isoDatum(zajtraDatum);

  const posledna = await citaj(db, 'nastavenia', 'get', 'poslednaKontrola');
  const uzOznamene = posledna?.datum === dnes ? posledna.ids : [];
  const potraviny = (await citaj(db, 'potraviny', 'getAll')).filter((p) => p.datumSpotreby === zajtra);
  const nove = potraviny.filter((p) => !uzOznamene.includes(p.id));

  await zapis(db, 'nastavenia', {
    datum: dnes,
    ids: [...new Set([...uzOznamene, ...potraviny.map((p) => p.id)])],
  }, 'poslednaKontrola');
  if (!nove.length) return;

  const n = nove.length;
  const titulok = n === 1
    ? `${nove[0].nazov} ti zajtra expiruje`
    : `${n} ${sklonuj(n, 'potravina', 'potraviny', 'potravín')} ti zajtra ${n <= 4 ? 'expirujú' : 'expiruje'}`;
  await self.registration.showNotification(titulok, {
    body: n === 1 ? 'Spotreba končí zajtra – minúť čo najskôr.' : nove.map((p) => p.nazov).join(', '),
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: 'expiracia',
    data: { url: n === 1 ? `#/detail/${nove[0].id}` : '#/' },
  });
}

// ---------- Klik na notifikáciu ----------

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ciel = new URL(event.notification.data?.url ?? '#/', self.registration.scope).href;

  event.waitUntil((async () => {
    const okna = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const okno of okna) {
      if (okno.url.startsWith(self.registration.scope)) {
        await okno.focus();
        try {
          await okno.navigate(ciel);
        } catch {
          /* niektoré prehliadače navigate nepodporujú – okno aspoň zobrazíme */
        }
        return;
      }
    }
    await self.clients.openWindow(ciel);
  })());
});
