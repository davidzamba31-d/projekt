# Dizajn dokument – Čo mám v chladničke

## 1. Účel dokumentu

Dokument popisuje, **ako** je aplikácia postavená: architektúru, dátový model, obrazovky, notifikácie a hlavné technické rozhodnutia. Požiadavky sú v [spec.md](spec.md).

## 2. Prehľad architektúry

Aplikácia je **PWA (Progressive Web App)**, teda statická webová stránka, ktorú si používateľ nainštaluje na plochu telefónu a ktorá funguje offline. Nepoužíva server ani framework, iba čistý HTML, CSS a JavaScript (ES moduly).

```mermaid
flowchart TD
    UI["UI – app.js<br/>router a obrazovky"] -->|volá| LOGIC["Logika – logic.js<br/>stav, triedenie, validácia, štatistika"]
    UI -->|číta / zapisuje| DB["Dáta – db.js"]
    UI --> NOTIF["notifications.js<br/>povolenie, kontrola expirácie"]
    NOTIF --> LOGIC
    NOTIF --> DB
    DB --> IDB[("IndexedDB<br/>potraviny, historia, nastavenia")]
    SW["Service worker – sw.js"] -->|cache súborov| CACHE[("Cache API")]
    SW -->|kontrola na pozadí| IDB
    NOTIF -->|showNotification| SW
```

Rozdelenie do vrstiev:

- **UI (`app.js`)** vykresľuje obrazovky a reaguje na udalosti používateľa. Neobsahuje výpočty, iba volá logiku a databázu.
- **Logika (`logic.js`)** obsahuje čisté funkcie bez prístupu k DOM a databáze. Vďaka tomu sa dá testovať v Node.js (`tests/logic.test.js`).
- **Dáta (`db.js`)** je jediné miesto, ktoré pracuje s IndexedDB.
- **Service worker (`sw.js`)** beží oddelene od stránky. Stará sa o offline režim, kontrolu na pozadí a kliknutie na notifikáciu.

## 3. Štruktúra projektu

```
├── index.html              # kostra: hlavička, <main id="app">, spodná navigácia, dialóg, toast
├── manifest.webmanifest    # názov, ikony, farby, režim standalone
├── sw.js                   # service worker
├── css/style.css
├── js/
│   ├── app.js              # router + obrazovky
│   ├── logic.js            # čistá logika (testovaná)
│   ├── db.js               # IndexedDB
│   ├── notifications.js    # notifikácie
│   └── tema.js             # farebný režim
├── icons/                  # 192 px, 512 px, 512 px maskable
├── tests/logic.test.js
└── package.json            # npm start, npm test
```

## 4. Dátový model (IndexedDB)

Databáza `chladnicka`, verzia 1, s tromi úložiskami (object stores):

```mermaid
erDiagram
    POTRAVINY {
        int id PK "autoIncrement"
        string nazov
        string kategoria
        string mnozstvo "null ak nezadané"
        string datumSpotreby "RRRR-MM-DD"
        string datumPridania "RRRR-MM-DD"
    }
    HISTORIA {
        int id PK "autoIncrement"
        string nazov
        string kategoria
        string vysledok "ZJEDENE / VYHODENE"
        string datumOdstranenia "RRRR-MM-DD"
    }
    NASTAVENIA {
        string kluc PK "notifikacie, poslednaKontrola"
        any hodnota
    }
```

- **História je nezávislá od potravín.** Záznam si kopíruje názov a kategóriu, takže štatistika funguje aj po odstránení potraviny.
- **Dátumy sa ukladajú ako text `RRRR-MM-DD`** (lokálny dátum bez času). Takéto texty sa dajú priamo porovnávať a triediť a nevznikajú chyby pri časových zónach a prechode na letný čas. Rozdiel dní sa počíta cez `Date.UTC`.
- **Nastavenia sú tiež v IndexedDB, nie v localStorage.** Service worker nemá prístup k localStorage, ale potrebuje vedieť, či sú notifikácie zapnuté.
- **Odstránenie potraviny** (vymazanie z `potraviny` + zápis do `historia`) prebieha v **jednej transakcii** cez obe úložiská, takže dáta nemôžu zostať v nekonzistentnom stave.

