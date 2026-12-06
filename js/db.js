// Prístup k lokálnej databáze IndexedDB.
// Úložiská (object stores):
//   potraviny  – aktuálne potraviny (kľúč id, automaticky generovaný)
//   historia   – záznamy o zjedených/vyhodených potravinách
//   nastavenia – kľúč → hodnota (notifikácie, posledná kontrola…)

export const DB_NAZOV = 'chladnicka';
export const DB_VERZIA = 1;

let spojenie;

function otvor() {
  if (!spojenie) {
    spojenie = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAZOV, DB_VERZIA);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('potraviny', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('historia', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('nastavenia');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return spojenie;
}

function naPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function ulozisko(nazov, rezim = 'readonly') {
  const db = await otvor();
  return db.transaction(nazov, rezim).objectStore(nazov);
}

// ---------- Potraviny ----------

export async function vsetkyPotraviny() {
  return naPromise((await ulozisko('potraviny')).getAll());
}

export async function potravina(id) {
  return naPromise((await ulozisko('potraviny')).get(id));
}

/** Pridá novú (bez id) alebo prepíše existujúcu potravinu. Vráti jej id. */
export async function ulozPotravinu(p) {
  const zaznam = { ...p };
  if (zaznam.id == null) delete zaznam.id;
  return naPromise((await ulozisko('potraviny', 'readwrite')).put(zaznam));
}

/**
 * Odstráni potravinu a zapíše ju do histórie ako zjedenú/vyhodenú.
 * Obe operácie prebehnú v jednej transakcii – buď sa urobia obe, alebo žiadna.
 */
export async function odstranPotravinu(id, vysledok, datum) {
  const db = await otvor();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['potraviny', 'historia'], 'readwrite');
    const potraviny = tx.objectStore('potraviny');
    const get = potraviny.get(id);
    get.onsuccess = () => {
      const p = get.result;
      if (!p) {
        tx.abort();
        return;
      }
      tx.objectStore('historia').add({
        nazov: p.nazov,
        kategoria: p.kategoria,
        vysledok,
        datumOdstranenia: datum,
      });
      potraviny.delete(id);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Potravina neexistuje'));
  });
}

// ---------- História ----------

export async function historia() {
  return naPromise((await ulozisko('historia')).getAll());
}

// ---------- Nastavenia ----------

export async function nastavenie(kluc, predvolene = null) {
  const hodnota = await naPromise((await ulozisko('nastavenia')).get(kluc));
  return hodnota === undefined ? predvolene : hodnota;
}

export async function ulozNastavenie(kluc, hodnota) {
  return naPromise((await ulozisko('nastavenia', 'readwrite')).put(hodnota, kluc));
}
