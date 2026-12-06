// Notifikácie o potravinách, ktoré zajtra expirujú.
//
// Ako to funguje:
//  1. Pri každom otvorení aplikácie (a keď sa k nej používateľ vráti) sa skontrolujú
//     potraviny so spotrebou zajtra a zobrazí sa notifikácia.
//  2. V nainštalovanej aplikácii v Chrome (Android) sa navyše registruje
//     Periodic Background Sync – service worker (sw.js) kontroluje potraviny
//     aj vtedy, keď aplikácia nie je otvorená.
// Každá potravina sa v jeden deň oznámi najviac raz.

import * as L from './logic.js';
import * as db from './db.js';

const SYNC_TAG = 'kontrola-expiracie';

export const podporovane = () => 'Notification' in window && 'serviceWorker' in navigator;

export const povolenie = () => (podporovane() ? Notification.permission : 'nepodporovane');

export async function suZapnute() {
  return povolenie() === 'granted' && (await db.nastavenie('notifikacie', false));
}

/** Požiada o povolenie a zapne notifikácie. Vráti výsledok povolenia. */
export async function zapnut() {
  if (!podporovane()) return 'nepodporovane';
  const vysledok = await Notification.requestPermission();
  if (vysledok === 'granted') {
    await db.ulozNastavenie('notifikacie', true);
    await registrujSynchronizaciu();
  }
  return vysledok;
}

export async function vypnut() {
  await db.ulozNastavenie('notifikacie', false);
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.periodicSync?.unregister(SYNC_TAG);
  } catch {
    /* nepodporované – nič sa nedeje */
  }
}

async function registrujSynchronizaciu() {
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!('periodicSync' in reg)) return;
    const stav = await navigator.permissions.query({ name: 'periodic-background-sync' });
    if (stav.state === 'granted') {
      await reg.periodicSync.register(SYNC_TAG, { minInterval: 12 * 60 * 60 * 1000 });
    }
  } catch (e) {
    console.info('Periodic Background Sync nie je dostupný:', e.message);
  }
}

/**
 * Skontroluje potraviny a pošle notifikáciu.
 * @param {boolean} vynutit – pošle notifikáciu aj o potravinách, ktoré už dnes boli oznámené (tlačidlo v nastaveniach)
 * @returns počet oznámených potravín
 */
export async function skontroluj({ vynutit = false } = {}) {
  if (!(await suZapnute())) return 0;

  const dnes = L.dnesISO();
  const posledna = await db.nastavenie('poslednaKontrola', null);
  const uzOznamene = !vynutit && posledna?.datum === dnes ? posledna.ids : [];

  const zajtra = L.expirujuZajtra(await db.vsetkyPotraviny(), dnes);
  const nove = zajtra.filter((p) => !uzOznamene.includes(p.id));

  await db.ulozNastavenie('poslednaKontrola', {
    datum: dnes,
    ids: [...new Set([...uzOznamene, ...zajtra.map((p) => p.id)])],
  });
  if (!nove.length) return 0;

  const n = L.textNotifikacie(nove);
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(n.titulok, {
    body: n.text,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: 'expiracia',
    data: { url: n.url },
  });
  return nove.length;
}

/** Pri otvorení aplikácie znova zaregistruje synchronizáciu (napr. po preinštalovaní). */
export async function inicializuj() {
  if (await suZapnute()) await registrujSynchronizaciu();
}