### Hlavné funkcie `db.js`
| Funkcia | Účel |
|---|---|
| `vsetkyPotraviny()` | všetky potraviny (triedi a filtruje `logic.js`) |
| `potravina(id)` | detail / úprava |
| `ulozPotravinu(p)` | pridanie (bez `id`) alebo úprava (s `id`) |
| `odstranPotravinu(id, vysledok, datum)` | transakcia odstránenie + história |
| `historia()` | záznamy pre štatistiku |
| `nastavenie(kluc)`, `ulozNastavenie(kluc, hodnota)` | nastavenia |

### Hlavné funkcie `logic.js`
| Funkcia | Účel |
|---|---|
| `stavPotraviny(datum, dnes)` | OK / COSKORO (≤ 3 dni) / PO_SPOTREBE |
| `zoradit()`, `filtrovat()` | zoznam na hlavnej obrazovke |
| `validovat(data)` | chybové hlášky formulára |
| `expirujuZajtra()`, `textNotifikacie()` | obsah notifikácie |
| `statistikaMesiaca()`, `porovnanie()` | obrazovka štatistiky |
| `textZostava()`, `sklonuj()` | slovenské texty („ešte 3 dni“, „5 dní“) |

## 5. Obrazovky a navigácia

Aplikácia je **single-page**. Obrazovky sa prepínajú podľa časti URL za `#` (hash routing). Funguje to aj na GitHub Pages bez nastavenia servera a tlačidlo Späť v telefóne sa správa prirodzene.

```mermaid
flowchart LR
    Z["#/ Zoznam"] -->|+| F["#/pridat"]
    Z -->|klik na položku| D["#/detail/:id"]
    D -->|Upraviť| U["#/upravit/:id"]
    D -->|Odstrániť| DLG{{"Dialóg<br/>Zjedené / Vyhodené / Zrušiť"}}
    DLG --> Z
    Z --> S["#/statistika"]
    Z --> N["#/nastavenia"]
    NOTIF([Notifikácia]) -.->|URL detailu| D
```

Pravidlá UI:
- Spodná navigácia (Zoznam, Štatistika, Nastavenia) a plávajúce tlačidlo **+** sú vždy na dosah palca.
- Stav potraviny je vyjadrený **farbou, ikonou (✓ ! ✕) aj textom**, aby bol čitateľný aj pre farboslepých (SPEC N5).
- Všetky ovládacie prvky majú výšku min. 48 px.
- Text od používateľa sa pred vložením do HTML escapuje funkciou `esc()` (ochrana pred XSS).
- Na dialóg odstránenia sa používa natívny element `<dialog>`, ktorý rieši focus a tlačidlo Späť.

## 6. Notifikácie

Webové aplikácie nemôžu naplánovať notifikáciu na presný čas ako natívne aplikácie. Preto sa kontroluje na dvoch miestach:

1. **Pri otvorení aplikácie** a pri návrate do nej (`visibilitychange`): `notifications.js` nájde potraviny so spotrebou zajtra a zobrazí notifikáciu cez `registration.showNotification()`.
2. **Na pozadí:** v nainštalovanej aplikácii v Chrome sa registruje **Periodic Background Sync** (min. interval 12 h). Prehliadač potom občas zobudí service worker, ktorý potraviny skontroluje sám. Ostatné prehliadače túto funkciu nepodporujú a vtedy funguje iba bod 1.

Aby notifikácie neprichádzali opakovane, v nastaveniach sa ukladá `poslednaKontrola = { datum, ids }` a každá potravina sa v jeden deň oznámi najviac raz.

Kliknutie na notifikáciu obsluhuje service worker (`notificationclick`): zameria otvorené okno aplikácie a prejde na `#/detail/:id`, prípadne otvorí nové okno.

O povolenie sa žiada až po zapnutí prepínača v nastaveniach, nie pri štarte. Prehliadače žiadosť bez akcie používateľa blokujú a používateľ navyše chápe, prečo sa ho aplikácia pýta.

## 7. Offline režim a aktualizácie

