// Čistá logika aplikácie – bez DOM a databázy, aby sa dala testovať (tests/logic.test.js).
// Dátumy sa všade používajú ako text "RRRR-MM-DD" (lokálny dátum, bez času a časovej zóny).

export const KATEGORIE = [
  'Mliečne',
  'Mäso a ryby',
  'Ovocie a zelenina',
  'Pečivo',
  'Hotové jedlá',
  'Iné',
];

export const STAV = Object.freeze({
  OK: 'OK',
  COSKORO: 'COSKORO',
  PO_SPOTREBE: 'PO_SPOTREBE',
});

export const VYSLEDOK = Object.freeze({
  ZJEDENE: 'ZJEDENE',
  VYHODENE: 'VYHODENE',
});

/** Počet dní pred expiráciou, od ktorého je potravina „čoskoro expiruje“. */
export const DNI_COSKORO = 3;

const ISO_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEN_MS = 24 * 60 * 60 * 1000;

const dvojmiestne = (n) => String(n).padStart(2, '0');

/** Dnešný lokálny dátum ako "RRRR-MM-DD". */
export function dnesISO(teraz = new Date()) {
  return `${teraz.getFullYear()}-${dvojmiestne(teraz.getMonth() + 1)}-${dvojmiestne(teraz.getDate())}`;
}

