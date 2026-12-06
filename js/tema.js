// Farebný režim aplikácie: svetlý, tmavý alebo podľa zariadenia.
//
// Voľba sa ukladá do localStorage (nie do IndexedDB), pretože ju treba prečítať
// synchrónne hneď pri načítaní stránky – inak by stránka na chvíľu „blikla“
// v nesprávnych farbách. To rieši malý skript v <head> v index.html, ktorý robí
// to isté ako funkcia aplikuj() nižšie ešte pred vykreslením stránky.

import { TEMY, platnaTema, vyslednaTema } from './logic.js';

const KLUC = 'tema';
const FARBA_HLAVICKY = { [TEMY.SVETLY]: '#2e7d4f', [TEMY.TMAVY]: '#1b211e' };
const tmavyDotaz = window.matchMedia('(prefers-color-scheme: dark)');

/** Uložená voľba používateľa (predvolene podľa zariadenia). */
export function volba() {
  try {
    return platnaTema(localStorage.getItem(KLUC));
  } catch {
    return TEMY.SYSTEM; // napr. súkromný režim so zakázaným úložiskom
  }
}

/** Nastaví atribút data-tema na <html> a farbu stavovej lišty telefónu. */
export function aplikuj() {
  const tema = vyslednaTema(volba(), tmavyDotaz.matches);
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FARBA_HLAVICKY[tema]);
}

/** Uloží novú voľbu a hneď ju použije. */
export function nastav(novaVolba) {
  try {
    localStorage.setItem(KLUC, platnaTema(novaVolba));
  } catch {
    /* uloženie zlyhalo – režim sa aspoň zmení do zatvorenia aplikácie */
  }
  aplikuj();
}

/** Pri voľbe „podľa zariadenia“ sleduje zmenu režimu v telefóne (napr. automatický tmavý režim večer). */
export function inicializuj() {
  aplikuj();
  tmavyDotaz.addEventListener('change', () => {
    if (volba() === TEMY.SYSTEM) aplikuj();
  });
}