- Pri inštalácii service worker uloží všetky súbory aplikácie do cache s názvom `chladnicka-v1`.
- Požiadavky sa obsluhujú stratégiou **cache first**: najprv cache, potom sieť. Navigácia bez internetu vráti `index.html`.
- **Aktualizácia:** po zmene súborov sa zvýši konštanta `VERZIA` v `sw.js`. Prehliadač nainštaluje nový service worker, ktorý pri aktivácii zmaže starú cache.

## 8. Farebný režim

Používateľ si v nastaveniach vyberie **Svetlý**, **Tmavý** alebo **Podľa zariadenia** (predvolené).

- Farby sú definované ako CSS premenné. Tmavá sada platí, keď má `<html>` atribút `data-tema="tmavy"`. Komponenty preto nepoznajú režim a iba používajú premenné.
- Výsledný režim počíta funkcia `vyslednaTema(volba, zariadenieTmave)` v `logic.js` (je otestovaná). Pri voľbe *Podľa zariadenia* sa použije `matchMedia('(prefers-color-scheme: dark)')`.
- `tema.js` sleduje zmenu tohto dotazu, takže keď sa telefón večer prepne do tmavého režimu, aplikácia sa prepne hneď.
- **Voľba sa ukladá do localStorage, nie do IndexedDB**, pretože ju treba prečítať synchrónne. Malý skript v `<head>` nastaví atribút ešte pred vykreslením stránky, takže pri otvorení nebliká svetlá obrazovka v tmavom režime.
- Mení sa aj `<meta name="theme-color">` (farba stavovej lišty) a CSS vlastnosť `color-scheme`, aby sa natívne prvky (výber dátumu, posuvníky) zobrazili v rovnakom režime.

## 9. Technické rozhodnutia

| Rozhodnutie | Zvolené | Alternatíva | Prečo |
|---|---|---|---|
| Typ aplikácie | PWA | natívny Android (Kotlin) | jeden kód pre Android aj iPhone, inštalácia bez obchodu, jednoduché nasadenie cez GitHub Pages |
| Framework | žiadny (vanilla JS) | React, Vue | malá aplikácia, žiadny build, každý riadok kódu je pochopiteľný |
| Úložisko | IndexedDB | localStorage | väčšia kapacita, transakcie, prístup zo service workera |
| Formát dátumu | text `RRRR-MM-DD` | timestamp, objekt `Date` | bez problémov s časovými zónami, priamo triediteľný |
| Navigácia | hash routing | History API | funguje na statickom hostingu bez presmerovaní |
| Notifikácie | kontrola pri otvorení + Periodic Background Sync | push notifikácie zo servera | push potrebuje server, čo je mimo rozsahu MVP |
| Uloženie farebného režimu | localStorage | IndexedDB | treba ho prečítať synchrónne pred vykreslením stránky |
| Testy | Node.js test runner | Jest | zabudovaný v Node.js, nič netreba inštalovať |

### Známe obmedzenia
- Notifikácia na pozadí funguje spoľahlivo iba v nainštalovanej aplikácii v Chrome na Androide. Inde príde až po otvorení aplikácie.
- Service worker obsahuje malú kópiu logiky na výpočet „zajtra expiruje“, pretože klasický service worker nevie načítať ES moduly vo všetkých prehliadačoch.
- Ak používateľ vymaže údaje prehliadača, zmažú sa aj údaje aplikácie (cloudová záloha je non-goal).

## 10. Testovanie

- **Unit testy** (`npm test`, 28 testov): hraničné hodnoty stavu potraviny (−1, 0, 3, 4 dni), triedenie a filter, validácia formulára, skloňovanie, texty notifikácií, štatistika a porovnanie cez prelom roka, výber farebného režimu.
- **Manuálne testy** podľa akceptačných kritérií v spec.md na Androide (Chrome) a iPhone (Safari), vrátane offline režimu a tmavého režimu.
- **Lighthouse** v Chrome DevTools na overenie podmienok PWA a prístupnosti.

## 11. Možné rozšírenia po MVP

Skenovanie čiarových kódov (BarcodeDetector API / kamera), zdieľaná chladnička cez backend (napr. Firebase) s push notifikáciami, návrhy receptov, export a import dát do súboru.