/** Skontroluje, či je text platný dátum (napr. odmietne 2026-02-30). */
export function jePlatnyDatum(iso) {
  const m = ISO_REGEX.exec(iso ?? '');
  if (!m) return false;
  const [r, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const datum = new Date(Date.UTC(r, mes - 1, d));
  return datum.getUTCFullYear() === r && datum.getUTCMonth() === mes - 1 && datum.getUTCDate() === d;
}

function naUtcMs(iso) {
  const [r, m, d] = iso.split('-').map(Number);
  return Date.UTC(r, m - 1, d);
}

/** Počet dní od `od` do `do` (môže byť záporný). */
export function rozdielDni(od, doDatumu) {
  return Math.round((naUtcMs(doDatumu) - naUtcMs(od)) / DEN_MS);
}

/** Pripočíta k dátumu n dní. */
export function pridajDni(iso, n) {
  const d = new Date(naUtcMs(iso) + n * DEN_MS);
  return `${d.getUTCFullYear()}-${dvojmiestne(d.getUTCMonth() + 1)}-${dvojmiestne(d.getUTCDate())}`;
}

/** Stav potraviny podľa dátumu spotreby (SPEC kap. 4). */
export function stavPotraviny(datumSpotreby, dnes) {
  const zostava = rozdielDni(dnes, datumSpotreby);
  if (zostava < 0) return STAV.PO_SPOTREBE;
  if (zostava <= DNI_COSKORO) return STAV.COSKORO;
  return STAV.OK;
}

/** Zoradí potraviny podľa dátumu spotreby vzostupne, pri zhode podľa názvu. Nemení pôvodné pole. */
export function zoradit(potraviny) {
  return [...potraviny].sort(
    (a, b) =>
      a.datumSpotreby.localeCompare(b.datumSpotreby) || a.nazov.localeCompare(b.nazov, 'sk'),
  );
}

/** Vráti iba potraviny danej kategórie; pri `null` vráti všetky. */
export function filtrovat(potraviny, kategoria) {
  return kategoria ? potraviny.filter((p) => p.kategoria === kategoria) : potraviny;
}

/** Validácia formulára. Vráti objekt {pole: chybová hláška}; prázdny objekt = bez chýb. */
export function validovat({ nazov, kategoria, mnozstvo, datumSpotreby }) {
  const chyby = {};
  const n = (nazov ?? '').trim();
  if (!n) chyby.nazov = 'Zadaj názov';
  else if (n.length > 50) chyby.nazov = 'Názov môže mať najviac 50 znakov';

  if (!KATEGORIE.includes(kategoria)) chyby.kategoria = 'Vyber kategóriu';

  if ((mnozstvo ?? '').trim().length > 20) chyby.mnozstvo = 'Množstvo môže mať najviac 20 znakov';

  if (!datumSpotreby) chyby.datumSpotreby = 'Zadaj dátum spotreby';
  else if (!jePlatnyDatum(datumSpotreby)) chyby.datumSpotreby = 'Neplatný dátum';

  return chyby;
}

/** Potraviny, ktorým spotreba končí zajtra (pre notifikácie). */
export function expirujuZajtra(potraviny, dnes) {
  const zajtra = pridajDni(dnes, 1);
  return potraviny.filter((p) => p.datumSpotreby === zajtra);
}

/** Slovenský tvar slova podľa počtu: 1 deň, 2 dni, 5 dní. */
export function sklonuj(pocet, jeden, dvaAzStyri, pat) {
  const n = Math.abs(pocet);
  if (n === 1) return jeden;
  if (n >= 2 && n <= 4) return dvaAzStyri;
  return pat;
}

/** Krátky text o zostávajúcom čase, napr. „ešte 5 dní“. */
export function textZostava(dni) {
  if (dni < 0) return `${-dni} ${sklonuj(dni, 'deň', 'dni', 'dní')} po spotrebe`;
  if (dni === 0) return 'spotreba končí dnes';
  if (dni === 1) return 'spotreba končí zajtra';
  return `ešte ${dni} ${sklonuj(dni, 'deň', 'dni', 'dní')}`;
}

/** Obsah notifikácie pre zoznam potravín, ktoré zajtra expirujú. */
export function textNotifikacie(potraviny) {
  if (potraviny.length === 1) {
    const p = potraviny[0];
    return {
      titulok: `${p.nazov} ti zajtra expiruje`,
      text: 'Spotreba končí zajtra – minúť čo najskôr.',
      url: `#/detail/${p.id}`,
    };
  }
  const n = potraviny.length;
  return {
    titulok: `${n} ${sklonuj(n, 'potravina', 'potraviny', 'potravín')} ti zajtra ${n <= 4 ? 'expirujú' : 'expiruje'}`,
    text: potraviny.map((p) => p.nazov).join(', '),
    url: '#/',
  };
}

/** Voľby farebného režimu v nastaveniach. */
export const TEMY = Object.freeze({
  SVETLY: 'svetly',
  TMAVY: 'tmavy',
  SYSTEM: 'system',
});

/** Overí uloženú voľbu; neznáma alebo chýbajúca hodnota = podľa zariadenia. */
export function platnaTema(volba) {
  return Object.values(TEMY).includes(volba) ? volba : TEMY.SYSTEM;
}

/** Výsledný režim ('svetly' / 'tmavy') podľa voľby a toho, či má zariadenie zapnutý tmavý režim. */
export function vyslednaTema(volba, zariadenieTmave) {
  const v = platnaTema(volba);
  if (v === TEMY.SYSTEM) return zariadenieTmave ? TEMY.TMAVY : TEMY.SVETLY;
  return v;
}

/** Štatistika zo záznamov histórie za daný mesiac (mesiac 1–12). */
export function statistikaMesiaca(historia, rok, mesiac) {
  const predpona = `${rok}-${dvojmiestne(mesiac)}`;
  let zjedene = 0;
  let vyhodene = 0;
  for (const z of historia) {
    if (!z.datumOdstranenia?.startsWith(predpona)) continue;
    if (z.vysledok === VYSLEDOK.ZJEDENE) zjedene++;
    else if (z.vysledok === VYSLEDOK.VYHODENE) vyhodene++;
  }
  const spolu = zjedene + vyhodene;
  return {
    zjedene,
    vyhodene,
    spolu,
    percentoVyhodenych: spolu ? Math.round((vyhodene / spolu) * 100) : null,
  };
}

/** Predchádzajúci mesiac: (2026, 1) → {rok: 2025, mesiac: 12}. */
export function predchadzajuciMesiac(rok, mesiac) {
  return mesiac === 1 ? { rok: rok - 1, mesiac: 12 } : { rok, mesiac: mesiac - 1 };
}

/** Porovnanie percenta vyhodených oproti minulému mesiacu (menej vyhodených = lepšie). */
export function porovnanie(aktualny, predchadzajuci) {
  if (aktualny.percentoVyhodenych === null || predchadzajuci.percentoVyhodenych === null) {
    return { vysledok: 'NEDOSTATOK_DAT', rozdiel: null };
  }
  const rozdiel = aktualny.percentoVyhodenych - predchadzajuci.percentoVyhodenych;
  const vysledok = rozdiel < 0 ? 'LEPSIE' : rozdiel > 0 ? 'HORSIE' : 'BEZ_ZMENY';
  return { vysledok, rozdiel };
}
